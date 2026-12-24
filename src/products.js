import { icon } from './icons.js?v=18';
import { fade, fraction, clip, mix } from './sequence.js?v=22';
import { mill, updateMill } from './mill.js?v=22';
import { drawing, updateDrawing } from './drawing.js?v=22';

const at = (root, s) => root.querySelector(s);
const list = (root, s, fn) => root.querySelectorAll(s).forEach(fn);
const each = (items, fn) => items.map(fn).join('');
const col = ['Aperture', 'AudioLines', 'Layers3', 'Waypoints'];
const covers = ['kick-wide', 'angles/boot', 'angles/chase', 'angles/net'];
const shots = [0, 1.8, 2.49, 3.37, 4.33];
const tcode = (s) => '00:0' + Math.floor(s) + '.' + String(Math.floor(s * 100) % 100).padStart(2, '0');
const indexOf = (p) => (p < 0.32 ? 0 : p < 0.65 ? 1 : 2);

function cases(en) {
  const T = (a, b) => (en ? b : a);
  return [
    [
      T('纳米 AI', 'Nami AI'),
      T('第 90 分钟', 'The 90th minute'),
      T(['拆分脚本', '协作分镜', '合成预览'], ['Script', 'Storyboard', 'Preview']),
      T(
        [
          '我把任意球脚本拆成独立镜头，给每段画面和配音分配同一个镜头号。',
          '脚本、分镜和配音可以并行制作。修改一个镜头，只更新和它关联的素材。',
          '确认分镜后，整批任务转到后台合成。成片就绪后，创作者可以直接回看。',
        ],
        [
          'I split the free kick into shots and linked each visual and voice track by shot ID.',
          'The team can work in parallel. Editing one shot only affects the assets linked to it.',
          'After sign-off, the batch renders in the background. The team can review the completed cut.',
        ],
      ),
    ],
    [
      T('设备健康平台', 'Equipment health'),
      T('球磨机', 'Ball mill'),
      T(['整机监测', '捕捉冲击', '定位轴承'], ['Overview', 'Detect impact', 'Locate bearing']),
      T(
        [
          '总振动趋势平稳时，局部冲击仍可能被掩盖。我把整机趋势和测点波形放在同一个时间轴上。',
          '异常峰值出现时，系统保留冲击前后的波形，方便工程师区分持续振动和瞬时冲击。',
          '预警关联到出料端轴承，现场能带着测点位置和波形证据安排针对性检查。',
        ],
        [
          'A stable overall trend can hide a local impact. I aligned the machine trend with the raw sensor signal.',
          'The monitor keeps a window on both sides of the peak so engineers can inspect a brief impulse.',
          'The alert locates the outlet bearing and retains the waveform for a targeted inspection.',
        ],
      ),
    ],
    [
      T('机械 CAD', 'Mechanical CAD'),
      T('法兰盘', 'Flange'),
      T(['识别约束', '联动改图', '几何校验'], ['Constraints', 'Rebuild', 'Verify']),
      T(
        [
          '我把识图与建模分开。智能体提取孔径、孔位和公差，几何约束交给 CAD 求解。',
          '修改中心孔径时，同一组参数驱动平面图和立体模型，安装孔的位置保持不变。',
          '回读生成后的几何尺寸，比对孔位和公差。歧义标注单独交给工程师复核。',
        ],
        [
          'The agent reads dimensions and tolerances. The CAD engine solves their geometric constraints.',
          'One bore parameter drives both views. The bolt circle stays fixed as the bore widens.',
          'I verify dimensions and tolerances against the rebuilt geometry and flag ambiguous notes for review.',
        ],
      ),
    ],
    [
      T('笔墨写作', 'Bimo AI'),
      T('运动随笔', 'Match notes'),
      T(['确定提纲', '分段扩写', '局部重写'], ['Outline', 'Draft', 'Revise']),
      T(
        [
          '我把提纲放在成稿之前，让作者先确定文章的节奏和叙事视角。',
          '按章节传入写作目标、前文与文体要求，让不同段落保持同一个叙事视角。',
          '只把选中段落交给模型重写，已经确认的开头和结尾原样保留。',
        ],
        [
          'I moved the outline ahead of generation so the author controls the pacing and point of view.',
          'Section goals, surrounding text and style keep the voice consistent across the draft.',
          'Only the selected paragraph changes. The approved opening and ending stay intact.',
        ],
      ),
    ],
  ];
}
function nami(T) {
  const names = T(['助跑', '触球', '追球', '入网'], ['Run-up', 'Strike', 'Flight', 'Goal']);
  const notes = T(
    ['背后跟拍', '脚下特写', '越过人墙', '球网回弹'],
    ['Follow', 'Boot detail', 'Over the wall', 'Net ripple'],
  );
  return `<div class="cutRoom">
  <section class="viewfinder">
   <div class="rawCut">${each(covers, (x, i) => `<img data-still="${i}" alt="" src="./assets/${x}.webp"/>`)}
    <video muted playsinline preload="none" disablepictureinpicture></video>
   </div>
   <div class="cropMarks"></div>
   <strong class="takeNo"></strong>
   <span class="tc"></span>
   <div class="shotCopy">${T('第 90 分钟', 'The 90th minute')}<small>LEEZY &nbsp; / &nbsp; 10</small></div>
  </section>
  <section class="bin">
   <h3>${icon('Layers3')}${T('分镜脚本', 'Storyboard')}<small></small></h3>
   <div class="takes">${each(
     names,
     (s, i) => `<div class="takeRow">
     <div class="still" style="background-image:url('./assets/${covers[i]}.webp')"><b>0${i + 1}</b></div>
     <div class="shotName"><strong>${s}</strong><small>${notes[i]}</small></div>
     <i>${icon('Check')}</i></div>`,
   )}</div>
  </section>
  <section class="editTrack">
   <div class="clips">
   <div class="ruler">${each([0, 1, 2, 3, 4], (v) => `<span style="left:${(v / 4.33) * 100}%">00:0${v}</span>`)}</div>
   <div class="films">${each(names, (s, i) => `<div style="flex:${shots[i + 1] - shots[i]};--image:url('./assets/${covers[i]}.webp')"><span>${s}</span></div>`)}</div>
   <div class="trackSound"><svg class="soundGraph" viewBox="0 0 1000 100" preserveAspectRatio="none"><path/></svg></div>
   <div class="needle"></div>
   </div>
  </section>
 </div>`;
}
function animateCut(el, t, en, minimal) {
  const u = fade(t, 0.52, 0.99),
    clock = 4.33 * u;
  const selected =
    t < 0.52
      ? Math.min(3, Math.floor(t / 0.13))
      : shots.reduce((idx, stamp, i) => (clock >= stamp ? i : idx), 0);
  const focus = Math.min(3, selected);
  const count = [0, 1, 2, 3].filter((i) => t >= 0.108 + i * 0.105).length;
  const time = t < 0.52 ? shots[focus] * (1 - fade(t, 0.465, 0.52)) : clock;
  const video = at(el, 'video');

  // Seek a local blob so scrubbing works even on hosts without byte ranges.
  // Coalesce seeks while the decoder is busy, keeping the last frame visible.
  if (!minimal && !video.sync) {
    video.preload = 'auto';
    video.muted = true;
    let requested = 0;
    video.sync = () => {
      if (video.seeking || video.readyState < 1 || Math.abs(requested - video.desired) < 0.02) return;
      requested = video.desired;
      video.currentTime = requested;
    };
    video.addEventListener('loadedmetadata', video.sync);
    video.addEventListener('seeked', video.sync);
    video.addEventListener('loadeddata', () => {
      video.loaded = true;
      video.style.opacity = video.blend;
    });
    fetch(new URL('../assets/kick-wide.mp4', import.meta.url))
      .then((r) => {
        if (!r.ok) throw Error(String(r.status));
        return r.blob();
      })
      .then((blob) => {
        video.src = URL.createObjectURL(blob);
      })
      .catch(() => {
        video.src = './assets/kick-wide.mp4';
      });
  }
  video.desired = clock;
  video.blend = minimal ? 0 : fade(t, 0.515, 0.565);
  if (!minimal) video.sync?.();
  video.style.opacity = video.loaded ? video.blend : 0;
  list(el, '.rawCut img', (v, i) => {
    v.style.opacity = i === 0 ? 1 : fade(t, 0.13 * i - 0.022, 0.13 * i + 0.018) * (1 - fade(t, 0.49, 0.535));
  });
  at(el, '.shotCopy').style.opacity = 1 - fade(t, 0.03, 0.145);
  at(el, '.bin h3 small').textContent = Math.round(count) + ' / 4';
  at(el, '.takeNo').textContent = 'SHOT  0' + (focus + 1);
  at(el, '.tc').textContent = tcode(time);
  list(el, '.takeRow', (row, i) => {
    const g = fade(t, i * 0.1, 0.1 + i * 0.1);
    row.style.setProperty('--g', g);
    row.style.setProperty('--check', fade(t, 0.06 + i * 0.105, 0.16 + i * 0.105));
    row.classList.toggle('on', i === focus);
  });
  list(el, '.films div', (v, i) => {
    v.style.setProperty('--ready', fade(t, 0.07 + i * 0.11, 0.19 + i * 0.11));
    v.classList.toggle('on', i === focus);
  });
  at(el, '.needle').style.left = clip(time / 4.33) * 100 + '%';
  at(el, '.soundGraph').style.clipPath = `inset(0 ${(1 - fade(t, 0.035, 0.515)) * 100}% 0 0)`;
}
function plant(T) {
  return `<section class="plant">
 <div class="plantScene">${mill(T(false, true))}</div>
 <div class="analysis">
 <h3>${icon('Radar')}${T('振动监测', 'Vibration')}</h3>
 <div class="trendTitle">${T('总振动趋势', 'Overall trend')}<em>${T('平稳', 'Steady')}</em></div>
 <svg class="trend" viewBox="0 0 300 60" preserveAspectRatio="none">
 <path d="${Array.from({ length: 151 }, (_, i) => (i ? 'L' : 'M') + i * 2 + ' ' + (29 + 5 * Math.sin(i * 0.22) + 2 * Math.sin(i * 3.53) + 3 * Math.sin(i * 6.9))).join('')}" fill="none" stroke="currentColor" stroke-width="2"/></svg>
 <div class="readout"><i>${icon('Target')}</i><div><b></b><small></small></div></div>
 <div class="channels">${each(T(['进料端', '传动端', '出料端'], ['Inlet', 'Drive', 'Outlet']), (x) => `<div><i></i>${x}</div>`)}</div></div>
 <div class="signal">
 <div class="signalTitle">${T('出料端轴承', 'Outlet bearing')} <i></i> ${T('时域波形', 'Waveform')}<b></b></div>
 <div class="plot">
 <span class="band"></span>
 <svg class="soundGraph" viewBox="0 0 1000 100" preserveAspectRatio="none"><path/></svg>
 <div class="trace"></div></div>
 </div>
 </section>`;
}
function animatePlant(el, t, en) {
  updateMill(at(el, '.plantScene>svg'), t);
  const signal = fade(t, 0.354, 0.46),
    detail = fade(t, 0.55, 0.86);
  const play = mix(0.1, 0.605, fade(t, 0, 0.41));
  el.style.setProperty('--alarm', signal);
  el.style.setProperty('--trace', play * 100 + '%');
  el.classList.toggle('abnormal', t > 0.4);
  el.classList.toggle('isolated', t > 0.65);
  at(el, '.signalTitle b').textContent =
    t < 0.4
      ? en
        ? 'Monitoring'
        : '连续采样'
      : t < 0.65
        ? en
          ? 'Impact detected'
          : '捕捉到瞬时冲击'
        : en
          ? 'Impact replay'
          : '冲击片段回放';
  at(el, '.readout b').textContent =
    t < 0.4
      ? en
        ? 'Monitoring'
        : '测点监测中'
      : t < 0.65
        ? en
          ? 'Local impact'
          : '局部冲击'
        : en
          ? 'Outlet bearing'
          : '出料端轴承';
  at(el, '.readout small').textContent =
    t < 0.4
      ? en
        ? 'All sensors online'
        : '全部测点在线'
      : t < 0.65
        ? en
          ? 'Checking the signal'
          : '分析异常波形'
        : en
          ? 'Inspect the outer ring'
          : '建议检查外圈';
  at(el, '.soundGraph path').setAttribute('d', wave(1, detail));
}
export function wave(blend, detail = 0) {
  let d = '';
  for (let j = 0; j <= 460; j++) {
    const x = j / 460,
      k = (x - 0.605) * (1 - 0.68 * detail) * 370;
    const z = Math.cos(j * 0.981) * Math.sin(j * 0.19);
    const a =
      (4 + 31 * Math.pow(Math.abs(Math.sin(x * 15) * Math.cos(x * 31)), 0.74)) *
      (0.54 + 0.44 * z) *
      (j % 2 ? -1 : 1);
    const ring = k < 0 ? 0.08 * Math.exp(k / 6) : Math.exp(-k / 13);
    const b = Math.sin(j * 2.51) * 2 + 4.2 * z + ring * (43 * Math.cos(k * 1.1) + 6 * Math.sin(k * 0.29));
    d += (j ? 'L' : 'M') + (1000 * x).toFixed(2) + ' ' + (50 - mix(a, b, blend)).toFixed(1);
  }
  return d;
}
function blueprint(T) {
  return `<section class="blueprint">
 <div class="blueCanvas"></div>
 <div class="spec">
 <h3>${icon('Layers3')}${T('几何约束', 'Constraints')}</h3>
 <div class="params">
 ${each(
   [
     [T('中心孔径', 'Bore'), 'Ø40'],
     [T('尺寸公差', 'Tolerance'), 'H7'],
     [T('法兰外径', 'Outside'), 'Ø160'],
     [T('安装孔', 'Bolt holes'), '6 × Ø12'],
   ],
   ([a, b]) => `<div><span>${a}</span><strong>${b}</strong></div>`,
 )}
 </div>
 <div class="ramp"><i></i></div>
 <div class="verify">${icon('BadgeCheck')}<span></span></div>
 </div>
 </section>`;
}
function animateDrawing(el, t, en) {
  const panel = at(el, '.blueCanvas'),
    vertical = innerWidth / innerHeight < 0.95;
  if (!panel.firstChild || panel.vertical !== vertical) {
    panel.innerHTML = drawing(en, vertical);
    panel.vertical = vertical;
  }
  updateDrawing(at(panel, 'svg'), t);
  const d = fade(t, 0.42, 0.72);
  at(el, '.params strong').textContent = 'Ø' + Math.round(40 + 16 * d);
  el.style.setProperty('--bore', d);
  at(el, '.verify span').textContent =
    t < 0.25
      ? en
        ? 'Reading features'
        : '识别几何特征'
      : t < 0.42
        ? en
          ? 'Building solid'
          : '建立立体模型'
        : t < 0.74
          ? en
            ? 'Views linked'
            : '双视图联动'
          : en
            ? 'Tolerance preserved'
            : '公差校验通过';
  el.classList.toggle('verified', t > 0.74);
}
function article(T) {
  const names = T(['观察球门', '助跑触球', '球入网后'], ['The goal', 'The run-up', 'The net']);
  return `<section class="articleEdit">
 <aside><h3>${icon('Waypoints')}${T('文章提纲', 'Outline')}</h3>
 <div class="outline">${each(names, (s, i) => `<div><i>0${i + 1}</i>${s}</div>`)}</div>
 <p>${T('第一人称', 'First person')}<br/>${T('现场纪实', 'Match report')}</p></aside>
 <div class="manuscript"><div class="sheet">
 <div class="proseHero"></div>
 <h3>${T('罚球前的几秒', 'Before the kick')}</h3>
 <div class="prose">${each(names, (_, i) => `<p><span></span></p>`)}</div>
 </div></div>
 <div class="rewrite">${icon('BrainCircuit')}<b></b></div>
 </section>`;
}
function animateArticle(el, t, en) {
  const a = en
    ? [
        'I look up. The keeper edges left, leaving a sliver of space by the far post.',
        'I run up and kick the ball over the wall.',
        'The net bulges. Only then do I hear the crowd.',
        'My left foot plants. The ball curls over the wall and past the keeper’s glove.',
      ]
    : [
        '我抬头看了一眼球门。门将往左挪了半步，远角露出一条缝。',
        '我开始助跑，一脚把球踢过了人墙。',
        '球网兜住了球。我这才听见看台上的欢呼。',
        '左脚踩实，右脚内侧擦过球面。球绕过人墙，贴着门将的指尖拐进远角。',
      ];
  const writing = t > 0.73,
    select = fade(t, 0.596, 0.68) * (1 - fade(t, 0.935, 1));
  const pos = [
    fraction(t, 0.11, 0.27),
    writing ? fraction(t, 0.73, 0.965) : fraction(t, 0.27, 0.46),
    fraction(t, 0.46, 0.58),
  ];
  const active = t < 0.27 ? 0 : t < 0.46 || t > 0.595 ? 1 : 2;
  list(el, '.outline div', (e, i) => {
    e.classList.toggle('on', i === active);
    e.style.opacity = 0.45 + 0.55 * fade(t, i * 0.045, i * 0.045 + 0.1);
  });
  list(el, '.prose p', (e, i) => {
    const str = a[i === 1 && writing ? 3 : i],
      p = pos[i];
    const visible = Math.ceil(str.length * p);
    e.firstElementChild.textContent = str.slice(0, visible);
    e.style.setProperty('--unwritten', 1 - fade(t, [0.1, 0.265, 0.455][i], [0.13, 0.295, 0.485][i]));
    e.style.setProperty('--length', [0.89, 0.84, 0.58][i]);
    if (i === 1)
      e.firstElementChild.style.opacity = 1 - 0.88 * fade(t, 0.697, 0.729) * (1 - fade(t, 0.73, 0.754));
    e.classList.toggle('typing', p > 0 && p < 1);
    if (i === 1) e.firstElementChild.style.backgroundColor = `rgba(238,188,96,${select * 0.44})`;
  });
  const pop = at(el, '.rewrite');
  pop.style.opacity = fade(t, 0.55, 0.64);
  pop.querySelector('b').textContent =
    t < 0.72
      ? en
        ? 'Rewrite selection'
        : '仅改写选中段落'
      : t < 0.96
        ? en
          ? 'Revising'
          : '正在改写细节'
        : en
          ? 'Revision saved'
          : '改写已保存';
}
export function screens(lang) {
  const T = (a, b) => (lang ? b : a);
  return each(
    cases(lang),
    ([name, label, phases, notes], i) => `<article class="project" data-case="${i}" aria-label="${name}">
 <div class="product">
 <header class="appBar"><div class="appName"><i>${icon(col[i])}</i><h2>${name}</h2><em></em><span>${label}</span></div>
 <div class="demoTag">${T('界面演示', 'UI demo')}<b>0${i + 1}</b> / 04</div></header>
 <div class="desk">${[nami, plant, blueprint, article][i](T)}</div>
 <footer class="playByPlay">
 <div class="steps">${each(phases, (step, k) => `<span>${step}</span>${k < 2 ? icon('ChevronRight') : ''}`)}</div>
 <div class="decision">${each(notes, (str) => `<p>${str}</p>`)}</div>
 <div class="demoProgress"><i></i></div></footer>
 </div>
 </article>`,
  );
}
export function updateProduct(el, t, lang, minimal) {
  const idx = +el.dataset.case;
  const stage = indexOf(t);
  const labels = el.querySelectorAll('.steps span');
  labels.forEach((v, i) => {
    v.classList.toggle('focus', i === stage);
    v.classList.toggle('past', i < stage);
  });
  list(el, '.decision p', (v, i) => {
    const exit = i === 2 ? 0 : fade(t, [0.282, 0.612][i], [0.326, 0.656][i]);
    const arrive = i === 0 ? 1 : fade(t, [0, 0.323, 0.653][i], [0, 0.362, 0.692][i]);
    v.style.opacity = arrive * (1 - exit);
    v.style.transform = minimal ? 'none' : `translate3d(0,${10 * (1 - arrive - exit)}px,0)`;
  });
  at(el, '.demoProgress i').style.transform = `scaleX(${t})`;
  if (idx === 0 && !at(el, '.soundGraph path').hasAttribute('d'))
    at(el, '.soundGraph path').setAttribute('d', wave(0));
  [animateCut, animatePlant, animateDrawing, animateArticle][idx](el, t, !!lang, minimal);
}
