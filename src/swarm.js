import { fade, fraction, mix } from './sequence.js?v=24';

// 360's public Palace Museum replay, 8v9yv1. All coordinates are in the
// original browser's CSS pixels. The two panes can move independently,
// just as they do when visiting a planning or search step in Nami.
const panes = [
  // image, image height, center of corresponding step, height of that step
  ['intent', 544, 286, 108],
  ['plan', 888, 499, 110],
  ['heritage', 734, 808, 38],
  ['design', 734, 910, 38],
  ['feedback', 734, 1012, 38],
  ['report', 1100, 1338, 166],
];
const changes = [
  [0.115, 0.237],
  [0.328, 0.444],
  [0.49, 0.566],
  [0.608, 0.688],
  [0.733, 0.847],
];
const shot = (name, w, h) =>
  `<img width="${w}" height="${h}" src="./assets/work/swarm/${name}.webp" alt="" decoding="async">`;
export function swarmRecord(en) {
  return {
    label: `<span class="sources"><span>${en ? 'Public replay · Palace Museum' : '公开回放 · 故宫文创研究'}</span></span>`,
    ui: `<div class="evidence">
      <div class="swarmShell" role="img" aria-label="${en ? 'Palace Museum product design study. A planning agent assigns six research tasks. Search results feed a report with sources.' : '故宫文创设计研究。任务规划智能体拆出六项检索，深度搜索智能体查找资料，生成报告智能体汇总为带出处的文档。'}">
        <div class="swarmHeader">${shot('chrome', 1440, 64)}</div>
        <div class="swarmBody">
          <div class="namiTasks"><div class="namiRail">${shot('brief', 668, 424)}${shot('steps', 668, 1320)}<div class="namiFocus"></div></div></div>
          <div class="namiResults"><div class="namiRail">${panes.map(([name, h]) => shot(name, 660, h)).join('')}</div></div>
          <svg class="namiWire" aria-hidden="true"><path fill="none" stroke="#6742ed" stroke-width="1.7"/><circle r="6"/><circle r="6"/><circle class="wireDot" r="3"/></svg>
        </div>
      </div>
    </div>`,
  };
}

const walk = (arr, f) => mix(arr[Math.floor(f)], arr[Math.ceil(f)], f % 1);
export function swarmPosition(t, minimal = false) {
  const phase = changes.reduce(
    (sum, [start, end]) => sum + (minimal ? Number(t >= (start + end) / 2) : fade(t, start, end)),
    0,
  );
  const right = [];
  let top = 0;
  for (const [, h] of panes) {
    right.push(top);
    top += h;
  }
  return {
    phase,
    anchor: walk(
      panes.map((v) => v[2]),
      phase,
    ),
    height: walk(
      panes.map((v) => v[3]),
      phase,
    ),
    result: walk(right, phase),
    browse: minimal ? Number(t > 0.9) : fade(t, 0.868, 0.957),
  };
}
function measure(el) {
  const tasks = el.querySelector('.namiTasks'),
    results = el.querySelector('.namiResults');
  const parts = {
    tasks,
    results,
    brief: tasks.firstElementChild,
    rail: results.firstElementChild,
    focus: el.querySelector('.namiFocus'),
    line: el.querySelector('.namiWire path'),
    points: el.querySelectorAll('.namiWire circle'),
  };
  function read() {
    const l = tasks.clientWidth / 668,
      r = results.clientWidth / 660;
    Object.assign(parts, {
      l,
      r,
      width: tasks.clientWidth,
      lx: tasks.offsetLeft,
      lh: tasks.clientHeight,
      rh: results.clientHeight,
      rx: results.offsetLeft,
      ry: results.offsetTop,
      stacked: results.offsetTop > 0,
    });
  }
  read();
  const observer = new ResizeObserver(() => {
    read();
    if (parts.last) paint(parts, ...parts.last);
  });
  observer.observe(tasks);
  observer.observe(results);
  return parts;
}
function paint(o, t, minimal) {
  const { phase, anchor, height, result, browse } = swarmPosition(t, minimal);
  const { l, r, lh, rh, rx, ry, stacked, width } = o;
  const leftMax = Math.max(0, (stacked ? 1838 : 1766) * l - lh);
  const intro = minimal ? 0 : fade(t, 0.119, 0.223);
  const center = Math.min(leftMax, Math.max(0, anchor * l - lh * 0.45));
  const finish = fade(phase, 4, 5);
  const offset = mix(mix(0, center, Math.max(intro, Math.min(1, phase))), leftMax, finish);
  // A portrait cut follows the delivered file, while a wide cut keeps the
  // issuing agent, its evidence count and the download visible together.
  const file = stacked ? browse : 0;
  const mark = mix(anchor, 1690, file),
    high = mix(height, 72, file);
  const left = offset - (stacked ? (1 - file) * finish * Math.max(0, leftMax - center) : 0);
  const scrollEnd = Math.max(0, Math.min(r * 68, 1100 * r - rh - 6));
  const right = result * r + browse * scrollEnd;
  o.brief.style.transform = `translateY(${-left}px)`;
  o.rail.style.transform = `translateY(${-right}px)`;
  const short = fade(phase, 1, 2) * (1 - finish);
  const boxWidth = (18 + 83 * short) * l,
    boxRight = (18 + 16 * short) * l;
  Object.assign(o.focus.style, {
    top: (mark - high / 2) * l + 'px',
    height: high * l + 'px',
    left: boxWidth + 'px',
    right: boxRight + 'px',
  });
  const x1 = o.lx + width - boxRight;
  const y1 = mark * l - left;
  const x2 = rx + 16 * r,
    y2 = ry + Math.min(rh * 0.32, 64 * r);
  const cable = stacked
    ? `M${x1} ${y1} C${width} ${y1} ${width - 5} ${lh + 2} ${width * 0.82} ${lh + 3} S${width * 0.22} ${ry - 7} ${width * 0.1} ${ry + 16 * r}`
    : `M${x1} ${y1} C${x1 + 60 * l} ${y1} ${x2 - 60 * r} ${y2} ${x2} ${y2}`;
  o.line.setAttribute('d', cable);
  o.line.ownerSVGElement.style.opacity = stacked && !minimal ? fade(t, 0.01, 0.08) : 1;
  const point = (el, x, y) => {
    el.setAttribute('cx', x);
    el.setAttribute('cy', y);
  };
  point(o.points[0], x1, y1);
  point(o.points[1], stacked ? width * 0.1 : x2, stacked ? ry + 16 * r : y2);
  const dot = o.points[2];
  dot.style.opacity = minimal || stacked ? 0 : 1;
  if (!minimal && !stacked) {
    const start = changes[Math.round(phase) - 1]?.[1] || 0;
    const q = fraction(t, start, changes[Math.round(phase)]?.[0] || 0.993);
    const c = 1 - q;
    point(
      dot,
      x1 * c * c * c + 3 * (x1 + 60 * l) * q * c * c + 3 * (x2 - 60 * r) * q * q * c + x2 * q * q * q,
      mix(y1, y2, q * q * (3 - 2 * q)),
    );
  }
}
export function updateSwarm(el, t, minimal) {
  const o = (el.swarm ||= measure(el));
  o.last = [t, minimal];
  paint(o, t, minimal);
}
