import { filmEnd } from './take.js?v=20';

// Only for machines without accelerated WebGL. These are two silent renders
// of the exact same 3D take. Keep typography, net impact and art live.
export function replay(video) {
  let source,
    running = false,
    run = 0,
    lastTime = 0,
    stalled = 0;
  function prepare() {
    const key = innerWidth > innerHeight ? 'wide' : 'tall';
    if (running || key === source) return;
    source = key;
    video.src = new URL(`../assets/kick-${source}.mp4`, import.meta.url);
    video.muted = true;
    video.load();
  }
  function stop() {
    if (!running) return;
    run++;
    running = false;
    video.pause();
    video.classList.remove('rolling');
    if (video.readyState) video.currentTime = 0;
  }
  function play() {
    const id = ++run;
    video.play().catch(() => {
      if (id === run) stop();
    });
  }
  return {
    prepare,
    stop,
    get active() {
      return running;
    },
    start() {
      prepare();
      if (video.error) return;
      running = true;
      lastTime = stalled = 0;
      play();
    },
    visibility() {
      if (!running || video.ended) return;
      if (document.hidden) video.pause();
      else play();
    },
    time(elapsed, delta) {
      if (!running || video.ended || elapsed >= filmEnd) return elapsed + delta;
      const clock = video.currentTime;
      if (clock > 0 && video.readyState >= 2) video.classList.add('rolling');
      stalled = clock > lastTime ? 0 : stalled + delta;
      lastTime = clock;
      if (video.error || stalled > (elapsed > 0 ? 0.45 : 1.3)) {
        stop();
        return elapsed + delta;
      }
      return Math.max(elapsed, clock);
    },
    // Project the point through object-fit: cover, including any crop.
    hit() {
      const tall = source === 'tall';
      const aspect = tall ? 0.5 : 16 / 9;
      const width = Math.max(innerWidth, innerHeight * aspect);
      return [
        0.5 + ((tall ? 0.04852 : 0.034) * width) / innerWidth,
        0.5 - ((tall ? 0.02364 : 0.05795) * width) / aspect / innerHeight,
      ];
    },
  };
}
