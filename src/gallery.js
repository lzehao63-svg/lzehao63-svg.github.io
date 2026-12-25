import { fade, mix, works, stride, finishAt, fraction } from './sequence.js?v=26';
import { updateProduct, wave } from './products.js?v=26';

// The panel travels as a single surface. Keep its live UI at viewport
// resolution so type and technical drawings are still sharp at 1:1.
export function progressFor(t, index) {
  const q = t - works - index * stride;
  return {
    q,
    zoom: index ? 1 : fade(q, 0.445, 1.23),
    progress: fraction(q, 1.01, stride - 0.55),
    inPoint: index ? fade(q, -0.38, 0.77) : fade(t, 8.69, 8.87),
    outPoint: fade(q, stride - 0.38, stride + 0.77),
  };
}
const box = (node, s) => node.querySelector(s).getBoundingClientRect();
function ring(svg, x, y, r) {
  const m = svg.getScreenCTM();
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * Math.hypot(m.a, m.b)];
}
// The next product is already live beneath the reveal. The canvas draws
// only the short seam connecting the two surfaces. Coordinates are screen
// pixels, so the geometry also follows tablet rotation and the address bar.
function sweep(ctx, target, w, h, u) {
  const dest = box(target, '[data-incoming]');
  const pivot = Math.max(0.24, Math.min(0.82, (dest.left + dest.width * 0.55) / w));
  const edge = h * (1 - u);
  const crest = Math.sin(u * Math.PI);
  const size = Math.min(w, h) * crest;
  const samples = [];
  for (let i = 0; i <= 96; i++) {
    const x = i / 96;
    const z = (x - pivot) * 6;
    const y =
      edge +
      size * (0.083 * Math.sin(4.1 * x + u * 3.6) - 0.026 * Math.exp(-z * z) * Math.sin(54 * x - u * 12));
    samples.push([x * w, y]);
  }
  target.style.clipPath =
    'polygon(0 100%,' +
    samples.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join(',') +
    ',100% 100%)';
  ctx.beginPath();
  samples.forEach(([x, y]) => ctx.lineTo(x, y));
  const light = ctx.createLinearGradient(0, 0, w, 0);
  light.addColorStop(0, '#c9b6ff');
  light.addColorStop(0.54, '#dcffff');
  light.addColorStop(1, '#65e2d2');
  ctx.strokeStyle = light;
  ctx.lineWidth = 2;
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#52d5ce';
  ctx.stroke();
  // Sweep the pulse over the edge at the cadence of the user's scroll.
  ctx.translate(0, edge - size * 0.022);
  ctx.scale(w / 1000, size / 175);
  ctx.translate(0, -50);
  ctx.globalAlpha = 0.7 * crest;
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = '#bafef9';
  ctx.stroke(new Path2D(wave(u)));
}

function aperture(ctx, current, target, w, h, u) {
  const [a, b, r] = ring(current.querySelector('.plantScene svg'), 381, 281, 190);
  const hole = box(target, '[data-incoming]');
  const x = mix(a, hole.left + hole.width / 2, u);
  const y = mix(b, hole.top + hole.height / 2, u);
  const toCorner = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 1;
  const core = mix(r, hole.width * 0.5, u);
  const opening = mix(r * 0.55 * fade(u, 0, 0.28), toCorner, fade(u, 0.1, 1));
  target.style.clipPath = `circle(${opening}px at ${x}px ${y}px)`;
  ctx.translate(x, y);
  ctx.rotate(((u - 1) * Math.PI) / 3);
  ctx.strokeStyle = '#66d8e4';
  ctx.shadowColor = '#246b98';
  ctx.shadowBlur = 6;
  const hoop = (rad, line = 1, X = 0, Y = 0) => {
    ctx.beginPath();
    ctx.arc(X, Y, Math.max(0, rad), 0, Math.PI * 2);
    ctx.lineWidth = line;
    ctx.stroke();
  };
  hoop(opening, 2);
  const fadeOut = 1 - fade(u, 0.62, 0.95);
  ctx.globalAlpha = fadeOut;
  ctx.strokeStyle = u > 0.3 ? '#2484bb' : '#9ff5e4';
  hoop(core, 1.55);
  hoop(core * mix(0.52, 0.25, u), 1.5);
  ctx.setLineDash([7, 5]);
  hoop(core * 0.75);
  ctx.setLineDash([]);
  for (let k = 0; k < 6; k++) {
    const angle = (k * Math.PI) / 3;
    hoop(core * 0.074, 1.5, core * 0.75 * Math.cos(angle), core * 0.75 * Math.sin(angle));
  }
}

function leaf(ctx, target, w, h, u) {
  const paper = box(target, '[data-incoming]');
  const bend = Math.min(w, h) * Math.sin(Math.PI * u);
  const left = w * (1 - u);
  // Reveal paper along the vertical edge of a turning sheet.
  const sweep = (x) => left + bend * (0.27 * (x - 0.45) - 0.086 * Math.sin(x * Math.PI));
  const points = Array.from({ length: 33 }, (_, i) => [sweep(i / 32), (i * h) / 32]);
  target.style.clipPath =
    'polygon(100% 0,' +
    points.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join(',') +
    ',100% 100%)';
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.strokeStyle = '#fef1d3';
  ctx.shadowColor = '#030e21aa';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = -7;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  const f = fade(u, 0.14, 0.84);
  for (let k = 0; k < 7; k++) {
    const slot = (k + 1) / 8;
    const y = mix(h * (0.18 + 0.65 * slot), paper.top + paper.height * slot, f);
    const x = sweep(y / h);
    const length = bend * (0.12 + 0.04 * Math.cos(k * 3 + f));
    const g = ctx.createLinearGradient(x - length, y, x + length, y);
    g.addColorStop(0, '#9cd5ff00');
    g.addColorStop(0.47, '#cae5ff');
    g.addColorStop(0.53, '#b99770');
    g.addColorStop(1, '#bea27700');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x - length, y);
    ctx.bezierCurveTo(x, y - bend * 0.04, x, y, x + length, y);
    ctx.stroke();
  }
}

function bridge(canvas, a, b, i, u) {
  const w = innerWidth,
    h = innerHeight,
    d = Math.min(1.75, devicePixelRatio);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  canvas.style.opacity = fade(u, 0, 0.14) * (1 - fade(u, 0.8, 1));
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (i === 0) sweep(ctx, b, w, h, u);
  if (i === 1) aperture(ctx, a, b, w, h, u);
  if (i === 2) leaf(ctx, b, w, h, u);
  ctx.restore();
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
        : (i === 0 ? inPoint : Number(inPoint > 0)) *
          (i === 3 ? 1 - fade(leave, 0.22, 0.96) : Number(leave < 1));
      const visible = show(el, alpha);
      if (!visible && (minimal || q < -0.38 || q > stride + 0.78)) continue;
      // The frame stays edge-to-edge. Pan only the product within it so
      // the header and footer retain a single shared baseline.
      const inEdge = minimal || !i ? 1 : fade(q, -0.38, 1.05);
      const outEdge = minimal || i === 3 ? 0 : outPoint;
      const travel = 1 - inEdge + outEdge;
      el.querySelector('.desk > .evidence').style.transform = travel
        ? `scale(${1 + 0.037 * travel}) translateY(${(1 - inEdge - outEdge) * 1.25}%)`
        : 'none';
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
          el.style.clipPath = `inset(${26 * crop}% ${4.95 * crop}% ${44 * crop}% round 18px)`;
        }
        ry = -20 * (1 - launch);
        rz = -10 * (1 - settle);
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
      updateProduct(el, progress, lang, minimal);
    }
    if (show(paper, opening ? fade(transition, 0, 0.22) : 0)) {
      const from = box(projects[3], '.proseHero');
      paper.style.backgroundPosition = `${mix(56, portrait ? 83.4 : 56, transition)}% ${mix(29, portrait ? 35 : 20, transition)}%`;
      paper.style.inset = `${from.top * (1 - transition)}px ${(w - from.right) * (1 - transition)}px ${(h - from.bottom) * (1 - transition)}px ${from.left * (1 - transition)}px`;
      paper.style.borderRadius = `${12 * (1 - transition)}px`;
    }
    if (handoff >= 0 && weight > 0 && weight < 1 && !minimal) {
      inside = 1;
      link.style.visibility = 'visible';
      bridge(link, projects[handoff], projects[handoff + 1], handoff, weight);
    } else link.style.visibility = 'hidden';
    const clean = fade(t, finishAt - 0.37, finishAt - 0.1) * (1 - fade(t, finishAt + 0.42, finishAt + 0.77));
    return 1 - Math.max(inside, clean);
  };
}
