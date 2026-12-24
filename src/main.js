import { createAttack, chargeTime } from './attack.js?v=18';
import { directionKeys, trainingInput } from './training.js?v=18';
import { setupDuration } from './performance.js?v=18';
import { icon } from './icons.js?v=18';

import { chapter, labels, links, names, number } from './content.js?v=23';
import { setSound, soundMode, cue } from './audio.js';
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const reduced = matchMedia('(prefers-reduced-motion:reduce)');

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
let changed = true,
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
  setLabel($('#film'), t2('互动任意球', 'Interactive free kick'));
  setLabel($('.backdrop'), t2('切换机位', 'Switch camera'));
  setLabel($('.exit'), t2('退出', 'Exit'));
  setLabel($('.close'), t2('关闭', 'Close'));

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
  audioUI();
  updateFull();
  if (mode === 'folio') renderChapter(false);
  if (mode === 'film') updateHud();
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
  cameraLabel();
  $('#chapter-no').textContent = number(section + 1) + ' / 04  —  ' + labels[section];
  $('.fieldmark').innerHTML = '<span>LEEZY &nbsp;/&nbsp; 10</span><b>' + labels[section] + '.</b>';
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
  if (i !== section) switchView();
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
// Live match states. The visitor chooses when to advance and where to strike.
// A replay uses the last take and the same world-space shot, from a different camera.
const replayViews = ['wide', 'behind', 'net', 'chase'];
const viewName = {
  back: ['背号', 'Shirt'],
  face: ['球员特写', 'Portrait'],
  wide: ['转播席', 'Broadcast'],
  aim: ['主罚视角', 'Free kick'],
  behind: ['跟拍', 'Tracking'],
  run: ['边线', 'Touchline'],
  net: ['门内', 'Goal cam'],
  boot: ['触球', 'Strike'],
  chase: ['球路', 'Ball cam'],
  line: ['门线', 'Goal line'],
  tunnel: ['球门', 'Target'],
};
const sceneOptions = [
  ['face', 'back', 'aim'],
  ['wide', 'run', 'behind'],
  ['chase', 'net', 'line', 'wide'],
  ['boot', 'aim', 'run', 'tunnel', 'wide', 'behind'],
];
const folioTiming = {
  back: [-5, -3],
  face: [-4.9, -3],
  aim: [-4, -2.25],
  wide: [-1.86, 0.97],
  run: [-1.45, -0.3],
  behind: [-0.49, 0.71],
  net: [0.65, 1.14],
  chase: [0.11, 0.745],
  boot: [-0.127, 0.008],
  line: [0.25, 0.927],
  tunnel: [-4.8, -3],
};
let phase = 'intro',
  pick = 1,
  take = 0,
  action = 'behind',
  lens = 0,
  replay = false,
  goal = false,
  lastCamera = '',
  sceneClock = 0;
let switchToken = 0;
const stopAt = 1.59;
const runStart = -2.53;
function readingGoal() {
  return phase === 'flight' && !replay && t < runStart && action === 'behind';
}
function switchView() {
  const swipe = $('#wipe');
  if (reduced.matches) return;
  swipe.getAnimations().forEach((a) => a.cancel());
  swipe.animate(
    [
      { transform: 'translate3d(-130%,0,0) skew(-17deg)' },
      { transform: 'translate3d(0,0,0) skew(-17deg)', offset: 0.42 },
      { transform: 'translate3d(128%,0,0) skew(-17deg)' },
    ],
    { duration: 470, easing: 'cubic-bezier(.5,.04,.21,1)' },
  );
}
function transition(fn) {
  const token = ++switchToken;
  if (reduced.matches) {
    fn();
    return;
  }
  switchView();
  setTimeout(() => {
    if (token === switchToken) fn();
  }, 154);
}
function resetLens() {
  sceneClock = 0;
  last = 0;
  pan = offset = 0;
  changed = true;
  lastCamera = '';
  $('.lens span').textContent = viewName[sceneOptions[section][lens]][lang];
  drawNow();
}
function seeAngle(next) {
  transition(() => {
    lens = next % sceneOptions[section].length;
    resetLens();
  });
  cue('page');
}
function cameraLabel() {
  const list = sceneOptions[section];
  lens = section > 1 && selection >= 0 ? selection % list.length : 0;
  setLabel($('.backdrop'), t2('切换机位', 'Switch camera'));
  setLabel($('.lens'), t2('切换机位', 'Switch camera'));
  resetLens();
}
$('.backdrop').onclick = $('.lens').onclick = () => seeAngle(lens + 1);
let wearing = false,
  orbit = 0,
  rotation = 0,
  dragging = null;
const closeUp = () => mode === 'film' && phase === 'intro' && take === 1;
const toolbar = $('.portrait-tools');
function portraitControls() {
  toolbar.hidden = !closeUp();
  $('#film').classList.toggle('portraying', closeUp());
  if (!closeUp()) {
    orbit = rotation = 0;
    dragging = null;
    return;
  }
  setLabel(toolbar, t2('球员特写', 'Player portrait'));
  setLabel($('#portrait-left'), t2(orbit > 0.45 ? '回到正面' : '向左转', 'Turn left'));
  setLabel($('#portrait-right'), t2(orbit < -0.45 ? '回到正面' : '向右转', 'Turn right'));
  $('#portrait-left').disabled = orbit < -0.95;
  $('#portrait-right').disabled = orbit > 0.95;
  $('#eyewear span').textContent = wearing ? t2('摘眼镜', 'Remove glasses') : t2('戴眼镜', 'Put on glasses');
}
function setOrbit(value) {
  orbit = Math.max(-1, Math.min(1, value));
  if (reduced.matches || still || dragging) rotation = orbit;
  changed = true;
  if (!dragging) portraitControls();
  drawNow();
}
$('#portrait-left').onclick = () => setOrbit(orbit > 0.12 ? 0 : -1);
$('#portrait-right').onclick = () => setOrbit(orbit < -0.12 ? 0 : 1);
$('#eyewear').onclick = () => {
  transition(() => {
    wearing = !wearing;
    changed = true;
    portraitControls();
    drawNow();
  });
};
const film = $('#film');
const runner = createAttack(),
  controls = trainingInput($('#stick'));
function freeRun(on) {
  const dest = on ? 'walk' : 'film';
  history.replaceState(history.state, '', location.pathname + location.search + '#' + dest);
  releaseButton(null, true);
  if (on) runner.reset(true);
  else controls.clear();
  goPhase(on ? 'walk' : 'intro');
  $('.exit').focus({ preventScroll: true });
}
$('#roam').onclick = () => transition(() => freeRun(true));
function changeTracking() {
  transition(() => {
    const r = runner.state;
    if (r.mode !== 'play' || runner.replaying) return;
    if (r.tele) {
      r.tele = false;
      r.zoom = true;
    } else if (r.zoom) r.zoom = false;
    else r.tele = true;
    last = 0;
    updateHud();
    changed = true;
    drawNow();
  });
}

let lastMode = '',
  holder = null,
  startTime = 0,
  dragX = 0,
  dragY = 0,
  manualAim = null;
const attackActive = () => mode === 'film' && phase === 'walk' && ready && !still;
function resetAttempt() {
  if (!attackActive()) return;
  releaseButton(null, true);
  controls.clear();
  runner.reset();
  last = 0;
  lastMode = '';
  switchView();
  updateHud();
  changed = true;
  drawNow();
}
function trickOrReplay() {
  if (!attackActive()) return;
  if (runner.state.mode === 'done') {
    if (runner.replaying) {
      runner.stopReplay();
      switchView();
      return;
    }
    runner.replay();
    switchView();
  } else runner.feint(controls.input().x < -0.1 ? -1 : 1);
}
function beginButton(id, e) {
  if (!attackActive() || holder !== null || runner.replaying) return;
  if (runner.state.mode === 'done') {
    resetAttempt();
    return;
  }
  if (runner.state.loose) {
    resetAttempt();
    return;
  }
  if (runner.state.zoom) $('#alt span').textContent = t2('转播', 'TV cam');
  runner.press();
  if (!runner.state.charging) return;
  holder = id;
  startTime = performance.now();
  manualAim = null;
  if (e) {
    dragX = e.clientX;
    dragY = e.clientY;
    $('#shoot').setPointerCapture(e.pointerId);
  }
  pitchHud(runner.state);
}
function releaseButton(id, cancel = false) {
  if (holder === null || (id !== null && id !== holder)) return;
  holder = null;
  if (cancel) {
    runner.cancel();
    return;
  }
  const { x, z } = controls.input();
  runner.release(
    manualAim ?? x,
    manualAim === 0 ? 1 : z,
    (performance.now() - startTime) / 1000 / chargeTime,
  );
}
const fire = $('#shoot');
fire.onpointerdown = (e) => {
  if (e.button === 0) {
    e.preventDefault();
    beginButton(e.pointerId, e);
  }
};
fire.onpointermove = (e) => {
  if (e.pointerId !== holder) return;
  const x = e.clientX - dragX;
  if (Math.abs(x) > 10) manualAim = Math.sign(x);
  else if (Math.abs(e.clientY - dragY) > 18) manualAim = 0;
  if (manualAim !== null) runner.state.aim = manualAim;
};
fire.onpointerup = (e) => releaseButton(e.pointerId);
fire.onpointercancel = fire.onlostpointercapture = (e) => releaseButton(e.pointerId, true);
fire.oncontextmenu = (e) => e.preventDefault();
fire.onclick = (e) => {
  if (e.detail === 0 && holder === null) {
    beginButton('click');
    releaseButton('click');
  }
};
$('#cut').onclick = trickOrReplay;
$('#restart').onclick = resetAttempt;
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') releaseButton('key');
});
window.addEventListener('blur', () => releaseButton(null, true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseButton(null, true);
});
function pitchHud(s) {
  const done = s.mode === 'done',
    loose = s.loose && s.mode === 'play' && !s.outcome,
    held = s.charging && !s.replay;
  const state = [s.mode, s.outcome, s.replay, loose, s.tele, s.zoom, lang].join('-');
  const secs = 89 * 60 + 47 + Math.floor(s.now),
    clock = $('#clock');
  const minute = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  if (clock.textContent !== minute) clock.textContent = minute;
  const power = $('#powerBox');
  power.hidden = !held;
  if (held) {
    const value = clampPower(
      Math.max(s.power, holder === null ? 0 : (performance.now() - startTime) / 1000 / chargeTime),
    );
    power.style.setProperty('--power', value);
    power.classList.toggle('high', value > 0.86);
    const aim = manualAim ?? s.aim;
    $('#powerLabel').textContent =
      (aim < -0.2 ? t2('左侧', 'Left') : aim > 0.2 ? t2('右侧', 'Right') : t2('中路', 'Centre')) +
      '  /  ' +
      Math.round(value * 100) +
      '%';
  }
  if (state === lastMode) return;
  lastMode = state;
  const btn = $('#cut'),
    label = (el, i, name, key) =>
      (el.innerHTML = icon(i) + '<span>' + name + '</span>' + (key ? '<kbd>' + key + '</kbd>' : ''));
  const verdict = {
    goal: t2('进球！', 'GOAL!'),
    saved: t2('门将扑出', 'SAVED'),
    frame: t2('击中门框', 'WOODWORK'),
    short: t2('射门力道不足', 'SHORT'),
    miss: t2('偏出球门', 'OFF TARGET'),
    out: t2('出界', 'OUT'),
  };
  $('#attempt').hidden = !s.outcome && !loose;
  $('#verdict').textContent = verdict[s.outcome] ?? (loose ? t2('追上足球', 'Chase the ball') : '');
  $('#velocity').textContent = s.pace && s.outcome ? s.pace + ' km/h' : '';
  $('#score').textContent = s.tally + ' – 0';
  $('#onair').textContent = s.replay
    ? 'LEEZY TV  /  REPLAY'
    : s.tele
      ? 'LEEZY TV'
      : t2('自由带球', 'DRIBBLE');
  $('#stick').hidden = !!s.kick || done || s.replay;
  $('#pad').hidden = !done && !s.replay && !!s.kick;
  $('#alt').disabled = !!s.kick || s.replay || s.mode !== 'play';
  btn.hidden = (done && !s.kick) || loose;
  btn.disabled = !s.replay && !done && s.mode !== 'play';
  fire.disabled = !done && (s.replay || (!s.charging && s.mode !== 'play'));
  if (s.replay) label(btn, 'SkipForward', t2('结束回放', 'Skip'), 'C');
  else if (done) label(btn, 'Play', t2('慢动作回放', 'Replay'), 'C');
  else label(btn, 'Waypoints', t2('踩单车', 'Scissors'), 'C');
  if (done || loose) label(fire, 'RotateCcw', t2('再来一次', 'Restart'), 'R');
  else label(fire, 'Target', held ? t2('松开射门', 'Release') : t2('按住射门', 'Hold to shoot'), 'Space');
  fire.hidden = !!s.replay;
  fire.classList.toggle('winding', held);
  $('#callout').textContent = 'LEEZY';
  $('#options').innerHTML = held
    ? '<kbd>A / D</kbd>' + t2('瞄准两侧', 'Aim') + '<kbd>S</kbd>' + t2('中路', 'Centre')
    : '<kbd>WASD</kbd>' +
      t2('移动', 'Move') +
      '<kbd>Shift</kbd>' +
      t2('加速', 'Sprint') +
      '<kbd>V</kbd>' +
      t2('换机位', 'Camera');
  if (s.replay) $('#options').textContent = t2('慢动作回放', 'SLOW MOTION');
}
const clampPower = (x) => Math.max(0, Math.min(x, 1));
film.addEventListener('pointerdown', (e) => {
  if (!closeUp() || e.button !== 0 || !e.isPrimary || e.target.closest('button')) return;
  dragging = { id: e.pointerId, x: e.clientX, start: rotation };
  film.setPointerCapture(e.pointerId);
});
film.addEventListener('pointermove', (e) => {
  if (dragging?.id !== e.pointerId) return;
  setOrbit(dragging.start + (e.clientX - dragging.x) / Math.min(innerWidth * 0.36, 335));
});
function finishDrag(e) {
  if (dragging?.id !== e.pointerId) return;
  dragging = null;
  setOrbit(still ? Math.round(orbit) : Math.abs(orbit) < 0.07 ? 0 : orbit);
}
film.addEventListener('lostpointercapture', finishDrag);
film.addEventListener('pointercancel', finishDrag);
function broadcastClock() {
  if (phase === 'intro') return '89:47';
  if (phase === 'set') return '89:50';
  if (phase === 'aim') return '89:52';
  if (phase === 'result') return '89:59';
  return '89:' + Math.min(59, Math.max(52, 55 + Math.floor((t - runStart) * 0.9)));
}
function updateHud() {
  portraitControls();
  $('#director').dataset.replay = replay ? 'yes' : 'no';

  const walking = phase === 'walk';
  $('#roam').hidden = phase !== 'intro' || still;
  $('#stick').hidden = !walking;
  $('#finishUI').hidden = $('#pitchTools').hidden = !walking;
  const bar = walking ? $('#pitchTools') : $('.verbs');
  if ($('#alt').parentNode !== bar) bar.append($('#alt'), $('#advance'));
  if (!walking) {
    $('#alt').disabled = false;
    releaseButton(null, true);
    lastMode = '';
  }

  film.classList.toggle('training', walking);
  setLabel(film, walking ? t2('自由带球', 'Dribble') : t2('互动任意球', 'Interactive free kick'));
  const scoring = phase === 'result',
    aiming = phase === 'aim',
    live = phase === 'flight';
  $('#director').dataset.phase = phase;
  $('#onair').textContent = replay ? 'LEEZY TV  /  REPLAY' : still ? 'LEEZY TV  /  STILLS' : 'LEEZY TV';
  $('.spots').hidden = !aiming;
  const alt = $('#alt'),
    next = $('#advance'),
    opts = $('#options');
  let title, note, primary, second;
  const points = [t2('左上角', 'Top left'), t2('中路', 'Centre'), t2('右上角', 'Top right')];
  opts.innerHTML = '';
  $('.spots').innerHTML = '';
  if (walking) {
    title = 'LEEZY';
    note = t2('自由带球', 'FREE ROAM');
    primary = t2('任意球', 'Free kick');
    second = runner.state.zoom
      ? t2('跟拍', 'Follow')
      : runner.state.tele
        ? t2('特写', 'Close-up')
        : t2('转播', 'TV cam');
    opts.innerHTML =
      '<kbd>WASD</kbd>' +
      t2('移动', 'Move') +
      '<kbd>Shift</kbd>' +
      t2('加速', 'Sprint') +
      '<kbd>V</kbd>' +
      t2('换机位', 'Camera');
    lastMode = '';
    $('#onair').textContent = t2('自由带球', 'FREE ROAM');
  } else if (phase === 'intro') {
    title = 'LEEZY';
    note = t2('10    /    李泽昊     ·     任意球', '10    /    LI ZEHAO     ·     FREE KICK');
    primary = t2('观察人墙', 'Read the wall');
    second = take ? t2('看背号', 'Back view') : t2('看正面', 'Face view');
  } else if (phase === 'set') {
    title = t2('禁区前任意球', 'Free kick');
    note = t2('主场    /    转播席', 'HOME    /    MAIN CAMERA');
    primary = t2('选择落点', 'Pick a target');
    second = take ? t2('转播全景', 'Wide view') : t2('主罚视角', 'Player view');
  } else if (aiming) {
    title = t2('瞄准' + points[pick + 1], 'Aim · ' + points[pick + 1]);
    note = t2('点选球门上的落点', 'SELECT A TARGET IN THE GOAL');
    primary = t2('射门', 'Shoot');
    second = t2('重新观察', 'Read the wall');
    $('.spots').innerHTML = points
      .map(
        (v, i) =>
          '<button data-target="' +
          (i - 1) +
          '" aria-label="' +
          v +
          '" aria-pressed="' +
          (i === pick + 1) +
          '"><i></i></button>',
      )
      .join('');
  } else if (readingGoal()) {
    title = 'LEEZY';
    note = '10    /    ' + t2('任意球', 'FREE KICK') + '    ·    ' + points[pick + 1];
    primary = playing ? t2('定格', 'Freeze') : t2('继续', 'Resume');
    second = t2('直接助跑', 'Run up');
  } else {
    title = live ? viewName[action][lang] : goal ? t2('进球！', 'GOAL!') : t2('门将扑出', 'Saved!');
    note = live
      ? replay
        ? t2('慢动作回放', 'SLOW MOTION')
        : t2('10    /    LEEZY', '10    /    LEEZY')
      : '10    /    LEEZY     ·     ' + points[pick + 1];
    primary = live ? (playing ? t2('定格', 'Freeze') : t2('继续', 'Resume')) : t2('再踢一次', 'Go again');
    second = live ? t2('换机位', 'Camera') : t2('项目高光', 'Projects');
    if (scoring) {
      opts.innerHTML =
        '<span>' +
        t2('回放', 'Replay') +
        '</span>' +
        replayViews
          .map((v, i) => '<button data-replay="' + v + '">' + viewName[v][lang] + '</button>')
          .join('');
    }
  }
  $('#director').classList.toggle('preparing', readingGoal());
  $('#score').textContent = goal ? '1 – 0' : '0 – 0';
  $('#clock').textContent = walking ? '89:47' : broadcastClock();
  $('#eyebrow').textContent = note;
  $('#callout').textContent = title;
  alt.innerHTML =
    (scoring ? icon('Layers3') : icon(aiming ? 'ArrowLeft' : 'Aperture')) + '<span>' + second + '</span>';
  next.innerHTML =
    '<span>' +
    primary +
    '</span>' +
    icon(live ? (playing ? 'Pause' : 'Play') : aiming ? 'Target' : scoring ? 'RotateCcw' : 'ArrowRight');
  if (walking) {
    next.innerHTML = icon('Flag') + '<span>' + primary + '</span>';
    lastMode = '';
    pitchHud(runner.state);
  }
  const lower = $('.lower');
  if (!reduced.matches)
    lower.animate(
      [
        { transform: 'translateX(-14px)', opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 320 },
    );
}
function goPhase(value, angle) {
  const was = phase;
  phase = value;
  take = value === 'intro' && location.hash === '#face' ? 1 : 0;
  playing = value === 'flight';
  replay = !!angle;
  if (value === 'intro' || value === 'aim' || value === 'set' || value === 'walk') {
    goal = false;
    t = -3.55;
  }
  if (playing) {
    action = angle || 'behind';
    t = replay ? -0.82 : runStart - (still || reduced.matches ? 0 : setupDuration);
  }
  if (value === 'result') {
    replay = false;
    t = stopAt;
  }
  soundMode(mode, playing);
  last = 0;
  sceneClock = 0;
  changed = true;
  updateHud();
  drawNow();
}
function hold() {
  playing = !playing;
  soundMode(mode, playing);
  changed = true;
  last = 0;
  updateHud();
  drawNow();
}
function advance() {
  if (!ready) return;
  if (phase === 'walk') {
    transition(() => freeRun(false));
    return;
  }
  if (phase === 'flight') {
    hold();
    return;
  }
  const phaseNext = { intro: 'set', set: 'aim', aim: 'flight', result: 'aim' }[phase];
  cue('page');
  transition(() => goPhase(phaseNext));
}
$('#advance').onclick = advance;
$('#alt').onclick = () => {
  if (phase === 'walk') {
    changeTracking();
    return;
  }
  if (phase === 'result') {
    navigate('projects');
    return;
  }
  cue('page');
  transition(() => {
    if (phase === 'aim') {
      goPhase('set');
      return;
    }
    if (readingGoal()) {
      t = runStart;
      playing = true;
      soundMode(mode, playing);
    } else if (phase === 'flight')
      action = replayViews[(replayViews.indexOf(action) + 1) % replayViews.length];
    else take = 1 - take;
    last = 0;
    sceneClock = 0;
    changed = true;
    updateHud();
    drawNow();
  });
};
function choose(v) {
  pick = v;
  all('.spots button').forEach((el, i) => el.setAttribute('aria-pressed', i === pick + 1));
  const text = [t2('左上角', 'Top left'), t2('中路', 'Centre'), t2('右上角', 'Top right')][pick + 1];
  $('#callout').textContent = t2('瞄准' + text, 'Aim · ' + text);
  cue('page');
  changed = true;
  drawNow();
}
$('#director').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.hasAttribute('data-target')) choose(+btn.dataset.target);
  if (btn.dataset.replay) transition(() => goPhase('flight', btn.dataset.replay));
};
function setStill(view) {
  const el = $('.standin');
  const side = orbit > 0.5 ? '-right' : orbit < -0.5 ? '-left' : '';
  const portrait = matchMedia('(max-aspect-ratio: 3/4)').matches;
  const variant =
    view === 'face' ? 'face' + (wearing ? '' : '-bare') + side + (portrait ? '-portrait' : '') : view;
  if (el.dataset.variant !== variant) {
    el.dataset.current = view;
    el.dataset.variant = variant;
    el.style.backgroundImage = 'url("./assets/angles/' + variant + '.webp?v=18")';
  }
}
function fallback() {
  document.body.classList.add('fallback');
  game = null;
  ready = still = true;
  if (mode === 'film' && phase === 'walk') freeRun(false);
  $('#render').replaceChildren();
  $('#loading').hidden = true;
  changed = true;
  if (mode === 'film') updateHud();
  drawNow();
}
async function prepare() {
  setStill(mode === 'film' ? (take ? 'face' : 'back') : sceneOptions[section][lens]);
  if (ready) {
    drawNow();
    return;
  }
  if (pending) return;
  pending = (async () => {
    try {
      const mod = await import('./match.js?v=19');
      const test = document.createElement('canvas').getContext('webgl2');
      if (!test) return fallback();
      test.getExtension('WEBGL_lose_context')?.loseContext();
      game = await mod.initMatch($('#render'));
      game.canvas.addEventListener('webglcontextlost', fallback, { once: true });
      ready = true;
      changed = true;
      $('#loading').hidden = true;
      last = 0;
      drawNow();
    } catch (err) {
      console.warn('Still fallback', err.message);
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
  const live = mode === 'film',
    moving = live && phase === 'flight' && playing;
  const walking = live && phase === 'walk' && !still;
  const active = walking || moving || (!reduced.matches && !still && (!live || phase !== 'flight'));
  if (!active && !changed) return;
  if (!changed && now - lastDraw < (moving || walking ? 14 : 40)) {
    drawNow();
    return;
  }
  const dt = last ? Math.min(0.35, (now - last) / 1000) : 0;
  last = lastDraw = now;
  if (active) {
    wall += dt;
    sceneClock += dt;
  }
  if (moving && readingGoal() && (still || reduced.matches)) {
    t = runStart;
    updateHud();
  }
  if (moving) {
    const prev = t;
    const wasPreparing = readingGoal();
    t += dt * (replay ? (t < -0.25 ? 0.45 : t < 0.94 ? 0.245 : 0.61) : t < -0.35 ? 1 : 0.72);
    if (wasPreparing && !readingGoal()) {
      updateHud();
      // Broadcast cut from the face to the approach, retaining both match clocks.
    }
    if (prev < 0 && t >= 0) cue('kick');
    if (prev < 0.87 && t >= 0.87) {
      cue('net');
      goal = pick !== 0;
      $('#score').textContent = goal ? '1 – 0' : '0 – 0';
    }
    $('#clock').textContent = broadcastClock();
    if (t >= stopAt) {
      goPhase('result');
      switchView();
    }
  }
  let key,
    livePlay,
    time = t;
  if (live) {
    if (walking) {
      key = 'walk';
      time = -3.55;
      livePlay = controls.update(runner, dt);
      if (manualAim !== null && livePlay.charging && !livePlay.replay) livePlay.aim = manualAim;
      pitchHud(livePlay);
    }
    if (phase === 'intro') {
      key = take ? 'face' : 'back';
      time = -5.3 + Math.sin(wall * 0.85) * 1.26;
    }
    if (phase === 'set') {
      key = take ? 'aim' : 'wide';
      time = -4.2 + Math.sin(wall) * 0.97;
    }
    if (phase === 'aim') key = 'tunnel';
    if (phase === 'flight') {
      key = readingGoal() ? 'face' : action;
      if (replay && action === 'chase' && t < 0.055) key = 'boot';
      if (!replay && action === 'behind' && t > 0.16) key = 'wide';
      if (!readingGoal() && key !== lastCamera && lastCamera && key !== 'boot')
        $('#callout').textContent = viewName[key][lang];
    }
    if (phase === 'result') {
      key = goal ? 'chase' : 'save';
      time = goal ? 1.08 : 0.82;
    }
  } else {
    key = sceneOptions[section][lens];
    const [start, end] = folioTiming[key],
      f = reduced.matches ? 1 : Math.min(1, sceneClock / (key === 'wide' ? 3.35 : 2.45));
    time = start + (end - start) * f * f * (3 - 2 * f);
    if (key === 'back' || key === 'face') time = -5.25 + 1.2 * Math.sin(wall * 0.8);
  }
  offset += (pan - offset) * 0.089;
  if (key === 'face' && !dragging) {
    rotation += (orbit - rotation) * (1 - Math.exp(-Math.max(0.015, dt) * 8.5));
    if (Math.abs(orbit - rotation) < 0.0006) rotation = orbit;
  }
  let coords;
  if (still) {
    let image = key;
    if (live && phase === 'flight' && key === 'behind')
      image = t < -0.45 ? 'run' : t < 0.08 ? 'boot' : 'chase';
    if (live && phase === 'result') image = goal ? (pick === 1 ? 'net' : 'left') : 'save';
    setStill(image);
    const w = $('#stage').clientWidth,
      h = $('#stage').clientHeight;
    const aspect = w / h,
      scale = Math.min(aspect / 1.778, 1);
    coords = [
      [25, 50 - 16 * scale],
      [50, 50 - 16 * scale],
      [75, 50 - 16 * scale],
    ];
  } else {
    try {
      const u = reduced.matches || moving ? 1 : Math.min(1, sceneClock / 1.52);
      coords = game.frame(
        time,
        wall,
        key,
        key === 'face' ? (live ? rotation : 0) : reduced.matches ? 0 : offset,
        live ? pick : 1,
        1 - Math.pow(1 - u, 3),
        wearing,
        sceneClock,
        live && readingGoal() ? Math.max(0, t - runStart + setupDuration) : -1,
        walking ? livePlay : null,
      );
    } catch (err) {
      console.warn('Scene render failed', err.message);
      fallback();
      return;
    }
  }
  if (walking) {
    const mark = $('#reticle');
    mark.hidden =
      !coords || livePlay.replay || coords[0] < 1 || coords[0] > 99 || coords[1] < 1 || coords[1] > 99;
    if (!mark.hidden) {
      mark.style.left = coords[0] + '%';
      mark.style.top = coords[1] + '%';
    }
  }
  if (coords && live && phase === 'aim')
    all('.spots button').forEach((b, i) => {
      b.style.left = coords[i][0] + '%';
      b.style.top = coords[i][1] + '%';
    });
  lastCamera = key;
  changed = false;
  if (active) drawNow();
}
let departure = 0;
function route(next, index = 0, selected = 0) {
  controls.clear();
  releaseButton(null, true);
  const before = mode;
  if (before === 'folio' && next === 'folio') {
    selectPage(index, selected);
    cue('page');
    return;
  }
  ++switchToken;
  if (next !== 'home') switchView();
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
  if (mode !== 'film') portraitControls();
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
    pick = 1;
    runner.reset(true);
    goPhase(location.hash === '#walk' && !still ? 'walk' : 'intro');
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
const paths = ['film', 'face', 'walk', ...links];
function navigate(target, selected = 0) {
  if (!target || links.includes(target)) {
    location.assign('./' + (target ? '#' + target : ''));
    return;
  }
  const url = location.pathname + location.search + (target ? '#' + target : '');
  if (mode === 'home' && target) history.pushState({ own: true, selected }, '', url);
  else history.replaceState({ own: history.state?.own || false, selected }, '', url);
  readRoute();
}
function readRoute() {
  const key = location.hash.slice(1);
  if (!key || links.includes(key)) {
    location.replace('./' + (key ? '#' + key : ''));
    return;
  }
  if (paths.includes(key))
    route(
      key === 'film' || key === 'face' || key === 'walk' ? 'film' : 'folio',
      Math.max(0, links.indexOf(key)),
      history.state?.selected ?? 0,
    );
  else if (mode !== 'home') route('home');
}
const back = () => (history.state?.own ? history.back() : navigate(''));
window.addEventListener('popstate', readRoute);
$('#watch').onclick = () => navigate('film');
$('#view').onclick = () => navigate('projects');
all('[data-back]').forEach((btn) => (btn.onclick = back));
$('.prev').onclick = () => navigate(links[(section + 3) % 4]);
$('.next').onclick = () => navigate(links[(section + 1) % 4]);
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const d = btn.dataset;
  if (d.angle !== undefined) {
    seeAngle(+d.angle);
    return;
  }
  if (d.flip !== undefined) {
    seeAngle(lens === 0 ? 1 : 0);
    return;
  }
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
    seeAngle(selection === -1 ? lens + 1 : selection);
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
    seeAngle(selection);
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
  if (mode === 'film' && ready && !still) {
    const wasd = directionKeys.includes(e.code);
    if (phase === 'intro' && wasd && !e.repeat) {
      ++switchToken;
      switchView();
      freeRun(true);
    }
    if (phase === 'walk') {
      if (
        wasd ||
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)
      ) {
        e.preventDefault();
        controls.keys.add(e.code);
        return;
      }
      if (['Space', 'KeyR', 'KeyC'].includes(e.code)) {
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'Space') beginButton('key');
        else if (e.code === 'KeyR') resetAttempt();
        else trickOrReplay();
        return;
      }
      if (e.key === 'Escape' || e.code === 'KeyV') {
        e.preventDefault();
        if (!e.repeat) e.key === 'Escape' ? transition(() => freeRun(false)) : changeTracking();
        return;
      }
    } else if (phase === 'intro' && e.key === 'Shift') controls.keys.add(e.code);
  }
  if (closeUp() && ['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
    e.preventDefault();
    setOrbit(e.key === 'Home' ? 0 : Math.round(orbit) + (e.key === 'ArrowRight' ? 1 : -1));
    return;
  }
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
  if (e.code === 'Space' && mode === 'film' && e.target === $('.exit')) {
    e.preventDefault();
    advance();
    return;
  }
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  if (mode === 'film') {
    if (phase === 'aim') choose(((pick + 1 + step + 3) % 3) - 1);
    else if (phase === 'result') transition(() => goPhase('flight', step === 1 ? 'chase' : 'wide'));
    else $('#alt').click();
  } else navigate(links[(section + step + 4) % 4]);
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !closeUp()) pan = (e.clientX / innerWidth) * 2 - 1;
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
