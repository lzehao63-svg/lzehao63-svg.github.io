import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beat, impact, contact, end, anchors } from '../src/sequence.js';
import { playhead, start, landed, hitTime, duration, trigger } from '../src/take.js';

test('A long fling triggers once even across the entire shot and the rest of the page', () => {
  const gate = trigger();
  assert.equal(gate.cross(start - 0.001), false);
  assert.equal(gate.cross(end), true);
  for (const p of [end, landed, start - 0.1, start + 0.1, landed]) assert.equal(gate.cross(p), false);
  assert.equal(gate.cross(5.6), false);
  assert.equal(gate.cross(start), true);
});

test('Seeking to a work or the goal does not replay automatically', () => {
  const gate = trigger();
  for (const p of [anchors.projects, anchors.goal, anchors.finish]) {
    gate.reset(p);
    assert.equal(gate.cross(p + 0.001), false);
    assert.equal(gate.cross(anchors.career), false);
    assert.equal(gate.cross(start + 0.01), true);
  }
});

test('The entire take runs forward on the same clock and lands on work one', () => {
  assert.equal(playhead(-0.01), start);
  assert.equal(playhead(2.31), contact);
  assert.equal(playhead(hitTime), impact);
  assert.equal(playhead(duration + 0.1), landed);
  assert.equal(beat(landed).work, 0);
  assert.equal(beat(landed).mark, 5);
  for (const fps of [15, 30, 48, 60, 120]) {
    let last = start;
    for (let i = 1; i <= Math.ceil(duration * fps); i++) {
      const point = playhead(i / fps);
      assert.ok(point >= last && point <= landed);
      assert.ok(beat(point).kick >= beat(last).kick);
      last = point;
    }
    assert.equal(last, landed);
  }
  const step = 0.0001;
  assert.ok((playhead(step) - start) / step < 0.001);
  assert.ok((landed - playhead(duration - step)) / step < 0.001);
});
