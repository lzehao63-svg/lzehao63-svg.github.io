import { drawing, updateDrawing } from './drawing.js?v=22';
import { icon } from './icons.js?v=25';
import { fade, fraction, mix, windowed } from './sequence.js?v=26';

// The linework is taken directly from the public example captures. Register
// every sheet to its printed border so the same screw hole stays under the
// pointer when the viewer switches from side-by-side to wipe to comparison.
const paperRect = {
  source: [
    [29, 252, 581, 431],
    [44, 142, 352, 262],
  ],
  readback: [
    [670, 252, 582, 431],
    [44, 461, 352, 262],
  ],
  overlay: [
    [251, 179, 777, 578],
    [18, 282, 404, 300],
  ],
};
const mobile = '(max-aspect-ratio: 19/20)';
function crop(name, key = 'overlay', detail = false) {
  const styles = paperRect[key]
    .map(([x, y, w, h], i) => {
      const prefix = i ? 'p' : 'w';
      return [-(x / w), -(y / h), (i ? 440 : 1280) / w, (i ? 740 : 790) / h]
        .map((n, j) => '--' + prefix + j + ':' + (n * 100).toFixed(4) + '%')
        .join(';');
    })
    .join(';');
  const src = './assets/work/cad-' + name;
  return `<picture class="cadCrop${detail ? ' cadDetail' : ''}" style="${styles}">
      ${detail ? '' : `<source media="${mobile}" srcset="${src}-mobile.webp">`}
      <img src="${src}-wide.webp" alt="" decoding="auto">
    </picture>`;
}

export function cadRecord(en) {
  const T = (zh, english) => (en ? english : zh);
  const field = (name, value) =>
    `<div class="cadParam"><span>${name}</span><strong>${value}</strong>${icon('Check')}</div>`;
  return {
    label: `<span class="sources"><span>${T('实屏 · 示例零件', 'UI · Sample part')}</span><span>${T('参数演示', 'Geometry demo')}</span></span>`,
    ui: `<div class="evidence">
      <div class="cadShell" data-en="${+!!en}" role="img" aria-label="${T('法兰图纸回读对比，检查安装孔标注丢失的直径符号。修改中心孔径后，俯视图和轴测剖面同步更新。', 'Compare the source and converted flange, review a missing diameter symbol, then resize the bore in both views.')}">
       <div class="cadStudio">
        <div class="cadPaperView">
         <div class="cadPair cadOriginal">${crop('pair', 'source')}<i data-incoming></i><b>PDF</b></div>
         <div class="cadPair cadReadback">${crop('pair', 'readback')}<b>DWG</b></div>
         <div class="cadOverlay">
          <div class="cadSheet">
            <div class="cadDwg">${crop('before')}</div>
            <div class="cadPdf">${crop('after')}</div>
            <div class="cadDiff">${crop('diff')}${crop('diff', 'overlay', true)}</div>
            <span class="cadMark"></span>
          </div>
          <div class="cadDrag"><span>${icon('ChevronLeft')}${icon('ChevronRight')}</span></div>
         </div>
         <div class="cadLegend"><span>${T('原图 PDF', 'Original PDF')}</span><span>${T('回读 DWG', 'DWG readback')}</span></div>
         <div class="cadReview">
           <b>${icon('Target')}${T('安装孔标注', 'Bolt hole callout')}</b>
           <div class="cadSamples">
             <div><span>${T('原图', 'Original')} PDF</span><div>${crop('after', 'overlay', true)}</div></div>
             <div><span>${T('回读', 'Readback')} DWG</span><div>${crop('before', 'overlay', true)}</div></div>
           </div>
           <div class="cadIssue">${icon('Search')}${T('直径符号 Ø 缺失', 'Missing Ø symbol')}</div>
           <div class="cadFix">${icon('Check')}${T('按原图确认', 'Use original')}</div>
         </div>
        </div>
        <div class="cadModel">
          <div class="blueCanvas"></div>
          <div class="cadInfo">
           <div class="cadFeatures">${icon('Layers3')}${T('几何约束', 'Constraints')}</div>
           <div class="params">
             <div class="cadEdit">
              <span>${T('中心孔径', 'Bore diameter')}</span>
              <div class="cadBox"><strong>Ø40</strong><small>mm</small><b>${icon('Check')}</b></div>
             </div>
             ${field(T('公差带', 'Tolerance'), 'H7')}
             ${field(T('外径', 'Outside'), 'Ø160')}
             ${field(T('安装孔', 'Bolt holes'), '6 × Ø12')}
           </div>
           <div class="cadVerified">${icon('BadgeCheck')}<span></span></div>
          </div>
        </div>
        <header class="cadBar">
         <b>${icon('Layers3')}${T('六孔法兰', 'Flange')}</b>
         <div class="cadModes"><i></i>${T(['并排', '滑动', '差异'], ['Pair', 'Wipe', 'Diff'])
           .map((x) => '<span>' + x + '</span>')
           .join('')}</div>
         <span class="cadRatio"></span>
         <span class="cadType">${T('参数化改版', 'Parametric revision')}</span>
        </header>
        <div class="cadPointer">${icon('MousePointer2')}<i></i></div>
       </div>
      </div>
    </div>`,
  };
}

const sample = (points, t) => {
  const n = points.findIndex(([x]) => t <= x);
  if (n <= 0) return points[n === 0 ? 0 : points.length - 1].slice(1);
  const a = points[n - 1],
    b = points[n];
  return [1, 2].map((k) => mix(a[k], b[k], fade(t, a[0], b[0])));
};
const write = (e, s) => {
  if (e.textContent !== s) e.textContent = s;
};
function prepare(el) {
  const host = el.querySelector('.cadShell');
  const get = (s) => host.querySelector(s);
  return {
    host,
    en: host.dataset.en === '1',
    get,
    media: matchMedia(mobile),
    canvas: get('.blueCanvas'),
    screen: get('.cadStudio'),
    value: get('.cadBox strong'),
    check: get('.cadVerified span'),
    ratio: get('.cadRatio'),
    attrs: [...host.querySelectorAll('.cadParam')],
    input: get('.cadEdit'),
    pointer: get('.cadPointer'),
    fix: get('.cadFix'),
    labels: el.querySelectorAll('.sources span'),
  };
}

// The semantic snapshots keep reduced-motion playback legible without a
// cursor, while ordinary scrubbing preserves every intermediate operation.
export function cadPosition(time, minimal = false) {
  const t = minimal
    ? [0, 0.19, 0.38, 0.472, 0.61, 0.825, 1][
        [0, 0.115, 0.259, 0.429, 0.514, 0.706, 0.854].findLastIndex((x) => time >= x)
      ]
    : time;
  const zoom = windowed(t, 0.277, 0.361, 0.452, 0.515);
  const split = 0.284 + 0.432 * fade(t, 0.118, 0.221);
  const section = fade(t, 0.482, 0.54);
  const graph =
    t < 0.687
      ? 0.42 * fraction(t, 0.49, 0.687)
      : t < 0.825
        ? 0.42 + 0.3 * fraction(t, 0.687, 0.825)
        : 0.72 + 0.28 * fraction(t, 0.825, 0.963);
  const bore = Math.round(40 + 16 * fade(graph, 0.42, 0.72));
  const editing = t >= 0.616 && t < 0.687;
  const entered = t < 0.649 ? '40' : t < 0.661 ? '5' : '56';
  return { t, zoom, split, section, graph, bore, editing, entered };
}

export function updateCad(el, progress, minimal) {
  const o = (el.cadScene ||= prepare(el));
  const { t, zoom, split, section, graph, bore, editing, entered } = cadPosition(progress, minimal);
  const phone = o.media.matches;
  const T = (zh, en) => (o.en ? en : zh);
  if (
    o.previous === t &&
    o.minimal === minimal &&
    o.phone === phone &&
    o.width === innerWidth &&
    o.height === innerHeight
  )
    return;
  o.width = innerWidth;
  o.height = innerHeight;
  if (o.phone !== phone) {
    o.canvas.innerHTML = drawing(o.en, phone);
    o.phone = phone;
  }
  o.previous = t;
  o.minimal = minimal;
  const css = (key, v) => o.screen.style.setProperty('--cad-' + key, String(v));
  const align = fade(t, 0.056, 0.089);
  const diff = fade(t, 0.243, 0.288);
  const review = windowed(t, 0.29, 0.359, 0.458, 0.485);
  const focus = windowed(t, 0.556, 0.62, 0.699, 0.746);
  const close = fade(t, 0.433, 0.459);
  const check = fade(t, 0.845, 0.948);
  const mode = fade(t, 0.048, 0.087) + fade(t, 0.232, 0.271);
  const mag = phone ? 2.48 : 2.9;
  const wipeZoom = windowed(t, 0.078, 0.121, 0.244, 0.336);
  const wipeScale =
    (phone ? Math.max(0.065, Math.min(0.49, (innerHeight / innerWidth - 1.28) * 0.76)) : 0.095) * wipeZoom;
  const camera = 1 + (mag - 1) * zoom + wipeScale;
  const click = [0.059, 0.122, 0.25, 0.441, 0.62, 0.684].reduce(
    (v, x) => Math.max(v, windowed(t, x - 0.009, x, x + 0.002, x + 0.014)),
    0,
  );
  css('align', align);
  css('mode', mode);
  css('stack', fade(t, 0.083, 0.098));
  css('split', split * 100 + '%');
  css('sweep', windowed(t, 0.108, 0.125, 0.237, 0.274));
  css('diff', diff);
  css('zoom', zoom);
  css('mag', camera);
  css('wipe-zoom', wipeZoom);
  css('spot', windowed(t, 0.287, 0.337, 0.455, 0.48));
  css('check', check);
  css('review', review);
  css('close', close);
  css('section', section);
  css('inside', Number(section >= 0.5));
  css('focus', minimal ? 0 : focus);
  css('click', minimal ? 0 : click);
  css('chosen', windowed(t, 0.615, 0.631, 0.645, 0.653));
  css('caret', Number(editing));
  css('apply', fade(t, 0.68, 0.694));
  css('link', windowed(t, 0.673, 0.717, 0.83, 0.921));
  css('motion', minimal ? 0 : 1);
  o.labels[0].style.opacity = 1 - fade(t, 0.477, 0.51);
  o.labels[1].style.opacity = fade(t, 0.506, 0.536);
  o.host.dataset.phase =
    t < 0.065
      ? 'pair'
      : t < 0.253
        ? 'wipe'
        : t < 0.46
          ? 'diff'
          : t < 0.62
            ? 'model'
            : t < 0.835
              ? 'edit'
              : 'check';
  write(o.ratio, Math.round(camera * 100) + '%');
  write(o.value, 'Ø' + (editing ? entered : t >= 0.687 ? '56' : String(bore)));
  write(
    o.check,
    t < 0.581
      ? T('提取几何特征', 'Tracing features')
      : t < 0.687
        ? T('更新中心孔径', 'Edit bore diameter')
        : t < 0.835
          ? T('两视图同步更新', 'Updating both views')
          : t < 0.94
            ? T('校验约束', 'Checking constraints')
            : T('两视图校验通过', 'Both views verified'),
  );
  o.attrs.forEach((x, i) => x.style.setProperty('--checked', fade(t, 0.819 + i * 0.045, 0.854 + i * 0.045)));
  if (o.graph !== graph || o.svg !== o.canvas.firstElementChild) {
    o.svg = o.canvas.firstElementChild;
    updateDrawing(o.svg, graph);
    o.graph = graph;
  }
  // Modelled controls use their own local box for the pointer, so the tip
  // follows an input even while the entire portfolio panel is scaling.
  const show = minimal
    ? 0
    : windowed(t, 0.004, 0.029, 0.252, 0.293) +
      windowed(t, 0.343, 0.371, 0.449, 0.479) +
      windowed(t, 0.56, 0.588, 0.689, 0.716);
  o.pointer.style.opacity = show;
  if (show > 0) {
    const W = o.screen.clientWidth,
      H = o.screen.clientHeight;
    const mid = (target, x = 0.5, y = 0.5) => {
      const box = target.getBoundingClientRect(),
        home = o.screen.getBoundingClientRect();
      return [
        ((box.left - home.left + x * box.width) / home.width) * 100,
        ((box.top - home.top + y * box.height) / home.height) * 100,
      ];
    };
    let track;
    if (t < 0.3) {
      const drag = mid(o.get('.cadDrag span'));
      track = [
        [0, 68, 43],
        [0.048, 50, 7],
        [0.068, 50, 7],
        [0.115, ...drag],
        [0.221, ...drag],
        [0.243, ...mid(o.get('.cadModes span:last-child'))],
      ];
    } else if (t < 0.5)
      track = [
        [0.344, ...mid(o.get('.cadMark'))],
        [0.428, ...mid(o.fix, 0.7, 0.55)],
      ];
    else
      track = [
        [0.56, ...mid(o.canvas, 0.52, 0.48)],
        [0.608, ...mid(o.value, 0.78, 0.66)],
        [0.646, ...mid(o.value, 0.88, 0.67)],
        [0.677, ...mid(o.get('.cadBox b'))],
      ];
    const [x, y] = sample(track, t);
    o.pointer.style.transform = `translate(${(x * W) / 100}px,${(y * H) / 100}px) scale(${1 - click * 0.22})`;
  }
}
