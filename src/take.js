import { contact, impact, works, mix } from './sequence.js?v=20';

// Match the speed of adjacent moves at the marks (seconds, story position).
// Slower around the plant and strike. The shutter doesn't depend on scroll speed.
export const start = 6.12,
  landed = works + 0.435,
  duration = 5.92,
  hitTime = 3.54,
  filmEnd = 4.34;
const marks = [
  [0, start],
  [0.57, 6.435],
  [1.48, 7.115],
  [2.04, 7.49],
  [2.31, contact],
  [2.59, 7.78],
  [3.17, 8.226],
  [hitTime, impact],
  [3.89, 8.767],
  [4.3, 8.978],
  [4.86, 9.277],
  [5.05, 9.326],
  [5.58, 9.592],
  [duration, landed],
];
const speed = marks.map(([s, p], i) => {
  if (!i || i === marks.length - 1) return 0;
  const [a, x] = marks[i - 1],
    [b, y] = marks[i + 1];
  return 2 / ((s - a) / (p - x) + (b - s) / (y - p));
});
export function playhead(time) {
  if (time <= 0) return start;
  if (time >= duration) return landed;
  const j = marks.findIndex(([s]) => s > time);
  const [a, x] = marks[j - 1],
    [b, y] = marks[j];
  const dt = b - a,
    f = (time - a) / dt;
  return mix(x, y, f * f * (3 - 2 * f)) + dt * f * (1 - f) * ((1 - f) * speed[j - 1] - f * speed[j]);
}

// A fling can cross multiple chapters in one sample. A reader backing up
// a few pixels at the mark shouldn't restart the same take.
export function trigger() {
  let last = 0,
    armed = true;
  return {
    reset(pos) {
      last = pos;
      armed = pos < start;
    },
    cross(pos) {
      if (pos < start - 0.32) armed = true;
      const crossed = armed && last < start && pos >= start;
      if (crossed) armed = false;
      last = pos;
      return crossed;
    },
  };
}
