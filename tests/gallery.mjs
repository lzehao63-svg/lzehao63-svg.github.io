import { existsSync } from 'node:fs';
import { swarmPosition } from '../src/swarm.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beat, works, stride, end, finishAt, anchors } from '../src/sequence.js';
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
    for (let j = -38; j <= 32; j++) {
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
    assert.match(nami, en ? /shared review plan/ : /共享任务方案/);
    assert.doesNotMatch(html, /罚球|球门|助跑|LEEZY|the keeper|kick-wide/);
    assert.doesNotMatch(html, /viewfinder|分镜|配音|剪辑|storyboard|<video/i);
    for (const result of ['56', '−29.7%', '−37.5%', '+8', '26%']) assert.ok(html.includes(result));
    const captures = new Set(
      [...html.matchAll(/(?:src|srcset)="(\.\/assets\/work\/[^"]+)"/g)].map((m) => m[1]),
    );
    assert.equal(captures.size, 34);
    assert.equal([...captures].filter((path) => path.includes('/swarm/')).length, 9);
    for (const file of captures) assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
    assert.doesNotMatch(
      html.replaceAll('xmlns="http://www.w3.org/2000/svg"', ''),
      /https?:|blob:|file:|\/Users\//,
    );
    assert.doesNotMatch(html, /<button|<a |onclick=|undefined/);
  }
});

test('Public swarm replay visits the brief, planner, three search examples and report in both directions', () => {
  for (const minimal of [false, true]) {
    const times = [0, 0.25, 0.46, 0.58, 0.71, 0.88];
    const states = times.map((t) => swarmPosition(t, minimal));
    assert.deepEqual(
      states.map((v) => v.phase),
      [0, 1, 2, 3, 4, 5],
    );
    assert.deepEqual(
      states.map((v) => v.result),
      [0, 544, 1432, 2166, 2900, 3634],
    );
    assert.deepEqual(
      times.toReversed().map((t) => swarmPosition(t, minimal)),
      states.toReversed(),
    );
    let prev = 0;
    for (let n = 0; n <= 400; n++) {
      const p = swarmPosition(n / 400, minimal);
      assert.ok(p.result >= prev && p.result <= 3634 && p.anchor > 0 && p.anchor < 1744);
      if (minimal) assert.ok(Number.isInteger(p.phase));
      prev = p.result;
    }
  }
});
