import { icon } from './icons.js';
export const names = [
  ['球员档案', 'Profile'],
  ['职业生涯', 'Career'],
  ['项目高光', 'Highlights'],
  ['能力雷达', 'Skills'],
];
export const labels = ['PROFILE', 'CAREER', 'HIGHLIGHTS', 'SKILLS'];
export const links = ['profile', 'career', 'projects', 'skills'];
export const number = (n) => String(n).padStart(2, '0');
const jobs = [
  [
    ['2026 — 至今', '2026 — Present'],
    ['至优进化', 'ZiYor'],
    ['AI 产品经理', 'AI Product Manager'],
    [
      '走进工厂，和工程师一起拆解看图、判读设备异常的过程。把现场判断变成可复现的测试案例，用原型验证方案，再推进试点与交付。',
      'I work alongside engineers on the factory floor. We translate their drawing reviews and equipment checks into repeatable test cases, prototype the workflow and bring it into pilot use.',
    ],
    [1, 2],
  ],
  [
    ['2024.11 — 2026.04'],
    ['三六零 · 纳米 AI', '360 · Nami AI'],
    ['产品经理', 'Product Manager'],
    [
      '负责多人创作任务的产品方案，协调研发、运营与客服推进版本交付。高峰期用户最怕丢进度，我把批量提交、后台执行和完成通知放在同一版解决。',
      'I designed collaborative creation flows and worked with engineering, operations and support on releases. To keep work safe through busy queues, we shipped batch submission, background processing and completion alerts together.',
    ],
    [0],
  ],
  [
    ['2023.07 — 2024.10'],
    ['北京笔尖未来 · 笔墨写作', 'Bijian Future · Bimo AI'],
    ['产品经理', 'Product Manager'],
    [
      '独立负责智能写作模块，从首版走到模型切换。分析用户在哪一步离开，把提纲前置，让用户更早参与长文的方向选择。',
      'I owned the writing module from its first release through a model migration. Watching where writers dropped off led me to move outlining up front, giving them control over the direction earlier.',
    ],
    [3],
  ],
];
const projects = [
  [
    ['纳米 AI', 'Nami AI'],
    ['多人协作创作', 'Collaborative creation'],
    [
      '一支视频有脚本、分镜、配音和剪辑。几个人在同一条对话里接力，一次返工就可能让下游拿错稿。',
      'A single chat gets messy when a writer, storyboard artist, narrator and editor work in parallel. One revision can send an old draft downstream.',
    ],
    [
      '我把每个镜头依赖的脚本和素材列清楚，让文案与备图并行。等创作者确认脚本和风格，再触发耗时的生成任务。',
      'I mapped the scripts and assets each shot depends on. Writing and asset preparation could happen in parallel, with an explicit creative sign-off before costly generation.',
    ],
    [
      '团队可以分头推进，用户提交整批任务后可以离开，收到通知再回来取结果。',
      'Contributors can work independently. Users can submit a batch, leave the queue and return when the results are ready.',
    ],
  ],
  [
    ['设备健康平台', 'Equipment health'],
    ['从预警到检修判断', 'From signal to inspection'],
    [
      '轴承早期的局部冲击容易被整体振动趋势掩盖。工厂需要知道哪台设备、哪个部位值得优先停下来查。',
      'An overall vibration trend can hide short, local impacts. Maintenance teams need to know which machine and bearing deserve attention first.',
    ],
    [
      '我和算法、研发一起把趋势变化与冲击特征放进同一条预警，按设备和测点关联历史波形，让工程师可以回看异常发生前后的变化。',
      'I worked with algorithm and engineering teams to combine trends and impacts in one alert. Equipment and sensor IDs tie each event to its waveform history.',
    ],
    [
      '球磨机轴承预警上线。现场人员从预警进入具体轴承，能结合原始信号判断下一步检查范围。',
      'Bearing alerts went live for ball mills. Engineers can open a specific bearing from an alert and inspect the original signal before planning a check.',
    ],
  ],
  [
    ['机械 CAD', 'Mechanical CAD'],
    ['让工程图真正可编辑', 'Editable engineering drawings'],
    [
      '轮廓画得像，改动一个尺寸后，其他视图却可能对不上。工程师关心的是改完还能不能继续用。',
      'A drawing can look right and still fall apart after one dimension changes. Engineers need the next revision to work, too.',
    ],
    [
      '我把读图、参数建模与校验串成一条智能体工作流。模型提取几何关系，CAD 命令按同一组参数重建视图，工程师确认有歧义的尺寸。',
      'I designed an agent workflow for parsing, parametric modeling and checking. A model proposes geometric relationships, CAD commands regenerate views from shared parameters, and engineers resolve ambiguities.',
    ],
    [
      '在客户样图副本上试改并重开复核，验证尺寸联动和公差保留。把跨视图差异整理成工程师能逐项复查的清单。',
      'We tested edits on copies of sample drawings, reopened them to check dimensions and tolerances, and collected cross-view differences in a review list.',
    ],
  ],
  [
    ['笔墨写作', 'Bimo AI'],
    ['把长文的决定权交给作者', 'A writer-led workflow'],
    [
      '长文一次生成，方向错了就得从头再来。分析使用路径时，我发现完成提纲的用户更愿意回来。',
      'One-shot drafts are expensive to redo when the structure is wrong. People who completed an outline were more likely to return.',
    ],
    [
      '我把提纲变成可以调整的第一步。分段生成时，分别传入章节目标、上文和文体要求，保留作者确认过的段落。',
      'I made the outline editable from the start. Each section gets its own goal, context and style constraints, while approved passages stay intact.',
    ],
    [
      '作者可以先定结构，再逐段扩写和局部重写。切换模型后，同一套写作流程依然适用。',
      'Writers can settle the structure, expand a section and revise locally. The workflow also carried across a model migration.',
    ],
  ],
];
const skills = [
  [
    ['产品判断', 'Strategy'],
    [
      '先找出用户最昂贵的一次错误，再决定第一版要替他挡住哪一步。视频生成前的脚本确认，就是为了减少整批重做。',
      'I prioritize the most expensive user mistake. Approving a script before generation can save a whole batch from being remade.',
    ],
    0,
  ],
  [
    ['用户研究', 'Research'],
    [
      '跟工程师一起改一张真实图纸，观察他在哪一步停下来复核。这个动作往往比一句“需要自动化”更有用。',
      'I watch engineers revise a real drawing. Where they stop to double-check often tells me more than a request for automation.',
    ],
    2,
  ],
  [
    ['体验设计', 'Interaction'],
    [
      '给长任务设计离开和回来的路径。用户应该知道什么已经完成、什么还在等待，以及下一次从哪里继续。',
      'For long-running tasks, I design the return journey. People need to know what finished, what is in progress and where to resume.',
    ],
    0,
  ],
  [
    ['AI 应用', 'Applied AI'],
    [
      '用 Codex 和 Claude 辅助原型开发、方案评审和异常用例设计。涉及工程尺寸时，让模型识别关系，把精确计算交给确定性工具。',
      'I use Codex and Claude for prototyping, design review and edge cases. For drawings I separate model interpretation from deterministic geometry.',
    ],
    2,
  ],
  [
    ['协同交付', 'Delivery'],
    [
      '从一个真实的异常开始，让算法、研发与现场人员对照同一段信号验收。上线后再用回放区分信号问题与展示问题。',
      'I align algorithm, engineering and field teams around the same recorded event. Replaying it after launch separates signal issues from interface issues.',
    ],
    1,
  ],
  [
    ['增长分析', 'Growth'],
    [
      '我把“生成过内容”再往下分，观察谁调整过提纲、保留过段落、完成过整篇，再决定把哪个动作提前。',
      'I break generation down into outline edits, accepted passages and finished drafts, then compare return behavior to choose what to surface earlier.',
    ],
    3,
  ],
];
export function chapter(idx, lang, selected = 0) {
  const t = (v) => v[lang] || v[0],
    link = (n) =>
      '<button class="jump" data-project="' +
      n +
      '">' +
      t(projects[n][1]) +
      icon('ArrowUpRight') +
      '</button>';
  const title = '<h2 id="section-title">' + names[idx][lang] + '</h2>';
  if (idx === 0)
    return (
      title +
      '<button class="player-card" data-flip aria-label="' +
      t(['切换球员正背面', 'Turn the player around']) +
      '"><div class="player-no">10</div><div class="player-meta"><span>AI PRODUCT MANAGER</span><h3>' +
      t(['李泽昊', 'Li Zehao']) +
      '</h3></div></button><p class="lead">' +
      t([
        '我喜欢看球员接球前抬头的那一眼。做产品时，我也习惯先看用户的下一步。',
        'My favorite moment in football is the glance up before a pass arrives. In product, I look for what people will do next.',
      ]) +
      '</p><p>' +
      t([
        '我做过帮作者理清思路的写作工具，也和工程师一起把设备信号变成检修线索。我最感兴趣的是，AI 在什么地方可以接手，什么决定应该留给人。',
        'I’ve built tools to help writers shape ideas and worked with engineers to turn machine signals into maintenance clues. I care about where AI should step in and which decisions people should keep.',
      ]) +
      '</p><div class="education"><span>' +
      t(['辽宁科技大学', 'University of Science and Technology Liaoning']) +
      '</span>' +
      t(['汽车工程与计算机双学位', 'Dual degree in automotive engineering and computer science']) +
      '</div><a class="jump" href="https://github.com/lzehao63-svg" target="_blank" rel="noopener noreferrer">GitHub · lzehao63-svg' +
      icon('ArrowUpRight') +
      '</a>'
    );
  if (idx === 1)
    return (
      title +
      '<div class="timeline">' +
      jobs
        .map(
          (j, i) =>
            '<article><button class="job-lens" data-angle="' +
            [1, 2, 0][i] +
            '"><time>' +
            t(j[0]) +
            '</time><h3>' +
            t(j[1]) +
            '</h3>' +
            icon('Aperture') +
            '</button><strong>' +
            t(j[2]) +
            '</strong><p>' +
            t(j[3]) +
            '</p><div class="related">' +
            j[4].map(link).join('') +
            '</div></article>',
        )
        .join('') +
      '</div>'
    );
  if (idx === 2)
    return (
      title +
      '<div class="cases">' +
      projects
        .map(
          (p, i) =>
            '<article><button class="accordion" aria-expanded="' +
            (selected === i) +
            '" aria-controls="case-' +
            i +
            '" data-case="' +
            i +
            '"><div><small>' +
            number(i + 1) +
            ' / ' +
            t(p[0]) +
            '</small><h3>' +
            t(p[1]) +
            '</h3></div>' +
            icon('ChevronDown') +
            '</button><div id="case-' +
            i +
            '" class="answer"><div>' +
            p
              .slice(2)
              .map(
                (v, k) =>
                  '<p><b>' +
                  [
                    ['问题', '选择', '结果'],
                    ['Challenge', 'Decision', 'Outcome'],
                  ][lang][k] +
                  '</b>' +
                  t(v) +
                  '</p>',
              )
              .join('') +
            '</div></div></article>',
        )
        .join('') +
      '</div>'
    );
  const pt = (n, i) => [180 + n * Math.sin((i * Math.PI) / 3), 131 - n * Math.cos((i * Math.PI) / 3)];
  const pts = (arr) => arr.map((v, i) => pt(v, i).join(',')).join(' ');
  const levels = [93, 81, 88, 94, 90, 78];
  const radar =
    '<svg class="radar" aria-hidden="true" viewBox="0 0 360 262">' +
    [25, 50, 75, 100].map((n) => '<polygon points="' + pts(levels.map(() => n)) + '"/>').join('') +
    levels.map((n, i) => '<path d="M180 131L' + pt(100, i).join(' ') + '"/>').join('') +
    '<polygon class="area" points="' +
    pts(levels) +
    '"/>' +
    levels
      .map(
        (v, i) =>
          '<circle cx="' +
          pt(v, i)[0] +
          '" cy="' +
          pt(v, i)[1] +
          '" r="4" class="axis ' +
          (i === selected ? 'lit' : '') +
          '"/>',
      )
      .join('') +
    '</svg>';
  return (
    title +
    '<div class="scope">' +
    radar +
    skills
      .map(
        ([name], i) =>
          '<button class="skill axis' +
          i +
          '" data-skill="' +
          i +
          '" aria-pressed="' +
          (selected === i) +
          '">' +
          t(name) +
          '</button>',
      )
      .join('') +
    '</div><div id="focus-skill"><h3>' +
    t(skills[selected][0]) +
    '</h3><p>' +
    t(skills[selected][1]) +
    '</p>' +
    link(skills[selected][2]) +
    '</div><small class="note">' +
    t(['能力侧重为个人自评，点选维度查看实例。', 'Self-assessment. Select a skill to see an example.']) +
    '</small>'
  );
}
