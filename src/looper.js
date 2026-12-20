export function createSeamlessLooper(videoA, videoB, loopAt = 4.0, fadeSec = 0.2) {
  let active = videoA;
  let standby = videoB;
  let playing = false;
  let crossfading = false;
  let rafId = 0;
  let swapTimer = 0;

  const tick = () => {
    if (!playing) return;
    if (!crossfading && active.readyState >= 2 && active.currentTime >= loopAt) {
      crossfading = true;
      standby.currentTime = 0;
      standby.play().catch(() => {});
      standby.classList.add('is-active');
      active.classList.remove('is-active');

      clearTimeout(swapTimer);
      swapTimer = window.setTimeout(() => {
        active.pause();
        active.currentTime = 0;
        [active, standby] = [standby, active];
        crossfading = false;
      }, fadeSec * 1000);
    }
    rafId = requestAnimationFrame(tick);
  };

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
