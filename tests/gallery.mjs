import { cadPosition } from '../src/cad.js';
import { writerFrame } from '../src/writer.js';
import { existsSync } from 'node:fs';
import { swarmPosition } from '../src/swarm.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beat, works, stride, end, finishAt, anchors, toScroll, fromScroll } from '../src/sequence.js';
import { landed } from '../src/take.js';
import { progressFor } from '../src/gallery.js';
import { screens, wave } from '../src/products.js';

test('The kick settles on the first preview and leaves zoom in the reader’s hands', () => {
  const stop = progressFor(landed, 0);
  assert.equal(stop.progress, 0);
  assert.equal(stop.zoom, 0);
  assert.equal(stop.inPoint, 1);
  assert.equal(stop.outPoint, 0);
  assert.ok(end > finishAt);
  assert.equal(beat(finishAt + 0.1).mark, 6);
});
test('Each deep link and the active steps are inside a full-screen product', () => {
  for (const [i, slug] of ['nami', 'mill', 'cad', 'bimo'].entries()) {
    assert.equal(beat(anchors[slug]).work, i);
    const start = works + i * stride;
    const timeline = Array.from({ length: 161 }, (_, j) => start + (j * stride) / 160);
    const states = timeline.map((p) => progressFor(p, i));
    assert.deepEqual(
      timeline.toReversed().map((p) => progressFor(p, i)),
      states.toReversed(),
    );
    for (const x of states) {
      if (x.progress > 0.12 && x.progress < 1) assert.equal(x.zoom, 1);
      if (x.outPoint > 0) assert.equal(x.progress, 1);
    }
    assert.equal(progressFor(anchors[slug], i).zoom, 1);
  }
});
test('Both ends of each shared-element transition use the same clock', () => {
  for (let i = 0; i < 3; i++) {
    for (let j = -38; j <= 77; j++) {
      const t = works + (i + 1) * stride + j / 100;
      assert.ok(Math.abs(progressFor(t, i).outPoint - progressFor(t, i + 1).inPoint) < 1e-10);
    }
  }
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const signal = wave(t);
    assert.ok(!/undefined|NaN/.test(signal));
    assert.equal(signal.split('L').length, 461);
  }
});
test('The four screen walkthroughs are bilingual and do not need clicks', () => {
  for (const en of [0, 1]) {
    const html = screens(en);
    assert.equal((html.match(/class="project"/g) || []).length, 4);
    for (const name of ['evidence', 'outcome', 'decision', 'sources']) {
      assert.equal((html.match(new RegExp(`class="${name}"`, 'g')) || []).length, 4);
    }
    const nami = html.split('</article>')[0];
    assert.doesNotMatch(
      nami,
      /组图|修图|批量上传|高清放大|球场|photos|angles|match day|queueFoot|nami-wide/i,
    );
    assert.match(nami, en ? /Public replay/ : /公开回放/);
    assert.match(nami, /class="promptText"/);
    assert.match(nami, /class="deliveryFile"/);
    assert.equal((nami.match(/class="agentNode"/g) || []).length, 3);
    assert.equal((nami.match(/class="planItem"/g) || []).length, 6);
    assert.equal((nami.match(/class="namiFinding"/g) || []).length, 3);
    assert.doesNotMatch(nami, /namiRail|steps.webp|brief.webp|plan.webp/);
    assert.match(nami, en ? /shared review plan/ : /共享任务方案/);
    assert.doesNotMatch(html, /罚球|球门|助跑|LEEZY|the keeper|kick-wide/);
    assert.doesNotMatch(html, /viewfinder|分镜|配音|剪辑|storyboard|<video/i);
    for (const result of ['56', '−29.7%', '−37.5%', '+8', '26%']) assert.ok(html.includes(result));
    const captures = new Set(
      [...html.matchAll(/(?:src|srcset)="(\.\/assets\/work\/[^"]+)"/g)].map((m) => m[1]),
    );
    const counts = ['mill-', 'cad-', 'outline-', 'expand-'].map(
      (prefix) => [...captures].filter((path) => path.startsWith('./assets/work/' + prefix)).length,
    );
    assert.deepEqual(counts, [8, 8, 2, 1]);
    assert.equal((html.match(/data-incoming/g) || []).length, 3);
    assert.match(nami, /namiVerify/);
    assert.match(nami, /planLinks/);
    assert.doesNotMatch(html, /class="plate"|class="locator"/);
    assert.equal([...captures].filter((path) => path.includes('/swarm/')).length, 5);
    for (const file of captures) assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
    assert.doesNotMatch(
      html.replaceAll('xmlns="http://www.w3.org/2000/svg"', ''),
      /https?:|blob:|file:|\/Users\//,
    );
    assert.doesNotMatch(html, /<button|<a |onclick=|undefined/);
  }
});

test('Scroll distance can expand for research without offsetting deep links or the kick', () => {
  const timeline = [
    ...Object.values(anchors),
    ...Array.from({ length: 600 }, (_, i) => (end * i) / 599),
  ].sort((a, b) => a - b);
  assert.equal(toScroll(0), 0);
  assert.equal(toScroll(end), 1);
  let prior = 0;
  for (const time of timeline) {
    const q = toScroll(time);
    assert.ok(q >= prior && q <= 1);
    assert.ok(Math.abs(fromScroll(q) - time) < 1e-9);
    prior = q;
  }
  const second = toScroll(3) - toScroll(2);
  for (let i = 0; i < 4; i++) {
    const mid = works + stride * i + 2;
    assert.ok(toScroll(mid + 1) - toScroll(mid) > 1.7 * second);
    assert.ok(Math.abs(toScroll(mid - 1.5) - toScroll(mid - 2) - 0.5 * second) < 1e-10);
  }
});
test('The agent handoffs follow the input, six searches and report in both directions', () => {
  for (const minimal of [false, true]) {
    const times = Array.from({ length: 1001 }, (_, i) => i / 1000);
    const frames = times.map((t) => swarmPosition(t, minimal));
    assert.deepEqual(
      times.toReversed().map((t) => swarmPosition(t, minimal)),
      frames.toReversed(),
    );
    assert.deepEqual([...new Set(frames.map((p) => p.role))], [0, 1, 2]);
    for (const key of ['typed', 'send', 'fold', 'done', 'planned', 'gather', 'write', 'saved']) {
      const values = frames.map((p) => p[key]);
      assert.deepEqual(
        values,
        values.toSorted((a, b) => a - b),
      );
      assert.equal(values.at(-1), ['done', 'planned'].includes(key) ? 6 : 1);
    }
    for (const f of frames) {
      if (f.send > 0) assert.equal(f.typed, 1);
      if (f.done > 0) assert.equal(f.planned, 6);
      if (f.write > 0) assert.equal(f.done, 6);
      if (f.saved === 1) assert.equal(f.write, 1);
    }
    if (minimal) assert.equal(new Set(frames.map((f) => f.t)).size, 6);
    else {
      assert.ok(swarmPosition(0.07).typed > 0 && swarmPosition(0.07).typed < 1);
      assert.equal(new Set(frames.map((f) => f.done)).size, 7);
      assert.ok(swarmPosition(0.848).write > 0 && swarmPosition(0.848).write < 1);
    }
  }
});

test('The bore changes only after the new dimension is entered and both views are updated', () => {
  for (const minimal of [false, true]) {
    assert.equal(cadPosition(0, minimal).bore, 40);
    assert.equal(cadPosition(0.38, minimal).zoom, 1);
    assert.equal(cadPosition(1, minimal).bore, 56);
    assert.equal(cadPosition(1, minimal).section, 1);
    for (let i = 0; i <= 300; i++) {
      const f = cadPosition(i / 300, minimal);
      assert.ok(f.bore >= 40 && f.bore <= 56);
      if (f.bore > 40) assert.equal(f.entered, '56');
    }
  }
});
test('Only accept the selected paragraph once the rewrite has finished', () => {
  for (const minimal of [false, true]) {
    const states = Array.from({ length: 301 }, (_, i) => writerFrame(i / 300, minimal));
    assert.ok(states.some((s) => s.selection === 1 && !s.accepted));
    assert.ok(states.filter((s) => s.accepted).every((s) => s.expanded === 1));
    assert.ok(states.filter((s) => s.finish > 0).every((s) => s.accepted));
    assert.equal(states.at(-1).finish, 1);
  }
});
