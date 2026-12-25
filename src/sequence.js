// The units here are stops on one continuous scroll track. They are independent
// of frame rate, and work just as well when the reader scrubs backwards.

export const contact = 7.62,
  impact = 8.54,
  works = 9.33,
  stride = 4.6;
export const finishAt = works + 4 * stride,
  end = finishAt + 0.92;
export const anchors = {
  home: 0,
  profile: 1.13,
  skills: 2.41,
  career: 3.54,
  transfer: 4.56,
  shot: 7.22,
  goal: 8.71,
  projects: works + 0.45,
  nami: works + 1.3,
  mill: works + stride + 1.3,
  cad: works + stride * 2 + 1.3,
  bimo: works + stride * 3 + 1.3,
  finish: end,
};
export const clip = (x) => Math.max(0, Math.min(1, x));
export const fraction = (t, a, b) => clip((t - a) / (b - a));
export const smooth = (x) => clip(x) ** 2 * (3 - 2 * clip(x));
export const fade = (x, a, b) => smooth(fraction(x, a, b));
export const windowed = (x, a, b, c, d) => fade(x, a, b) * (1 - fade(x, c, d));
export const mix = (x, y, f) => x + (y - x) * f;
// Each demo gets its own reading time. Both mappings leave the kick,
// anchors and handoff geometry on the same reversible story clock.
const walk = stride - 1.56;
const extra = [3.6, 2.35, 2.65, 2.7];
const bands = extra.map((distance, index) => {
  const begin = works + 1.01 + stride * index;
  const top = begin + extra.slice(0, index).reduce((n, v) => n + v, 0);
  return { begin, top, distance };
});
export const travel = end + extra.reduce((n, v) => n + v, 0);
export function toScroll(point) {
  const used = bands.reduce(
    (v, { begin, distance }) => v + distance * fraction(point, begin, begin + walk),
    0,
  );
  return (point + used) / travel;
}
export function fromScroll(progress) {
  const x = progress * travel;
  const used = bands.reduce(
    (v, { top, distance }) => v + distance * fraction(x, top, top + walk + distance),
    0,
  );
  return x - used;
}
export function beat(p) {
  const kick =
    p < 6.06
      ? -3.55
      : p < 6.44
        ? mix(-3.55, -1.64, fade(p, 6.06, 6.44))
        : p < contact
          ? mix(-1.64, 0, fraction(p, 6.44, contact))
          : p <= impact
            ? mix(0, 0.884, fraction(p, contact, impact))
            : 0.884 + Math.min(1.04, (p - impact) * 1.31);
  const camera =
    p < 1.86
      ? 'back'
      : p < 4.32
        ? 'face'
        : p < 6.06
          ? 'back'
          : p < contact
            ? 'behind'
            : p < 8.14
              ? 'chase'
              : 'net';
  const mark = p < 0.55 ? 0 : p < 1.81 ? 1 : p < 3.04 ? 2 : p < 6.1 ? 3 : p < 9.22 ? 4 : p < finishAt ? 5 : 6;
  const job = Math.min(2, Math.max(0, Math.floor(p - 3.05)));
  return {
    kick,
    camera,
    mark,
    job,
    score: kick >= 0.812 ? 1 : 0,
    work: Math.max(0, Math.min(3, Math.floor((p - works) / stride))),
  };
}
// A continuous orbit around the retargeted skeleton, then follow the flight.
// The camera rolls back to the same world point when the scroll reverses.
export function lensAt(p, aspect, root, ball, position, aim) {
  const phone = 1 - fade(aspect, 0.71, 1.23);
  const near = fade(p, 1.47, 2.26) * (1 - fade(p, 3.15, 4.94));
  const reveal = fade(p, 4.65, 6.38);
  const run = fade(p, 6.23, contact);
  const lift = fade(p, contact, 8.46);
  const pull = fade(p, 8.05, 8.86);
  const angle = -0.16 - 2.55 * fade(p, 0.57, 2.27) - 0.85 * fade(p, 2.22, 3.85) - 2.37 * fade(p, 3.58, 6.21);
  const radius = 2.17 + 0.9 * phone - 0.21 * near + reveal * (3.4 + phone * 0.7);
  const height = root.y + 0.6 + 0.09 * near + phone * 0.08;
  const framePhone = fade(p, 1.59, 2.12);
  position.set(
    root.x + Math.sin(angle) * radius,
    height - 0.22 + 0.27 * near + reveal * 0.47,
    root.z + Math.cos(angle) * radius,
  );
  aim.set(root.x, height - 0.05 + near * 0.07 - reveal * 0.56, root.z - 0.045 - fade(p, 5.72, 6.41) * 2.32);
  let lens = 22 - 8 * near + phone * (13 + framePhone * 2) + reveal * (9 + phone * 20);
  let offsetX = -0.219 * (1 - phone) - 0.027 * (1 - phone) * near;
  let offsetY = phone * framePhone * 0.229;
  const follow = fade(p, 5.78, 6.58);
  if (follow > 0) {
    // Hold both the run-up and the wall in frame. Fly over the grass
    // with the ball, landing just outside the far corner of the net.
    // Steer between the wall and the runners. Decouple from the ball before
    // impact so the keeper and net stay in view as the ball rebounds.
    const travel = clip((p - contact) / (impact - contact));
    const chase = fade(p, contact - 0.04, 8.47);
    const angle = fade(p, 8.04, 8.86);
    const cx = mix(-2.98 + 1.65 * run, 1.06 + 0.42 * angle, chase);
    const cy = mix(1.96 - 0.69 * run, 2.29 + 0.33 * Math.sin(Math.PI * travel) - 0.36 * angle, lift);
    const drive = travel * travel * (2.55 - 1.55 * travel);
    const cz = mix(7.49 - 3.38 * run, -14.21 - 1.15 * pull, drive) + phone * 1.18;
    position.x = mix(position.x, cx, follow);
    position.y = mix(position.y, cy, follow);
    position.z = mix(position.z, cz, follow);
    const focus = fade(p, contact - 0.05, 8.08);
    const settle = fade(p, 8.16, 8.56);
    aim.x = mix(
      aim.x,
      mix(-0.36 + 0.37 * run, mix(ball.x - 0.27, 2.36 + 0.16 * angle, settle), focus),
      follow,
    );
    aim.y = mix(
      aim.y,
      mix(1.01 - 0.19 * run, mix(ball.y - 0.08, 1.42 + 0.24 * angle, settle), focus),
      follow,
    );
    aim.z = mix(aim.z, mix(-2.3 + 1.35 * run, mix(ball.z - 1.45, -19.63, settle), focus), follow);
    lens = mix(lens, 34 + phone * 31 + 1.3 * run + 10 * lift - 10 * pull, follow);
    offsetX *= 1 - follow;
    offsetY *= 1 - follow;
  }
  return { lens, offsetX, offsetY, close: p < 4.9 };
}
