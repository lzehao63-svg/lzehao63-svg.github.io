import { icon } from './icons.js?v=25';
import { fade, fraction, mix } from './sequence.js?v=26';
import { mill, updateMill } from './mill.js?v=22';

// The 97 quarter-hour samples in the anonymized screen capture. Both sides
// of the mill are synthetic. No equipment identifiers or sensor logs.
const series = (sensor) =>
  Array.from({ length: 97 }, (_, k) => {
    const j = k + 94;
    const peak = (center, width) => Math.exp(-((j - center) ** 2) / width);
    const base =
      1.7 +
      0.3 * sensor +
      0.21 * Math.sin(0.5 * j + sensor) +
      0.13 * Math.sin(2.4 * j) +
      0.2 * Math.sin(0.16 * j);
    return base + (sensor ? 3.65 * peak(176, 9) + 1.1 * peak(128, 21) + 0.82 * peak(149, 14) : 0);
  });
const inlet = series(0),
  outlet = series(1);
const peak = 82,
  last = 96,
  estimate = outlet[last] + 0.2;
const picture = (key) => `<picture>
  <source media="(max-aspect-ratio:19/20)" srcset="./assets/work/mill-${key}-mobile.webp">
  <img src="./assets/work/mill-${key}-wide.webp" decoding="async" alt="">
</picture>`;
const graph = (slice) =>
  `<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">${slice}</svg>`;

export function monitorRecord(en) {
  const T = (cn, eng) => (en ? eng : cn);
  const metrics = [
    ['04/15 12:15', T('预警', 'Alert'), outlet[peak]],
    ['04/15 15:45', T('实测', 'Latest'), outlet[last]],
    ['16:01 – 16:16', T('下次预测', 'Forecast'), estimate],
  ];
  return {
    label: `<span class="sources"><span>${T('实屏 · 模拟数据', 'UI · Simulated data')}</span></span>`,
    ui: `<div class="evidence">
      <div class="monitorShell" data-english="${+!!en}" role="img" aria-label="${T('选中球磨机出料端轴承，回看振速预警，区分过去的实测值和下一次预测，展开设备定位并放大冲击波形。', 'Inspect an outlet bearing alert, compare measured velocity with its forecast, then replay the impact on the mill.')}">
        <div class="mhHead">${icon('AudioLines')}<strong>${T('振动趋势监测', 'Vibration monitor')}</strong><span>${T('球磨机 A', 'Mill A')}</span><em></em></div>
        <div class="mhBody">
          <div class="mhCards">
            <div class="mhStrip">
              <div class="mhCrop">${picture('selected')}</div>
              <div class="mhActive"><div>${picture('selected')}</div><i></i></div>
              <div class="mhCursor">${icon('MousePointer2')}</div>
            </div>
          </div>
          <div class="mhMetrics">${metrics.map(([when, what, val]) => `<div><span>${what} <small>${when}</small></span><strong>${val.toFixed(2)}</strong><em>mm/s</em></div>`).join('')}</div>
          <div class="mhTimeline">
            <div class="mhLegend"><b>${T('三轴合成振速', 'Vibration velocity')} · mm/s</b><span>${T('实测', 'Measured')}</span><span>${T('预测', 'Forecast')}</span></div>
            <div class="mhPlot" data-incoming>
              ${[0, 2, 4, 6].map((x) => `<div class="mhGrid" style="bottom:${(x / 7) * 100}%"><span>${x}</span></div>`).join('')}
              <div class="mhRange"></div>
              ${graph(`<defs><linearGradient id="mhShade" x2="0" y2="1"><stop stop-color="#6dbefd" stop-opacity=".42"/><stop offset="1" stop-color="#529bfe" stop-opacity=".01"/></linearGradient></defs><path class="mhFill" fill="url(#mhShade)"/><path class="mhSamples"/><path class="mhNext"/>`)}
              <i class="mhHot"></i><i class="mhReal"></i><i class="mhPending"></i>
              <div class="mhScrub"><i></i><em></em><span>${icon('MousePointer2')}</span></div>
              <div class="mhTimes"><span></span><span>12:15</span><span>15:45</span><span>16:01</span></div>
            </div>
          </div>
          <div class="mhLog">${['trend', 'alert', 'forecast'].map((k) => `<div class="mhRow">${picture(k)}</div>`).join('')}</div>
          <div class="mhInspect"><div class="mhDiagnostic">
            <div class="plantScene">${mill(!!en)}</div>
            <div class="mhCase">
              <div class="readout"><span>${icon('Target')}${T('测点定位', 'Sensor location')}</span><b></b></div>
              <div class="mhStats">
                <span>04/15 &nbsp;12:15</span>
                <div><strong>${outlet[peak].toFixed(2)}</strong> mm/s</div>
              </div>
              <p></p>
            </div>
          </div>
          <div class="mhSignal">
            <div><b>${T('时域波形', 'Time waveform')}</b><span></span></div>
            <div class="mhTrace">${graph('<path class="soundGraph"/>')}<div></div><i></i></div>
          </div></div>
        </div>
      </div>
    </div>`,
  };
}

const write = (node, msg) => {
  if (node.textContent !== msg) node.textContent = msg;
};
const pct = (x) => 100 * x + '%';
function vis(node, p, transform, minimal) {
  node.style.opacity = p;
  node.style.visibility = p > 0 ? '' : 'hidden';
  node.style.transform = minimal ? 'none' : transform;
}
function find(el) {
  const root = el.querySelector('.monitorShell'),
    part = (selector) => root.querySelector(selector);
  return {
    root,
    en: root.dataset.english === '1',
    status: part('.mhHead em'),
    strip: part('.mhStrip'),
    hit: part('.mhActive'),
    cursor: part('.mhCursor'),
    metrics: part('.mhMetrics'),
    timeline: part('.mhTimeline'),
    plot: part('.mhPlot'),
    fill: part('.mhFill'),
    samples: part('.mhSamples'),
    next: part('.mhNext'),
    tip: part('.mhScrub em'),
    start: part('.mhTimes span'),
    log: part('.mhLog'),
    inspect: part('.mhInspect'),
    sensor: part('.mhHead span'),
    model: part('.plantScene>svg'),
    title: part('.readout b'),
    review: part('.mhCase p'),
    signal: part('.mhSignal'),
    event: part('.mhSignal span'),
    wave: part('.mhTrace path'),
  };
}

// Zoom the time axis around the selected event while preserving the original
// sample heights. The forecast occupies its own interval after the last sample.
function trace(o, t, minimal) {
  const select = fade(t, 0.109, 0.219);
  const zoom = fade(t, 0.245, 0.35) * (1 - fade(t, 0.494, 0.578));
  const back = fade(t, 0.241, 0.323),
    ahead = fade(t, 0.382, 0.462),
    restore = fade(t, 0.51, 0.566);
  const at = mix(mix(last, peak, back), last, ahead);
  const end = mix(0.81, 0.746, zoom);
  const from = 63 * zoom;
  const x = (i) => (end * (i - from)) / (last - from);
  const y = (i) => 1 - mix(inlet[i], outlet[i], select) / 7;
  const future = 0.966;
  const predict = mix(inlet[last] + 0.2, estimate, select);
  const draw = (v, w) => (v * 1000).toFixed(1) + ' ' + (w * 200).toFixed(2);
  let d = '';
  for (let i = Math.floor(from); i <= last; i++) d += (d ? 'L' : 'M') + draw(x(i), y(i));
  o.samples.setAttribute('d', d);
  o.fill.setAttribute('d', d + 'L' + draw(end, 1) + 'L0 200Z');
  o.next.setAttribute('d', 'M' + draw(end, y(last)) + 'L' + draw(future, 1 - predict / 7));
  const metric = t < 0.288 ? 1 : t < 0.407 ? 0 : t < 0.449 ? 1 : t < 0.536 ? 2 : 0;
  o.root.dataset.focus = String(metric);
  const time = mix(at, peak, restore);
  const now = mix(y(Math.floor(time)), y(Math.ceil(time)), time % 1);
  const after = fade(t, 0.444, 0.48) * (1 - fade(t, 0.502, 0.518));
  const vars = {
    end: pct(end),
    last: pct(y(last)),
    peak: pct(x(peak)),
    high: pct(y(peak)),
    future: pct(future),
    pred: pct(1 - predict / 7),
    selected: select,
    seek: pct(mix(x(time), future, after)),
    value: pct(mix(now, 1 - predict / 7, after)),
    scrub: fade(t, 0.202, 0.248),
    tap: minimal ? 0 : Math.max(0, 1 - Math.abs(t - 0.323) / 0.022),
  };
  for (const [k, v] of Object.entries(vars)) o.plot.style.setProperty('--mh-' + k, v);
  const minute = (15 * 60 + 45 + 15 * Math.round(from)) % 1440;
  const two = (x) => String(x).padStart(2, '0');
  const prevDay = Math.round(from) < 33;
  write(o.start, (prevDay ? '04/14 ' : '04/15 ') + two(Math.floor(minute / 60)) + ':' + two(minute % 60));
  // A single readout follows the exact sample, then switches to the
  // next forecast only when the pointer crosses the dashed segment.
  const showTip =
    fade(t, 0.31, 0.33) * (1 - fade(t, 0.368, 0.383)) + fade(t, 0.475, 0.486) * (1 - fade(t, 0.497, 0.502));
  const predictTip = t > 0.43;
  write(o.tip, (predictTip ? estimate : outlet[Math.round(time)]).toFixed(2) + ' mm/s');
  vis(o.tip, showTip, `translate(-100%,-28%) scale(${minimal ? 1 : 0.82 + 0.18 * showTip})`, false);
  const row = [1, 0, 2][metric];
  Array.from(o.log.children).forEach((node, i) => (node.style.visibility = i === row ? '' : 'hidden'));
  vis(o.log, fade(t, 0.19, 0.257) * (1 - fade(t, 0.6, 0.65)), 'none', minimal);
}

function diagnose(o, t, T) {
  const movement = fraction(t, 0.566, 0.91);
  updateMill(o.model, movement);
  const focus = fade(t, 0.643, 0.754),
    expand = fade(t, 0.768, 0.899);
  const position = mix(0.12, 0.605, fade(t, 0.58, 0.714));
  o.signal.style.setProperty('--mh-trigger', pct(position));
  o.signal.style.setProperty('--mh-span', pct(0.033 + 0.22 * expand));
  o.signal.style.setProperty('--mh-heat', focus);
  // Cache the two held waveform views when scrubbing outside the zoom.
  if (o.magnification !== expand) {
    o.magnification = expand;
    let d = '';
    for (let i = 0; i <= 560; i++) {
      const x = i / 560,
        k = (x - 0.605) * (1 - 0.692 * expand) * 358;
      const ring = k < 0 ? 0 : Math.exp(-k / 11) * 77 * Math.cos(1.6 * k);
      const floor = 3 * Math.sin(1.7 * i) + 4 * Math.sin(4.53 * i) + 3 * Math.cos(2.3 * i);
      d += (i ? 'L' : 'M') + (x * 1000).toFixed(2) + ' ' + (100 + floor - ring).toFixed(2);
    }
    o.wave.setAttribute('d', d);
  }
  write(o.title, t < 0.698 ? T('球磨机 A', 'Mill A') : T('出料端轴承', 'Outlet bearing'));
  write(
    o.review,
    t < 0.698
      ? T('正在匹配预警测点', 'Matching alert to sensor')
      : t < 0.814
        ? T('振动冲击增强', 'Impact detected')
        : T('建议复查轴承外圈', 'Inspect the outer race'),
  );
  write(
    o.event,
    t < 0.706
      ? T('回放采样', 'Replaying signal')
      : t < 0.815
        ? T('发现瞬时冲击', 'Transient impact')
        : T('冲击局部放大', 'Impact detail'),
  );
}

export function updateMonitor(el, progress, minimal = false) {
  const o = (el.monitor ||= find(el));
  const t = minimal
    ? [0.14, 0.24, 0.35, 0.492, 0.675, 0.913][
        [0, 0.187, 0.273, 0.42, 0.576, 0.819].findLastIndex((v) => progress >= v)
      ]
    : progress;
  if (o.prev === t && o.minimal === minimal) return;
  o.prev = t;
  o.minimal = minimal;
  const T = (cn, en) => (o.en ? en : cn);
  const aim = fade(t, 0.005, 0.106),
    press = fade(t, 0.093, 0.115) * (1 - fade(t, 0.115, 0.139));
  const detail = fade(t, 0.155, 0.25),
    replay = fade(t, 0.56, 0.646);
  const mode =
    t < 0.156
      ? 'choose'
      : t < 0.288
        ? 'trend'
        : t < 0.449
          ? 'alert'
          : t < 0.536
            ? 'forecast'
            : t < 0.593
              ? 'alert'
              : 'locate';
  o.root.dataset.mode = mode;
  write(
    o.status,
    mode === 'choose'
      ? T('选择测点', 'Select sensor')
      : mode === 'trend'
        ? T('近 24 小时', 'Last 24 h')
        : mode === 'alert'
          ? T('预警回放', 'Replay alert')
          : mode === 'forecast'
            ? T('下次预测', 'Forecast')
            : T('冲击定位', 'Impact analysis'),
  );
  o.root.style.setProperty('--mh-detail', detail);
  o.root.style.setProperty('--mh-zoom', aim);
  o.root.style.setProperty('--mh-press', press);
  vis(
    o.strip,
    1 - fade(detail, 0.01, 0.565),
    `translateY(${-detail * 49}%) scale(${1 - 0.25 * detail})`,
    minimal,
  );
  vis(
    o.cursor,
    minimal ? 0 : 1 - fade(t, 0.124, 0.164),
    `translate(${(aim - 1) * 340}%,${(aim - 1) * 134}%) scale(${1 - 0.28 * press})`,
    minimal,
  );
  vis(o.hit, aim, `scale(${1 + 0.112 * aim - 0.075 * press})`, minimal);
  write(o.sensor, t < 0.125 ? T('球磨机 A', 'Mill A') : T('A · 出料端', 'A · Outlet'));
  vis(
    o.metrics,
    fade(detail, 0.53, 0.962) * (1 - fade(replay, 0.83, 1)),
    `translateY(${(1 - detail) * 33 - replay * 17}%)`,
    minimal,
  );
  vis(o.timeline, 1 - fade(replay, 0.84, 1), 'none', minimal);
  if (t < 0.65) trace(o, t, minimal);
  // Grow the mechanical view directly from the event under the cursor.
  vis(o.inspect, Number(replay > 0), 'none', minimal);
  o.inspect.style.clipPath = replay === 1 || minimal ? 'none' : `circle(${replay * 99}% at 68% 44%)`;
  if (t > 0.56) diagnose(o, t, T);
}
