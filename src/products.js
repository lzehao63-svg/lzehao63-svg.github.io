import { swarmRecord, updateSwarm } from './swarm.js?v=26';
import { monitorRecord, updateMonitor } from './monitor.js?v=26';
import { cadRecord, updateCad } from './cad.js?v=26';
import { writerRecord, updateWriter } from './writer.js?v=26';
import { icon } from './icons.js?v=25';
import { fade, mix } from './sequence.js?v=26';

const builders = [swarmRecord, monitorRecord, cadRecord, writerRecord];
const renderers = [updateSwarm, updateMonitor, updateCad, updateWriter];

const at = (root, s) => root.querySelector(s);
const list = (root, s, fn) => root.querySelectorAll(s).forEach(fn);
const each = (items, fn) => items.map(fn).join('');
const col = ['BrainCircuit', 'AudioLines', 'Layers3', 'Waypoints'];
function cases(en) {
  const T = (a, b) => (en ? b : a);
  return [
    [
      T('纳米 AI', 'Nami AI'),
      T('蜂群智能体', 'Agent swarm'),
      T(['提出需求', '拆解任务', '检索复核'], ['Brief', 'Plan', 'Research']),
      T(
        [
          '一份报告往往要几个人一起核对。调研时我发现，只分享成稿，接手的人还得重新找依据。',
          '我设计了共享任务方案。规划智能体把问题拆成六项，团队可以直接按研究方向分工。',
          '设计查纹样出处，运营看市场反馈。我的方案把分工和检索记录放在一起，换人接手时不用从头查。',
          '我把复核入口放在报告结论旁。对凤冠冰箱贴的配色有疑问，选中这句话就能回到对应原文。',
        ],
        [
          'Reviewers had to repeat searches when teammates shared only the final report.',
          'I designed a shared review plan. Teams could divide the six research tasks as soon as the planner outlined them.',
          'Designers could verify motifs and marketers could check demand, sharing the same search history.',
          'In my proposal a reviewer can trace the crown’s colors back to the source without reopening the whole study.',
        ],
      ),
      T(['56', '条检索结果 · 1 份图文报告'], ['56', 'results · 1 illustrated report']),
    ],
    [
      T('设备健康平台', 'Equipment health'),
      T('球磨机预警', 'Mill alerts'),
      T(['选择测点', '预警回放', '诊断定位'], ['Blind spot', 'Replay', 'Locate']),
      T(
        [
          '工厂收到预警时，最新读数可能已经恢复正常。设备负责人需要知道哪里出过问题、什么时候发生。',
          '我让每条预警都能回到触发时刻。选中峰值就能对比当时和现在的读数，虚线标出下次预测。',
          '我和算法团队把振动趋势、冲击波形和轴承位置关联起来。点开预警就能定位出料端，缩小现场排查范围。',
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
      T(['转绘对照', '差异复核', '参数联动'], ['Compare', 'Review', 'Rebuild']),
      T(
        [
          'PDF 转成可编辑的图纸后，轮廓看起来一样，孔径符号和公差却可能有差异。工程师只能逐项重核。',
          '我加入 DWG 回读校验。把回读图与原图对齐后，工程师能直接看到安装孔标注里漏掉的直径符号。',
          '我用智能体串联识图、参数建模和改版校验。改中心孔时，两种视图同步更新，系统单列受影响的标注。',
          '在一次轴向尺寸试改中，系统比对改版前后的标注，工程师需复核的项目从全查 24 项缩到 15 项。',
        ],
        [
          'A converted drawing can look right while losing diameter or tolerance marks. Engineers had to recheck every dimension.',
          'I added DWG readback to the conversion. Aligning the two drawings exposes the missing diameter sign on the mounting holes.',
          'I linked feature extraction, parametric modeling and revision checks. Both views update together and affected notes surface.',
          'In an axial revision test, comparing annotations before and after the change narrowed manual review from 24 items to 15.',
        ],
      ),
      T(['−37.5%', '试改复核项'], ['−37.5%', 'Manual review items']),
    ],
    [
      T('笔墨写作', 'Bimo AI'),
      T('长文创作', 'Long-form writing'),
      T(['写作目标', '提纲生成', '选段扩写'], ['Brief', 'Outline', 'Revise']),
      T(
        [
          '长文一次生成，方向偏了就得重来。我从行为数据里发现，完成提纲的作者更愿意第二天回来。',
          '我把提纲前置。作者先定章节和叙事角度，再选一段扩写或改写，已经认可的段落可以保留。',
          '我按章节给模型传入写作目标、前文和文体。这里补写旧书里那张车票的来历，开头和结尾原样保留。',
          '提纲和分段写作功能迭代期间，产品次日留存率从 18% 升至 26%，转化率从 7% 升至近 9%。',
        ],
        [
          'A wrong turn could mean restarting an entire draft. I found that writers who finished an outline came back more often.',
          'I moved outlining to the start. Writers set the structure, then expand or revise a passage without losing approved text.',
          'I gave the model section goals, context and style. Watch the description of the ticket change while the opening and ending stay intact.',
          'During these releases, next-day retention rose from 18% to 26%. Conversion rose from 7% to nearly 9%.',
        ],
      ),
      T(['+8', '个百分点 · 次日留存率'], ['+8 pp', 'Next-day retention']),
    ],
  ];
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
export function screens(lang) {
  return each(cases(lang), ([name, label, phases, notes, [number, metric]], i) => {
    const capture = builders[i](lang);
    return `<article class="project" data-case="${i}" aria-label="${name}">
    <div class="product">
     <header class="appBar"><div class="appName"><i>${icon(col[i])}</i><h2>${name}</h2><em></em><span>${label}</span></div>
      <div class="demoTag">${capture.label}<b>0${i + 1}</b> / 04</div></header>
     <div class="desk">${capture.ui}</div>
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
const stages = [
  [0, 0.217, 0.429, 0.818],
  [0, 0.226, 0.576, 0.848],
  [0, 0.22, 0.49, 0.835],
  [0, 0.205, 0.506, 0.862],
];
export function updateProduct(el, t, lang, minimal) {
  const idx = +el.dataset.case;
  const starts = stages[idx];
  const stage = starts.findLastIndex((p) => p <= t);
  list(el, '.steps span', (v, i) => {
    v.classList.toggle('focus', i === stage);
    v.classList.toggle('past', i < stage);
  });
  list(el, '.decision p', (v, i) => {
    // Show one caption at a time when the wheel stops mid-change.
    const exit = i === 3 ? 0 : fade(t, starts[i + 1] - 0.012, starts[i + 1] + 0.012);
    const arrive = i === 0 ? 1 : fade(t, starts[i] - 0.012, starts[i] + 0.012);
    v.style.opacity = Number(stage === i);
    const offset = i === stage ? 1 - arrive - exit : 0;
    v.style.transform = minimal ? 'none' : `translate3d(0,${offset * 16}px,0)`;
  });
  const score = fade(t, starts[3] - 0.03, starts[3] + 0.021);
  const steps = at(el, '.steps');
  steps.style.opacity = Number(stage < 3);
  steps.style.transform = minimal ? 'none' : `translateY(${-score * 15}px)`;
  const out = at(el, '.outcome');
  out.style.opacity = Number(stage === 3);
  out.style.transform = minimal ? 'none' : `translateY(${(1 - score) * 12}px)`;
  at(el, '.demoProgress i').style.transform = `scaleX(${t})`;
  renderers[idx](el, t, minimal);
}
