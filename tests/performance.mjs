// Run with node --test tests/performance.mjs. No webcam or browser required.
import assert from 'node:assert/strict';
import test from 'node:test';
import { breathe, performanceAt, setupDuration } from '../src/performance.js';

const kick = (t, target = 1) => performanceAt(t, target, true);
test('The eyes lead the head and the target dictates the final yaw', () => {
  assert.ok(kick(0.55).y > 0 && kick(0.55).pitch < -0.1);
  const [left, centre, right] = [-1, 0, 1].map((x) => kick(1.95, x));
  assert.ok(left.yaw > centre.yaw && centre.yaw > right.yaw);
  assert.ok(left.yaw - right.yaw > 0.2);
  assert.ok(kick(3.12).y < -10 && kick(3.12).pitch > -0.05);
  assert.ok(kick(setupDuration).pitch < -0.3);
});
test('The chest fills ahead of the exhale and lip closure', () => {
  const inhale = kick(1.64),
    exhale = kick(2.39);
  assert.ok(inhale.volume > 0.9 && inhale.jaw < 0.25 && exhale.volume < inhale.volume);
  assert.ok(exhale.round > 0.5 && exhale.jaw > 0.65 && kick(setupDuration).jaw === 0);
});
test('Retiming stays finite and respects reduced motion and pauses', () => {
  for (const shot of [true, false]) {
    const reduced = performanceAt(0, 1, shot, true);
    for (let i = 0; i < 900; i++) {
      const t = (i * (shot ? setupDuration : 14.8)) / 900;
      const pose = performanceAt(t, -1, shot);
      assert.ok(Object.values(pose).every(Number.isFinite));
      for (const k of ['volume', 'blink', 'squint', 'jaw', 'round', 'puff'])
        assert.ok(pose[k] >= 0 && pose[k] <= 1);
      assert.deepEqual(performanceAt(t, -1, shot), pose);
      assert.deepEqual(performanceAt(t, -1, shot, true), reduced);
    }
  }
});
test('Breathing keeps the planted legs and hips fixed', () => {
  const p = {};
  for (const name of [
    'chest',
    'neck',
    'head',
    'crown',
    'hips',
    ...['l', 'r'].flatMap((s) =>
      ['Shoulder', 'Elbow', 'Wrist', 'Hand', 'Knee', 'Ankle', 'Toe'].map((k) => s + k),
    ),
  ])
    p[name] = { x: 0, y: 0, z: 0 };
  breathe(p, 1, 0.8);
  assert.ok(p.chest.z < 0 && p.lShoulder.y > p.head.y && p.rShoulder.y > p.head.y);
  for (const k of Object.keys(p).filter((k) => /hips|Knee|Ankle|Toe/.test(k)))
    assert.deepEqual(p[k], { x: 0, y: 0, z: 0 });
});
