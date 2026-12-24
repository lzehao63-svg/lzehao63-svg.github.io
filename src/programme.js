import { screens } from './products.js?v=23';
import { icon } from './icons.js?v=18';
import { artwork } from './studio.js?v=23';
import { badge } from './badge.js?v=19';

export const labels = [
  ['开场', '球星卡', '能力雷达', '转会记录', '决胜时刻', '作品集', '终场'],
  ['KICK-OFF', 'PLAYER CARD', 'ATTRIBUTES', 'TRANSFERS', 'FREE KICK', 'SELECTED WORK', 'FULL TIME'],
];
const clubs = [
  [
    '2023.07 — 2024.10',
    '北京笔尖未来',
    'Bijian Future',
    '产品经理',
    'Product Manager',
    '我接手了笔墨写作的智能写作模块。发现完成提纲的人更愿意回来，我把提纲前置，让作者先定方向，再让 AI 逐段扩写。',
    'At Bimo AI, I owned the writing workflow. Writers who finished an outline came back more often, so I put the outline first and let authors direct each section.',
  ],
  [
    '2024.11 — 2026.04',
    '三六零',
    '360',
    '产品经理',
    'Product Manager',
    '在纳米 AI，我负责 AI 修图体验，协调研发、运营和客服推动批量上传与异步处理上线。我还做了多人协作的用户研究，设计了共享蜂群任务的初版方案。',
    'At Nami AI, I coordinated engineering, operations and support to ship batch photo processing. I also researched team workflows and designed an initial proposal for shared agent tasks.',
  ],
  [
    '2026 — 至今',
    '至优进化',
    'ZiYor',
    'AI 产品经理',
    'AI Product Manager',
    '我把产品验证搬到工厂。和工程师一起改图、复查故障信号，把现场的判断标准写进智能体，再用客户的图纸和设备数据验收。',
    'I work on site with engineers. We turn drawing reviews and fault diagnosis into agent workflows, then test them against real drawings and equipment signals.',
  ],
];
const names = [
  ['产品判断', 'AI 应用', '协同交付', '增长分析', '用户研究', '体验设计'],
  ['Strategy', 'Applied AI', 'Delivery', 'Growth', 'Research', 'Interaction'],
];
function radar(lang) {
  const coord = (r, i) => [201 + r * Math.sin((i * Math.PI) / 3), 120 - r * Math.cos((i * Math.PI) / 3)];
  const axes = names[lang],
    points = [93, 94, 90, 78, 81, 88].map(coord);
  return `<svg id="radar" viewBox="0 0 402 240" role="img" aria-label="${axes.join(' · ')}">
 <defs><linearGradient id="mesh" x1="0%" y1="0%" x2="100%" y2="85%"><stop stop-color="#fdd480" stop-opacity=".56"/><stop offset="1" stop-color="#bb8536" stop-opacity=".09"/></linearGradient></defs>
 <g fill="none" stroke="#ebe9e5" stroke-opacity=".27">${[24, 48, 72, 96].map((n) => `<polygon points="${axes.map((a, i) => coord(n, i).join(',')).join(' ')}"/>`).join('')}
 ${axes.map((a, i) => `<path d="M201 120L${coord(96, i).join(' ')}"/>`).join('')}</g>
 <g id="shape"><polygon points="${points.map((p) => p.join(',')).join(' ')}" fill="url(#mesh)" stroke="#f7cd7b" stroke-width="1.8"/>
 ${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.7" fill="#ffdb91"/>`).join('')}</g>
 ${axes
   .map((a, i) => {
     const [x, y] = coord(110, i);
     return `<text x="${x}" y="${y + 5}" text-anchor="${i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end'}" fill="#eee">${a}</text>`;
   })
   .join('')}</svg>`;
}
export function build(lang) {
  const T = (cn, en) => (lang ? en : cn);
  const id = (name) => document.getElementById(name);
  document.documentElement.lang = lang ? 'en' : 'zh-CN';
  id('role').textContent = T('AI 产品经理', 'AI PRODUCT MANAGER');
  id('identity').querySelector('b').textContent = T('李泽昊', 'LI ZEHAO');
  id('cue').innerHTML = icon('ArrowDown') + `<span>${T('向下滚动', 'SCROLL')}</span>`;
  id('meter').innerHTML = labels[lang].map(() => '<i></i>').join('');
  id('foot').innerHTML = `<span>LEEZY</span><i></i><b>10</b>`;
  id('episodes').innerHTML = `
 <section class="layer" id="profile"><div class="holder">${badge(lang)}</div></section>
 <section class="layer" id="skills"><div class="bio">
   <div class="kicker"><i></i>PLAYER PROFILE</div>
   <h2>${T('李泽昊', 'Li Zehao')} <small>${T('AI 产品经理', 'AI Product Manager')}</small></h2>
   <p>${T('辽宁科技大学 · 汽车工程与计算机双学位', 'Dual degree in automotive engineering and computer science, UST Liaoning')}</p>
   ${radar(lang)}
 </div></section>
 <section class="layer" id="career"><div class="history">
   <div class="kicker"><i></i>TRANSFER HISTORY</div>
   <h2>${T('转会记录', 'Transfers')}</h2>
   <ol>${clubs
     .map(
       ([time, cn, en, role, job, copy, story], i) => `<li class="stop"><i></i>
   <div class="stamp">${lang && i === 2 ? '2026 — Present' : time}</div>
   <div class="club"><h3>${T(cn, en)}</h3><span>${T(role, job)}</span></div>
   <div class="detail"><p>${T(copy, story)}</p></div></li>`,
     )
     .join('')}</ol>
 </div></section>
 <section id="action" class="layer" aria-label="${T('任意球入网', 'Free kick')}">
   <div id="matchbar"><strong>LEE</strong><b id="result"></b><strong>VIS</strong><span id="timer"></span></div>
   <div id="caption"><small>10 &nbsp; / &nbsp; LEEZY</small><h2>${T('禁区前任意球', 'FREE KICK')}</h2></div>
 </section>
 <canvas id="blast" aria-hidden="true"></canvas>
 <div id="goal" class="layer"><h2>GOAL<span>!</span></h2></div>
 <div id="night"></div>
 <div id="fan" aria-hidden="true">${[1, 2, 3].map((i) => `<div class="fanShot">${artwork(i, lang)}</div>`).join('')}</div>
 <section id="showcase" aria-label="${T('作品集', 'Selected work')}">
 ${screens(lang)}
 <canvas id="bridge" aria-hidden="true"></canvas><div id="lastFrame" aria-hidden="true"></div></section>
 <section class="layer" id="finish"><div>
   <div class="kicker"><i></i>FULL TIME</div>
   <h2>LEEZY<span>10</span></h2>
   <p>${T('李泽昊　 /　 AI 产品经理', 'LI ZEHAO　 /　 AI PRODUCT MANAGER')}</p>
   <small>github.com/lzehao63-svg</small>
 </div></section>`;
}
