const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);

function getAvcDescription(mp4boxfile, trackId) {
  const trak = mp4boxfile.getTrackById(trackId);
  const entry = trak?.mdia?.minf?.stbl?.stsd?.entries?.[0];
  const box = entry?.avcC || entry?.hvcC || entry?.vpcC || entry?.av1C;
  if (!box) return undefined;
  const stream = new MP4Box.DataStream(undefined, 0, MP4Box.DataStream.BIG_ENDIAN);
  box.write(stream);
  return new Uint8Array(stream.buffer, 8);
}

export function createWalkFilmRenderer(canvas, mp4Url, maxCache = 36) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const lru = new Map();
  const pending = new Set();
  let blobs = [];
  let ready = false;

  const getCachedBitmap = (idx) => {
    if (!lru.has(idx)) return null;
    const bmp = lru.get(idx);
    lru.delete(idx);
    lru.set(idx, bmp);
    return bmp;
  };

  const putCachedBitmap = (idx, bmp) => {
    if (lru.has(idx)) {
      const old = lru.get(idx);
      lru.delete(idx);
      if (old !== bmp) old.close();
    }
    lru.set(idx, bmp);
    while (lru.size > maxCache) {
      const oldestKey = lru.keys().next().value;
      const oldestBmp = lru.get(oldestKey);
      lru.delete(oldestKey);
      if (oldestBmp) oldestBmp.close();
    }
  };

  const requestBitmap = (idx) => {
    if (idx < 0 || idx >= blobs.length) return;
    if (lru.has(idx) || pending.has(idx)) return;
    pending.add(idx);
    createImageBitmap(blobs[idx])
      .then((bmp) => {
        pending.delete(idx);
        putCachedBitmap(idx, bmp);
      })
      .catch(() => {
        pending.delete(idx);
      });
  };

  const warmWindow = (centerIdx) => {
    if (!ready) return;
    const total = blobs.length;
    const start = Math.max(0, centerIdx - 3);
    const end = Math.min(total - 1, centerIdx + 8);
    requestBitmap(centerIdx);
    requestBitmap(Math.min(total - 1, centerIdx + 1));
    for (let i = start; i <= end; i++) {
      requestBitmap(i);
    }
  };

  const drawCoverBitmap = (bmp, anchorX, alpha) => {
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / bmp.width, ch / bmp.height);
    const dw = bmp.width * scale;
    const dh = bmp.height * scale;
    const dx = (cw - dw) * anchorX;
    const dy = (ch - dh) * 0.5;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bmp, dx, dy, dw, dh);
  };

  return {
    async load(getCurrentProgress) {
      if (typeof VideoDecoder === 'undefined' || typeof MP4Box === 'undefined') {
        return;
      }

      try {
        const response = await fetch(mp4Url);
        if (!response.ok) return;
        const buffer = await response.arrayBuffer();
        buffer.fileStart = 0;

        const isWide = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) >= 1280;
        const targetW = isWide ? 1920 : 1280;
        const targetH = isWide ? 1080 : 720;

        const encodeCanvas =
          typeof OffscreenCanvas !== 'undefined'
            ? new OffscreenCanvas(targetW, targetH)
            : Object.assign(document.createElement('canvas'), { width: targetW, height: targetH });
        const encodeCtx = encodeCanvas.getContext('2d');

        const thumbCanvas =
          typeof OffscreenCanvas !== 'undefined'
            ? new OffscreenCanvas(32, 18)
            : Object.assign(document.createElement('canvas'), { width: 32, height: 18 });
        const thumbCtx = thumbCanvas.getContext('2d', { willReadFrequently: true });

        const rawBlobs = [];
        const diffs = [];
        let prevThumb = null;
        let encodeQueue = Promise.resolve();

        const decoder = new VideoDecoder({
          output(frame) {
            thumbCtx.drawImage(frame, 0, 0, 32, 18);
            const thumbData = thumbCtx.getImageData(0, 0, 32, 18).data;
            let mad = 0;
            if (prevThumb) {
              let sum = 0;
              for (let i = 0; i < thumbData.length; i += 4) {
                sum +=
                  Math.abs(thumbData[i] - prevThumb[i]) +
                  Math.abs(thumbData[i + 1] - prevThumb[i + 1]) +
                  Math.abs(thumbData[i + 2] - prevThumb[i + 2]);
              }
              mad = sum / (32 * 18 * 3);
            }
            prevThumb = new Uint8ClampedArray(thumbData);
            diffs.push(mad);

            encodeCanvas.width = targetW;
            encodeCanvas.height = targetH;
            encodeCtx.drawImage(frame, 0, 0, targetW, targetH);
            frame.close();

            encodeQueue = encodeQueue.then(async () => {
              const blob =
                typeof encodeCanvas.convertToBlob === 'function'
                  ? await encodeCanvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })
                  : await new Promise((res) => encodeCanvas.toBlob(res, 'image/jpeg', 0.9));
              rawBlobs.push(blob);
            });
          },
          error(err) {
            console.warn('VideoDecoder error:', err);
          }
        });

        const mp4boxfile = MP4Box.createFile();

        await new Promise((resolve, reject) => {
          mp4boxfile.onError = reject;
          mp4boxfile.onReady = (info) => {
            const track = info.videoTracks[0];
            if (!track) {
              reject(new Error('No video track found'));
              return;
            }
            decoder.configure({
              codec: track.codec,
              codedWidth: track.video.width,
              codedHeight: track.video.height,
              description: getAvcDescription(mp4boxfile, track.id)
            });
            mp4boxfile.setExtractionOptions(track.id, null, { nbSamples: 10000 });
            mp4boxfile.start();
          };

          mp4boxfile.onSamples = (_id, _user, samples) => {
            for (const sample of samples) {
              if (decoder.state !== 'configured') break;
              decoder.decode(
                new EncodedVideoChunk({
                  type: sample.is_sync ? 'key' : 'delta',
                  timestamp: (sample.cts * 1e6) / sample.timescale,
                  duration: (sample.duration * 1e6) / sample.timescale,
                  data: sample.data
                })
              );
            }
            resolve();
          };

          mp4boxfile.appendBuffer(buffer);
          mp4boxfile.flush();
        });

        await decoder.flush();
        decoder.close();
        await encodeQueue;

        const kept = [];
        const n = rawBlobs.length;
        for (let i = 0; i < n; i++) {
          if (i === 0 || i === n - 1) {
            kept.push(rawBlobs[i]);
            continue;
          }
          const neighborMin = Math.min(diffs[i - 1], diffs[i + 1]);
          if (diffs[i] >= 0.25 * neighborMin) {
            kept.push(rawBlobs[i]);
          }
        }

        blobs = kept;
        ready = true;
        const p = clamp(getCurrentProgress(), 0, 1);
        warmWindow(Math.floor(p * (kept.length - 1)));
      } catch (err) {
        console.warn('Walk-in film decode skipped:', err);
      }
    },

    render(p, isMobile) {
      if (!ready || blobs.length === 0) return;

      const total = blobs.length;
      const f = clamp(p, 0, 1) * (total - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(i0 + 1, total - 1);
      const frac = f - i0;

      warmWindow(i0);

      const anchorX = isMobile ? 0.5 - 0.12 * clamp(p, 0, 1) : 0.5;
      let bmp0 = getCachedBitmap(i0);
      const bmp1 = i1 !== i0 ? getCachedBitmap(i1) : null;

      if (!bmp0) {
        let bestDist = Infinity;
        for (const [k, v] of lru.entries()) {
          const d = Math.abs(k - i0);
          if (d < bestDist) {
            bestDist = d;
            bmp0 = v;
          }
        }
      }

      if (!bmp0) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawCoverBitmap(bmp0, anchorX, 1);
      if (bmp1 && frac > 0.001) {
        drawCoverBitmap(bmp1, anchorX, frac);
      }
      ctx.globalAlpha = 1;
    }
  };
}
