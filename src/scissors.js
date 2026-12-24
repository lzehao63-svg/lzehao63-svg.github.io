// Double scissors from shiratama008's public domain demonstration:
// https://commons.wikimedia.org/wiki/File:Scissors_soccer.theora.ogv
// Manually corrected the occluded crosses after a MediaPipe pose pass.
// Frame, R and L toe (lateral, height, depth in cm), body load in %.
// Ground plane and vertical clearance are authored for this rig: a single
// camera resolves the timing and lateral motion, not metric 3D depth.
const cues = [
  [44, -9, 7, 34, -30, 5, 17, -25],
  [46, -15, 10, 22, -28, 5, 15, -32],
  [48, -22, 15, 11, -26, 5, 13, -33],
  [50, -6, 26, -3, -24, 5, 10, -8],
  [52, 19, 19, -5, -25, 6, 10, 36],
  [54, 30, 6, 5, -30, 9, 19, 79],
  [56, 27, 5, 9, -11, 12, 24, 88],
  [58, 28, 5, 10, 14, 14, 18, 66],
  [60, 30, 5, 12, 20, 20, 5, 27],
  [62, 31, 6, 15, 2, 27, -4, -18],
  [64, 30, 9, 21, -18, 18, -1, -62],
  [66, 9, 11, 24, -28, 6, 9, -87],
  [68, -13, 10, 17, -28, 5, 13, -61],
  [70, -10, 8, 9, -28, 5, 15, -14],
  [72, 9, 10, 2, -26, 7, 20, 43],
  [74, 30, 11, 0, -21, 12, 29, 77],
  [76, 39, 8, 1, -16, 16, 37, 86],
];
export const scissorsTouch = (26 * 1001) / 30000;
export const scissorsDuration = (32 * 1001) / 30000;
export function scissors(seconds, dir = 1) {
  const u = Math.max(0, Math.min(16, (seconds * 15000) / 1001));
  const i = Math.min(15, Math.floor(u)),
    t = u - i;
  const a = cues[Math.max(0, i - 1)],
    b = cues[i],
    c = cues[i + 1],
    d = cues[Math.min(16, i + 2)];
  const point = (k) => {
    const s = 0.5 * (c[k] - a[k]),
      e = 0.5 * (d[k] - b[k]);
    return 0.01 * (b[k] + t * (s + t * (3 * (c[k] - b[k]) - 2 * s - e + t * (2 * (b[k] - c[k]) + s + e))));
  };
  const toe = (k) => [point(k) * dir, Math.max(0.05, point(k + 1)), point(k + 2)];
  const w = Math.min(1, u / 2, (16 - u) / 2.45);
  return {
    r: toe(dir === 1 ? 1 : 4),
    l: toe(dir === 1 ? 4 : 1),
    lean: point(7) * dir,
    weight: w * w * (3 - 2 * w),
  };
}

// Toe anchors are local to the ball until the outside cut. Once struck,
// keep the anchors at the point of impact and let the ball roll away.
export function applyScissors(player, b, match) {
  const f = match.trick;
  if (!f) return;
  const { r, l, lean, weight: w } = scissors(f.t, f.dir);
  const c = Math.cos(match.yaw),
    s = Math.sin(match.yaw);
  const x = (f.x - match.x) * c - (f.z - match.z) * s,
    z = (f.x - match.x) * s + (f.z - match.z) * c;
  for (const [name, xyz, side] of [
    ['r', r, 1],
    ['l', l, -1],
  ]) {
    const a = b[name + 'Ankle'],
      toe = b[name + 'Toe'],
      hip = b[name + 'Hip'],
      knee = b[name + 'Knee'];
    const tip = toe.clone().set(x + xyz[0], xyz[1], z + xyz[2]);
    toe.lerp(tip, w);
    a.lerp(tip.add(tip.clone().set(0.028 * side, 0.056, 0.198)), w);
    hip.y -= 0.074 * w;
    hip.x += lean * w * 0.082;
    const dir = a.clone().sub(hip),
      d = dir.length();
    dir.normalize();
    const pole = dir.clone().set(0.18 * side, 0, -1);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const desired = hip
      .clone()
      .lerp(a, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0.002, 0.435 ** 2 - d * d * 0.25)));
    knee.lerp(desired, w);
  }
  for (const [key, v] of Object.entries(b)) {
    if (/Toe|Ankle|Knee|Hip/.test(key)) continue;
    const high = Math.max(0, v.y - 0.92);
    v.x += w * lean * (0.083 + 0.106 * high);
    v.y -= w * 0.074;
    v.z -= w * 0.085 * high;
    if (/Elbow|Wrist|Hand/.test(key)) v.x += w * 0.17 * (key[0] === 'r' ? 1 : -1);
  }
  player.pose(b);
}
