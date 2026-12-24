import { fade, mix, works, stride, finishAt, fraction } from './sequence.js?v=24';
import { updateProduct, wave } from './products.js?v=24';

// The panel travels as a single surface. Keep its live UI at viewport
// resolution so type and technical drawings are still sharp at 1:1.
export function progressFor(t, index) {
  const q = t - works - index * stride;
  return {
    q,
    zoom: fade(q, 0.445, 1.23),
    progress: fraction(q, 1.01, stride - 0.55),
    inPoint: index ? fade(q, -0.38, 0.32) : fade(t, 8.69, 8.87),
    outPoint: fade(q, stride - 0.38, stride + 0.32),
  };
}
const box = (node, s) => node.querySelector(s).getBoundingClientRect();
function ring(svg, x, y, r) {
  const m = svg.getScreenCTM();
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * Math.hypot(m.a, m.b)];
}
const color = (u, s, e) => 'rgb(' + s.map((v, i) => Math.round(mix(v, e[i], u))).join(',') + ')';
function bridge(canvas, a, b, i, u) {
  const w = innerWidth,
    h = innerHeight;
  const d = Math.min(1.75, devicePixelRatio);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  canvas.style.opacity = fade(u, 0, 0.24) * (1 - fade(u, 0.72, 1));
  const c = canvas.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, w, h);
  const flare = Math.sin(Math.PI * u);
  const small = w < h;
  if (i === 0) {
    // Carry the portfolio progress line into the sensor trace.
    const src = box(a, '.demoProgress'),
      dst = box(b, '.soundGraph');
    const x = mix(src.left, dst.left, u),
      y = mix(src.top + src.height * 0.5, dst.top + dst.height * 0.5, u) - flare * h * (small ? 0.15 : 0.214);
    const span = mix(src.width, dst.width, u) + w * 0.17 * flare;
    const amp = mix(src.height, dst.height, u) + Math.min(w, h) * 0.33 * flare;
    const col = color(u, [190, 171, 255], [97, 232, 218]);
    c.translate(x - 0.085 * w * flare, y - amp * 0.5);
    c.scale(span / 1000, amp / 100);
    c.lineWidth = 1.38;
    c.shadowBlur = 14 * flare;
    c.shadowColor = c.strokeStyle = col;
    c.stroke(new Path2D(wave(u)));
  } else if (i === 1) {
    // Match the pitch circles in the two coordinate systems.
    const src = ring(a.querySelector('.plantScene svg'), 381, 281, 192);
    const dst = ring(b.querySelector('.blueCanvas svg'), 265, w / h < 0.95 ? 217 : 246, 160);
    const [x, y, r] = src.map((v, j) => mix(v, dst[j], u));
    const col = color(u, [113, 223, 201], [152, 201, 255]);
    c.translate(x, y);
    const radius = r * (1 + flare * 0.59);
    c.scale(radius / 160, radius / 160);
    c.rotate((u - 1) * 1.0472);
    c.strokeStyle = col;
    c.shadowBlur = 12 * flare;
    c.shadowColor = col;
    const hoop = (s, width = 1.2, X = 0, Y = 0) => {
      c.beginPath();
      c.arc(X, Y, s, 0, 2 * Math.PI);
      c.lineWidth = width;
      c.stroke();
    };
    hoop(160, 2);
    hoop(mix(100, 40, u), 2.4);
    c.setLineDash([10, 6]);
    hoop(120);
    c.setLineDash([]);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      hoop(12, 2, 120 * Math.sin(a), 120 * Math.cos(a));
    }
    for (let k = 0; k < 72; k++) {
      c.rotate(Math.PI / 36);
      c.beginPath();
      c.moveTo(176, 0);
      c.lineTo(k % 6 ? 181 : 190, 0);
      c.stroke();
    }
  } else {
    // The ruled blueprint lines flatten into the baselines of the manuscript.
    const src = box(a, '.blueCanvas'),
      dst = box(b, '.prose');
    c.lineWidth = 1.5;
    for (let k = 0; k < 7; k++) {
      const time = fade(u, 0.023 * k, 0.85 + 0.023 * k);
      c.globalAlpha = 0.65 + 0.3 * Math.cos(k * 0.45);
      c.strokeStyle =
        time < 0.55
          ? color(time / 0.55, [134, 202, 255], [254, 225, 171])
          : color((time - 0.55) / 0.45, [254, 225, 171], [130, 89, 34]);
      const l = mix(src.left, dst.left, time),
        r = mix(src.right, dst.right - (k % 3 === 2 ? dst.width * 0.31 : 0), time);
      const y =
        mix(src.top + src.height * (0.2 + k * 0.095), dst.top + ((k + 0.7) * dst.height) / 7, time) -
        h * 0.09 * Math.sin(Math.PI * time);
      const arc = Math.sin(time * Math.PI) * (small ? 55 : 92);
      c.lineWidth = small ? 1.4 : 2.1;
      c.shadowColor = c.strokeStyle;
      c.shadowBlur = 9 * flare;
      c.beginPath();
      c.moveTo(l, y);
      c.bezierCurveTo(l + (r - l) * 0.35, y - arc, l + (r - l) * 0.59, y + arc, r, y);
      c.stroke();
      c.lineWidth = 1.2;
      const tx = mix(l, r, time),
        ty = y + 3 * arc * (1 - time) * time * (2 * time - 1);
      c.beginPath();
      c.arc(tx, ty, 3.5 * flare, 0, Math.PI * 2);
      c.fillStyle = c.strokeStyle;
      c.fill();
    }
  }
}
export function gallery(projects, lang, show) {
  const link = document.getElementById('bridge'),
    finish = document.getElementById('finish');
  const night = document.getElementById('night'),
    paper = document.getElementById('lastFrame');
  const caption = finish.firstElementChild;
  const inks = ['#8063dc', '#19a19d', '#348be9', '#d59c69'];
  return (t, minimal, splash) => {
    let handoff = -1,
      weight = 0,
      inside = 0;
    const w = innerWidth,
      h = innerHeight,
      portrait = w <= h;
    const transition = fade(t, finishAt - 0.38, finishAt + 0.46);
    const finishAlpha = minimal ? Number(t >= finishAt) : fade(transition, 0.84, 1);
    show(finish, finishAlpha);
    const photo = projects[3].querySelector('.proseHero');
    const opening = !minimal && transition > 0 && transition < 1;
    photo.style.opacity = opening ? 1 - fade(transition, 0, 0.23) : 1;
    caption.style.opacity = minimal ? 1 : fade(t, finishAt + 0.3, finishAt + 0.68);
    caption.style.transform = minimal
      ? 'none'
      : `translateY(${(1 - fade(t, finishAt + 0.27, finishAt + 0.72)) * 42}px)`;
    for (let i = 0; i < projects.length; i++) {
      const el = projects[i];
      const { q, progress, zoom, inPoint, outPoint } = progressFor(t, i);
      const leave = i === 3 ? transition : outPoint;
      const alpha = minimal
        ? Number(q >= 0 && q < stride)
        : (i === 0 ? inPoint : fade(inPoint, 0.456, 0.92)) * (1 - fade(leave, 0.07, i === 3 ? 0.85 : 0.49));
      const visible = show(el, alpha);
      if (!visible && (minimal || q < -0.38 || q > stride + 0.33)) continue;
      const floating = !minimal && t < 9.64 && i === 0;

      if (i === 0 || q >= -0.38)
        night.style.setProperty(
          '--halo',
          i && inPoint < 1 ? `color-mix(in srgb,${inks[i - 1]},${inks[i]} ${inPoint * 100}%)` : inks[i],
        );
      let z = minimal ? 1 : mix(portrait ? 0.762 : 0.747, 1, zoom);
      let dx = 0,
        dy = 0,
        ry = 0,
        rz = 0;
      el.style.clipPath = 'none';
      if (floating) {
        const launch = 1 - (1 - fraction(t, 8.69, 9.256)) ** 2.08;
        const settle = fade(t, 9.25, 9.62);
        dx = (mix(splash[0], portrait ? 0.61 : 0.654, launch) - 0.5) * w * (1 - settle);
        dy = (mix(splash[1], portrait ? 0.565 : 0.67, launch) - 0.5) * h * (1 - settle);
        z = mix(0.018 + launch * (portrait ? 0.48 : 0.345), z, settle);
        if (portrait) {
          const crop = 1 - settle;
          dy += h * z * 0.254 * crop;
          el.style.clipPath = `inset(${9.6 * crop}% ${4.95 * crop}% ${60.4 * crop}% round 18px)`;
        }
        ry = -20 * (1 - launch);
        rz = -10 * (1 - settle);
      } else if (!minimal && !(i === 3 && leave > 0)) {
        const coming = i ? 1 - inPoint : 0;
        z *= 1 - 0.145 * coming + 0.095 * leave;
        dy = h * (0.048 * coming - 0.036 * leave);
        ry = (i % 2 ? 1 : -1) * coming * 7;
      }
      if (leave > 0 && i < 3 && !minimal) {
        handoff = i;
        weight = leave;
      }
      if (i > 0 && inPoint < 1 && !minimal) {
        handoff = i - 1;
        weight = inPoint;
      }
      inside = Math.max(inside, minimal ? 1 : fade(zoom, 0, 0.52) * (1 - fade(leave, 0.6, 0.985)));
      el.style.transform =
        z === 1 && !dx && !dy && !ry && !rz
          ? 'none'
          : `translate3d(${dx}px,${dy}px,0) perspective(1800px) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${z})`;
      el.style.borderRadius = `${(portrait ? 21 : 25) * (1 - (minimal ? 1 : zoom))}px`;
      if (!minimal && (leave > 0 || (i > 0 && inPoint < 1))) {
        const dim = Math.max(leave, i > 0 ? 1 - inPoint : 0);
        el.style.filter = dim > 0.08 ? `blur(${Math.min(4, dim * 8)}px)` : 'none';
      } else el.style.filter = 'none';
      updateProduct(el, progress, lang, minimal);
    }
    if (show(paper, opening ? fade(transition, 0, 0.22) : 0)) {
      const from = box(projects[3], '.proseHero');
      paper.style.backgroundPosition = `${mix(56, portrait ? 83.4 : 56, transition)}% ${mix(29, portrait ? 35 : 20, transition)}%`;
      paper.style.inset = `${from.top * (1 - transition)}px ${(w - from.right) * (1 - transition)}px ${(h - from.bottom) * (1 - transition)}px ${from.left * (1 - transition)}px`;
      paper.style.borderRadius = `${12 * (1 - transition)}px`;
    }
    if (handoff >= 0 && weight > 0.02 && weight < 0.98 && !minimal) {
      inside = Math.max(inside, 1 - fade(weight, 0.58, 0.94));
      link.style.visibility = 'visible';
      bridge(link, projects[handoff], projects[handoff + 1], handoff, weight);
    } else link.style.visibility = 'hidden';
    const clean = fade(t, finishAt - 0.37, finishAt - 0.1) * (1 - fade(t, finishAt + 0.42, finishAt + 0.77));
    return 1 - Math.max(inside, clean);
  };
}
