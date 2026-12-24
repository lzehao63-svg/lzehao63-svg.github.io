// The plan and the cutaway share the same part in millimetres. Projecting the
// actual circular arcs keeps the bore aligned with its section on reverse scroll.
const TAU = 2 * Math.PI,
  ring = 80,
  pitch = 60,
  hub = 42,
  drill = 6,
  flange = 16,
  thickness = 36;
const ice = '#a4dcff',
  blue = '#60c3ff',
  gold = '#ffc077',
  white = '#eaf7ff';
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const smooth = (t, a, b) => {
  const v = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
const fmt = (x) => Math.round(x * 1e6) / 1e6;
const pt = (r, a) => [fmt(r * Math.sin(a)), fmt(r * Math.cos(a))];
const holeAngle = (i) => (TAU * (i + 0.5)) / 6;
const circle = (r, fill = 'none', stroke = 'none', width = 1, attr = '') =>
  `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${attr}/>`;
const line = (d, c = ice, width = 1, attr = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" ${attr}/>`;
const note = (x, y, s, color = ice, size = 18, anchor = 'middle', attr = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="500" fill="${color}" text-anchor="${anchor}" ${attr}>${s}</text>`;
const grad = (id, stops, angle = '') =>
  `<linearGradient id="${id}" ${angle}>${stops
    .split(' ')
    .map((v, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="#${v}"/>`)
    .join('')}</linearGradient>`;
let serial = 0;
function paint(id) {
  return `<defs>
  ${grad(id + 'wall', '1a334c 7492a9 c0d4e2 8eabca 365470 182c40 19334e 2c5275 517b9c 9bb6cc 7e9cb8 4e637d 25374d 9cb2c5 1e344d')}
  ${grad(id + 'top', '3e6687 748fa7 b7c9d7 dce7ee acc0d0 718dab 557495 83a3bf b6cce0 4c6e8d', 'x1=".12" x2=".88" y1="0" y2="1"')}
  ${grad(id + 'inside', '081220 334759 7095af 3d5b70 1f324a 091c32 203852 5b7991 0b2536')}
  ${grad(id + 'shade', '354859 283a53 07101d 1e2f48 657f9a 93acbf 2a4862')}
  ${grad(id + 'cut', 'f6d4a1 edbd80 fde6bb c99659', 'x1="0" y1="0" x2=".8" y2=".7"')}
  ${grad(id + 'lit', '7f97ac bcd3e2 eaf6ff 8daccc 7396b8 ecf6ff a7ccf2')}
  ${grad(id + 'beam', '75baff00 75baff20 75baff50', 'x1="0" x2="0" y1="0" y2="1"')}
  <radialGradient id="${id}shadow"><stop stop-color="#010716" stop-opacity=".84"/><stop offset=".76" stop-color="#010716" stop-opacity=".48"/><stop offset="1" stop-color="#010716" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}root"><stop offset=".42" stop-color="#0c1422" stop-opacity=".74"/><stop offset=".84" stop-color="#0c1422" stop-opacity=".16"/><stop offset="1" stop-color="#0c1422" stop-opacity="0"/></radialGradient>
  <pattern id="${id}hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V6" stroke="#603d27" stroke-width="1.5"/></pattern>
  <clipPath id="${id}lens">${circle(160, 'white')}</clipPath>
  <clipPath id="${id}base"><path data-k="base-clip"/></clipPath>
  <clipPath id="${id}boss"><path data-k="boss-clip"/></clipPath>
  <marker id="${id}tip" viewBox="0 -4 13 8" refX="0" refY="0" markerWidth="10" markerHeight="6" orient="auto"><path d="M0 0L13 -3V3Z" fill="${ice}"/></marker>
  <marker id="${id}orange" viewBox="0 -4 13 8" refX="0" refY="0" markerWidth="9" markerHeight="6" orient="auto"><path d="M0 0L13 -3V3Z" fill="${gold}"/></marker>
 </defs>`;
}
function plan(id) {
  const tip = `marker-start="url(#${id}tip)"`;
  return `<g>
 ${line('M-200 0H200M0 -187V178', ice, 1, 'stroke-dasharray="20 4 3 4" opacity=".72"')}
 ${circle(2 * ring, '#268fdd10', white, 2.2)}
 ${circle(2 * ring - 4, 'none', blue, 1)}
 ${circle(2 * hub, '#42c4ff11', white, 1.8)}
 ${circle(2 * hub - 4, 'none', blue, 1)}
 ${circle(2 * pitch, 'none', blue, 1.2, 'stroke-dasharray="16 4 3 4"')}
 ${many(
   6,
   (i) => `<g transform="translate(${pt(pitch * 2, holeAngle(i))})">
    ${circle(drill * 2, '#0a1b3244', white, 1.7)}
    ${line('M-20 0H20M0 -20V20', ice, 1)}
    <g data-k="fix${i}" opacity="0">${circle(16, '#32bcf222', blue, 1.25)}
      ${circle(2.5, white)}</g></g>`,
 )}
 <g clip-path="url(#${id}lens)" data-k="scan" opacity="0"><rect x="-162" y="-105" width="324" height="105" fill="url(#${id}beam)"/>
 ${line('M-162 0H162', white, 2)}</g>
 ${circle(40, '#ffbd771a', gold, 2.6, 'data-k="diam"')}
 <g data-k="measures" opacity=".62">
  ${line('M-160 23V204 M160 23V204', ice, 1.15)}
  ${line('M-160 189H-38', ice, 1.4, tip)}${line('M160 189H38', ice, 1.4, tip)}
  ${note(0, 196, 'Ø160', white, 21)}
  ${line('M66 -114.32L103 -167H221', ice, 1.4, tip)}
  ${note(214, -177, '6×Ø12', white, 21, 'end')}
  ${line('M-94.56 73.86L-156 125H-237', ice, 1.4, tip)}
  ${note(-237, 115, 'PCD 120', white, 18, 'start')}
  ${many(4, (i) => `<g transform="rotate(${i * 90})">${circle(3, blue, '#112e49', 1, 'cx="160"')}</g>`)}
 </g>
 <path data-k="leader" d="M-28 -28L-167 -167H-226" fill="none" stroke="${gold}" stroke-width="1.7" marker-start="url(#${id}orange)"/>
 ${note(-228, -177, 'Ø40 H7', gold, 22, 'start', 'data-k="plan-value" font-family="inherit"')}
 <g data-k="change" opacity="0">
 ${circle(40, 'none', gold, 1.3, 'stroke-dasharray="4 4"')}
 ${line('M-42 0H42', gold, 1.6, 'data-k="measure"')}
 </g>
 <g data-k="ok" opacity="0" transform="translate(-107 -185)">
  ${circle(10, '#73ffce16', '#79f5bb', 1.5)}
  ${line('M-5 -1L-1 4L6 -4', '#91fbc6', 2)}
 </g></g>`;
}

function model(id) {
  const ink = (name) => `url(#${id}${name})`;
  const wall = (name, fill = 'wall') =>
    `<path data-k="${name}" fill="${ink(fill)}" stroke="#b9d8f4" stroke-width=".36"/>`;
  const lathe = (r, inner, clip) => `<g clip-path="url(#${id}${clip})">
  ${circle(r, ink('top'))}
  ${many(50, (i) => circle(inner + ((r - inner) * i) / 50, 'none', i % 2 ? '#ffffff30' : '#17263830', 0.21))}
  ${many(56, (i) => {
    const a = (i * TAU) / 56,
      shine = Math.abs(Math.cos(a - 0.88)) ** 20;
    return `<path d="M0 0L${pt(r, a)} A${r} ${r} 0 0 0 ${pt(r, a + TAU / 56)}Z" fill="#fff" opacity="${shine * 0.32}"/>`;
  })}
  ${circle(r - 0.83, 'none', ink('lit'), 1.45)}
  ${circle(r - 1.6, 'none', '#2f485e', 0.32)}
  ${clip === 'base' ? circle(hub + 17, ink('root'), 'none', 0, 'cx="4" cy="3"') : ''}
  </g>`;
  const holes = many(
    6,
    (i) => `<g data-k="drill${i}">
 ${circle(drill + 0.72, ink('lit'), '#52697f', 0.32)}
 ${circle(drill, ink('shade'), '#112337', 0.48)}
 ${line('M-5.4 -1.6 A5.55 5.55 0 0 1 5.4 -1.6', '#c9def4', 0.33)}
 </g>`,
  );
  return `<g>
 <ellipse cx="0" cy="22" rx="97" ry="49" fill="${ink('shadow')}"/>
 <g data-k="ghost" fill="none" stroke="${blue}" stroke-width=".56" opacity=".42">
 <g data-k="ghost-base" transform="translate(0 -13) scale(1 .57)">
 ${circle(ring, 'none', blue, 0.8)}
 ${circle(pitch, 'none', ice, 0.5, 'stroke-dasharray="6 3"')}
 ${circle(hub, 'none', ice, 0.6)}
 ${many(6, (i) => `<g transform="translate(${pt(pitch, holeAngle(i))})">${circle(drill, 'none', ice, 0.75)}</g>`)}
 </g>
 <ellipse data-k="ghost-foot" rx="80" ry="45.6"/><path data-k="ghost-wall" d="M-80 0V-13M80 0V-13M-42 -13V-34M42 -13V-34"/>
 <g data-k="ghost-hub" transform="translate(0 -34) scale(1 .57)"><circle r="42"/><circle r="20"/></g>
 ${line('M-97 -13H97 M0 -79V58', ice, 0.38, 'stroke-dasharray="9 3 2 3"')}</g>
 <g data-k="solid">
  ${wall('base-wall')}
  <g data-k="base">
   ${lathe(ring, 20, 'base')}
   <path data-k="base-edge" stroke="#dcefff" fill="none" stroke-width=".36"/>
   ${holes}
  </g>
  ${wall('inner', 'inside')}
  ${line('', gold, 0.52, 'data-k="inner-rim"')}
  ${wall('boss-wall')}
  <g data-k="boss">
   ${lathe(hub, 20, 'boss')}
   <path data-k="boss-edge" stroke="#e7f2ff" fill="none" stroke-width=".4"/>
   ${line('', gold, 1.15, 'data-k="rim"')}
   ${line('', '#ffcd8e', 0.44, 'data-k="datum" stroke-dasharray="7 1 2 1"')}
  </g>
  <g data-k="section">
    ${wall('plane', 'cut')}
    <path data-k="hatch" stroke="#ffe1a3" stroke-width=".55" fill="${ink('hatch')}"/>
  </g>
 </g></g>`;
}
function axis() {
  return `<g stroke-linecap="round" transform="translate(177 149)">
 ${line('M0 0L28 12', '#ffa37b', 1.55)}
 ${line('M0 0L-28 12', '#7ff0bf', 1.55)}
 ${line('M0 0V-30', ice, 1.55)}
 ${circle(3, white)}
 ${note(36, 19, 'X', '#ffa37b', 13)}
 ${note(-36, 19, 'Y', '#7ff0bf', 13)}
 ${note(0, -35, 'Z', ice, 13)}
 </g>`;
}

export function drawing(en = false, portrait = false) {
  const id = 'flange-' + ++serial + '-';
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${en ? 'Flange with six mounting holes, plan and section' : '六孔法兰俯视与轴测剖面'}" viewBox="0 0 ${portrait ? '530 900' : '1060 510'}" font-family="Plex, ui-monospace, monospace" stroke-linejoin="round">
 ${paint(id)}
 <g transform="translate(265 ${portrait ? 217 : 246})">${plan(id)}</g>
 <g data-k="link" opacity="0" transform="${portrait ? 'translate(265 488) rotate(90)' : 'translate(511 246)'}">
 ${line('M-64 0H69', gold, 1.6, 'stroke-dasharray="5 6" data-k="dash"')}
 ${circle(4, gold, '#ffc16f77', 9, 'data-k="pulse"')}
 </g>
 <g transform="translate(${portrait ? '265 710' : '793 292'})">
 <g transform="scale(2.51)">${model(id)}</g>
 ${axis()}
 <g data-k="callout" opacity="0">
 ${line('', gold, 1.7, 'data-k="point"')}
 ${circle(3, gold, '#ffc16f44', 7, 'data-k="node"')}
 ${note(209, -169, 'Ø40 H7', gold, 22, 'end', 'data-k="iso-value"')}
 </g></g></svg>`;
}
const cache = new WeakMap();
export function updateDrawing(el, t) {
  let nodes = cache.get(el);
  if (!nodes) {
    nodes = Object.fromEntries([...el.querySelectorAll('[data-k]')].map((n) => [n.dataset.k, n]));
    cache.set(el, nodes);
  }
  const attr = (name, k, v) => {
    if (nodes[name].getAttribute(k) !== String(v)) nodes[name].setAttribute(k, v);
  };
  const path = (name, d) => attr(name, 'd', d),
    opacity = (name, v) => attr(name, 'opacity', v);
  const change = smooth(t, 0.42, 0.72),
    r = 20 + 8 * change;
  const value = 'Ø' + Math.round(2 * r) + ' H7';
  if (nodes['plan-value'].textContent !== value)
    nodes['iso-value'].textContent = nodes['plan-value'].textContent = value;
  attr('diam', 'r', 2 * r);
  path('measure', `M${-2 * r} 0H${2 * r}`);
  path('leader', `M${pt(2 * r, (-TAU * 3) / 8)}L-167 -167H-226`);
  for (let i = 0; i < 6; i++)
    opacity('fix' + i, smooth(t, 0.02 + 0.025 * i, 0.088 + 0.025 * i) * (1 - 0.77 * smooth(t, 0.23, 0.34)));
  const scan = smooth(t, 0.005, 0.235),
    wire = smooth(t, 0.15, 0.42);
  opacity('scan', Math.sin(scan * Math.PI));
  attr('scan', 'transform', `translate(0 ${430 * scan - 160})`);
  opacity('measures', 0.62 + 0.38 * smooth(t, 0.05, 0.23));
  opacity('ok', smooth(t, 0.82, 0.96));
  opacity('change', smooth(t, 0.39, 0.49) * (1 - smooth(t, 0.72, 0.84)));
  opacity('link', Math.sin(wire * Math.PI));
  attr('dash', 'stroke-dashoffset', -wire * 38);
  attr('pulse', 'cx', wire * 133 - 64);

  const solid = smooth(t, 0.25, 0.42),
    open = smooth(t, 0.72, 0.94);
  opacity('ghost', 0.41 * (1 - smooth(t, 0.26, 0.45)));
  opacity('solid', solid);
  const k = 0.57 + 0.17 * smooth(t, 0.25, 0.47) - 0.22 * open,
    elevation = Math.sqrt(1 - k * k);
  const start = -0.72 * smooth(t, 0.1, 0.29) * (1 - smooth(t, 0.33, 0.66)) + 0.048 * open;
  const half = open * 0.36,
    a = start + half,
    b = start - half;
  const z = (h) => -elevation * h;
  const p = (r, theta, h) => {
    const [x, y] = pt(r, theta);
    return [x, fmt(k * y + z(h))];
  };
  const arc = (r, sweep = 0) => `A${r} ${fmt(r * k)} 0 0 ${sweep}`;
  function extrusion(r, lo, hi) {
    // Draw only the camera-facing half of each cylindrical wall.
    return (
      open > 0
        ? [
            [-TAU / 4, b],
            [a, TAU / 4],
          ]
        : [[-TAU / 4, TAU / 4]]
    )
      .map(([u, v]) => `M${p(r, u, hi)}${arc(r)}${p(r, v, hi)}L${p(r, v, lo)}${arc(r, 1)}${p(r, u, lo)}Z`)
      .join('');
  }
  const height = flange + (thickness - flange) * smooth(t, 0.195, 0.388);
  {
    const base = z(flange),
      boss = z(height);
    attr(
      'ghost-base',
      'transform',
      'translate(0 ' + base + ') scale(1 ' + k + ') rotate(' + (-start * 360) / TAU + ')',
    );
    attr('ghost-foot', 'ry', ring * k);
    attr('ghost-hub', 'transform', 'translate(0 ' + boss + ') scale(1 ' + k + ')');
    path(
      'ghost-wall',
      'M-80 0V' + base + 'M80 0V' + base + 'M-42 ' + base + 'V' + boss + 'M42 ' + base + 'V' + boss,
    );
  }
  path('base-wall', extrusion(ring, 0, flange));
  path('boss-wall', extrusion(hub, flange, height));
  path('inner', `M${r} ${z(height)}${arc(r)}${-r} ${z(height)}V0${arc(r, 1)}${r} 0Z`);
  path('inner-rim', `M${-r} 0${arc(r, 1)}${r} 0`);
  // Split the ring at the far side. A single full SVG arc collapses at zero cut angle.
  function edge(R, reverse) {
    const sweep = reverse ? 1 : 0;
    const A = 'A' + R + ' ' + R + ' 0 0 ' + sweep + ' ';
    return pt(R, reverse ? b : a) + A + pt(R, start + Math.PI) + A + pt(R, reverse ? a : b);
  }
  function cap(name, outer, h) {
    const d = 'M' + edge(outer, false) + (open > 0 ? 'L' : 'M') + edge(r, true) + 'Z';
    path(name + '-clip', d);
    path(name + '-edge', d);
    attr(name, 'transform', `translate(0 ${z(h)}) scale(1 ${k})`);
  }
  cap('base', ring, flange);
  cap('boss', hub, height);
  for (let i = 0; i < 6; i++) attr('drill' + i, 'transform', `translate(${pt(pitch, holeAngle(i) + start)})`);
  path('rim', 'M' + edge(r, false));
  path('datum', `M${-r} 0H${r}M0 -44V40`);
  const section = [a, b]
    .map(
      (theta) =>
        `M${p(r, theta, 0)}L${p(ring, theta, 0)}L${p(ring, theta, flange)}L${p(hub, theta, flange)}L${p(hub, theta, height)}L${p(r, theta, height)}Z`,
    )
    .join('');
  path('plane', section);
  path('hatch', section);
  opacity('section', smooth(t, 0.72, 0.82));
  const [px, py] = p(r, 2.34, height),
    joint = [2.51 * px, 2.51 * py];
  opacity('callout', smooth(t, 0.365, 0.46));
  path('point', `M${joint}L114 -159H215`);
  attr('node', 'transform', `translate(${joint})`);
}
