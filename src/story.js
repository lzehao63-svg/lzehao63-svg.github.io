import { gallery } from './gallery.js?v=25';
import { trigger, playhead, duration, start, landed } from './take.js?v=20';
import { replay } from './replay.js?v=20';
import { build, labels } from './programme.js?v=25';
import { tiltBadge } from './badge.js?v=19';
import { scrubArt } from './studio.js?v=24';
import { explosion, rain } from './effect.js?v=20';
import {
  end,
  anchors,
  toScroll,
  fromScroll,
  travel,
  finishAt,
  impact,
  beat,
  fade,
  clip,
  fraction,
  mix,
  windowed,
} from './sequence.js?v=25';

const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const langKey = new URLSearchParams(location.search).get('lang');
let lang = 0;
try {
  lang = +(localStorage.getItem('lz-language') === 'en');
} catch {}
if (langKey) lang = +(langKey === 'en');
build(lang);
const stops = all('.stop');
const projects = all('.project');
const frames = all('.fanShot');
frames.forEach((frame) => scrubArt(frame.querySelector('.artwork'), 0.68));
const bar = all('#meter i');
const burst = explosion($('#blast'));
const drizzle = rain($('#drops'));
const chapter = [0, 0.55, 1.81, 3.04, 6.1, 9.22, finishAt, end];
const stills = ['back', 'face-bare', 'face-bare-right', 'behind', 'run', 'boot', 'chase', 'net'];
let target = 0,
  p = 0,
  frame = 0,
  prev = 0,
  world,
  rendered = -100,
  lastDrop = -100,
  failed = false,
  thumbnail = '',
  splash = [0.53, 0.44];
function show(el, v) {
  const value = Math.round(clip(v) * 1000) / 1000;
  el.style.visibility = value ? 'visible' : 'hidden';
  el.style.opacity = value;
  return value > 0;
}
function enter(el, opacity, shift = 0) {
  if (!show(el, opacity)) return false;
  el.style.transform = reduce.matches ? 'none' : `translate3d(0,${shift}px,0)`;
  return true;
}
function scene(progress, from, to, el, f = 0.24) {
  const x = fade(progress, from, from + f),
    y = fade(progress, to - f, to);
  return enter(el, x * (1 - y), 40 * (1 - x) - 36 * y);
}
function backdrop(t) {
  const i =
    t < 1.8 ? 0 : t < 3.85 ? 1 : t < 4.7 ? 2 : t < 6.65 ? 3 : t < 7.42 ? 4 : t < 7.79 ? 5 : t < 8.38 ? 6 : 7;
  const key =
    t >= 5.6 && t < 6.65 ? (innerWidth > innerHeight ? 'kick-wide' : 'kick-tall') : 'angles/' + stills[i];
  $('#fallback').classList.toggle('headshot', t < 5.6);
  if (key !== thumbnail) {
    $('#fallback').style.backgroundImage = `url("./assets/${key}.webp")`;
    thumbnail = key;
  }
}
function updateCG(t, stage) {
  if (t < 0.21 || t > 9.55) return;
  if (film.active) {
    splash = film.hit();
    if (!world && t <= start) backdrop(start);
    return;
  }
  if (!world || reduce.matches) {
    backdrop(t);
    return;
  }
  if (Math.abs(rendered - t) < 0.00002 || (rendered >= 8.99 && t >= 8.99)) return;
  try {
    const moment = Math.min(8.99, t);
    const hit = world.frame(
      moment === t ? stage.kick : beat(moment).kick,
      moment * 2,
      stage.camera,
      0,
      1,
      1,
      false,
      moment * 2,
      clip((moment - 2.18) / 3.08) * 3.72,
      null,
      moment,
    );
    if (hit && t <= impact + 0.006 && t >= impact - 0.11) splash = hit;
    rendered = t;
    $('#world').classList.add('live');
  } catch (err) {
    fail(err);
    backdrop(t);
  }
}
const present = gallery(projects, lang, show);
function projectReel(t) {
  const minimal = reduce.matches;
  const entering = fade(t, 8.73, 9.22);
  if (show($('#fan'), !minimal && t >= impact && t < 9.63 ? 1 : 0)) {
    const portrait = innerWidth <= innerHeight;
    const path = portrait
      ? [
          [0.317, 0.167, -9],
          [0.681, 0.353, 9],
          [0.321, 0.808, -9],
        ]
      : [
          [0.24, 0.265, -12],
          [0.748, 0.275, 10],
          [0.294, 0.721, 7],
        ];
    frames.forEach((f, i) => {
      const [x, y, angle] = path[i];
      const launch = fraction(t, impact + 0.062 + 0.036 * i, 9.21 + 0.032 * i);
      const q = 1 - (1 - launch) ** 2.23;
      const leave = fade(t, 9.286 + 0.037 * i, 9.557 + 0.035 * i);
      const mx = mix(splash[0], x, q) + (x - 0.5) * leave * 2.3;
      const my = mix(splash[1], y, q) + (y - 0.5) * leave * 2.3;
      f.style.transform = `translate3d(${mx * 100}vw,${my * 100}dvh,0) translate(-50%,-50%) perspective(1100px) rotateY(${angle * (1 - q) * 6}deg) rotateZ(${angle * (2 - q + leave)}deg) scale(${q * (1 + 0.28 * leave)})`;
      f.style.opacity = clip(q * 3) * (1 - leave);
    });
  }
  show($('#night'), entering);
  return present(t, minimal, splash);
}
function scrub(t) {
  const b = beat(t),
    quiet = reduce.matches;
  const { mark, score } = b;
  $('#segment span').textContent = '0' + (mark + 1);
  $('#segment strong').textContent = labels[lang][mark];
  bar.forEach((item, i) =>
    item.style.setProperty(
      '--fill',
      i < mark ? 1 : i > mark ? 0 : 0.12 + 0.88 * fraction(t, chapter[i], chapter[i + 1]),
    ),
  );
  const chrome = projectReel(t);
  const isMatch = windowed(t, 6.04, 6.28, 8.66, 8.95);
  show($('#identity'), chrome * (1 - windowed(t, 5.92, 6.04, 9.47, 9.63)));
  show($('#segment'), chrome * (1 - windowed(t, 8.62, 8.98, 9.45, 9.64)));
  show($('#foot'), chrome * (1 - windowed(t, 6.04, 6.28, 9.46, 9.65)));
  show(
    $('#cue'),
    chrome * ((1 - fade(t, finishAt - 0.05, finishAt + 0.35)) * (1 - windowed(t, 5.87, 6.12, 9.55, 9.72))),
  );
  const a = fade(t, 0.06, 0.84);
  show($('#poster'), 1 - a);
  enter($('#intro'), 1 - fade(t, 0.02, 0.61), -a * 82);
  $('.cover').style.transform = quiet ? 'none' : `scale(${1 + 0.15 * a})`;
  $('#shade').style.opacity = 0.98 * windowed(t, 0.16, 0.89, 5.66, 6.3);
  show($('#pitch'), t > 0.11 && t < 9.57 ? 1 : 0);
  updateCG(t, b);
  if (scene(t, 0.45, 1.91, $('#profile'), 0.35))
    tiltBadge($('.badge'), quiet ? 0.5 : fraction(t, 0.45, 1.91));
  if (scene(t, 1.76, 3.17, $('#skills'), 0.32))
    $('#shape').style.transform = `scale(${quiet ? 1 : fade(t, 1.82, 2.36)})`;
  if (scene(t, 3, 6.13, $('#career'), 0.27)) {
    stops.forEach((item, i) => {
      const active = windowed(t, 3.05 + i - 0.15, 3.05 + i + 0.15, 4.05 + i - 0.15, 4.05 + i + 0.15);
      item.style.opacity = 0.53 + 0.47 * active;
      item.querySelector('i').style.background = `color-mix(in srgb, var(--gold) ${active * 100}%, #15191d)`;
      const detail = item.querySelector('.detail');
      detail.style.gridTemplateRows = active + 'fr';
      detail.style.marginTop = 0.45 * active + 'em';
      detail.style.opacity = active;
    });
  }
  show($('#action'), isMatch);
  $('#result').textContent = score ? '1 – 0' : '0 – 0';
  $('#timer').textContent = '89:' + Math.round(mix(48, 59, fraction(t, 6.04, 8.73)));
  show($('#caption'), windowed(t, 6.14, 6.34, 6.77, 7.09));
  if (show($('#blast'), !quiet && t >= impact && t < 9.48 ? 1 : 0))
    burst(fraction(t, impact, 9.48), ...splash);
  if (show($('#goal'), windowed(t, 8.55, 8.64, 8.805, 8.976)) && !quiet) {
    const g = fade(t, 8.54, 8.72),
      leave = fade(t, 8.8, 9.02);
    $('#goal h2').style.transform =
      `translate3d(${-Math.min(31, innerWidth * 0.032) * (1 - g) + leave * 19}px,0,0) skewX(-7deg) scale(${0.78 + 0.22 * g})`;
  }
}
function request() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update);
}
const gate = trigger();
const film = replay($('#kick'));
let dirty = true,
  take = null;
const range = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
const state = (value) => ($('#reel').dataset.take = value);
function goTo(point) {
  gate.reset(point);
  p = target = point;
  window.scrollTo({ top: toScroll(point) * range(), behavior: 'instant' });
}
function begin() {
  take = {
    age: 0,
    from: p,
    approach: Math.min(0.42, Math.abs(start - p) * 0.48),
    elapsed: 0,
    rolling: false,
  };
  if (!world || world.software) film.prepare();
  state('playing');
  request();
}
function stop(stateName) {
  take = null;
  film.stop();
  state(stateName);
}
function advance(dt) {
  take.age += dt;
  if (take.age < take.approach) {
    const u = take.age / take.approach;
    return mix(take.from, start, 1 - (1 - u) ** 3);
  }
  if (!take.rolling) {
    take.rolling = true;
    if (!world || world.software) film.start();
    return start;
  }
  take.elapsed = film.time(take.elapsed, dt);
  if (take.elapsed < duration) return playhead(take.elapsed);
  // Discard all momentum that arrived during the take, including an entire
  // extra fling. Resume native scroll on the first work, exactly once.
  stop('landed');
  goTo(landed);
  return landed;
}
function update(now) {
  frame = 0;
  const dt = prev ? Math.min(90, Math.max(now - prev, 0)) : 16;
  prev = now;
  const gap = target - p;
  if (take || dirty || gap !== 0) {
    if (take) p = advance(dt / 1000);
    else p = reduce.matches || Math.abs(gap) < 0.002 ? target : p + gap * (1 - Math.exp(-dt / 82));
    dirty = false;
    scrub(p);
  }
  const wet = p < 0.83 && !reduce.matches;
  if (wet && now - lastDrop > 30) {
    drizzle(now);
    lastDrop = now;
  }
  if (take || wet || p !== target) request();
  else prev = 0;
}
function refresh() {
  rendered = -100;
  dirty = true;
  request();
}
function fail(err) {
  console.warn('Using stills and the rendered kick for the stadium.', err.message);
  world = null;
  failed = true;
  if (!reduce.matches) film.prepare();
  $('#world').classList.remove('live');
  refresh();
}
function boot() {
  if (world || failed || reduce.matches) return;
  import('./match.js?v=20')
    .then(async (mod) => {
      world = await mod.initMatch($('#world'));
      if (world.software && !reduce.matches) film.prepare();
      world.canvas.addEventListener('webglcontextlost', () => fail(Error('WebGL context lost')));
      // Compile the close-up under the cover, before the first swipe.
      if (!take && p < 0.21 && !reduce.matches) updateCG(0.21, beat(0.21));
      refresh();
    })
    .catch(fail);
}
function locate() {
  const marker = location.hash.slice(1);
  if (!Object.hasOwn(anchors, marker)) return;
  stop('idle');
  const autoplay = marker === 'shot' && !reduce.matches;
  goTo(autoplay ? start : anchors[marker]);
  if (autoplay) begin();
  refresh();
}
function onProgress(q) {
  target = fromScroll(clip(q));
  if (take) {
    if (target < start - 0.32) {
      stop('idle');
      gate.reset(target);
    }
  } else if (reduce.matches) gate.reset(target);
  else if (gate.cross(target)) begin();
  else if (target < start - 0.32) state('idle');
  request();
}
function read() {
  onProgress(scrollY / range());
}
function sync() {
  if (window.Motion?.scroll) window.Motion.scroll(onProgress);
  else window.addEventListener('scroll', read, { passive: true });
  read();
}
$('#distance').style.setProperty('--span', travel * 88 + 'svh');
history.scrollRestoration = 'manual';
state('idle');
window.addEventListener('hashchange', locate);
window.addEventListener('resize', () => {
  if ((world?.software || failed) && !reduce.matches) film.prepare();
  read();
  refresh();
});
document.addEventListener('visibilitychange', () => {
  prev = 0;
  film.visibility();
  refresh();
});
reduce.addEventListener('change', () => {
  stop('idle');
  gate.reset(target);
  $('#world').classList.toggle('live', !!world && !reduce.matches);
  boot();
  refresh();
});
locate();
if (document.readyState === 'complete') sync();
else window.addEventListener('DOMContentLoaded', sync, { once: true });
scrub(p);
request();
boot();
