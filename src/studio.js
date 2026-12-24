import { icon } from './icons.js';
// Inlined SVG scenes use the same Lucide icons as the rest of the site.
// All coordinates are local to a 16:10 artboard.
const many = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
const circle = (x, y, r, fill = 'none', attrs = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`;
const rect = (x, y, w, h, fill, rx = 0, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rx}" ${attrs}/>`;
const line = (d, color, width = 1, attrs = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${attrs}/>`;
const txt = (x, y, s, size, color = '#e8e9e7', attrs = '') =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" ${attrs}>${s}</text>`;
const ico = (x, y, name, size = 24, color = '#fad28d') =>
  `<g color="${color}">${icon(name).replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `).replace('class="icon"', '')}</g>`;
const grad = (id, palette, attrs = '') =>
  `<linearGradient id="${id}" ${attrs}>${palette
    .split(' ')
    .map((c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="#${c}"/>`)
    .join('')}</linearGradient>`;
const end = 'text-anchor="end"',
  mid = 'text-anchor="middle"',
  mono = 'class="sa-type"',
  bold = 'font-weight="650"';
const point = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
const layers = (id, c) =>
  `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 26V0H26" stroke="${c}" opacity=".16" fill="none"/></pattern>`;
function editor(T, id) {
  const imgs = ['back', 'run', 'boot', 'net'];
  const shot = (k, x, y, w, h) =>
    `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="./assets/angles/${imgs[k]}.webp"/>`;
  return `<defs><clipPath id="${id}-out">${rect(294, 90, 468, 231, 'white', 7)}</clipPath></defs>
 ${many(
   3,
   (i) => `<g transform="translate(38 ${100 + i * 75})">
 ${rect(0, 0, 185, 60, '#202331', 7, 'stroke="#ffffff20"')}
 ${ico(15, 17, ['Layers3', 'Aperture', 'AudioLines'][i], 26, ['#bbacff', '#8bbff7', '#f5bd88'][i])}
 ${txt(55, 39, [T('脚本', 'Script'), T('分镜', 'Shots'), T('配音', 'Voice')][i], 23)}
 ${ico(145, 18, 'Check', 22, '#85dcbe')}
 ${line(`M185 30C235 30 206 ${105 - i * 75} 256 ${105 - i * 75}`, '#a697e3', 1.75)}
 ${circle(185, 30, 4, '#c7b5ff')}</g>`,
 )}
 <g clip-path="url(#${id}-out)">${imgs.map((_, i) => `<g data-photo="${i}" opacity="${i === 1 ? 1 : 0}">${shot(i, 294, 90, 468, 231)}</g>`).join('')}
 ${line('M313 131V109H336M723 109H744V131M744 281V302H723M336 302H313V281', '#fff9', 1.9)}</g>
 ${circle(294, 205, 5, '#d8c4ff')}
 ${line('M38 343H762', '#ffffff28')}
 ${many(73, (i) => line(`M${38 + i * 10} 350v${i % 6 ? 5 : 10}`, '#979aa7'))}
 ${many(4, (i) => shot(i, 38 + 182 * i, 368, 178, 64))}
 ${rect(38, 440, 724, 35, '#302c45', 4)}
 ${many(180, (i) => {
   const d = 2 + Math.abs(Math.sin(i * 0.41) * Math.cos(i * 1.6)) * 11;
   return line(`M${42 + i * 4} ${457 - d}v${2 * d}`, '#af9fe4', 2);
 })}
 <g data-playhead><path d="M-10 346H10V356L0 366L-10 356Z" fill="#f8d18c"/>${line('M0 352V481', '#f8d18c', 2.5)}</g>`;
}
function bearing(T, id) {
  const steel = `url(#${id}-steel)`,
    shadow = `url(#${id}-shade)`,
    ball = `url(#${id}-ball)`;
  const ring = (r, t, col, stroke = '#adc1c5') =>
    circle(0, 0, r - t / 2, 'none', `stroke="${col}" stroke-width="${t}"`) +
    circle(0, 0, r, 'none', `stroke="${stroke}"`) +
    circle(0, 0, r - t, 'none', `stroke="#9eacb9"`);
  const wave = many(660, (i) => {
    const f = i - 400,
      pulse = f < 0 ? 0.12 * Math.exp(f / 18) : Math.exp(-f / 42);
    const amp =
      Math.sin(i * 4.7) * 4 +
      Math.sin(i * 1.74) * 6 +
      Math.sin(i * 0.7) * 4 +
      pulse * (Math.cos(f * 0.89) * 57 + Math.sin(f * 0.45) * 12);
    return `${i ? 'L' : 'M'}${i + 70} ${Math.round(403 - amp)}`;
  });
  return `<defs>${grad(id + '-steel', '183945 b8d3d7 527480 243944 7c999d d1e0db 496774', 'x2=".8" y2="1"')}
 ${grad(id + '-shade', '0f1d23 53717c 182e38 101f28 4b6871 0c1d23', 'x1=".18" y1=".9" x2=".35" y2="0"')}
 <radialGradient id="${id}-ball" cx=".34" cy=".25" r=".81"><stop stop-color="#ffffff"/><stop offset=".16" stop-color="#97b3be"/><stop offset=".48" stop-color="#345466"/><stop offset=".76" stop-color="#081721"/><stop offset=".94" stop-color="#739c9e"/></radialGradient>
 ${layers(id + '-grid', '#8dbcc4')}<clipPath id="${id}-peak">${rect(442, 311, 90, 176, 'white')}</clipPath></defs>
 ${rect(0, 67, 800, 433, `url(#${id}-grid)`)}
 <g transform="translate(216 197) rotate(-19) scale(.84 1)">
 ${many(7, (i) => `<g transform="translate(${(7 - i) * -6} 0)">${ring(120, 24, shadow, '#46606a')}${ring(64, 21, shadow, '#324a55')}</g>`)}
 ${ring(96, 32, '#061317', '#263a48')}${ring(120, 24, steel)}${ring(64, 21, steel)}
 ${circle(0, 0, 110, 'none', 'stroke="#263e4a" stroke-width="3"')}${circle(0, 0, 53, 'none', 'stroke="#e5f5ff66" stroke-width="2"')}
 <g data-balls>${many(14, (i) => circle(...point(0, 0, 80, (i * Math.PI) / 7), 15, ball))}</g></g>
 ${line('M285 146L344 104H389', '#e5a861', 2)}${circle(285, 146, 16, '#ec893a44', 'stroke="#efbd78" stroke-width="2"')}${circle(285, 146, 6, '#ffcf8b')}
 ${txt(409, 119, T('球磨机', 'BALL MILL'), 21, '#97b1b7', mono)}
 ${txt(407, 176, T('出料端轴承', 'Outlet bearing'), 36, '#e6f4ef', bold)}
 ${line('M409 203H732', '#92b9c453')}
 ${circle(420, 241, 7, '#ffc175')}${txt(443, 249, T('局部冲击', 'Local impact'), 25, '#ffcb83')}
 ${txt(409, 293, T('振动波形回放', 'Vibration playback'), 21, '#97b1b7')}
 ${line('M68 402H736', '#779fa755')}${rect(442, 328, 90, 150, '#ffc77612')}
 ${line(wave, '#77d2c3', 1.7)}${line(wave, '#ffb165', 2, `clip-path="url(#${id}-peak)"`)}
 <g data-playhead>${line('M0 322V480', '#e4f5ee', 1.6)}${circle(0, 322, 5, '#f6f7ee')}</g>`;
}
function cad(T, id) {
  const steel = `url(#${id}-steel)`,
    glow = '#7ed6fe',
    gold = '#fbd187';
  const ring = (r, width, stroke) => circle(0, 0, r, 'none', `stroke="${stroke}" stroke-width="${width}"`);
  const holes = (c, width = 1.4) =>
    many(8, (i) =>
      circle(
        ...point(0, 0, 107, ((i + 0.5) * Math.PI) / 4),
        12,
        c,
        `stroke="#bbdeee" stroke-width="${width}"`,
      ),
    );
  const layer = (y, r, fill) =>
    `<ellipse cx="0" cy="${y}" rx="${r}" ry="${r * 0.57}" fill="${fill}" stroke="#a5d1fe" stroke-width="1.3" />`;
  const extrusion = (y, r, h) =>
    `<path d="M${-r} ${y}v${h}a${r} ${r * 0.57} 0 0 0 ${r * 2} 0v${-h}Z" fill="${steel}" stroke="#7eaed7" stroke-width="1.3"/>`;
  return `<defs>${layers(id + '-grid', '#7ac4ff')}
 ${grad(id + '-steel', '244060 7da4c4 3b5b80 132f50 305181 88aed0 3f6086 172e51')}
 ${grad(id + '-top', '86a5bd 244977 527da5 99b6cc', 'x1="0" y1=".5" x2=".4" y2="1"')}</defs>
 ${rect(0, 67, 800, 433, `url(#${id}-grid)`)}
 <g transform="translate(200 261)">
 ${ring(137, 2, '#e3f2ff')}${ring(129, 1, glow)}${ring(78, 2, '#e3f2ff')}${ring(73, 1, glow)}
 ${holes('none')}${line('M-162 0H162M0 -164V162', glow, 1, 'stroke-dasharray="14 4 2 4"')}
 ${circle(0, 0, 107, 'none', 'stroke="#83cefd" stroke-dasharray="10 5"')}
 ${circle(0, 0, 42, '#ffd78315', `data-bore="1" stroke="${gold}" stroke-width="3"`)}
 ${line('M-30 -30L-123 -123H-163', gold, 2, 'data-leader')}
 ${txt(-164, -135, 'Ø d', 26, gold, mono)}
 ${line('M-137 30V163M137 30V163M-137 150H-36M137 150H36', glow, 1.4)}
 <path fill="${glow}" d="M-137 150l14 -4v8ZM137 150l-14 -4v8Z"/>
 ${txt(0, 159, 'Ø D', 23, glow, mid)}</g>
 ${line('M339 261H439', '#fbd187', 1.8, 'stroke-dasharray="6 7"')}
 ${ico(369, 243, 'Layers3', 36, gold)}
 <g transform="translate(591 280) rotate(-13)">
 ${extrusion(0, 154, 46)}${layer(0, 154, `url(#${id}-top)`)}
 <g transform="scale(1.12 .64)">${ring(132, 1, '#d5efff')}${holes('#102641')}</g>
 ${extrusion(-63, 86, 63)}${layer(-63, 86, `url(#${id}-top)`)}
 <g transform="translate(0 -63) scale(1.12 .64)">
 ${ring(72, 1, '#d5efff')}${circle(0, 0, 42, '#11243f', `data-bore="1" stroke="${gold}" stroke-width="3"`)}
 </g></g>
 ${txt(200, 465, T('端视图', 'End view'), 22, '#c5ddf8', mid)}
 ${txt(590, 465, T('轴测图', 'Axonometric'), 22, '#c5ddf8', mid)}`;
}
function draft(T) {
  const lines = [
    T('雨停前，守门员向左挪了半步。', 'The keeper shifted half a step.'),
    T('人墙另一端，露出了一条缝。', 'A gap appeared beyond the wall.'),
    T('我收回目光，低头看向脚下。', 'I looked back down at the ball.'),
  ];
  return `${rect(242, 67, 558, 433, '#f6f0e4')}
 ${txt(36, 127, T('文章提纲', 'Outline'), 25, '#fbd698', bold)}
 ${line('M52 171V364', '#69625c', 1.6)}
 ${[T('雨夜', 'Rainfall'), T('罚球前', 'The pause'), T('弧线', 'The curl'), T('终场哨', 'Full time')]
   .map(
     (s, i) => `<g transform="translate(0 ${i * 63})">
 ${i === 1 ? rect(25, 145, 190, 54, '#f1c1801c', 6) : ''}
 ${circle(52, 171, 8, i === 1 ? '#facc86' : '#2c2926', `stroke="${i === 1 ? '#facc86' : '#88847d'}"`)}
 ${txt(80, 179, s, 22, i === 1 ? '#ffd893' : '#c1bdb8')}</g>`,
   )
   .join('')}
 ${txt(304, 129, T('运动随笔', 'MATCH NOTES'), 19, '#946539', mono)}
 ${txt(301, 192, T('罚球前的几秒', 'Before the kick'), 44, '#211f1c', 'class="sa-book"')}
 ${line('M304 223H741', '#aaa18f')}
 ${lines
   .map(
     (text, i) => `<g data-phrase="${i}">${i === 2 ? rect(300, 350, 432, 42, '#ebcb8b90', 2) : ''}
 ${txt(306, 282 + 50 * i, text, 25, '#3a332b')}</g>`,
   )
   .join('')}
 ${many(2, (i) => rect(306, 421 + 25 * i, 405 - i * 127, 6, '#dbd3c3', 2))}`;
}
let count = 0;
function artwork(index, lang = 0) {
  const T = (a, b) => (lang === 1 || lang === 'en' ? b : a),
    id = 'lz-studio-' + ++count;
  const title = [
    T('协作剪辑', 'Shared timeline'),
    T('轴承监测', 'Bearing monitor'),
    T('参数联动', 'Linked dimensions'),
    T('分段扩写', 'Section drafting'),
  ][index];
  return `<div class="artwork" data-studio="${index}"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 800 500">
 ${rect(0, 0, 800, 500, ['#10131f', '#0c1a21', '#102946', '#201f1f'][index])}
 ${rect(0, 0, 800, 67, '#ffffff09')}${line('M0 67H800', '#ffffff24')}
 ${ico(35, 19, ['Aperture', 'AudioLines', 'Layers3', 'Waypoints'][index], 29)}
 ${txt(83, 43, title, 24, '#eceae6', bold)}${txt(761, 42, T('界面示意', 'UI CONCEPT'), 19, '#adb4bc', end)}
 ${[editor, bearing, cad, draft][index](T, id)}</svg></div>`;
}
function scrubArt(element, t) {
  const type = +element.dataset.studio;
  const f = Math.min(1, Math.max(0, t)),
    p = Math.min(1, Math.max(0, (f - 0.12) / 0.72));
  const at = (s) => element.querySelector(s);
  const each = (s, fn) => element.querySelectorAll(s).forEach(fn);
  if (type === 0) {
    at('[data-playhead]').setAttribute('transform', `translate(${47 + 704 * p} 0)`);
    each('[data-photo]', (e, i) =>
      e.setAttribute('opacity', i === 0 ? 1 : Math.max(0, Math.min(1, (p * 4 - i + 0.055) / 0.11))),
    );
  } else if (type === 1) {
    at('[data-balls]').setAttribute('transform', `rotate(${f * 86})`);
    at('[data-playhead]').setAttribute('transform', `translate(${98 + p * 592} 0)`);
  } else if (type === 2) {
    const radius = 32 + 24 * p,
      edge = -radius * Math.SQRT1_2;
    each('[data-bore]', (e) => e.setAttribute('r', radius));
    at('[data-leader]').setAttribute('d', 'M' + edge + ' ' + edge + 'L-123 -123H-163');
  } else {
    each('[data-phrase]', (e, i) => {
      const progress = Math.min(1, Math.max(0, (p * 4.3 - i) * 1.55));
      e.style.opacity = progress;
      e.setAttribute('transform', `translate(0 ${(1 - progress) * 16})`);
    });
  }
}
export { artwork, scrubArt };
