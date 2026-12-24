import { clip, smooth, fade } from './sequence.js?v=19';
function surface(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h;
  return () => {
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth;
      h = innerHeight;
      const d = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = w * d;
      canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    ctx.clearRect(0, 0, w, h);
    return { w, h, ctx };
  };
}
export function rain(el) {
  const init = surface(el);
  const drops = Array.from({ length: 116 }, () => [Math.random(), Math.random(), 0.55 + Math.random()]);
  return (time) => {
    const { w, h, ctx } = init();
    ctx.strokeStyle = '#ffefcb';
    for (const [x, y, k] of drops) {
      const v = (y + time * k * 0.00051) % 1;
      ctx.globalAlpha = k * 0.17 * Math.sin(v * Math.PI);
      const a = ((x + 0.2 - 0.085 * v) % 1) * w,
        b = v * h;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(a + 1.5 * k, b - 14 * k);
      ctx.stroke();
    }
  };
}
// All fragment properties are seeded so the net strike plays in either direction.
export function explosion(canvas) {
  const init = surface(canvas);
  const random = (i) => (((Math.sin(i * 317.32) * 83432.3) % 1) + 1) % 1;
  const parts = Array.from({ length: 205 }, (_, i) => [
    i * 2.39996,
    random(i + 1),
    random(i * 2 + 17),
    random(i * 5 + 32),
  ]);
  return (t, x, y) => {
    const { ctx, w, h } = init();
    const R = Math.hypot(w, h) * 0.88;
    ctx.save();
    ctx.translate(w * x, h * y);
    const spike = Math.sin(Math.PI * clip(t / 0.43)) ** 2;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * (0.18 + 0.7 * t));
    glow.addColorStop(0, '#fffce5');
    glow.addColorStop(0.16, '#ffd283d9');
    glow.addColorStop(0.48, '#d3843c52');
    glow.addColorStop(1, '#f0ae3800');
    ctx.globalAlpha = spike * 0.95;
    ctx.fillStyle = glow;
    ctx.fillRect(-w, -h, 2 * w, 2 * h);
    ctx.globalAlpha = spike * 0.83;
    ctx.fillStyle = '#fffbd9';
    ctx.fillRect(-w * 0.46, -1.3, w * 0.92, 2.6);
    for (const [theta, k, length, phase] of parts) {
      const a = clip((t - 0.105 * phase) * 1.18),
        u = 1 - (1 - a) ** 3;
      const r = R * (0.08 + 0.99 * k) * u;
      const scale = (0.3 + length) * Math.min(1, w / 720 + 0.35);
      ctx.globalAlpha = (1 - smooth(a)) * fade(a, 0, 0.036);
      ctx.fillStyle = phase > 0.76 ? '#fffbe8' : phase > 0.42 ? '#f7bf58' : '#dc9c50';
      ctx.save();
      ctx.translate(Math.cos(theta) * r, Math.sin(theta) * r + a * a * h * 0.18);
      ctx.rotate(theta + a * a * k * 8);
      const z = scale * (3.5 + R * 0.068 * length * (1 - u));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-z, -scale);
      ctx.lineTo(-0.21 * z, scale * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };
}
