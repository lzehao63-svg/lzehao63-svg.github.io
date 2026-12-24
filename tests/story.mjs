import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anchors, beat, contact, end, impact, lensAt, works, stride, windowed } from '../src/sequence.js';

test('The previous public sections now address scroll stops', () => {
  assert.equal(beat(anchors.profile).mark, 1);
  assert.equal(beat(anchors.skills).mark, 2);
  assert.equal(beat(anchors.career).mark, 3);
  assert.equal(beat(anchors.projects).mark, 5);
  assert.equal(beat(end).mark, 6);
});
test('Transfers follow the three employers before the shot, not the device frame rate', () => {
  assert.deepEqual(
    [3.5, 4.53, 5.57].map((t) => beat(t).job),
    [0, 1, 2],
  );
  const positions = Array.from({ length: 500 }, (_, i) => (i * end) / 499);
  const states = positions.map(beat);
  assert.deepEqual(positions.toReversed().map(beat), states.toReversed());
  for (let i = 1; i < states.length; i++) {
    assert.ok(states[i].mark >= states[i - 1].mark);
    assert.ok(states[i].kick >= states[i - 1].kick);
  }
});
test('Boot contact, crossing the line, the net and all four projects are ordered', () => {
  assert.equal(beat(contact).kick, 0);
  assert.equal(beat(contact).score, 0);
  assert.equal(beat(impact).score, 1);
  assert.equal(beat(impact).kick, 0.884);
  assert.ok(anchors.goal > impact && anchors.goal < works);
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => beat(works + stride * (i + 0.45)).work),
    [0, 1, 2, 3],
  );
  assert.equal(windowed(anchors.goal, 8.58, 8.76, 8.91, 9.095) > 0, true);
});
test('Scrubbing never puts the camera inside the target or makes the lens invalid', () => {
  const point = () => ({
    x: 0,
    y: 0,
    z: 0,
    set(x, y, z) {
      Object.assign(this, { x, y, z });
    },
  });
  for (const a of [0.46, 0.78, 1.1, 1.78, 2.17]) {
    const cam = point(),
      aim = point();
    for (let i = 0; i < 930; i++) {
      const t = i / 100;
      const f = Math.min(1, Math.max(0, beat(t).kick / 0.884));
      const root = { x: -1.6, y: 1, z: 2.56 };
      const ball = { x: 2.65 * f, y: 0.11 + 1.67 * f, z: -19.53 * f };
      const view = lensAt(t, a, root, ball, cam, aim);
      assert.ok(view.lens > 9 && view.lens < 100);
      assert.ok(Math.hypot(aim.x - cam.x, aim.y - cam.y, aim.z - cam.z) > 0.3);
    }
  }
});
