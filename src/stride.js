// CMU 02_01 and 09_01 share the same contact phase after retargeting.
// Accumulate cycles per player, not distance divided by current stride.
// A speed change therefore cannot skip half a step.
import { joints, walk, run } from './stride-data.js?v=17';

const gait = new WeakMap();
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(x) {
  const a = clamp(x);
  return a * a * (3 - 2 * a);
}
const legs = ['l', 'r'];
const upper = Math.hypot(0.017, 0.435, 0.04);
const lower = Math.hypot(0.027, 0.431, 0.04);
const reach = upper + lower - 0.002;

function solveLeg(b, side) {
  const hip = b[side + 'Hip'],
    knee = b[side + 'Knee'],
    ankle = b[side + 'Ankle'];
  const axis = ankle.clone().sub(hip);
  const length = axis.length();
  axis.divideScalar(length);
  const along = (length * length + upper * upper - lower * lower) / (2 * length);
  // Preserve the captured knee plane near extension with a small forward pole.
  knee.sub(hip);
  knee.z -= 0.05;
  knee
    .addScaledVector(axis, -knee.dot(axis))
    .setLength(Math.sqrt(Math.max(0, upper * upper - along * along)));
  knee.add(hip).addScaledVector(axis, along);
}

export function applyStride(player, time, distance, speed, weight = smooth(speed / 1.05), turn = 0) {
  const blend = smooth((speed - 1.7) / 2.9);
  const stride = 1.48 + (2.9 - 1.48) * blend;
  const b = {},
    rest = player.restPose;
  weight = clamp(weight);
  let state = gait.get(player);
  if (!state || distance < state.distance || time < state.time) {
    state = { phase: 0.14, distance: 0, stride };
    gait.set(player, state);
  }
  state.phase = (state.phase + (2 * (distance - state.distance)) / (stride + state.stride)) % 1;
  state.distance = distance;
  state.stride = stride;
  state.time = time;
  const frame = state.phase * walk.length;
  const i = Math.floor(frame),
    j = (i + 1) % walk.length,
    t = frame - i;
  const read = (k) => {
    const a = walk[i][k] * (1 - t) + walk[j][k] * t;
    const c = run[i][k] * (1 - t) + run[j][k] * t;
    return 0.001 * (a + blend * (c - a));
  };
  const inhale = Math.sin(time * 2.08) * 0.004;
  const lean = Math.max(-1, Math.min(1, turn)) * (0.052 + 0.086 * blend) * weight;
  for (let n = 0; n < joints.length; n++) {
    const k = 3 * n,
      name = joints[n];
    const p = (b[name] = rest[name].clone());
    const sign = name[0] === 'l' ? -1 : 1;
    // Relax upper arms and stagger the boots while standing.
    if (name.endsWith('Elbow')) p.x = 0.269 * sign;
    if (name.endsWith('Wrist') || name.endsWith('Hand')) {
      p.x = (name.endsWith('Wrist') ? 0.265 : 0.25) * sign;
      p.z -= 0.031 * sign;
    }
    if (name.endsWith('Ankle') || name.endsWith('Toe')) p.z += 0.066 * sign;
    if (p.y > 1.2) p.y += inhale;
    if (name === 'hips' || name.endsWith('Hip') || p.y > 1) p.y -= 0.018;
    p.x += (read(k) - p.x) * weight;
    p.y += (read(k + 1) - p.y) * weight;
    p.z += (read(k + 2) - p.z) * weight;
    if (n < 5 || /Shoulder|Elbow|Wrist|Hand/.test(name)) {
      const x = p.x;
      p.x += lean * (p.y - 0.9);
      p.y -= lean * x;
    }
  }
  // Resolve both legs against one pelvis height so the support foot never slides
  // upward when the other knee reaches full extension during a cross-fade.
  let drop = 0;
  for (const side of legs) {
    const a = b[side + 'Ankle'],
      h = b[side + 'Hip'];
    const dy = Math.sqrt(Math.max(0, reach * reach - (a.x - h.x) ** 2 - (a.z - h.z) ** 2));
    drop = Math.max(drop, h.y - a.y - dy);
  }
  if (drop) {
    for (const name of joints) {
      if (!/Ankle|Toe/.test(name)) b[name].y -= drop;
    }
  }
  for (const side of legs) solveLeg(b, side);
  player.pose(b);
  return b;
}
