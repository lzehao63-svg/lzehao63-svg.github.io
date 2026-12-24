// Re-time individual captures instead of playing one fixed expression over every shot.
import { curves } from './curves.js?v=17';
export const setupDuration = 3.72;
const clamp = (t) => Math.min(1, Math.max(0, t));
function smooth(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
function sample(name, t, start, duration) {
  const c = curves[name],
    f = clamp((t - start) / duration) * (c.length - 1);
  const i = Math.min(c.length - 2, Math.floor(f));
  return c[i] + (c[i + 1] - c[i]) * (f - i);
}
export function performanceAt(seconds, target, shooting = false, reduced = false) {
  const t = shooting ? seconds : ((seconds % 14.8) + 14.8) % 14.8;
  const cue = (name, start, duration) => sample(name, t, start, duration);
  if (reduced)
    return {
      yaw: -0.13,
      pitch: -0.06,
      roll: 0.01,
      x: 0,
      y: 0,
      brow: 0,
      squint: 0,
      blink: 0,
      jaw: 0,
      round: 0,
      puff: 0,
      volume: 0.14,
    };
  // In the penalty area the goal is 22 m from the player's initial position.
  // +Y yaw rotates local -Z toward -X. The eyes lead and compensate as the neck turns.
  const goalYaw = -Math.atan2(1.63 + 2.65 * target, 22.05);
  const eyesUp = cue('saccadeY', 0.31, 0.3),
    headUp = cue('headTurn', 0.42, 0.62);
  const lock = cue('saccade', 1.06, 0.27),
    settle = cue('recenter', 1.19, 0.52);
  const eyesDown = cue('saccadeY', 2.99, 0.23),
    headDown = cue('headDip', 3.08, 0.5);
  const aim = goalYaw + 0.065;
  let yaw = -0.34 + 0.275 * headUp + aim * settle + (-0.39 - goalYaw) * headDown;
  let pitch = -0.317 + 0.342 * headUp - 0.408 * headDown;
  let roll = 0.034 - 0.068 * headUp + 0.035 * settle + 0.014 * headDown;
  let x =
    6.5 * (1 - eyesUp) +
    15 * (eyesUp - headUp) +
    aim * (48 * lock - 39 * settle) -
    13 * (eyesDown - headDown) -
    8.6 * eyesDown;
  let y = -16 + 17 * eyesUp + 8 * (eyesUp - headUp) - 19 * eyesDown - 5 * (eyesDown - headDown);
  let blink = cue('blink', 0.16, 0.29) + cue('blinkSlow', 2.64, 0.46);
  let volume = smooth((t - 0.45) / 1.24) - smooth((t - 1.88) / 1.22);
  let brow =
    0.56 * cue('browUp', 0.32, 1.03) - 0.8 * cue('browDown', 1.03, 1.53) - 0.36 * cue('browDown', 2.77, 1.16);
  let squint = 0.67 * cue('squint', 1.1, 1.64) + 0.23 * cue('squint', 2.88, 0.98);
  let jaw = 0.33 * cue('jawOpen', 0.53, 1.33) + 0.86 * cue('jawOpen', 1.77, 1.42);
  let round = 0.74 * cue('pucker', 1.78, 1.39),
    puff = 0.5 * cue('cheekPuff', 1.82, 1.38);
  if (!shooting) {
    // Let a visitor hold and orbit the portrait. Quiet intervals between reads
    // of the wall keep the eyes engaged without repeating the run-up.
    const focus = cue('saccade', 0.81, 0.3) - cue('saccade', 3.55, 0.26);
    const glance = cue('headTurn', 0.97, 0.78) - cue('recenter', 3.69, 0.78);
    const down = cue('saccadeY', 4.75, 0.25) - cue('saccadeY', 5.99, 0.31);
    const nod = cue('headDip', 4.86, 0.59) - cue('headTurn', 6.13, 0.71);
    const corner = cue('saccade', 8.36, 0.27) - cue('saccade', 10.78, 0.25);
    const turn = cue('headTurn', 8.5, 0.7) - cue('recenter', 10.9, 0.66);
    volume =
      0.11 +
      0.75 * (smooth((t - 0.76) / 1.45) - smooth((t - 2.45) / 1.65)) +
      0.51 * (smooth((t - 5.01) / 1.32) - smooth((t - 6.5) / 1.27)) +
      0.78 * (smooth((t - 8.62) / 1.61) - smooth((t - 10.46) / 1.7)) +
      0.31 * (smooth((t - 12.27) / 1.02) - smooth((t - 13.37) / 1.22));
    yaw = -0.136 + 0.175 * glance - 0.096 * nod - 0.169 * turn + 0.022 * Math.sin(t * 1.2736);
    pitch = -0.072 + 0.086 * glance - 0.211 * nod + 0.095 * turn + 0.036 * volume;
    roll = 0.01 - 0.04 * glance + 0.027 * nod + 0.022 * turn;
    blink =
      cue('blink', 0.65, 0.32) +
      cue('blinkSlow', 4.42, 0.44) +
      cue('blink', 6.83, 0.35) +
      cue('blink', 10.39, 0.31) +
      cue('blinkSlow', 13.78, 0.52);
    x = 15 * focus - 9 * glance - 4 * down - 14 * corner + 8 * turn;
    y = 6 * focus - 3 * glance - 14 * down + 5 * nod + 4 * corner;
    brow =
      0.48 * cue('browUp', 0.79, 0.97) -
      0.74 * cue('browDown', 1.77, 1.85) -
      0.38 * cue('browDown', 4.85, 1.52) +
      0.42 * cue('browUp', 6.01, 1.2) -
      0.8 * cue('browDown', 8.49, 2.45);
    squint =
      0.6 * cue('squint', 1.62, 1.88) + 0.25 * cue('squint', 4.61, 1.82) + 0.75 * cue('squint', 8.57, 2.49);
    jaw =
      0.28 * cue('jawOpen', 0.96, 1.28) +
      0.74 * cue('jawOpen', 2.3, 1.66) +
      0.26 * cue('jawOpen', 6.32, 1.44) +
      0.59 * cue('jawOpen', 10.42, 1.59);
    round = 0.53 * cue('pucker', 2.35, 1.63) + 0.47 * cue('pucker', 10.43, 1.67);
    puff = 0.44 * cue('cheekPuff', 2.38, 1.6) + 0.36 * cue('cheekPuff', 10.45, 1.52);
  }
  x += 0.58 * Math.sin(t * 7.2) + 0.28 * Math.sin(t * 13.6);
  y += 0.4 * Math.sin(t * 6.2);
  return { yaw, pitch, roll, x, y, blink, volume, brow, squint, jaw, round, puff };
}

// Distribute breath through the torso; the shoulder girdle trails the sternum.
export function breathe(p, volume, shoulders) {
  p.chest.y += 0.01 * volume;
  p.chest.z -= 0.017 * volume;
  p.neck.y += 0.014 * shoulders;
  p.neck.z -= 0.007 * volume;
  for (const k of ['head', 'crown']) {
    p[k].y += 0.009 * shoulders;
    p[k].z -= 0.005 * volume;
  }
  for (const [side, sign] of [
    ['l', -1],
    ['r', 1],
  ]) {
    const s = p[side + 'Shoulder'];
    s.y += shoulders * (0.021 + sign * 0.0017);
    s.z += 0.007 * volume;
    s.x += sign * 0.005 * volume;
    p[side + 'Elbow'].y += 0.012 * shoulders;
    p[side + 'Elbow'].x += 0.004 * volume * sign;
    p[side + 'Wrist'].y += 0.007 * shoulders;
    p[side + 'Hand'].y += 0.006 * shoulders;
  }
}
