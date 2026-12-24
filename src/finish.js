// CMU 10_06 / 10_03, retargeted from the same loaded clip as the set piece.
// Match the contact plane of the boot to a ball at turf height. All coordinates
// are player-local; foot is +1 on the right and -1 on the left.
import { shieldBoot } from './stride.js?v=18';
import { sampleStrike } from './motion.js?v=18';

const limit = (a, l, h) => Math.max(l, Math.min(h, a));
function ramp(t, start, end) {
  const u = limit((t - start) / (end - start), 0, 1);
  return u * u * (3 - 2 * u);
}
const femur = Math.hypot(0.017, 0.435, 0.04),
  shin = Math.hypot(0.027, 0.431, 0.04);
const reach = femur + shin - 0.002;
const swap = (name) => (/^[rl][A-Z]/.test(name) ? (name[0] === 'r' ? 'l' : 'r') + name.slice(1) : name);

function fitKnee(hip, knee, ankle, weight) {
  const axis = ankle.clone().sub(hip),
    len = Math.max(0.001, axis.length());
  axis.divideScalar(len);
  const along = (femur * femur - shin * shin + len * len) / (2 * len);
  knee.sub(hip);
  knee.z -= 0.055 * weight;
  knee
    .addScaledVector(axis, -knee.dot(axis))
    .setLength(Math.sqrt(Math.max(0, femur * femur - along * along)));
  knee.add(hip).addScaledVector(axis, along);
}

// t=0 is the instant the ball departs. The caller keeps the predicted ball
// centre as a stationary world-space anchor until the release step ends.
export function applyFinish(player, b, t, foot = 1, x = 0.15 * foot, z = -0.44, match = null) {
  if (t <= -0.15 || t >= 0.42) return b;
  const s = sampleStrike(t, player.restPose, false);
  const strength = ramp(t, -0.15, -0.036) * (1 - ramp(t, 0.102, 0.42));
  const place = ramp(t, -0.15, -0.041) * (1 - ramp(t, 0.133, 0.33));
  const follow = ramp(t, -0.15, -0.055) * (1 - ramp(t, 0.105, 0.405));
  const bx = limit(foot * x, -0.08, 0.38),
    bz = limit(z, -0.96, 0.32);
  const offset = s.hips
    .clone()
    .set(
      limit(bx - 0.202 + 0.56 * (s.hips.x + 0.67), -0.236, 0.187) - s.hips.x,
      0.083,
      limit(bz + 0.316 + 0.64 * (s.hips.z - 0.151), -0.26, 0.19) - s.hips.z,
    );
  // Retain chest, arms, counter-rotation and knee leads from the capture.
  for (const key in s) {
    if (key.endsWith('Ankle') || key.endsWith('Toe')) continue;
    const q = s[key].clone().add(offset);
    q.x *= foot;
    // A moving shot has less lean back than the original set piece.
    q.z -= 0.108 * Math.max(0, q.y - 0.9);
    b[foot < 0 ? swap(key) : key].lerp(q, strength);
  }
  const plant = foot > 0 ? 'l' : 'r',
    swing = foot > 0 ? 'r' : 'l';
  const support = b[plant + 'Ankle'],
    supportToe = b[plant + 'Toe'];
  const strike = b[swing + 'Ankle'],
    toe = b[swing + 'Toe'];
  const target = s.lAnkle.clone().set(foot * (bx - 0.322), 0.106, Math.max(-0.37, bz + 0.131));
  support.lerp(target, place);
  target.x += foot * 0.025;
  target.y = 0.053;
  target.z -= 0.206;
  supportToe.lerp(target, place);
  // Bend the backswing toward the stance leg; at impact the inside of the
  // boot is tangent to a 110 mm sphere. Mirror the swing, not the skeleton.
  const hit = ramp(t, -0.08, 0) * (1 - ramp(t, 0, 0.116));
  const axis = s.rToe.clone().sub(s.rAnkle);
  const ballSide = bx - 0.15 + (s.rAnkle.x + 0.167) * (t > 0 ? 0.19 : 0.49);
  target.set(
    foot * ballSide,
    s.rAnkle.y + 0.009,
    bz + (foot < 0 ? 0.2915 : 0.302) + (t > 0 ? 0.74 : 0.72) * (s.rAnkle.z - 0.159),
  );
  strike.lerp(target, follow);
  axis.x = Math.max(axis.z > 0 ? 0.105 : 0.03, axis.x);
  axis.lerp(axis.clone().set(0.163, -0.048, -0.131), hit).setLength(0.215);
  axis.x *= foot;
  toe.lerp(target.add(axis), follow);

  // The captured instep cuts across the support leg after contact. Delay
  // that crossing until the floating leg clears the planted boot.
  const sep = foot * (strike.x - support.x);
  const pad = Math.max(0, 0.143 - sep) * Math.min(1, follow * 3);
  strike.x += foot * pad;
  toe.x += foot * pad;
  // Keep the support sole on the pitch. Only lower the pelvis if the ball
  // position and current stride would over-extend one of the two legs.
  // During the backswing avoid the *current* ball position, not the
  // extrapolated impact point. The striking leg must stay free at impact.
  const avoid = match?.ball && t < -0.018;
  const turn = avoid ? match.yaw : 0;
  const c = Math.cos(turn),
    sn = Math.sin(turn);
  const dx = avoid ? match.ball.x - match.x : 0,
    dz = avoid ? match.ball.z - match.z : 0;
  let drop = 0;
  for (const side of ['r', 'l']) {
    const a = b[side + 'Ankle'],
      h = b[side + 'Hip'],
      to = b[side + 'Toe'];
    const d = to.clone().sub(a);
    d.setLength(0.215);
    if (avoid)
      shieldBoot(
        a,
        d,
        side === 'r' ? 1 : -1,
        c * dx - sn * dz,
        match.ball.y,
        sn * dx + c * dz,
        1 - ramp(t, -0.051, -0.018),
      );
    const clearance = Math.max(0.106, 0.056 - d.y) - a.y;
    a.y += Math.max(0, clearance);
    const flat = Math.hypot(a.x - h.x, a.z - h.z);
    const horizontal = Math.min(0.7, flat);
    if (flat > horizontal) {
      a.x = h.x + ((a.x - h.x) * horizontal) / flat;
      a.z = h.z + ((a.z - h.z) * horizontal) / flat;
    }
    to.copy(a).add(d);
    drop = Math.max(drop, h.y - a.y - Math.sqrt(reach * reach - horizontal * horizontal));
  }
  for (const key in b) if (!key.endsWith('Ankle') && !key.endsWith('Toe')) b[key].y -= drop;
  for (const side of ['r', 'l']) fitKnee(b[side + 'Hip'], b[side + 'Knee'], b[side + 'Ankle'], strength);
  player.pose(b);
  return b;
}
