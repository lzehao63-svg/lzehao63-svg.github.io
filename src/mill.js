// Orthographic workshop view. The long axis of each shaft runs along X.
// The moving teeth, shell ribs and rolling elements are sampled from the same scroll position.
const tau = 2 * Math.PI;
const flat = 0.422;
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const round = (x) => Math.round(x * 100) / 100;
const c = (x, y, r, fill, attr = '') =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${fill}" ${attr}/>`;
const path = (d, fill = 'none', stroke = 'none', w = 1, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
const edge = (d, s = '#acd2de', w = 1, extra = '') => path(d, 'none', s, w, extra);
const el = (x, y, r, f, s = '#7a9ba8', w = 0.8) =>
  `<ellipse cx="${x}" cy="${y}" rx="${round(r * flat)}" ry="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const label = (x, y, txt, a = 'start', size = 22, color = '#cfe9ed') =>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${size}" font-weight="550" fill="${color}">${txt}</text>`;
const ring = (r, s, w) => c(0, 0, r, 'none', `stroke="${s}" stroke-width="${w}"`);
const clamp = (x) => Math.max(0, Math.min(x, 1));
function ease(x, from, to) {
  const f = clamp((x - from) / (to - from));
  return f * f * (3 - 2 * f);
}
const point = (r, angle) => [round(r * Math.cos(angle)), round(r * Math.sin(angle))];
const block = (x, y, w, h, s, top = '#597a87', front = '#1a3943', side = '#36545d') => {
  const z = s * 0.6;
  return (
    path(`M${x} ${y}l${s} -${z}h${w}l-${s} ${z}Z`, top, '#c3effb77', 0.8) +
    path(`M${x} ${y}v${h}h${w}v-${h}Z`, front, '#9cc4cb66', 0.75) +
    path(`M${x + w} ${y}v${h}l${s} -${z}v-${h}Z`, side, '#9cc4cb77', 0.75)
  );
};
let serial = 0;
export function mill(en = false) {
  const id = 'mill-' + ++serial + '-';
  const T = (zh, latin) => (en ? latin : zh);
  const color = (key) => `url(#${id}${key})`;
  const grad = (name, colors, angle = 0) =>
    `<linearGradient id="${id}${name}" x1="0" y1="0" x2="0" y2="1" gradientTransform="rotate(${angle} .5 .5)">${colors
      .split(' ')
      .map((color, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="#${color}"/>`)
      .join('')}</linearGradient>`;
  const radial = (name, colors, x = '.5', y = '.5') =>
    `<radialGradient id="${id}${name}" cx="${x}" cy="${y}" r="${name === 'ball' ? 0.72 : 0.5}">${colors
      .split(' ')
      .map((color, i, all) => `<stop offset="${i / (all.length - 1)}" stop-color="#${color}"/>`)
      .join('')}</radialGradient>`;
  const defs = `<defs>
 ${grad('shell', '658a99 bad5de 8cabb7 5d8390 4a707f 2c525e 1a3542 122431 101d25 213a43 486c77')}
 ${grad('steel', '4e6c77 b2ced8 f3ffff 8ba5b3 5b7888 385260 223e4a 233743 0f202c 09161f 374c54 91adbc')}
 ${grad('carbon', '344c59 96acbf 5e7788 314956 18303e 0c171e 08131c 3b5464')}
 ${grad('paint', '279995 59ded0 339a9d 1b7479 134852 0b3941 142632 18484c')}
 ${grad('face', 'adc7ca 52707f 284251 6c8d9b 33505d 203842 90b9c1', -38)}
 ${grad('rim', '3e6471 cce9f3 849da8 37576a 0c1e2e 486878 c6dce6 92adbb 2c434f', 48)}
 ${grad('hub', 'b6d5dc 789da4 254657 142b34 42666f', -43)}
 ${grad('amber', 'ffe1a3 f7a850 a25514 512d18')}
 ${grad('race', '4c686c 83aab0 173039 091a20 19343a 10343a 3d5f67 071014', -32)}
 ${grad('rail', '8fa7b2 445f68 223843 315965')}
 ${radial('ball', 'f4fdff d6f1f6 a4c4d1 7395a9 31576b 122938 06111c 2d515f 658e99', '.36', '.23')}
 ${radial('glow', 'ffab42bd ff8d253b e5780500 97461900')}
 ${radial('fade', '102222ff 10222266 10222200')}
 ${radial('floor', '15313d 18343c77 0c161c00')}
 ${radial('black', '020b10ed 010a105f 00000000')}
 <pattern id="${id}grid" width="52" height="31" patternUnits="userSpaceOnUse" patternTransform="rotate(8) skewX(-57)">
  ${edge('M0 31V0H52', '#8ccbd636', 0.85)}</pattern>
 <mask id="${id}m" style="mask-type:alpha"><ellipse cx="450" cy="340" rx="474" ry="239" fill="${color('fade')}"/></mask>
 <filter id="${id}spot" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="8"/></filter>
 </defs>`;
  const cyl = (x, r, w, key = 'steel', end = 'face', y = 0) => `<g transform="translate(${x} ${y})">
 ${path(`M0 -${r}a${r * flat} ${r} 0 0 0 0 ${2 * r}h${w}a${r * flat} ${r} 0 0 0 0 -${2 * r}Z`, color(key), '#a2c6cf80', 0.85)}
 ${el(w, 0, r, color(end), '#b6d0d599')}</g>`;
  const bolts = (n, r, s = 3) =>
    seq(n, (i) => {
      const [x, y] = point(r, (i * tau) / n);
      return (
        c(x, y, s + 1.1, '#0c1923') +
        c(x + s * 0.18, y - 0.5, s, color('steel'), 'stroke="#b9e7ec99" stroke-width=".65"')
      );
    });
  const face = (x, content, move = true) =>
    `<g transform="translate(${x} 0) scale(${flat} 1)"><g ${move ? 'data-mrotate=""' : ''}>${content}</g></g>`;
  const housing = (x, right) => `<g transform="translate(${x} 0)">
 ${block(-62, 202, 102, 28, 50, '#384f59', '#152935', '#293f4e')}
 ${block(-65, 193, 104, 12, 52, '#7a9fad', '#42606c', '#2f505b')}
 ${block(-54, 66, 90, 126, 37, '#96b8c0', color('rail'), '#47616b')}
 ${seq(5, (i) => edge(`M${-47 + i * 17} 74v106`, '#90acb733', 1))}
 ${block(-59, 184, 97, 8, 43)}
 ${block(-55, 61, 90, 10, 44, '#849eab', color('steel'))}
 ${path('M-51 61L-40 4H21L33 61Z', color('hub'), '#86a4be')}
 ${block(-51, 54, 85, 8, 41, '#9bb3ba', '#456375')}
 ${cyl(-26, 51, 53, 'paint')}
 ${face(27, ring(44, color('steel'), 7) + ring(33, '#0b222d', 13) + bolts(10, 44, 2), false)}
 ${block(-53, 4, 87, 8, 13, '#9cc6c6', '#177984')}
 ${seq(4, (i) => c(-45 + i * 24, 5, 2.8, '#d2eef0'))}
 ${block(-5, -49, 10, 7, 5, '#d1f8fc', '#4b525d')}
 ${block(-4, -56, 8, 9, 4, '#e0f6f6', right ? '#ffa151' : '#97f3ef')}
 </g>`;
  const band = (x, r, w, key = 'steel') =>
    path(
      `M${x} -${r}a${r * flat} ${r} 0 0 0 0 ${2 * r}h${w}a${r * flat} ${r} 0 0 1 0 -${2 * r}Z`,
      color(key),
      '#cee5e8a8',
      0.7,
    ) + edge(`M${x + w} -${r}a${r * flat} ${r} 0 0 0 0 ${2 * r}`, '#01162199', 2.4);
  const shell = `
 ${cyl(-204, 144, 405, 'shell')}
 ${seq(7, (i) => edge(`M${-183 + i * 56} -144a60.8 144 0 0 0 0 288`, '#193340bd', 0.86))}
 <g data-ribs>${seq(
   24,
   (i) => `<g><path d="M-192 -3H174V3H-192Z" fill="#12273189"/>
 ${edge('M-192 -2H172', '#b8d3debd', 1.4)}
 ${seq(8, (j) => c(-173 + 47 * j, 0, 2.3, color('steel'), 'stroke="#04151f88" stroke-width=".8"'))}
 </g>`,
 )}</g>
 ${[-211, -184, -89, 14, 154].map((x) => band(x, 148, 9, 'steel')).join('')}
 ${band(-176, 146, 15, 'paint')}
 ${band(-81, 146, 6, 'carbon') + band(23, 146, 6, 'carbon')}
 ${band(96, 166, 37, 'carbon')}
 ${band(99, 167, 31, 'steel')}
 ${face(133, ring(155, '#0d2633', 20) + ring(159, color('steel'), 6) + ring(150, '#304550', 7) + bolts(48, 157, 2))}
 <g data-gear>${seq(96, () => path('M-18 -3H19L21 2H-17Z', color('steel'), '#243e4e', 0.57))}</g>
 ${band(137, 147, 12, 'paint')}
 ${cyl(178, 151, 17, 'steel')}
 ${face(195, ring(146, '#a2b8c3', 1) + ring(140, '#193444', 7) + bolts(36, 140, 4))}
 ${cyl(195, 131, 7, 'carbon')}
 ${face(
   202,
   ring(126, '#d0eef099', 1.5) +
     ring(120, '#1b4051', 1) +
     ring(110, '#bed8d144', 2) +
     seq(
       12,
       (i) =>
         `<g transform="rotate(${i * 30})">${path('M34 -6L110 -15L120 -11L111 -8L34 6Z', color('steel'), '#415a62')}</g>`,
     ) +
     bolts(24, 110, 3),
 )}
 ${cyl(203, 84, 12, 'carbon')}
 ${face(215, ring(76, color('steel'), 8) + bolts(16, 70, 3.6))}
 ${cyl(216, 52, 14, 'steel')}
 ${cyl(230, 34, 96, 'steel')}
 `;
  const drive = `<g transform="translate(-83 140)">
 ${block(-144, 70, 303, 27, 50, '#4b6d7c', '#1d3541')}
 ${block(-143, 63, 300, 8, 50, '#7f9ca8', '#2e535e')}
 ${block(-134, 53, 138, 9, 32)}
 ${cyl(-119, 57, 113, 'paint')}
 ${cyl(-131, 55, 27, 'paint')}
 ${seq(13, (i) => edge(`M${-114 + i * 7} -55a23 55 0 0 0 0 110`, '#16414d', 3.4) + edge(`M${-113 + i * 7} -55a23 55 0 0 0 0 110`, '#71b9b7', 1))}
 ${cyl(-21, 56, 15, 'paint')}
 ${face(-6, ring(42, '#0d2935', 12) + ring(31, color('steel'), 10) + bolts(12, 42), false)}
 ${cyl(-5, 17, 46, 'steel')}
 ${cyl(9, 26, 19, 'amber')}
 ${block(25, 52, 83, 10, 39)}
 ${block(26, -33, 82, 85, 31, '#769ba8', '#305462', '#214053')}
 ${cyl(90, 35, 30, 'paint')}
 ${cyl(120, 14, 99, 'steel')}
 ${cyl(132, 24, 19, 'amber')}
 ${block(159, 54, 29, 9, 17)}
 ${block(159, 6, 28, 47, 15)}
 ${cyl(166, 20, 16, 'paint')}
 ${cyl(194, 30, 26, 'carbon')}
 <g data-pinion>${seq(18, () => path('M-14 -2.8H14L15 2H-13Z', color('steel'), '#243e4e', 0.6))}</g>
 ${face(220, ring(20, '#0d2330', 5) + '<g data-pinioncap>' + bolts(8, 23, 1.5) + '</g>', false)}
 ${cyl(219, 11, 8, 'steel')}
 ${block(-101, -53, 52, 26, 20, '#69bfbf', '#1d626b')}
 ${rect(-96, -49, 41, 18, '#0e3b46')}
 ${edge('M-89 -42h26M-89 -37h20', '#80bcb7', 2)}
 </g>`;
  const node = (x, y, name, dx, dy, anchor = 'middle', signal = false) => {
    const k = signal ? 'data-output=""' : '';
    const col = '#82fff1';
    return `<g transform="translate(${x} ${y})" ${k} color="${col}">
  ${signal ? c(0, 0, 73, color('glow'), 'data-flare="" opacity="0"') : ''}
  ${edge(`M0 0L${dx} ${dy}`, 'currentColor', 1.45)}
  ${c(0, 0, 17, 'currentColor', 'opacity=".12"')}
  ${c(0, 0, 11.7, '#0b2227', 'stroke="currentColor" stroke-width="1.8"')}
  ${c(0, 0, 5.4, 'currentColor')}
  ${signal ? c(0, 0, 18, 'none', 'data-pulse="" stroke="currentColor" stroke-width="1.6"') : ''}
  ${label(dx, dy + (dy < 0 ? -13 : 24), name, anchor, 24, 'currentColor')}</g>`;
  };
  const machine = `<g data-base>
 <g mask="url(#${id}m)">${rect(0, 0, 900, 560, color('grid'))}</g>
 <g transform="translate(443 255) rotate(8)">
 <ellipse cx="0" cy="194" rx="430" ry="127" fill="${color('black')}"/>
 ${block(-367, 230, 672, 13, 122, '#213741', '#11212b', '#14313b')}
 ${seq(2, (i) => block(-348, 218 - i * 78, 647, 13, 9, '#42656f', '#1d3947'))}
 ${cyl(-379, 28, 198, 'steel')}
 ${band(-397, 34, 30, 'paint')}
 ${band(-367, 33, 6, 'steel')}
 ${housing(-289, false)}
 ${cyl(-253, 37, 52, 'steel')}
 ${cyl(-238, 75, 22, 'carbon')}
 ${cyl(-223, 120, 22, 'steel')}
 ${shell}
 ${housing(291, true)}
 ${cyl(316, 31, 46, 'steel')}
 ${cyl(361, 38, 17, 'paint')}
 ${face(378, ring(34, color('steel'), 5) + ring(28, '#132c35', 4) + c(0, 0, 25, '#08151a') + bolts(12, 34, 1.6), false)}
 ${drive}
 </g>
 <g data-pin>
 ${node(165, 158, T('进料端', 'Inlet'), -32, -93)}
 ${node(228, 188 + 118, T('传动端', 'Drive'), -135, 154)}
 ${node(739, 240, T('出料端', 'Outlet'), 36, -146, 'middle', true)}
 </g></g>`;
  const arc = (r, a, b) => {
    const [x, y] = point(r, a),
      [u, v] = point(r, b);
    return `M${x} ${y}A${r} ${r} 0 0 1 ${u} ${v}`;
  };
  const wall = (r, d, race = false) =>
    path(
      `M0 -${r}H-${d}a${r} ${r} 0 0 ${race ? 1 : 0} 0 ${2 * r}H0a${r} ${r} 0 0 ${race ? 0 : 1} 0 -${2 * r}Z`,
      color(race ? 'carbon' : 'steel'),
      '#91b2bd',
      0.86,
    );
  const race = `<g transform="translate(410 286) rotate(-16) scale(.878 1)">
 ${wall(212, 76)}
 ${seq(9, (i) => edge(`M${-7 * i} -212a212 212 0 0 0 0 424`, '#102e3a80', i % 3 ? 1 : 3))}
 ${c(0, 0, 211, color('face'), 'stroke="#a9ccd5" stroke-width="1.7"')}
 ${c(0, 0, 204, color('rim'))}
 ${ring(203, '#d1ecf6aa', 1)}
 ${ring(193, '#203849', 3)}
 ${ring(191, '#dbf5fb99', 1)}
 ${ring(176, '#173745', 6)}
 ${ring(179, '#d2e9ecaa', 1.3)}
 ${c(0, 0, 173, color('race'))}
 ${ring(171, '#0f1d23', 5)}
 ${ring(166, '#bad6d8', 1)}
 ${ring(144, '#1a343b', 25)}
 ${ring(144, '#ab945c', 15)}
 ${ring(144, '#dbd4b4', 1)}
 ${c(0, 0, 114, color('steel'))}
 ${ring(117, '#a3c5d7', 1.5)}
 ${ring(112, '#071619', 2)}
 ${c(0, 0, 105, color('rim'))}
 ${ring(99, '#a3c6c8', 1)}
 ${ring(86, '#081c27', 3)}
 ${c(0, 0, 80, '#07151c')}
 ${wall(80, 58, true)}
 ${ring(80, '#bee6edbc', 1.7)}
 <g data-rollers>
 ${seq(16, (i) => {
   const [x, y] = point(144, (tau * i) / 16);
   return `<g data-sphere transform="translate(${x} ${y})">
 ${c(0, 0, 29, color('steel'))}
 ${c(0, 0, 27, '#07161d')}
 ${c(0, 0, 25, color('ball'))}
 ${c(-9, -14, 4, '#f3ffffaa')}
 ${edge('M-16 2Q-28 -5 -11 -19', '#e8ffff88', 1.5)}
 </g>`;
 })}
 </g>
 <g data-race-alert>
 ${edge(arc(189, -0.74, -0.36), '#ffa84c', 38, `filter="url(#${id}spot)"`)}
 ${edge(arc(189, -0.71, -0.39), '#ffb665', 30, 'opacity=".46"')}
 ${edge(arc(211, -0.741, -0.359), '#ffbc64', 4)}
 ${edge(arc(179, -0.75, -0.35), '#ffbc64', 2.5)}
 ${c(...point(189, -0.55), 72, color('glow'))}
 ${c(...point(189, -0.55), 16, '#69390966', 'stroke="#ffd398" stroke-width="1.8"')}
 ${c(...point(189, -0.55), 7, '#ffe0ad')}
 </g>
 </g>`;
  const inspection = `<g data-inspection opacity="0"><g transform="translate(381 281)">
 ${seq(108, (i) => {
   const a = (tau * i) / 108;
   return edge(`M${point(241, a)}L${point(i % 9 ? 246 : 254, a)}`, '#7faab992', i % 9 ? 1.1 : 2.4);
 })}</g>
 ${race}
 <g data-note>
 ${edge('M519 152L585 92H644', '#ffc270', 1.6)}
 ${label(657, 100, T('外圈冲击', 'Outer race'), 'start', 25, '#ffd392')}
 ${label(657, 135, T('出料端轴承', 'Outlet bearing'), 'start', 20, '#9bc5c9')}
 </g></g>`;
  return `<svg viewBox="0 0 900 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${T('球磨机与出料端轴承', 'Ball mill and outlet bearing')}" style="display:block;width:100%;height:100%">
 ${defs}
 <ellipse cx="450" cy="280" rx="442" ry="262" fill="${color('floor')}"/>
 ${machine}${inspection}
 </svg>`;
}
const cache = new WeakMap();
function attach(svg) {
  const by = (s) => svg.querySelector('[data-' + s + ']');
  return {
    base: by('base'),
    pin: by('pin'),
    output: by('output'),
    flare: by('flare'),
    pulse: by('pulse'),
    ribs: [...by('ribs').children],
    gear: [...by('gear').children],
    pinion: [...by('pinion').children],
    pinionCap: by('pinioncap'),
    caps: [...svg.querySelectorAll('[data-mrotate]')],
    detail: by('inspection'),
    balls: [...by('rollers').children],
    spot: by('race-alert'),
    note: by('note'),
  };
}
export function updateMill(el, t) {
  let art = cache.get(el);
  if (!art) {
    art = attach(el);
    cache.set(el, art);
  }
  const x = clamp(t),
    a = ease(x, 0.37, 0.49),
    b = ease(x, 0.55, 0.84);
  if (art.last === x) return;
  art.last = x;
  const phase = x * 3.4,
    highlight = clamp((x - 0.37) / 0.25);
  const transform = (node, str) => node.setAttribute('transform', str);
  const opacity = (node, f) => node.setAttribute('opacity', round(f));
  const title = ease(x, 0.8, 0.945);
  opacity(art.base, 1 - ease(x, 0.57, 0.78));
  if (x < 0.78) {
    opacity(art.pin, 1 - ease(x, 0.54, 0.65));
    transform(
      art.base,
      `translate(${round(739 - 326 * b)} ${round(240 + 44 * b)}) scale(${(1 + 1.9 * b).toFixed(5)}) translate(-739 -240)`,
    );
    art.output.setAttribute(
      'color',
      `rgb(${Math.round(130 + 125 * a)},${Math.round(255 - 74 * a)},${Math.round(241 - 146 * a)})`,
    );
    opacity(art.flare, a);
    art.pulse.setAttribute('r', round(17 + 29 * highlight));
    opacity(art.pulse, (1 - highlight) * a);
    art.caps.forEach((g) => transform(g, `rotate(${round((phase * 360) / tau)})`));
    art.ribs.forEach((g, i) => {
      const angle = (tau * i) / art.ribs.length + phase,
        sn = Math.sin(angle);
      g.style.display = sn > 0 ? '' : 'none';
      if (sn > 0)
        transform(
          g,
          `translate(${round(-144 * flat * sn)} ${round(144 * Math.cos(angle))}) scale(1 ${round(sn)})`,
        );
    });
    const drivePhase = (-phase * art.gear.length) / art.pinion.length;
    transform(art.pinionCap, `rotate(${round((drivePhase * 360) / tau)})`);
    function spinTeeth(teeth, angle0, center, radius) {
      teeth.forEach((g, i) => {
        const angle = (tau * i) / teeth.length + angle0;
        const sn = Math.sin(angle),
          cs = Math.cos(angle);
        const live = sn > 0 || Math.abs(cs) > 0.96;
        g.style.display = live ? '' : 'none';
        if (live)
          transform(
            g,
            `translate(${round(center - radius * flat * sn)} ${round(radius * cs)}) scale(1 ${round(1.05 + Math.abs(cs) * 0.35)})`,
          );
      });
    }
    spinTeeth(art.gear, phase, 113, 170);
    spinTeeth(art.pinion, drivePhase, 207, 30);
  }
  opacity(art.detail, ease(x, 0.56, 0.75));
  if (x > 0.56) {
    const scale = 0.12 + 0.88 * b;
    transform(
      art.detail,
      `translate(${round(739 - 329 * b)} ${round(240 + 46 * b)}) scale(${scale.toFixed(5)}) translate(-410 -286)`,
    );
    art.balls.forEach((g, i) =>
      transform(g, `translate(${point(144, (tau * i) / 16 + phase * 0.63).join(' ')})`),
    );
    opacity(art.spot, ease(x, 0.7, 0.87));
    opacity(art.note, title);
    transform(art.note, `translate(${round((1 - title) * 26)} 0)`);
  }
}
