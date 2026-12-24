// CMU 02_01 and 09_01 share the same contact phase after retargeting.
// Accumulate cycles per player, not distance divided by current stride.
// A speed change therefore cannot skip half a step.
import { joints, walk, run } from './stride-data.js?v=18';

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

export function applyStride(
  player,
  time,
  distance,
  speed,
  weight = smooth(speed / 1.05),
  turn = 0,
  match = null,
) {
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
  const dt = time - state.time;
  state.time = time;
  const frame = (match?.phase ?? state.phase) * walk.length;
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
  if (match?.ball && (!match.kick || match.kick.t < -0.034)) brushBall(b, match, weight, state, dt);
  else state.r = state.l = null;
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

// A heel and three progressively narrower forefoot samples. The leg moves
// out of a rolling ball's path, never the other way round.
const probes = [
  [0, 0.012, 0.066],
  [0.34, -0.012, 0.072],
  [0.72, -0.014, 0.069],
  [1.018, -0.007, 0.058],
];
function brushBall(b, match, weight, state, dt) {
  const c = Math.cos(match.yaw),
    sn = Math.sin(match.yaw);
  const local = (p) => [
    (p.x - match.x) * c - (p.z - match.z) * sn,
    (p.x - match.x) * sn + (p.z - match.z) * c,
  ];
  const [bx, bz] = local(match.ball),
    by = match.ball.y;
  const touch = match.touch,
    age = touch ? match.now - touch.time : 1;
  const [lx, lz] = touch ? local(touch) : [bx, bz];
  const fade = match.kick ? smooth((-match.kick.t - 0.066) / 0.084) : 1;
  const post = touch ? 1 - smooth(age / 0.155) : 0;
  const pre =
    smooth((0.92 - Math.hypot(bx, bz)) / 0.43) *
    smooth((age - 0.084) / 0.118) *
    smooth((-bz + 0.06) / 0.33) *
    smooth((0.34 - by) / 0.17);
  // Blend from the previous push toward the next interception. Anticipate
  // lateral drift without snapping to a new leg as the ball crosses centre.
  const preferred = touch ? -touch.foot : 1;
  const shift = smooth((Math.abs(bx) - 0.056) / 0.086);
  const wantRight = 0.5 + 0.5 * (preferred * (1 - shift) + Math.sign(bx) * shift);
  for (const side of legs) {
    const sign = side === 'r' ? 1 : -1;
    const ankle = b[side + 'Ankle'],
      toe = b[side + 'Toe'];
    const p = pre * (side === 'r' ? wantRight : 1 - wantRight) * fade;
    const q = sign === touch?.foot ? post * fade : 0;
    const contact = clamp(p + q);
    if (contact > 0.0001) {
      const s = q / (p + q);
      const anchored = s * smooth(age / 0.09);
      const x = bx + anchored * (lx - bx),
        z = bz + anchored * (lz - bz);
      const px = Math.min(0.362, Math.max(0.023, x * sign + 0.041)) * sign;
      const pz = Math.max(-0.387, Math.min(0.17, z + 0.351 - 0.041 * s - 0.048 * s * smooth(age / 0.097)));
      ankle.lerp(ankle.clone().set(px, 0.121, pz), contact);
      toe.lerp(toe.clone().set(px - sign * 0.062, 0.083, pz - 0.203), contact);
    }
    const axis = toe.clone().sub(ankle).setLength(0.215);
    shieldBoot(ankle, axis, sign, bx, by, bz, fade);
    const old = state[side];
    if (old && dt >= 0 && dt < 0.2) {
      const limit = dt * 9;
      ankle.lerp(old.a, 1 - Math.min(1, limit / Math.max(1e-8, old.a.distanceTo(ankle))));
      axis.lerp(old.d, 1 - Math.min(1, (dt * 4) / Math.max(1e-8, old.d.distanceTo(axis)))).setLength(0.215);
      ankle.y = Math.max(ankle.y, 0.106, 0.063 - axis.y);
    }
    state[side] = { a: ankle.clone(), d: axis };
    toe.copy(ankle).add(axis);
  }
  for (const k of ['chest', 'neck', 'head', 'crown']) b[k].z -= 0.038 * weight * fade;
}

// Shared by the moving dribble and the backswing before striking.
export function shieldBoot(ankle, axis, sign, bx, by, bz, fade = 1) {
  const u = clamp((ankle.z - bz + 0.17) / 0.28);
  const dx = sign * Math.cos(u * Math.PI * 0.5),
    dz = Math.sin(u * Math.PI * 0.5);
  let push = 0;
  for (const [a, rise, r] of probes) {
    const px = ankle.x + axis.x * a + sign * (1 - a) * 0.009 - bx;
    const py = ankle.y + axis.y * a + rise - by;
    const pz = ankle.z + axis.z * a - bz;
    const d = (0.11 + r) ** 2 - px * px - py * py - pz * pz;
    if (d <= 0) continue;
    const along = dx * px + dz * pz;
    push = Math.max(push, Math.sqrt(d + along * along) - along);
  }
  ankle.x += dx * Math.min(0.22, push) * fade;
  ankle.z += dz * Math.min(0.22, push) * fade;
  ankle.y = Math.max(ankle.y, 0.106, 0.063 - axis.y);
}
