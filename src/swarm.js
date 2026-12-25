import { icon } from './icons.js?v=25';
import { fade, fraction } from './sequence.js?v=26';

// bot.n.cn/share/mcp?id=8v9yv1. The source has three roles and six
// searches. Zoom stops highlight actual passages in three of those searches.
// Coordinates are fractions of the unmodified 660 × 734 search pane.
const sources = [
  ['heritage', 0.451, 0.161, 0.432, 0.512],
  ['design', 0.619, 0.074, 0.512, 0.602],
  ['feedback', 0.563, 0.092, 0.602, 0.718],
];
// The same task nodes fan out from the planner, compress into search
// controls and feed the completed findings to the report agent.
function branches(vertical) {
  return `<svg class="routes ${vertical ? 'tall' : 'wide'}" viewBox="0 0 100 100" preserveAspectRatio="none">
    ${map(Array(6).fill(0), (_, i) => {
      const y = vertical ? 21.75 + 13.5 * i : 30.75 + 25.5 * Math.floor(i / 2);
      const x = vertical ? 21 : i % 2 ? 63 : 37;
      const d = vertical
        ? `M6 55.5 C13 55.5 10 ${y} ${x} ${y}`
        : `M50 56.25 C${i % 2 ? 58 : 42} 56.25 ${i % 2 ? 54 : 46} ${y} ${x} ${y}`;
      return `<path d="${d}" pathLength="1"/>`;
    })}
  </svg>`;
}
const roles = ['ListTree', 'Search', 'FilePenLine'];
const map = (arr, fn) => arr.map(fn).join('');
const shot = (name, w, h) =>
  `<img width="${w}" height="${h}" src="./assets/work/swarm/${name}.webp" alt="" decoding="async">`;
const mark = () => `<span class="namiLogo">${shot('chrome', 1440, 64)}</span>`;

export function swarmRecord(en) {
  const T = (cn, english) => (en ? english : cn);
  const prompt = T(
    '故宫“国潮”文创如何平衡文化传承与现代审美？',
    'How can Palace Museum gifts mix heritage and modern design?',
  );
  const titles = T(['任务规划', '深度搜索', '生成报告'], ['Planning', 'Deep search', 'Report']);
  const tasks = T(
    [
      ['产品定位', '梳理设计理念和产品线'],
      ['文物元素', '追溯纹样与历史典故'],
      ['现代审美', '分析配色、造型与功能'],
      ['市场反馈', '对比代表产品与用户评价'],
      ['设计团队', '了解专家如何参与创作'],
      ['行业评价', '查阅专业评论与学术研究'],
    ],
    [
      ['Products', 'Map the product lines'],
      ['Heritage', 'Trace motifs to objects'],
      ['Design', 'Study form and function'],
      ['Market', 'Compare buyer feedback'],
      ['Team', 'Check expert involvement'],
      ['Reviews', 'Read academic studies'],
    ],
  );
  const findings = T(
    [
      ['瓷器纹样', '御膳房系列餐具', '简化纹样的线条，保留原有配色。'],
      ['凤冠冰箱贴', '故宫红与宝石蓝', '用两种主色保留凤冠的辨识度。'],
      ['朝珠耳机', '从装饰到控制器', '把朝珠背部的“背云”做成耳机控制器。'],
    ],
    [
      ['Porcelain', 'Palace tableware', 'Simpler lines preserve the original colors.'],
      ['Crown magnet', 'Red and sapphire', 'Two colors make the crown instantly recognizable.'],
      ['Bead earphones', 'A wearable control', 'The pendant on the back becomes an audio control.'],
    ],
  );
  const summary = T(
    [
      '保留文物最容易辨认的特征，再为它找到日常用途。',
      '凤冠冰箱贴用故宫红与宝石蓝延续原作配色。朝珠耳机则把“背云”变成了控制器。',
    ],
    [
      'Keep the features people recognize. Give them a role in daily life.',
      'The magnet keeps the crown’s colors. The earphones turn a court necklace pendant into a control.',
    ],
  );
  const title = T('故宫国潮文创设计策略研究', 'Palace Museum design study');
  return {
    label: `<span class="sources"><span>${T('公开回放 · 交互还原', 'Public replay · Recreated')}</span></span>`,
    ui: `<div class="evidence">
    <div class="swarmShell" role="img" aria-label="${T('故宫文创研究。用户提出需求，规划智能体拆分六项任务，深度搜索智能体检索资料，生成报告智能体汇总为带来源的文档。', 'Palace Museum design study. Planning, deep search across six topics and delivery of an illustrated report.')}">
      <div class="swarmStage" aria-hidden="true">
        <div class="swarmTop">${mark()}<span class="swarmState"></span></div>
        <div class="swarmBoard">
          <div class="agentPath">
            ${map(
              titles,
              (label, i) => `<div class="agentNode">
              <div class="roleIcon">${icon(roles[i])}${icon('Check')}</div>
              <div><strong>${label}<span>${T('智能体', '')}</span></strong><small></small></div>
              <div class="roleLink"><i></i></div></div>`,
            )}
          </div>
          <div class="namiPaper">
            <div class="planTitle"><b>${T('研究计划', 'Research plan')}</b><small></small></div>
            <div class="planGrid">
              <div class="planLinks">${branches(false)}${branches(true)}
                <div class="planHub">${icon('Waypoints')}</div>
              </div>
              <svg class="returns" viewBox="0 0 100 100" preserveAspectRatio="none">
               ${map(tasks, (_, i) => `<path pathLength="1" d="M${((i + 0.5) * 100) / 6} 10 C${((i + 0.5) * 100) / 6} 31 50 24 50 42"/>`)}
              </svg>
              ${map(
                tasks,
                (
                  [heading, detail],
                  i,
                ) => `<div class="planItem" style="--row:${Math.floor(i / 2)};--col:${i % 2};--ix:${i}"><div class="planCell">
               <i>0${i + 1}</i><div><strong>${heading}</strong><small>${detail}</small></div>
               </div></div>`,
              )}
            </div>
            <div class="sourceWindow">
              <div class="queryLine">${icon('Search')}<span data-text="${T('故宫文创  设计理念与产品线', 'Palace Museum product lines')}"></span></div>
             ${map(
               sources,
               ([name, y, h], i) => `<div class="namiFinding">
               <div class="extract">
                <span>${icon('Search')}${findings[i][0]}</span>
                <b class="researchTitle">${findings[i][1]}</b>
                <p data-text="${findings[i][2]}"></p>
               </div>
               <div class="sourceLens">
                <div class="searchShot" style="top:50%;--origin:${y * 100}%">
                  ${shot(name, 660, 734)}
                  <i style="top:${(y - h / 2) * 100}%;height:${h * 100}%"></i>
                </div>
               </div>
             </div>`,
             )}
            </div>
            <div class="mergeCount"><div>${icon('FileText')}${icon('FileText')}${icon('FileText')}</div>
              <strong>56</strong><span>${T('条检索结果', 'search results')}</span></div>
            <div class="namiDelivery">
              <div class="namiDigest">
                <div class="reportCount">${icon('BookOpen')}${T('报告摘要', 'Summary')}</div>
                <b data-text="${title}"><span></span></b>
                ${map(summary, (text) => `<p class="deliverText" data-text="${text}"><span></span></p>`)}
                <div class="focusClaim">${icon('MousePointer2')}</div>
                <div class="deliveryFile">${icon('FileText')}<div><strong>${title}.md</strong><small>38.21 KB</small></div>${icon('CircleCheck')}</div>
              </div>
              <div class="originalDoc">${shot('report', 660, 1100)}<i></i>
                 <div class="namiVerify">
                   <b>${icon('Search')}${T('回到原始检索', 'Review source')}</b>
                   <div class="verifyPage"><div class="verifyShot">${shot('design', 660, 734)}<span></span></div></div>
                   <span>${icon('CircleCheck')}${T('配色与原文一致', 'Colors verified')}</span>
                 </div>
                </div>
            </div>
          </div>
        </div>
      </div>
      <div class="namiIntro" aria-hidden="true">
        <div class="introBrand">${mark()}<b>${T('研究报告', 'Research report')}</b></div>
        <div class="namiInput">
          <div class="promptText"><span data-text="${prompt}"></span><i></i><em>${T('输入你的研究需求', 'Describe the research task')}</em></div>
          <div class="sendTools"><span>${icon('Waypoints')}${T('蜂群智能体', 'Agent swarm')}</span>${icon('Paperclip')}<i class="submitTask">${icon('ArrowUp')}<em></em>${icon('MousePointer2')}</i></div>
        </div>
      </div>
    </div></div>`,
  };
}

// Pure scroll clock. Scrubbing backwards removes only the characters,
// progress and highlights after that position, with no pending timeouts.
export function swarmPosition(progress, minimal = false) {
  const t = minimal
    ? [0.14, 0.35, 0.477, 0.568, 0.662, 1][
        [0, 0.215, 0.421, 0.512, 0.602, 0.76].findLastIndex((n) => n <= progress)
      ]
    : progress;
  const typed = fraction(t, 0.012, 0.138);
  const send = fade(t, 0.164, 0.23);
  const fold = fade(t, 0.351, 0.419);
  const checks = [0.446, 0.503, 0.593, 0.69, 0.715, 0.737];
  const done = checks.filter((n) => t >= n).length;
  const role = t < 0.393 ? 0 : t < 0.74 ? 1 : 2;
  return {
    t,
    typed,
    send,
    fold,
    done,
    role,
    planned: Math.min(6, Math.floor(fraction(t, 0.194, 0.32) * 6)),
    gather: fade(t, 0.688, 0.776),
    write: fraction(t, 0.777, 0.901),
    saved: fade(t, 0.899, 0.925),
  };
}

function collect(el) {
  const root = el.querySelector('.swarmShell');
  const at = (s) => root.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s)];
  return {
    root,
    english: document.documentElement.lang === 'en',
    intro: at('.namiIntro'),
    logo: at('.introBrand'),
    input: at('.namiInput'),
    text: at('.promptText span'),
    pointer: at('.submitTask .icon:last-child'),
    send: at('.submitTask'),
    wave: at('.submitTask em'),
    stage: at('.swarmStage'),
    state: at('.swarmState'),
    roles: all('.agentNode'),
    title: at('.planTitle'),
    count: at('.planTitle small'),
    query: at('.queryLine'),
    hub: at('.planLinks'),
    outward: all('.planLinks path'),
    inward: all('.returns path'),
    verify: at('.namiVerify'),
    claim: at('.focusClaim'),
    source: el.querySelector('.sources span'),
    tasks: all('.planItem'),
    searches: all('.namiFinding').map((node) => ({
      node,
      lens: node.querySelector('.searchShot'),
      note: node.querySelector('p'),
      highlight: node.querySelector('.searchShot i'),
    })),
    merge: at('.mergeCount'),
    doc: at('.namiDelivery'),
    file: at('.deliveryFile'),
    page: at('.originalDoc'),
    lines: all('.namiDigest [data-text]'),
  };
}
const write = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};
function type(node, f) {
  const text = node.dataset.text;
  write(node.firstElementChild || node, text.slice(0, Math.round(f * text.length)));
}
function reveal(node, opacity, transform, minimal) {
  node.style.opacity = opacity;
  node.style.visibility = opacity > 0 ? 'visible' : 'hidden';
  node.style.transform = minimal ? 'none' : transform;
}
export function updateSwarm(el, progress, minimal) {
  const o = (el.swarm ||= collect(el));
  const {
    t,
    typed,
    send,
    fold,
    done,
    role,
    planned,
    gather,
    write: stream,
    saved,
  } = swarmPosition(progress, minimal);
  if (o.last === t && o.minimal === minimal) return;
  o.last = t;
  o.minimal = minimal;
  const T = (cn, en) => (o.english ? en : cn);
  const press = fade(t, 0.137, 0.15) * (1 - fade(t, 0.15, 0.168));
  const reach = fade(t, 0.098, 0.145);
  const ripple = fade(t, 0.148, 0.183);
  o.root.dataset.phase = t < 0.212 ? 'input' : ['plan', 'search', saved === 1 ? 'delivered' : 'report'][role];
  o.root.classList.toggle('quiet', minimal);
  o.root.style.setProperty('--read', minimal ? 0 : fade(t, 0.38, 0.46) * (1 - fade(t, 0.69, 0.75)));
  type(o.text, typed);

  reveal(o.logo, 1 - fade(send, 0, 0.44), `translateY(${-send * 24}%)`, minimal);
  o.intro.toggleAttribute('data-sent', send > 0.2);
  o.intro.style.setProperty('--send', send);
  o.intro.style.setProperty('--focus', minimal ? 0 : reach * (1 - send));
  o.intro.style.setProperty('--close', fade(send, 0, 0.34));
  o.input.style.setProperty('--typed', typed);

  o.send.style.transform = minimal ? 'none' : `scale(${1 + 0.2 * reach - 0.35 * press})`;
  reveal(
    o.pointer,
    fade(t, 0.088, 0.111) * (1 - fade(t, 0.155, 0.18)),
    `translate(${(1 - reach) * 174}%,${(1 - reach) * 122}%) scale(${1 - 0.25 * press})`,
    minimal,
  );
  reveal(o.wave, Number(t > 0.148) * (1 - ripple), `scale(${1 + ripple})`, minimal);
  reveal(
    o.stage,
    fade(send, 0.33, 0.93),
    `translateY(${(1 - send) * 14}%) scale(${0.93 + 0.07 * send})`,
    minimal,
  );
  write(
    o.source,
    t >= 0.923
      ? T('共享任务 · 方案演示', 'Shared task · Concept')
      : T('公开回放 · 交互还原', 'Public replay · Recreated'),
  );
  if (t < 0.164) return;
  write(
    o.state,
    [
      T('规划中', 'Planning'),
      T('检索中', 'Searching'),
      saved === 1 ? T('已完成', 'Complete') : T('写作中', 'Writing'),
    ][role],
  );
  const statuses = [
    T(`已拆分 ${planned} 项任务`, `${planned} tasks planned`),
    done === 6 ? T('找到 56 条结果', '56 results') : T(`完成 ${done} / 6 项检索`, `${done} / 6 searches`),
    saved === 1 ? T('已生成图文报告', 'Report ready') : T('汇总检索资料', 'Synthesizing'),
  ];
  o.roles.forEach((node, i) => {
    const finished = i < role || saved === 1;
    node.dataset.state = finished ? 'done' : role === i ? 'active' : 'waiting';
    const flow = [fade(t, 0.35, 0.393), fade(t, 0.68, 0.755), 0][i];
    node.style.setProperty('--flow', flow);
    node.style.setProperty(
      '--zoom',
      minimal ? 1 : 1 + 0.088 * (i === 0 ? 1 - fold : i === 1 ? fold - gather : gather),
    );
    write(node.querySelector('small'), i > role ? T('等待上一步', 'Waiting') : statuses[i]);
  });
  reveal(o.title, 1 - fade(fold, 0, 0.52), `translateY(${-22 * fold}%)`, minimal);
  write(o.count, planned === 6 ? T('已确认 6 项检索', '6 searches confirmed') : `${planned} / 6`);
  const branchesIn = fade(t, 0.184, 0.229);
  reveal(o.hub, branchesIn * (1 - fade(fold, 0, 0.53)), `scale(${0.8 + 0.2 * branchesIn})`, minimal);
  o.tasks.forEach((node, i) => {
    const trace = fade(t, 0.183 + 0.021 * i, 0.219 + 0.021 * i);
    const through = fade(t, 0.68 + i * 0.007, 0.738 + i * 0.007);
    for (const wire of [o.outward[i], o.outward[i + 6]]) wire.style.strokeDashoffset = 1 - trace;
    o.inward[i].style.strokeDashoffset = 1 - through;
    o.inward[i].style.opacity = (1 - fade(t, 0.754, 0.787)) * through;
    const enter = fade(t, 0.198 + i * 0.021, 0.232 + i * 0.021);
    const collect = fade(t, 0.697 + i * 0.007, 0.743 + i * 0.007);
    node.dataset.state = i < done ? 'done' : i === done && role === 1 ? 'active' : 'waiting';
    node.classList.toggle('tab', fold > 0.75);
    node.style.setProperty('--fold', fold);
    node.style.setProperty('--lift', 1 - enter);
    node.style.setProperty('--collect', collect);
    node.style.opacity = enter * (1 - collect);
    node.style.visibility = enter > 0 && collect < 1 ? 'visible' : 'hidden';
  });
  const submitQuery = fade(t, 0.39, 0.408),
    leaveQuery = fade(t, 0.418, 0.446);
  reveal(
    o.query,
    submitQuery * (1 - leaveQuery),
    `translateY(${(1 - submitQuery) * 95 - leaveQuery * 145}%) scale(${0.93 + 0.07 * submitQuery})`,
    minimal,
  );
  type(o.query.querySelector('span'), fraction(t, 0.39, 0.418));
  o.searches.forEach(({ node, lens, note, highlight }, i) => {
    const [, , , a, b] = sources[i];
    const up = fade(t, a - 0.015, a + 0.015),
      out = fade(t, b - 0.015, b + 0.015);
    const f = fraction(t, a, b);
    const zoom = fade(f, 0.07, 0.73);
    const offset = 1 - up - out;
    reveal(node, Math.min(1, up * 2, (1 - out) * 2), `translateY(${offset * 105}%)`, minimal);
    if (up === 0 || out === 1) return;
    lens.style.transform = `translateY(calc(0% - var(--origin))) scale(${minimal ? 1.072 : 1 + 0.088 * zoom})`;
    highlight.style.transform = `scaleX(${minimal ? 1 : fade(f, 0.12, 0.81)})`;
    node.style.setProperty('--read-focus', minimal ? 1 : fade(f, 0.05, 0.74));
    type(note, minimal ? 1 : fraction(f, 0.07, 0.66));
  });
  const group = fade(t, 0.699, 0.753),
    rise = fade(t, 0.767, 0.801);
  const showCount = fade(t, 0.716, 0.736) * (1 - rise);
  reveal(
    o.merge,
    showCount,
    `translateY(${14 * (1 - group) - 26 * rise}%) scale(${0.7 + 0.3 * group - 0.21 * rise})`,
    minimal,
  );
  o.merge.style.setProperty('--spread', minimal ? 1 : group * (1 - rise));
  reveal(o.doc, rise, `translateY(${(1 - rise) * 12}%) scale(${0.88 + 0.12 * rise})`, minimal);
  type(o.lines[0], fraction(stream, 0, 0.28));
  type(o.lines[1], fraction(stream, 0.22, 0.56));
  type(o.lines[2], fraction(stream, 0.54, 0.99));
  o.page.style.setProperty('--written', fade(t, 0.78, 0.897));
  o.page.style.setProperty('--pan', minimal ? 1 : fade(t, 0.862, 0.927));
  o.page.style.transform = minimal ? 'none' : `scale(${0.94 + 0.06 * saved})`;
  const select = fade(t, 0.912, 0.95);
  const review = fade(t, 0.94, 0.985);
  o.doc.style.setProperty('--review', review);
  o.doc.style.setProperty('--select', select);
  reveal(o.verify, Number(review > 0), `translateY(${(1 - review) * 101}%)`, minimal);
  reveal(
    o.claim,
    minimal ? 0 : fade(t, 0.904, 0.923) * (1 - review),
    `translate(${22 * (1 - select)}%,${1.8 * (1 - select)}em)`,
    minimal,
  );
  reveal(o.file, saved, `translateY(${(1 - saved) * 40}%) scale(${0.94 + 0.06 * saved})`, minimal);
}
