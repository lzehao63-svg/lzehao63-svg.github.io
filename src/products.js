import { record, reveal } from './evidence.js?v=23';
import { icon } from './icons.js?v=18';
import { fade, fraction, mix } from './sequence.js?v=23';
import { mill, updateMill } from './mill.js?v=22';
import { drawing, updateDrawing } from './drawing.js?v=22';

const at = (root, s) => root.querySelector(s);
const list = (root, s, fn) => root.querySelectorAll(s).forEach(fn);
const each = (items, fn) => items.map(fn).join('');
const col = ['Aperture', 'AudioLines', 'Layers3', 'Waypoints'];
function cases(en) {
  const T = (a, b) => (en ? b : a);
  return [
    [
      T('纳米 AI', 'Nami AI'),
      T('批量修图', 'Batch photos'),
      T(['重复提交', '版本取舍', '异步交付'], ['Friction', 'Scope', 'Rollout']),
      T(
        [
          '穿搭博主一次要处理整组照片，却得逐张提交。高峰期排队时，用户还得守着页面等结果。',
          '我和研发、运营、客服核对高频反馈，推动团队把抠图优化延到下一版，先交付批量上传。',
          '我推动研发用异步队列处理整组照片，高峰时自动扩容。用户能查看进度，也能离开页面等完成通知。',
          '修图体验迭代后，单张图片平均处理时间从 4 分钟缩短到 2 分钟，页面跳出率降至 35.4%。',
        ],
        [
          'Fashion creators worked in sets but submitted one photo at a time. At peak hours they had to stay on the page.',
          'I reviewed feedback with support, operations and engineering. I proposed shipping batch upload before refining cutouts.',
          'We shipped an asynchronous queue with peak scaling, visible progress and a notification when the batch finished.',
          'After the editing updates, average processing time fell from 4 to 2 minutes per image. Bounce rate fell to 35.4%.',
        ],
      ),
      T(['−50%', '单张平均处理耗时'], ['−50%', 'Time per photo']),
    ],
    [
      T('设备健康平台', 'Equipment health'),
      T('球磨机预警', 'Mill alerts'),
      T(['异常追溯', '预警回放', '测点定位'], ['Blind spot', 'Replay', 'Locate']),
      T(
        [
          '工厂收到预警时，最新读数可能已经恢复正常。设备负责人需要知道哪里出过问题、什么时候发生。',
          '我把预警和测点、采样时间关联起来。选中红色峰值就能回看当时的读数，虚线单独显示预测值。',
          '我和算法、研发团队把趋势分析和冲击识别接入球磨机预警。即便总振动平稳，也能定位到出料端轴承。',
          '用历史实测数据回测。与沿用最近一次读数相比，次日振速预测的平均绝对误差降低了 29.7%。',
        ],
        [
          'By the time a plant manager sees an alert, readings can be normal again. Which bearing spiked, and when?',
          'I linked alerts to sensors and timestamps. The red peak reveals the recorded event. The dashed line is a forecast.',
          'I led the mill monitoring rollout. Pairing the overall trend with the signal isolates impacts at the outlet bearing.',
          'On historical readings, next-day vibration velocity forecasts cut mean absolute error by 29.7% versus using the last reading.',
        ],
      ),
      T(['−29.7%', '次日振速预测误差'], ['−29.7%', 'Next-day forecast error']),
    ],
    [
      T('机械 CAD', 'Mechanical CAD'),
      T('图纸转绘与改版', 'Drawing revisions'),
      T(['原图对照', '差异复核', '参数联动'], ['Compare', 'Review', 'Rebuild']),
      T(
        [
          'PDF 转成可编辑的图纸后，轮廓看起来一样，孔径符号和公差却可能有差异。工程师只能逐项重核。',
          '我把 DWG 回读放进转绘流程。滑动叠图对齐轮廓，红蓝两色标出缺失和多出的线条，供工程师复核。',
          '我用智能体串联识图、参数建模和改版校验。改中心孔时，两种视图同步更新，系统单列受影响的标注。',
          '在一次轴向尺寸试改中，系统比对改版前后的标注，工程师需复核的项目从全查 24 项缩到 15 项。',
        ],
        [
          'A converted drawing can look right while losing diameter or tolerance marks. Engineers had to recheck every dimension.',
          'I added a DWG readback step. A sliding overlay aligns the views, then red and blue reveal missing and extra lines.',
          'I linked feature extraction, parametric modeling and revision checks. Both views update together and affected notes surface.',
          'In an axial revision test, comparing annotations before and after the change narrowed manual review from 24 items to 15.',
        ],
      ),
      T(['−37.5%', '试改复核项'], ['−37.5%', 'Manual review items']),
    ],
    [
      T('笔墨写作', 'Bimo AI'),
      T('长文创作', 'Long-form writing'),
      T(['留存分析', '提纲前置', '分段生成'], ['Retention', 'Outline', 'Revise']),
      T(
        [
          '长文一次生成，方向偏了就得重来。我从行为数据里发现，完成提纲的作者更愿意第二天回来。',
          '我把提纲前置。作者先定章节和叙事角度，再选一段扩写或改写，已经认可的段落可以保留。',
          '我按章节给模型传入写作目标、前文和文体。这里重写助跑触球的细节，开头和结尾原样保留。',
          '提纲和分段写作功能迭代期间，产品次日留存率从 18% 升至 26%，转化率从 7% 升至近 9%。',
        ],
        [
          'A wrong turn could mean restarting an entire draft. I found that writers who finished an outline came back more often.',
          'I moved outlining to the start. Writers set the structure, then expand or revise a passage without losing approved text.',
          'I gave the model section goals, context and style. Watch the run-up change while the opening and ending stay intact.',
          'During these releases, next-day retention rose from 18% to 26%. Conversion rose from 7% to nearly 9%.',
        ],
      ),
      T(['+8', '个百分点 · 次日留存率'], ['+8 pp', 'Next-day retention']),
    ],
  ];
}

function nami(T) {
  const labels = T(['准备', '助跑', '触球'], ['Set-up', 'Run-up', 'Strike']);
  return `<section class="batch">
    <div class="batchInner">
    <div class="queueInfo"><div><small>LEEZY 10 &nbsp; / &nbsp; ${T('比赛日组图', 'Match day')}</small><h3>${T('批量高清放大', 'Batch upscale')}</h3></div><span></span></div>
    <div class="queue">${each(
      ['back', 'run', 'boot'],
      (
        file,
        i,
      ) => `<div class="job"><div><img src="./assets/angles/${file}.webp" alt=""/><i>${icon('Check')}</i></div>
     <p><b>0${i + 1} &nbsp; ${labels[i]}</b><span></span></p><div class="jobLine"><i></i></div></div>`,
    )}</div>
    <div class="queueFoot"><span></span><strong></strong></div>
    <div class="batchProgress"><i></i></div></div>
  </section>`;
}
function animateBatch(el, t, en) {
  const T = (a, b) => (en ? b : a);
  let count = 0,
    total = 0;
  list(el, '.job', (job, i) => {
    const p = fade(t, [0.025, 0.12, 0.21][i], [0.64, 0.8, 0.94][i]);
    total += p;
    if (p === 1) count++;
    job.style.setProperty('--done', p);
    job.classList.toggle('ready', p === 1);
    at(job, 'p span').textContent =
      p === 1 ? T('已完成', 'Ready') : p === 0 ? T('排队中', 'Queued') : T('处理中', 'Processing');
  });
  at(el, '.queueInfo span').textContent = count + ' / 3 ' + T('已完成', 'ready');
  at(el, '.batchProgress i').style.transform = `scaleX(${total / 3})`;
  at(el, '.queueFoot span').textContent =
    count === 3
      ? T('组图已处理完成，已发送通知', 'Photos ready. Notification sent.')
      : T('后台处理中，完成后将发送通知', 'Processing in the background. We’ll notify you when ready.');
  at(el, '.queueFoot strong').textContent = Math.floor((total / 3) * 100) + '%';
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
  return each(cases(lang), ([name, label, phases, notes, [number, metric]], i) => {
    const capture = record(i, lang);
    return `<article class="project" data-case="${i}" aria-label="${name}">
    <div class="product">
     <header class="appBar"><div class="appName"><i>${icon(col[i])}</i><h2>${name}</h2><em></em><span>${label}</span></div>
      <div class="demoTag">${capture.label}<b>0${i + 1}</b> / 04</div></header>
     <div class="desk">${capture.ui}${[nami, plant, blueprint, article][i](T)}</div>
     <footer class="playByPlay">
      <div class="stageName">
       <div class="steps">${each(phases, (step, k) => `<span>${step}</span>${k < 2 ? icon('ChevronRight') : ''}`)}</div>
       <div class="outcome"><strong>${number}</strong><span>${metric}</span></div>
      </div>
      <div class="decision">${each(notes, (str) => `<p>${str}</p>`)}</div>
      <div class="demoProgress"><i></i></div>
     </footer>
    </div></article>`;
  });
}
const starts = [0, 0.207, 0.513, 0.841];
export function updateProduct(el, t, lang, minimal) {
  const idx = +el.dataset.case;
  const stage = starts.findLastIndex((p) => p <= t);
  list(el, '.steps span', (v, i) => {
    v.classList.toggle('focus', i === stage);
    v.classList.toggle('past', i < stage);
  });
  list(el, '.decision p', (v, i) => {
    const exit = i === 3 ? 0 : fade(t, starts[i + 1] - 0.012, starts[i + 1] + 0.012);
    const arrive = i === 0 ? 1 : fade(t, starts[i] - 0.012, starts[i] + 0.012);
    v.style.opacity = arrive * (1 - exit);
    v.style.transform = minimal ? 'none' : `translate3d(0,${(1 - arrive) * -8 - 8 * exit}px,0)`;
  });
  const score = fade(t, 0.811, 0.862);
  at(el, '.steps').style.opacity = 1 - fade(score, 0, 0.52);
  const out = at(el, '.outcome');
  out.style.opacity = fade(score, 0.36, 1);
  out.style.transform = minimal ? 'none' : `translateY(${(1 - score) * 12}px)`;
  at(el, '.demoProgress i').style.transform = `scaleX(${t})`;
  reveal(el, idx, t, minimal);
  const s = fraction(t, 0.495, 0.867);
  const frame = minimal ? Math.round(s * 4) / 4 : s;
  if (el.demoFrame !== frame || el.vertical !== innerWidth / innerHeight < 0.95) {
    el.demoFrame = frame;
    el.vertical = innerWidth / innerHeight < 0.95;
    [animateBatch, animatePlant, animateDrawing, animateArticle][idx](el, frame, !!lang);
  }
}
