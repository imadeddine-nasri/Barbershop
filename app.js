(() => {
  'use strict';

  // Ensure walk always starts on the street
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  const WALK_MP4_URL =
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_084447_3bbaa061-ffaa-47af-b573-8e48391b3571.mp4';

  const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  // DOM Elements
  const nav = document.getElementById('nav');
  const burgerBtn = document.getElementById('burgerBtn');
  const menuOverlay = document.getElementById('menuOverlay');
  const wordmark = document.getElementById('wordmark');

  const heroTrack = document.getElementById('heroTrack');
  const heroStage = document.getElementById('heroStage');
  const heroCanvas = document.getElementById('heroCanvas');
  const ctx = heroCanvas.getContext('2d', { alpha: true });
  const idleLayer = document.getElementById('idleLayer');
  const idleVideoA = document.getElementById('idleVideoA');
  const idleVideoB = document.getElementById('idleVideoB');
  const heroGradient = document.getElementById('heroGradient');
  const scrollCue = document.getElementById('scrollCue');
  const heroPayoff = document.getElementById('heroPayoff');

  const sheet = document.getElementById('sheet');
  const storyCard = document.getElementById('storyCard');
  const storyVideoA = document.getElementById('storyVideoA');
  const storyVideoB = document.getElementById('storyVideoB');

  const serviceSlots = Array.from(document.querySelectorAll('.service-slot')).map((slot, i) => ({
    slot,
    index: i,
    card: slot.querySelector('.service-card'),
    photo: slot.querySelector('.service-photo')
  }));

  const pricesTrack = document.getElementById('prices');
  const calcColumns = Array.from(document.querySelectorAll('.calc-column')).map((col) => {
    const receiptWrap = col.querySelector('.receipt-wrap');
    const lcd = col.querySelector('.calc-lcd');
    const lines = Array.from(col.querySelectorAll('.receipt-line')).map((el) => ({
      el,
      price: Number(el.dataset.price || 0),
      threshold: 0
    }));
    const totalEl = col.querySelector('.receipt-total');
    return {
      col,
      offset: Number(col.dataset.offset || 0),
      receiptWrap,
      lcd,
      lines,
      totalEl,
      totalValue: Number(totalEl?.dataset.total || 0),
      totalThreshold: 0.92,
      lastShown: ''
    };
  });

  // Layout state
  const state = {
    vw: window.innerWidth,
    vh: window.innerHeight,
    isMobile: window.innerWidth <= 767,
    u: 1,
    WALK: 0,
    HOLD: 0,
    PRINT: 0,
    sheetTop: 0,
    servicesTop: 0,
    pricesTop: 0,
    scrollY: 0,
    menuOpen: false,
    atChair: false,
    inWalk: true
  };

  function measureLayout() {
    state.vw = window.innerWidth;
    state.vh = heroStage.clientHeight || window.innerHeight;
    state.isMobile = state.vw <= 767;
    state.u = state.isMobile
      ? state.vw / 420
      : state.vw <= 1023
        ? state.vw / 1000
        : state.vw / 1440;

    state.WALK = 1.2 * state.vh;
    state.HOLD = 0.35 * state.vh;
    state.PRINT = 0.75 * state.vh;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(heroStage.clientWidth * dpr));
    const ch = Math.max(1, Math.round(heroStage.clientHeight * dpr));
    if (heroCanvas.width !== cw || heroCanvas.height !== ch) {
      heroCanvas.width = cw;
      heroCanvas.height = ch;
    }

    const currentY = window.scrollY || window.pageYOffset || 0;
    state.sheetTop = sheet.getBoundingClientRect().top + currentY;
    const servicesEl = document.getElementById('services');
    state.servicesTop = servicesEl.getBoundingClientRect().top + currentY;
    state.pricesTop = pricesTrack.getBoundingClientRect().top + currentY;

    // Measure receipt line thresholds relative to receiptWrap height
    for (const calc of calcColumns) {
      const wrapH = calc.receiptWrap.offsetHeight || 1;
      for (const line of calc.lines) {
        line.threshold = clamp((line.el.offsetTop + line.el.offsetHeight * 0.6) / wrapH, 0.05, 0.95);
      }
      if (calc.totalEl) {
        calc.totalThreshold = clamp(
          (calc.totalEl.offsetTop + calc.totalEl.offsetHeight * 0.6) / wrapH,
          0.1,
          0.98
        );
      }
    }
  }

  // ==========================================================================
  // Seamless Two-Player Video Looper
  // ==========================================================================
  function createSeamlessLooper(videoA, videoB, loopAt = 4.0, fadeSec = 0.2) {
    let active = videoA;
    let standby = videoB;
    let playing = false;
    let crossfading = false;
    let rafId = 0;
    let swapTimer = 0;

    function tick() {
      if (!playing) return;
      if (!crossfading && active.currentTime >= loopAt) {
        crossfading = true;
        standby.currentTime = 0;
        standby.play().catch(() => {});
        standby.classList.add('is-active');
        active.classList.remove('is-active');

        clearTimeout(swapTimer);
        swapTimer = window.setTimeout(() => {
          active.pause();
          active.currentTime = 0;
          const prev = active;
          active = standby;
          standby = prev;
          crossfading = false;
        }, fadeSec * 1000);
      }
      rafId = requestAnimationFrame(tick);
    }

    return {
      start() {
        if (playing) return;
        playing = true;
        active.play().catch(() => {});
        rafId = requestAnimationFrame(tick);
      },
      pause() {
        if (!playing) return;
        playing = false;
        cancelAnimationFrame(rafId);
        clearTimeout(swapTimer);
        crossfading = false;
        active.pause();
        standby.pause();
      },
      reset() {
        playing = false;
        cancelAnimationFrame(rafId);
        clearTimeout(swapTimer);
        crossfading = false;
        videoA.pause();
        videoB.pause();
        videoA.currentTime = 0;
        videoB.currentTime = 0;
        active = videoA;
        standby = videoB;
        videoA.classList.add('is-active');
        videoB.classList.remove('is-active');
      }
    };
  }

  const idleLooper = createSeamlessLooper(idleVideoA, idleVideoB, 4.0, 0.2);
  const storyLooper = createSeamlessLooper(storyVideoA, storyVideoB, 4.0, 0.2);

  // ==========================================================================
  // Walk-In Film: WebCodecs + MP4Box.js Frame Pipeline + LRU Cache
  // ==========================================================================
  const walkFrames = {
    blobs: [],
    ready: false,
    lru: new Map(), // frameIndex -> ImageBitmap
    pending: new Set(),
    maxCache: 36,
    lastDrawnIdx: -1
  };

  function getCachedBitmap(idx) {
    if (!walkFrames.lru.has(idx)) return null;
    const bmp = walkFrames.lru.get(idx);
    // Refresh LRU order
    walkFrames.lru.delete(idx);
    walkFrames.lru.set(idx, bmp);
    return bmp;
  }

  function putCachedBitmap(idx, bmp) {
    if (walkFrames.lru.has(idx)) {
      const old = walkFrames.lru.get(idx);
      walkFrames.lru.delete(idx);
      if (old !== bmp) old.close();
    }
    walkFrames.lru.set(idx, bmp);
    while (walkFrames.lru.size > walkFrames.maxCache) {
      const oldestKey = walkFrames.lru.keys().next().value;
      const oldestBmp = walkFrames.lru.get(oldestKey);
      walkFrames.lru.delete(oldestKey);
      if (oldestBmp) oldestBmp.close();
    }
  }

  function requestBitmap(idx) {
    if (idx < 0 || idx >= walkFrames.blobs.length) return;
    if (walkFrames.lru.has(idx) || walkFrames.pending.has(idx)) return;
    walkFrames.pending.add(idx);
    createImageBitmap(walkFrames.blobs[idx])
      .then((bmp) => {
        walkFrames.pending.delete(idx);
        putCachedBitmap(idx, bmp);
      })
      .catch(() => {
        walkFrames.pending.delete(idx);
      });
  }

  function warmBitmapWindow(centerIdx) {
    if (!walkFrames.ready) return;
    const total = walkFrames.blobs.length;
    const start = Math.max(0, centerIdx - 3);
    const end = Math.min(total - 1, centerIdx + 8);
    // Request center and immediate neighbor first
    requestBitmap(centerIdx);
    requestBitmap(Math.min(total - 1, centerIdx + 1));
    for (let i = start; i <= end; i++) {
      requestBitmap(i);
    }
  }

  function drawCoverBitmap(bmp, anchorX, alpha) {
    const cw = heroCanvas.width;
    const ch = heroCanvas.height;
    const iw = bmp.width;
    const ih = bmp.height;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * anchorX;
    const dy = (ch - dh) * 0.5;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bmp, dx, dy, dw, dh);
  }

  function renderWalkCanvas(p) {
    if (!walkFrames.ready || walkFrames.blobs.length === 0) return;

    const total = walkFrames.blobs.length;
    const f = clamp(p, 0, 1) * (total - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(i0 + 1, total - 1);
    const frac = f - i0;

    warmBitmapWindow(i0);

    const anchorX = state.isMobile ? 0.5 - 0.12 * clamp(p, 0, 1) : 0.5;

    let bmp0 = getCachedBitmap(i0);
    const bmp1 = i1 !== i0 ? getCachedBitmap(i1) : null;

    // Fallback to nearest cached frame if i0 is still decoding
    if (!bmp0) {
      let bestDist = Infinity;
      for (const [k, v] of walkFrames.lru.entries()) {
        const d = Math.abs(k - i0);
        if (d < bestDist) {
          bestDist = d;
          bmp0 = v;
        }
      }
    }

    if (!bmp0) return;

    ctx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
    drawCoverBitmap(bmp0, anchorX, 1);
    if (bmp1 && frac > 0.001) {
      drawCoverBitmap(bmp1, anchorX, frac);
    }
    ctx.globalAlpha = 1;
  }

  function getAvcDescription(mp4boxfile, trackId) {
    const trak = mp4boxfile.getTrackById(trackId);
    const entry = trak?.mdia?.minf?.stbl?.stsd?.entries?.[0];
    const box = entry?.avcC || entry?.hvcC || entry?.vpcC || entry?.av1C;
    if (!box) return undefined;
    const stream = new MP4Box.DataStream(undefined, 0, MP4Box.DataStream.BIG_ENDIAN);
    box.write(stream);
    return new Uint8Array(stream.buffer, 8);
  }

  async function loadWalkFilm() {
    if (typeof VideoDecoder === 'undefined' || typeof MP4Box === 'undefined') {
      return;
    }

    try {
      const response = await fetch(WALK_MP4_URL);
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
          // Compute 32x18 thumbnail MAD immediately before closing or queuing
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

          // Draw full frame to target canvas & encode JPEG blob sequentially
          encodeCanvas.width = targetW;
          encodeCanvas.height = targetH;
          encodeCtx.drawImage(frame, 0, 0, targetW, targetH);
          frame.close();

          encodeQueue = encodeQueue.then(async () => {
            let blob;
            if (typeof encodeCanvas.convertToBlob === 'function') {
              blob = await encodeCanvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
            } else {
              blob = await new Promise((res) => encodeCanvas.toBlob(res, 'image/jpeg', 0.9));
            }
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
          const description = getAvcDescription(mp4boxfile, track.id);
          decoder.configure({
            codec: track.codec,
            codedWidth: track.video.width,
            codedHeight: track.video.height,
            description
          });
          mp4boxfile.setExtractionOptions(track.id, null, { nbSamples: 500 });
          mp4boxfile.start();
        };

        mp4boxfile.onSamples = (id, user, samples) => {
          for (const sample of samples) {
            const chunk = new EncodedVideoChunk({
              type: sample.is_sync ? 'key' : 'delta',
              timestamp: (sample.cts * 1e6) / sample.timescale,
              duration: (sample.duration * 1e6) / sample.timescale,
              data: sample.data
            });
            decoder.decode(chunk);
          }
          resolve();
        };

        mp4boxfile.appendBuffer(buffer);
        mp4boxfile.flush();
      });

      await decoder.flush();
      decoder.close();
      await encodeQueue;

      // Filter out repeated/near-duplicate frames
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

      walkFrames.blobs = kept;
      walkFrames.ready = true;
      const p = clamp(state.scrollY / (state.WALK || 1), 0, 1);
      warmBitmapWindow(Math.floor(p * (kept.length - 1)));
    } catch (err) {
      console.warn('Walk-in film decode skipped:', err);
    }
  }

  // ==========================================================================
  // Lenis Smooth Scrolling & Navigation
  // ==========================================================================
  const lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1
  });

  function scrollToTarget(y) {
    lenis.scrollTo(Math.max(0, y), {
      duration: 2.2,
      easing: easeOutQuart
    });
  }

  function closeMenu() {
    if (!state.menuOpen) return;
    state.menuOpen = false;
    nav.classList.remove('is-menu-open');
    menuOverlay.classList.remove('is-open');
    burgerBtn.setAttribute('aria-expanded', 'false');
    menuOverlay.setAttribute('aria-hidden', 'true');
    lenis.start();
  }

  function openMenu() {
    if (state.menuOpen) return;
    state.menuOpen = true;
    nav.classList.add('is-menu-open');
    menuOverlay.classList.add('is-open');
    burgerBtn.setAttribute('aria-expanded', 'true');
    menuOverlay.setAttribute('aria-hidden', 'false');
    lenis.stop();
  }

  burgerBtn.addEventListener('click', () => {
    if (state.menuOpen) closeMenu();
    else openMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.menuOpen) closeMenu();
  });

  document.querySelectorAll('.js-scroll-prices').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      closeMenu();
      const target = state.isMobile ? state.pricesTop : state.pricesTop + state.PRINT;
      scrollToTarget(target);
    });
  });

  document.querySelectorAll('.js-scroll-story').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      closeMenu();
      scrollToTarget(state.sheetTop);
    });
  });

  document.querySelectorAll('.js-scroll-top').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      closeMenu();
      scrollToTarget(0);
    });
  });

  document.querySelectorAll('.js-menu-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.dataset.target;
      closeMenu();
      if (target === 'story') scrollToTarget(state.sheetTop);
      else if (target === 'services') scrollToTarget(state.servicesTop);
      else if (target === 'prices') {
        scrollToTarget(state.isMobile ? state.pricesTop : state.pricesTop + state.PRINT);
      }
    });
  });

  // ==========================================================================
  // Intersection Observers (Text Reveals & Story Razor Loop)
  // ==========================================================================
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.2 }
  );

  document.querySelectorAll('.js-reveal').forEach((el) => revealObserver.observe(el));

  const storyObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          storyLooper.start();
        } else {
          storyLooper.pause();
        }
      }
    },
    { threshold: 0.05 }
  );
  storyObserver.observe(storyCard);

  // ==========================================================================
  // Scroll Update Frame
  // ==========================================================================
  function updateScrollDrivenUI() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    state.scrollY = scrollY;

    const { vh, WALK, HOLD, PRINT, u, isMobile, pricesTop } = state;

    // 1. Walk progress & Hero
    const p = clamp(scrollY / (WALK || 1), 0, 1);

    // Wordmark visibility: clamp((p - 0.14) / 0.10)
    const wordmarkOpacity = clamp((p - 0.14) / 0.1, 0, 1);
    wordmark.style.opacity = wordmarkOpacity.toFixed(3);

    // Scroll cue fades out over first 6% of walk
    const cueOpacity = clamp(1 - p / 0.06, 0, 1);
    scrollCue.style.opacity = cueOpacity.toFixed(3);
    scrollCue.style.visibility = cueOpacity <= 0.001 ? 'hidden' : 'visible';

    // Nav light state when sheet top is within 40px of top
    const sheetRectTop = sheet.getBoundingClientRect().top;
    nav.classList.toggle('is-light', sheetRectTop <= 40);

    // Draw walk canvas
    renderWalkCanvas(p);

    // At the chair state
    const atChair = p >= 0.995 && scrollY < WALK + HOLD + vh;
    if (atChair !== state.atChair) {
      state.atChair = atChair;
      idleLayer.classList.toggle('is-visible', atChair);
      heroGradient.classList.toggle('is-visible', atChair);
      heroPayoff.classList.toggle('is-visible', atChair);
      heroPayoff.setAttribute('aria-hidden', atChair ? 'false' : 'true');

      if (atChair) {
        idleLooper.start();
      } else if (p < 0.995) {
        idleLooper.reset();
      } else {
        idleLooper.pause();
      }
    } else if (!atChair && p < 0.995 && state.inWalk === false) {
      idleLooper.reset();
    }
    state.inWalk = p < 0.995;

    // 2. Services rise & parallax
    for (const item of serviceSlots) {
      const rect = item.slot.getBoundingClientRect();
      const cardTop = rect.top;
      const cardHeight = rect.height;

      const stagger = isMobile ? (item.index % 2) * 0.08 : item.index * 0.07;
      const rawQ = clamp((vh - cardTop) / (0.6 * vh) - stagger, 0, 1);
      const q = easeOutCubic(rawQ);
      const translateY = (1 - q) * 160 * u;
      item.card.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;

      const k = clamp((vh - cardTop) / (vh + cardHeight || 1), 0, 1);
      const parallax = (0.5 - k) * 0.1 * cardHeight;
      item.photo.style.setProperty('--parallax', `${parallax.toFixed(2)}px`);
    }

    // 3. Price list receipts & LCD count-up
    for (const calc of calcColumns) {
      let print;
      if (isMobile) {
        const colTop = calc.col.getBoundingClientRect().top;
        print = clamp((0.92 * vh - colTop) / (0.55 * vh), 0, 1);
      } else {
        print = clamp(((scrollY - pricesTop) / (PRINT || 1) - calc.offset) / 0.88, 0, 1);
      }

      calc.receiptWrap.style.setProperty('--print', print.toFixed(4));

      // Update LCD
      let displayAmount = 0;
      if (print >= calc.totalThreshold || print >= 0.99) {
        displayAmount = calc.totalValue;
      } else {
        for (const line of calc.lines) {
          if (print >= line.threshold) {
            displayAmount += line.price;
          }
        }
      }
      const formatted = `$${displayAmount.toFixed(2)}`;
      if (calc.lastShown !== formatted) {
        calc.lastShown = formatted;
        calc.lcd.textContent = formatted;
      }
    }
  }

  // ==========================================================================
  // Main Animation Loop & Resize Handling
  // ==========================================================================
  function raf(time) {
    lenis.raf(time);
    updateScrollDrivenUI();
    requestAnimationFrame(raf);
  }

  let lastResizeW = window.innerWidth;
  let lastResizeH = window.innerHeight;
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w !== lastResizeW || Math.abs(h - lastResizeH) > 120) {
      lastResizeW = w;
      lastResizeH = h;
      measureLayout();
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureLayout();
    });
  }

  // Boot
  measureLayout();
  loadWalkFilm();
  requestAnimationFrame(raf);
})();
