import { icon } from './icons.js?v=25';
import { fade, fraction, windowed } from './sequence.js?v=26';

// The editor toolbar and tool rail are from the public product. The sample
// manuscript, selection, prompt, and generated text stay live at every zoom.
const capture = (file) => `<img src="./assets/work/${file}.png" alt="" decoding="async">`;
const pointer = () => `<i class="wPointer">${icon('MousePointer2')}</i>`;
const heading = (text) => `<div class="wHeading">${text}</div>`;
const typed = (text, tag = 'span') => `<${tag} data-script="${text}"></${tag}>`;

export function writerRecord(en) {
  const T = (cn, english) => (en ? english : cn);
  const title = T('街角的旧书店', 'The corner bookshop');
  const brief = T(
    '以第一人称写一篇雨天随笔，从旧书里的一张车票写起。',
    'A first-person essay about a rainy day and a ticket hidden in a book.',
  );
  const outline = T(
    ['推门避雨，走进书店', '书中旧物，偶见车票', '雨后离店，想起故乡'],
    ['Find shelter in a bookshop', 'Discover an old ticket', 'Leave thinking of home'],
  );
  const paragraphs = T(
    [
      '雨忽然下大了，我推开街角旧书店的木门。',
      '我翻开一本旧书，里面夹着一张车票。',
      '雨停了，我带着那本书走回湿漉漉的街上。',
    ],
    [
      'I duck into the bookshop to escape the rain.',
      'I find a ticket inside an old book.',
      'The rain stops. I take the book with me.',
    ],
  );
  const instruction = T(
    '写出车票滑落的瞬间，点明终点是故乡。保留首尾两段。',
    'Show the ticket falling. Reveal where it leads. Keep the opening and ending.',
  );
  const expanded = T(
    '我翻开一本旧书，一张褪色的车票滑到手心。终点站那一栏，印着我故乡的名字。',
    'A faded ticket slips into my palm. Printed by the last stop is the name of my hometown.',
  );
  const cover = `<div class="proseHero"><div class="fare"><small>${T('旅客车票', 'PASSENGER TICKET')}</small><strong>${T('远方', 'Away')} ${icon('ArrowRight')} ${T('故乡', 'Home')}</strong><i></i></div></div>`;
  const actions = [
    T('生成提纲', 'Create outline'),
    T('按提纲写作', 'Draft from outline'),
    T('生成文本', 'Generate text'),
    T('替换原文', 'Replace selection'),
  ];
  return {
    label: `<span class="sources"><span>${T('实屏 · 示例文稿', 'UI · Sample text')}</span></span>`,
    ui: `<div class="evidence"><div class="writerShell" role="img" aria-label="${T('笔墨写作。为街角的旧书店生成三段提纲，按提纲写作。只扩写车票滑落的段落，采纳后首尾不变。', 'Bimo AI. A three-part outline becomes an essay. Only the paragraph about a ticket is expanded and replaced.')}">
      <div class="wPage" aria-hidden="true">
        <div class="wToolbar">${capture('outline-editor')}</div>
        <div class="wManuscript" data-incoming>
          ${cover}
          <div class="wDocTitle">${typed(title)}</div>
          <div class="wBody">
            <div class="wBrief"><strong>${T('写作方向', 'Writing brief')}</strong><p>${brief}</p></div>
            <div class="prose">${paragraphs.map((s, i) => `<p>${typed(s)}${i === 1 ? `<i class="wDrag"></i><i class="wMenu"><b>${T('AI 润色', 'Polish')}</b><b>${T('AI 改写', 'Rewrite')}</b><b>${T('AI 扩写', 'Expand')}${pointer()}</b><b>${T('AI 续写', 'Continue')}</b></i>` : ''}</p>`).join('')}</div>
          </div>
        </div>
        <div class="wSaved">${icon('CircleCheck')}${T('已替换选中段落', 'Selection replaced')}</div>
      </div>
      <div class="wAssistant" aria-hidden="true">
        <div class="wRail">${capture('outline-detail')}${capture('expand-detail')}</div>
        <div class="wPane">
          <div class="wTabs"><span>${T('基本信息', 'Instructions')}</span><span>${T('生成结果', 'Result')}</span></div>
          <div class="wSteps">
            <div class="wSetup">
              ${heading(T('AI 提纲', 'AI outline'))}
              <div class="wSubject">${typed(title)}</div>
              <div class="wCount">
                ${heading(T('提纲句数', 'Outline length'))}
                <div>${[1, 2, 3, 4, 5].map((n) => `<span>${n}${T(' 句', '')}${n === 3 ? pointer() : ''}</span>`).join('')}</div>
              </div>
              <div class="wExample">${heading(T('模仿示例', 'Custom example'))}<div>${outline.map((s) => `<span>${s}</span>`).join('')}</div></div>
            </div>
            <div class="wOutline">
              ${heading(T('文章提纲', 'Article outline'))}
              <div class="wList">${outline.map((s, i) => `<div><i>0${i + 1}</i>${typed(s)}${icon('Check')}</div>`).join('')}</div>
            </div>
            <div class="wInstruction">
              <div class="wQuote">${heading(T('原文内容', 'Source text'))}<div>${paragraphs[1]}</div></div>
              ${heading(T('扩写要求', 'Expansion prompt'))}
              <div class="wRequest">${typed(instruction)}</div>
            </div>
            <div class="wGenerated">
              ${heading(T('AI 扩写', 'Expanded paragraph'))}
              <div class="wResult">${typed(expanded)}</div>
            </div>
          </div>
          <div class="wAction">${actions.map((a) => `<b>${a}</b>`).join('')}${pointer()}</div>
        </div>
      </div>
      <div class="wCarry" aria-hidden="true">${expanded}</div>
    </div></div>`,
  };
}

// A single task clock for direct visits, momentum swipes, and reverse scrubs.
export function writerFrame(progress, minimal = false) {
  const t = minimal
    ? [0.16, 0.296, 0.498, 0.58, 0.678, 0.816, 1][
        [0, 0.205, 0.326, 0.506, 0.607, 0.704, 0.862].findLastIndex((s) => s <= progress)
      ]
    : progress;
  return {
    t,
    stage: t < 0.205 ? 0 : t < 0.61 ? 1 : t < 0.704 ? 2 : 3,
    writing: fade(t, 0.296, 0.341),
    selection: fade(t, 0.503, 0.557) * (1 - fade(t, 0.815, 0.859)),
    expanded: fraction(t, 0.711, 0.799),
    accepted: t >= 0.841,
    finish: fade(t, 0.85, 0.948),
  };
}
function attach(el) {
  const root = el.querySelector('.writerShell');
  const one = (s) => root.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s));
  return {
    root,
    title: one('.wDocTitle span'),
    subject: one('.wSubject span'),
    request: one('.wRequest span'),
    result: one('.wResult span'),
    list: all('.wList>div'),
    paragraphs: all('.prose p>span'),
    count: one('.wCount .wPointer'),
    steps: all('.wSteps>div'),
    actions: all('.wAction b'),
    btn: one('.wAction'),
    cursor: one('.wAction .wPointer'),
    menu: one('.wMenu'),
    option: one('.wMenu .wPointer'),
    brief: one('.wBrief'),
    save: one('.wSaved'),
  };
}
function type(node, amount, cursor, script = node.dataset.script) {
  const next = script.slice(0, Math.round(script.length * amount));
  if (node.textContent !== next) node.textContent = next;
  node.classList.toggle('wTyping', cursor && amount < 1);
}
function show(node, alpha, transform, minimal) {
  node.style.visibility = alpha ? 'inherit' : 'hidden';
  node.style.opacity = alpha;
  node.style.transform = minimal ? 'none' : transform;
}
function press(node, t, center, minimal) {
  const reach = fade(t, center - 0.035, center - 0.006);
  const tap = windowed(t, center - 0.009, center, center, center + 0.009);
  const appear = windowed(t, center - 0.039, center - 0.02, center + 0.006, center + 0.023);
  show(
    node,
    minimal ? 0 : appear,
    `translate(${85 * (1 - reach)}%,${70 * (1 - reach)}%) scale(${1 - 0.22 * tap})`,
    minimal,
  );
  return tap;
}
export function updateWriter(el, progress, minimal) {
  const o = (el.writerReplay ||= attach(el));
  const { t, stage, writing, selection, expanded, accepted, finish } = writerFrame(progress, minimal);
  if (o.t === t && o.minimal === minimal) return;
  o.t = t;
  o.minimal = minimal;
  const prop = (name, value) => o.root.style.setProperty('--w-' + name, value);
  prop('wide', finish);
  prop('pick', selection);
  prop('lens', minimal ? 0 : windowed(t, 0.456, 0.545, 0.613, 0.683));
  prop('read', minimal ? 0 : windowed(t, 0.633, 0.708, 0.808, 0.85));
  prop('write', writing);
  prop('confirm', fade(t, 0.808, 0.831) * (1 - fade(t, 0.866, 0.949)));
  prop('accept', fade(t, 0.831, 0.856));
  prop('handoff', minimal ? 0 : fade(t, 0.818, 0.848));
  prop('flight', minimal ? 0 : windowed(t, 0.816, 0.825, 0.841, 0.851));
  prop('input', fade(t, 0.189, 0.22) * (1 - fade(t, 0.587, 0.616)) + fade(t, 0.687, 0.716));
  prop('expand', fade(t, 0.583, 0.62));
  prop('focus', minimal ? 0 : windowed(t, 0.093, 0.135, 0.174, 0.211));
  prop('popup', windowed(t, 0.528, 0.559, 0.61, 0.637));
  o.root.dataset.flow = ['outline', 'compose', 'expand', 'replace'][stage];
  o.root.classList.toggle('wPicked', t >= 0.13);

  type(o.title, fraction(t, 0.007, 0.079), !minimal);
  type(o.subject, fraction(t, 0.05, 0.102), !minimal && t > 0.05);
  type(o.request, fraction(t, 0.61, 0.676), !minimal && t > 0.61);
  type(o.result, expanded, !minimal && t > 0.711);
  o.steps.forEach((pane, i) => {
    const start = [0, 0.205, 0.61, 0.704][i],
      end = [0.205, 0.61, 0.704, 2][i];
    const shift = 1 - fade(t, start - 0.013, start + 0.022) - fade(t, end - 0.016, end + 0.013);
    show(pane, Number(i === stage), `translateY(${shift * 6}%)`, minimal);
  });
  const tap = press(o.cursor, t, [0.183, 0.312, 0.691, 0.822][stage], minimal);
  show(o.btn, 1 - fade(t, 0.84, 0.883), `scale(${1 - 0.055 * tap})`, minimal);
  o.actions.forEach((button, i) => (button.style.opacity = Number(i === stage)));
  const pick = press(o.count, t, 0.129, minimal);
  prop('tap', pick);
  show(o.brief, 1 - writing, `translateY(${-writing * 12}%)`, minimal);
  o.list.forEach((row, i) => {
    const step = 0.208 + 0.026 * i;
    const active = fade(t, step, step + 0.017);
    show(row, active, `translateY(${(1 - active) * 32}%)`, minimal);
    type(row.querySelector('span'), fraction(t, step, step + 0.03), false);
    const current = t < 0.395 ? 0 : t < 0.451 || t >= 0.501 ? 1 : 2;
    row.classList.toggle('wCurrent', current === i && t >= 0.31);
    row.classList.toggle('wDone', t > [0.394, 0.45, 0.499][i]);
  });
  const begin = [0.334, 0.394, 0.45],
    end = [0.393, 0.448, 0.497];
  o.paragraphs.forEach((span, i) => {
    const incoming = accepted && i === 1;
    const amount = fraction(t, begin[i], end[i]);
    type(span, amount, !minimal && t > begin[i], incoming ? o.result.dataset.script : span.dataset.script);
  });
  const menu = windowed(t, 0.544, 0.566, 0.604, 0.629);
  show(o.menu, menu, `translateY(${(1 - menu) * -14}%) scale(${0.91 + 0.09 * menu})`, minimal);
  prop('menu', press(o.option, t, 0.593, minimal));
  show(
    o.save,
    fade(t, 0.864, 0.902) * (1 - fade(t, 0.931, 0.997)),
    `translateY(${(1 - finish) * 13}%)`,
    minimal,
  );
}
