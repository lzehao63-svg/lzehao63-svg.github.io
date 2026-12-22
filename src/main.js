import { icon } from './icons.js';
import { marks, where, shotNames } from './timeline.js';
import { chapter, labels, links, names, number } from './content.js';
import { setSound, soundMode, cue } from './audio.js';
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const duration = marks.at(-1);
let lang = 0,
  mode = 'home',
  section = 0,
  selection = 0,
  enableAudio = false,
  lastFocus = null;
let game,
  pending,
  ready = false,
  still = false,
  playing = false,
  t = 0,
  wall = 0,
  last = 0,
  lastDraw = -1,
  frameId = 0,
  pan = 0,
  offset = 0;
let currentShot = -1,
  changed = true,
  folioEpoch = 0;
const t2 = (zh, en) => (lang ? en : zh);
const setLabel = (el, text) => el.setAttribute('aria-label', text);
const putIcon = (el, key) => {
  if (el.dataset.shown !== key) {
    el.innerHTML = icon(key);
    el.dataset.shown = key;
  }
};
all('[data-icon]').forEach((el) => putIcon(el, el.dataset.icon));
try {
  lang = +(localStorage.getItem('lz-language') === 'en');
} catch {}
function audioUI() {
  all('.sound').forEach((el) => {
    const text = enableAudio ? t2('音效 开', 'Sound on') : t2('音效 关', 'Sound off');
    el.innerHTML = icon('AudioLines') + '<span>' + text + '</span>';
    el.setAttribute('aria-pressed', enableAudio);
    setLabel(el, t2('音效', 'Sound'));
  });
}
all('.sound').forEach(
  (el) =>
    (el.onclick = () => {
      enableAudio = setSound(!enableAudio);
      audioUI();
      if (enableAudio) cue('enter');
    }),
);
function translate() {
  document.documentElement.lang = lang ? 'en' : 'zh-CN';
  all('[data-zh]').forEach((el) => (el.textContent = lang ? el.dataset.en : el.dataset.zh));
  $('#change-lang').textContent = lang ? '中文' : 'EN';
  setLabel($('#language'), t2('Switch to English', '切换到中文'));
  setLabel($('#chapters'), t2('个人站章节', 'Portfolio sections'));
  setLabel($('.brand'), t2('李泽昊 · 主场', 'Li Zehao · Home'));
  setLabel($('#film'), t2('七镜头开场', 'Seven-shot opening film'));
  setLabel($('.backdrop'), t2('返回主场', 'Back home'));
  setLabel($('.close'), t2('关闭', 'Close'));
  setLabel($('#seek'), t2('播放进度', 'Seek'));
  $('#chapters').innerHTML = names
    .map(
      (n, i) =>
        '<button class="chapter" data-go="' +
        i +
        '" aria-haspopup="dialog" style="--enter:' +
        (0.3 + i * 0.07) +
        's"><span aria-hidden="true" class="frame f' +
        i +
        '"></span><small>' +
        number(i + 1) +
        '<span></span>' +
        (lang ? 'CHAPTER' : labels[i]) +
        '</small><h2>' +
        n[lang] +
        '</h2>' +
        icon('ArrowUpRight') +
        '</button>',
    )
    .join('');
  $('#cuts').innerHTML = shotNames
    .map(
      (s, i) =>
        '<button data-cut="' +
        i +
        '" aria-label="' +
        s[lang] +
        '" title="' +
        s[lang] +
        '">' +
        number(i + 1) +
        '</button>',
    )
    .join('');
  audioUI();
  updateFull();
  currentShot = -1;
  if (mode === 'folio') renderChapter(false);
  if (mode === 'film') controls();
}
$('#language').onclick = $('#change-lang').onclick = () => {
  lang = 1 - lang;
  try {
    localStorage.setItem('lz-language', lang ? 'en' : 'zh');
  } catch {}
  translate();
  cue('page');
};
function renderChapter(reset) {
  $('#chapter-no').textContent = number(section + 1) + ' / 04  —  ' + labels[section];
  $('.fieldmark').innerHTML = '<span>LI ZEHAO &nbsp;/&nbsp; 07</span><b>' + labels[section] + '.</b>';
  $('#content').innerHTML = chapter(section, lang, selection);
  if (reset) $('.sheet-scroll').scrollTop = 0;
  $('.prev span:nth-child(2)').textContent = names[(section + 3) % 4][lang];
  $('.next span:first-child').textContent = names[(section + 1) % 4][lang];
  $('.dots').innerHTML = names
    .map(
      (v, i) =>
        '<button aria-label="' +
        v[lang] +
        '" data-go="' +
        i +
        '" aria-current="' +
        (section === i) +
        '"></button>',
    )
    .join('');
}
function selectPage(i, selected = 0) {
  const epoch = ++folioEpoch,
    el = $('#content');
  const change = () => {
    if (epoch !== folioEpoch || mode !== 'folio') return;
    section = i;
    selection = selected;
    renderChapter(true);
    changed = true;
    if (!reduced.matches) {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 300, easing: 'ease-out' },
      );
      $('#render').animate([{ opacity: 0.42 }, { opacity: 1 }], { duration: 420 });
    }
    drawNow();
  };
  if (mode === 'folio' && i !== section && !reduced.matches) {
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], {
      duration: 115,
    }).finished.then(change);
  } else change();
}
function updateFull() {
  const btn = $('.expand');
  btn.hidden = !document.fullscreenEnabled;
  setLabel(btn, document.fullscreenElement ? t2('退出全屏', 'Leave fullscreen') : t2('全屏', 'Fullscreen'));
  putIcon(btn, document.fullscreenElement ? 'Minimize' : 'Maximize');
}
document.onfullscreenchange = updateFull;
$('.expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('.expand').hidden = true;
  }
};
function controls() {
  const shot = where(t);
  if (currentShot !== shot) {
    currentShot = shot;
    $('.counter').textContent = number(shot + 1) + ' / 07';
    $('#shot').textContent = shotNames[shot][lang];
    all('[data-cut]').forEach((b, i) => b.setAttribute('aria-current', i === shot));
  }
  $('#stamp').textContent = '00:' + number(Math.floor(t)) + ' / 00:21';
  const input = $('#seek');
  input.value = t;
  input.style.setProperty('--progress', (t / duration) * 100 + '%');
  const ended = t >= duration,
    btn = $('.toggle');
  putIcon(btn, ended ? 'RotateCcw' : playing ? 'Pause' : 'Play');
  setLabel(btn, ended ? t2('重新播放', 'Replay') : playing ? t2('暂停', 'Pause') : t2('播放', 'Play'));
  $('.filmend').hidden = !ended;
}
function play(on) {
  if (on && t >= duration) t = 0;
  playing = on;
  last = 0;
  changed = true;
  soundMode(mode, playing);
  controls();
  drawNow();
}
function seek(time) {
  t = Math.min(duration, Math.max(0, time));
  changed = true;
  if (t >= duration) play(false);
  controls();
  drawNow();
}
$('#seek').oninput = (e) => seek(+e.target.value);
$('#cuts').onclick = (e) => {
  const b = e.target.closest('[data-cut]');
  if (b) {
    seek(marks[+b.dataset.cut]);
    cue('page');
  }
};
$('.toggle').onclick = () => play(!playing);
$('#restart').onclick = () => {
  seek(0);
  play(true);
  $('.toggle').focus();
  cue('enter');
};
$('#film').onclick = (e) => {
  if (e.target === $('#film')) play(!playing);
};
const moments = [6.35, 9.8, 18.24, 12.65];
function setStill(index) {
  const el = $('.standin');
  if (el.dataset.current !== String(index)) {
    el.dataset.current = index;
    el.style.backgroundImage = 'url("./assets/shot-' + index + '.webp")';
  }
}
function fallback() {
  game = null;
  ready = still = true;
  $('#render').replaceChildren();
  $('#loading').hidden = true;
  changed = true;
  for (let i = 0; i < 7; i++) new Image().src = './assets/shot-' + i + '.webp';
  drawNow();
}
async function prepare() {
  setStill(where(mode === 'film' ? t : moments[section]));
  if (ready) {
    drawNow();
    return;
  }
  if (pending) return;
  pending = (async () => {
    try {
      const mod = await import('./match.js');
      const test = document.createElement('canvas');
      if (!test.getContext('webgl2')) return fallback();
      test.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext();
      game = mod.initMatch($('#render'));
      game.canvas.addEventListener('webglcontextlost', fallback, { once: true });
      ready = true;
      changed = true;
      $('#loading').hidden = true;
      last = 0;
      drawNow();
    } catch {
      fallback();
    }
  })();
}
function drawNow() {
  if (frameId || !ready || mode === 'home' || document.hidden) return;
  frameId = requestAnimationFrame(draw);
}
function draw(now) {
  frameId = 0;
  if (mode === 'home' || document.hidden) return;
  const active = mode === 'film' ? playing : !reduced.matches && !still;
  if (!changed && !active) return;
  if (!changed && now - lastDraw < (mode === 'film' ? 14 : 40)) {
    drawNow();
    return;
  }
  const dt = last ? Math.min(0.8, (now - last) / 1000) : 0;
  last = lastDraw = now;
  if (active) wall += dt;
  if (mode === 'film' && playing) {
    const prev = t;
    t = Math.min(duration, t + dt);
    if (prev < 12.65 && t >= 12.65) cue('kick');
    if (prev < 17.95 && t >= 17.95) cue('net');
    if (t >= duration) {
      playing = false;
      soundMode(mode, false);
    }
    controls();
  }
  offset += (pan - offset) * 0.075;
  const movie = mode === 'film';
  const moment = movie ? t : moments[section];
  if (still) setStill(where(moment));
  else {
    try {
      game.frame(moment, wall, 0, movie || reduced.matches ? 0 : offset + Math.sin(wall * 0.6) * 0.24);
    } catch (e) {
      console.warn('Using stills', e.message);
      fallback();
      return;
    }
  }
  changed = false;
  if (active) drawNow();
}
let departure = 0;
function route(next, index = 0, selected = 0) {
  const before = mode;
  if (before === 'folio' && next === 'folio') {
    selectPage(index, selected);
    cue('page');
    return;
  }
  const epoch = ++departure;
  if (before === 'home') lastFocus = document.activeElement;
  mode = next;
  document.body.dataset.mode = mode;
  $('#home').inert = mode !== 'home';
  if (before !== 'home') {
    const old = $('#' + before);
    old.inert = true;
    if (next === 'home' && !reduced.matches) {
      old.classList.add('closing');
      setTimeout(() => {
        if (epoch === departure || mode !== before) old.hidden = true;
        old.classList.remove('closing');
      }, 280);
    } else old.hidden = true;
    if (before === 'film' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  last = 0;
  changed = true;
  pan = offset = 0;
  if (mode === 'home') {
    ++folioEpoch;
    playing = false;
    soundMode(mode, false);
    cue('page');
    lastFocus?.focus({ preventScroll: true });
    rainStart();
    return;
  }
  const panel = $('#' + mode);
  panel.hidden = false;
  panel.inert = false;
  panel.classList.remove('closing');
  if (next === 'film') {
    t = 0;
    playing = true;
    controls();
    $('.exit').focus({ preventScroll: true });
  } else {
    playing = false;
    section = index;
    selection = selected;
    renderChapter(true);
    $('.close').focus({ preventScroll: true });
  }
  soundMode(mode, playing);
  cue('enter');
  prepare();
}
const paths = ['film', ...links];
function navigate(target, selected = 0) {
  const url = location.pathname + location.search + (target ? '#' + target : '');
  if (mode === 'home' && target) history.pushState({ own: true, selected }, '', url);
  else history.replaceState({ own: history.state?.own || false, selected }, '', url);
  readRoute();
}
function readRoute() {
  const key = location.hash.slice(1);
  if (paths.includes(key))
    route(key === 'film' ? 'film' : 'folio', Math.max(0, links.indexOf(key)), history.state?.selected ?? 0);
  else if (mode !== 'home') route('home');
}
const back = () => (history.state?.own ? history.back() : navigate(''));
window.addEventListener('popstate', readRoute);
$('#watch').onclick = () => navigate('film');
$('#view').onclick = $('#tofolio').onclick = () => navigate('projects');
all('[data-back]').forEach((btn) => (btn.onclick = back));
$('.prev').onclick = () => navigate(links[(section + 3) % 4]);
$('.next').onclick = () => navigate(links[(section + 1) % 4]);
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const d = btn.dataset;
  if (d.go !== undefined) navigate(links[+d.go]);
  if (d.project !== undefined) {
    navigate('projects', +d.project);
    $('.sheet-scroll').focus({ preventScroll: true });
    setTimeout(
      () => {
        if (mode === 'folio' && section === 2)
          $('#case-' + d.project)?.parentNode.scrollIntoView({ block: 'nearest' });
      },
      reduced.matches ? 0 : 200,
    );
  }
  if (d.case !== undefined) {
    selection = selection === +d.case ? -1 : +d.case;
    all('[data-case]').forEach((b, i) => b.setAttribute('aria-expanded', i === selection));
    cue('page');
    if (selection !== -1)
      setTimeout(
        () =>
          btn
            .closest('article')
            ?.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' }),
        reduced.matches ? 0 : 360,
      );
  }
  if (d.skill !== undefined) {
    selection = +d.skill;
    cue('page');
    const tmp = document.createElement('div');
    tmp.innerHTML = chapter(3, lang, selection);
    $('#focus-skill').replaceWith(tmp.querySelector('#focus-skill'));
    all('.skill').forEach((b, i) => b.setAttribute('aria-pressed', i === selection));
    all('.axis').forEach((dot, i) => dot.classList.toggle('lit', i === selection));
  }
});
document.addEventListener('keydown', (e) => {
  if (mode === 'home' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    back();
    return;
  }
  if (e.key === 'Tab') {
    const items = all('#' + mode + ' :is(button,a,input,[tabindex="0"])').filter(
      (b) => b.tabIndex >= 0 && b.getClientRects().length,
    );
    const first = items[0],
      end = items.at(-1);
    if (
      !items.includes(document.activeElement) ||
      (e.shiftKey && document.activeElement === first) ||
      (!e.shiftKey && document.activeElement === end)
    ) {
      e.preventDefault();
      (e.shiftKey ? end : first)?.focus();
    }
  }
  if (e.target.tagName === 'INPUT') return;
  if (
    e.code === 'Space' &&
    mode === 'film' &&
    ![...all('.filmtools button,.filmend button,#cuts button')].includes(e.target)
  ) {
    e.preventDefault();
    play(!playing);
  }
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  if (mode === 'film') seek(marks[Math.max(0, Math.min(6, where(t) + step))]);
  else navigate(links[(section + step + 4) % 4]);
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') pan = (e.clientX / innerWidth) * 2 - 1;
});
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (!document.hidden) {
    changed = true;
    drawNow();
    rainStart();
  }
});
reduced.addEventListener('change', () => {
  changed = true;
  drawNow();
  rainStart();
});
new ResizeObserver(() => {
  changed = true;
  drawNow();
}).observe($('#render'));
// The cover has its own lightweight rain layer. The 3D scene is fetched only on demand.
let rainId = 0,
  rainTime = 0;
const drops = Array.from({ length: 84 }, () => [
  Math.random(),
  Math.random(),
  0.25 + Math.random(),
  Math.random(),
]);
function rainStart() {
  if (!rainId && mode === 'home' && !document.hidden && !reduced.matches)
    rainId = requestAnimationFrame(drizzle);
}
function drizzle(now) {
  rainId = 0;
  if (document.hidden || mode !== 'home' || reduced.matches) return;
  if (now - rainTime > 40) {
    const c = $('#drizzle'),
      ctx = c.getContext('2d'),
      w = c.clientWidth,
      h = c.clientHeight;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const dt = Math.min(50, now - rainTime);
    rainTime = now;
    ctx.clearRect(0, 0, w, h);
    for (const d of drops) {
      d[1] = (d[1] + dt * d[2] * 0.00033) % 1;
      const x = ((d[0] - d[1] * 0.09 + 1) % 1) * w,
        y = d[1] * h;
      ctx.strokeStyle = 'rgba(255,240,212,' + d[3] * 0.21 * Math.sin(Math.PI * d[1]) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2 * d[2], y - 9 * d[2]);
      ctx.stroke();
    }
  }
  rainStart();
}
translate();
document.body.dataset.mode = mode;
readRoute();
rainStart();
