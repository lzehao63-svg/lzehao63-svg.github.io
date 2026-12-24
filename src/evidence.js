import { icon } from './icons.js?v=18';
import { fade, mix } from './sequence.js?v=23';

// A single scroll position selects the real interface, pointer, reconstructed
// interaction and outcome. No timers or live connections to the products.
const mobile = '(max-aspect-ratio: 19/20)';
const asset = './assets/work/';
const records = [
  // name, entry progress, source aspect ratios (desktop/portrait)
  [['nami', 0, 1475 / 665, 735 / 665]],
  [
    ['mill-selected', 0, 1560 / 659, 1020 / 1403],
    ['mill-trend', 0.145, 1560 / 854, 1020 / 1309],
    ['mill-alert', 0.255, 1560 / 854, 1020 / 1358],
    ['mill-forecast', 0.388, 1560 / 854, 1020 / 1309],
  ],
  [
    ['cad-pair', 0, 1280 / 790, 440 / 740],
    ['cad-before', 0.165, 1280 / 790, 440 / 740],
    ['cad-diff', 0.371, 1280 / 790, 440 / 740],
  ],
  ['outline', 'expand', 'rewrite'].map((name, k) => [
    name,
    [0, 0.184, 0.35][k],
    2020 / 918,
    1 / (689 / 1220 + 918 / 783),
  ]),
];
function picture(name, book) {
  const extension = book || name === 'nami' ? 'png' : 'webp';
  const src = (suffix) => asset + name + '-' + suffix + '.' + extension;
  return `<picture>
   <source media="${mobile}" srcset="${src(book ? 'editor' : 'mobile')}">
   <img src="${src('wide')}" alt="" decoding="async" fetchpriority="low">
  </picture>${book ? `<picture class="bookTools"><source media="${mobile}" srcset="${src('detail')}"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="></picture>` : ''}`;
}

export function record(i, en) {
  const labels = en
    ? ['360 Community · 2025', 'UI · Simulated data', 'UI · Sample part', 'Live UI · Sample text']
    : ['360 社区 · 2025 客户端', '实屏 · 模拟数据', '实屏 · 示例零件', '现网实屏 · 示例文稿'];
  const model = en
    ? ['Queue demo', 'Signal demo', 'Geometry demo', 'Writing demo']
    : ['队列演示', '信号演示', '参数演示', '写作演示'];
  const layers = records[i]
    .map(
      ([name, , d, m]) => `<div class="plate" style="--wide:${d};--mobile:${m}">
    <div class="captureFrame">${picture(name, i === 3)}${i === 0 ? `<div class="isolate">${picture(name, false)}</div>` : ''}${name === 'cad-before' ? `<div class="sweep">${picture('cad-after', false)}</div><i class="divider"></i>` : ''}</div>
  </div>`,
    )
    .join('');
  return {
    label: `<span class="sources"><span>${labels[i]}</span><span>${model[i]}</span></span>`,
    ui: `<div class="evidence" aria-hidden="true">${layers}<div class="locator">${icon('MousePointer2')}</div></div>`,
  };
}

// Keyframes are aligned with actual controls in each responsive capture.
// [time, desktop x/y, portrait x/y, plate, emphasis width/height in %].
const stops = [
  [
    [0, 31, 16, 49, 16, 0, 6, 7],
    [0.105, 45, 13.5, 89, 13.5, 0, 7, 8],
    [0.174, 45, 13.5, 89, 13.5, 0, 7, 8],
    [0.302, 37.9, 78.5, 74, 78.5, 0, 22.8, 37.5],
    [0.5, 37.9, 78.5, 74, 78.5, 0, 22.8, 37.5],
  ],
  [
    [0, 24, 63, 49, 52, 0, 8, 8],
    [0.112, 37.7, 60, 74, 52, 0, 24, 36],
    [0.145, 37.7, 60, 74, 52, 0, 24, 36],
    [0.186, 78, 73, 74, 73.4, 1, 5, 9],
    [0.257, 67.4, 55.8, 65, 55.8, 1, 5, 9],
    [0.35, 67.4, 55.8, 65, 55.8, 2, 5, 9],
    [0.412, 93.1, 70, 90.5, 71, 3, 7.5, 11],
    [0.52, 93.1, 70, 90.5, 71, 3, 7.5, 11],
  ],
  [
    [0, 23, 50, 45, 30, 0, 10, 10],
    [0.093, 77, 46.4, 53.4, 71.4, 0, 9, 7],
    [0.131, 77, 46.4, 53.4, 71.4, 0, 9, 7],
    [0.18, 24, 57, 16, 57, 1, 4, 6],
    [0.355, 76, 57, 84, 57, 1, 4, 6],
    [0.421, 53, 42, 54, 48.8, 2, 9, 7],
    [0.52, 53, 42, 54, 48.8, 2, 9, 7],
  ],
  [
    [0, 63.5, 27, 6.5, 49.2, 0, 5, 9],
    [0.09, 82, 76, 54, 86, 0, 23, 19],
    [0.185, 63.5, 49, 6.5, 61, 1, 5.4, 10],
    [0.231, 14, 48.5, 23, 21, 1, 19, 6],
    [0.32, 14, 48.5, 23, 21, 1, 19, 6],
    [0.362, 63.5, 37.6, 6.5, 55.2, 2, 5, 9],
    [0.414, 83, 43, 55, 61, 2, 28, 14],
  ],
];
function locate(panel, i, t, narrow) {
  const route = stops[i];
  const k = route.findIndex((v) => v[0] >= t);
  const b = route[k < 0 ? route.length - 1 : k],
    a = route[Math.max(0, k - 1)];
  const p = a === b || k < 0 ? 1 : fade(t, a[0], b[0]);
  function rect(key) {
    const [, x, y, X, Y, idx, w, h] = key;
    const ar = records[i][idx][narrow ? 3 : 2];
    const width = `min(94cqw,${93 * ar}cqh)`;
    const height = `min(${94 / ar}cqw,93cqh)`;
    const magnify = narrow
      ? [1.98, idx === 0 ? 1.87 : 1.47, 1.6, w === 19 ? 1.61 : w === 28 ? 2.65 : 2.12][i]
      : 1;
    return [
      width,
      height,
      (narrow ? X : x) - 50,
      (narrow ? Y : y) - 50,
      w * magnify,
      h * (narrow ? [1, 0.6, 0.7, 0.55][i] : 1),
    ];
  }
  const u = rect(a),
    v = rect(b);
  const value = (axis, d) =>
    `calc(${u[axis]} * ${(u[d] * (1 - p)) / 100} + ${v[axis]} * ${(v[d] * p) / 100})`;
  const node = panel.querySelector('.locator');
  node.style.width = value(0, 4);
  node.style.height = value(1, 5);
  node.style.transform = `translate(-50%,-50%) translate(${value(0, 2)},${value(1, 3)})`;
  node.style.opacity =
    fade(t, 0.008, 0.06) *
    (1 - fade(t, 0.44, 0.505)) *
    (i === 2 ? 1 - fade(t, 0.137, 0.18) * (1 - fade(t, 0.361, 0.41)) : 1);
}
export function reveal(el, i, t, minimal) {
  const panel = el.querySelector('.evidence');
  const demo = el.querySelector('.desk>section');
  const blend = fade(t, 0.47, 0.56);
  const tags = el.querySelectorAll('.sources span');
  tags[0].style.opacity = 1 - fade(blend, 0.22, 0.52);
  tags[1].style.opacity = fade(blend, 0.48, 0.78);
  panel.style.opacity = 1 - blend;
  demo.style.opacity = blend;

  demo.style.transform = minimal ? 'none' : `scale(${0.93 + 0.07 * blend})`;
  if (blend === 1) return;
  const narrow = matchMedia(mobile).matches;
  // Move in only after the control is visible. Keep room for the menu,
  // annotation or forecast at its side, even on a narrow screen.
  const [x, y, zoom, start, end] = [
    [50, 50, 0, 0.275, 0.5],
    [50, 50, 0.049, 0.18, 0.36],
    [53, 46, 0.62, 0.374, 0.49],
    [50, 50, 0.054, 0.353, 0.49],
  ][i];
  panel.style.transformOrigin = `${x}% ${y}%`;
  panel.style.transform = minimal ? 'none' : `scale(${1 + zoom * fade(t, start, end) + 0.04 * blend})`;
  panel.querySelectorAll('.plate').forEach((layer, k) => {
    const frames = records[i],
      start = frames[k][1],
      next = frames[k + 1]?.[1] ?? 1;
    const enter = k ? fade(t, start - 0.016, start + 0.024) : 1;
    const leave = fade(t, next - 0.013, next + 0.023);
    layer.style.opacity = enter * (1 - leave);
    layer.style.transform = minimal ? 'none' : `translateY(${1.6 * (1 - enter - leave)}%)`;
  });
  if (i === 0) {
    // Enlarge the actual batch tool in place, keeping the original controls
    // visible behind it. This layer reuses the browser's decoded screenshot.
    const lift = minimal ? 0 : fade(t, 0.299, 0.493);
    const tile = panel.querySelector('.isolate');
    tile.style.opacity = fade(lift, 0, 0.08);
    tile.style.transform = `translate(${(narrow ? -25.6 : 12.1) * lift}%, ${-28.4 * lift}%) scale(${1 + lift * (narrow ? 0.89 : 1.25)})`;
    panel.style.setProperty('--lift', lift);
  }
  if (i === 2) {
    const d = mix(narrow ? 18 : 24, narrow ? 82 : 76, fade(t, 0.186, 0.351));
    panel.style.setProperty('--split', d + '%');
  }
  if (!minimal) locate(panel, i, t, narrow);
  else panel.querySelector('.locator').style.opacity = 0;
}
