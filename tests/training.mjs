// node --test tests/*.mjs on Node 24. Use the same Three.js build as the site.
import { registerHooks } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRunner } from '../src/training.js';
const hooks = registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'three')
      return { url: new URL('../vendor/three.module.min.js', import.meta.url).href, shortCircuit: true };
    return next(spec, ctx);
  },
});
const THREE = await import('three');
const { createHairSprings } = await import('../src/hair-springs.js');
const { applyStride } = await import('../src/stride.js');
hooks.deregister();

test('Travel is normalised, rate independent and stops on release', () => {
  for (const hz of [12, 30, 60, 120]) {
    const r = createRunner();
    for (let i = 0; i < hz; i++) r.tick(1 / hz, 1, -1, true);
    assert.ok(Math.abs(r.state.speed - 4.6) < 1e-5);
    assert.ok(Math.abs(r.state.yaw + Math.PI / 4) < 0.01);
    const before = r.state.distance;
    for (let i = 0; i < hz; i++) r.tick(1 / hz, 1, -1, true);
    assert.ok(Math.abs(r.state.distance - before - 4.6) < 1e-5);
    for (let i = 0; i < hz; i++) r.tick(1 / hz, 0, 0, false);
    assert.equal(r.state.speed, 0);
  }
});
test('The runner cannot cross a sideline or penetrate either goal', () => {
  const r = createRunner();
  for (const [x, z] of [
    [0, -1],
    [-1, 0],
    [1, 0],
    [0, 1],
  ]) {
    for (let i = 0; i < 500; i++) r.tick(0.1, x, z, true);
    assert.ok(Math.abs(r.state.x) <= 33.4 && r.state.z >= -15.1 && r.state.z <= 83.4);
    assert.equal(r.state.speed, 0);
  }
  r.reset();
  assert.equal(r.state.distance, 0);
  assert.equal(r.state.zoom, false);
});
test('Braking to reverse and blending the two gaits keeps both boots above ground', async () => {
  const { joints, walk } = await import('../src/stride-data.js');
  const restPose = Object.fromEntries(
    joints.map((name, i) => [
      name,
      new THREE.Vector3(...walk[0].slice(i * 3, i * 3 + 3)).multiplyScalar(0.001),
    ]),
  );
  const r = createRunner(),
    player = { restPose, pose() {} };
  for (let i = 0; i < 240; i++) {
    const s = r.tick(1 / 60, 0, i < 120 ? -1 : 1, i > 45);
    const pose = applyStride(player, i / 60, s.distance, s.speed, undefined, s.turn);
    assert.ok(pose.rToe.y >= 0 && pose.lToe.y >= 0 && Number.isFinite(pose.head.y));
    assert.ok(Math.abs(s.turn) <= 1.001);
  }
  assert.ok(Math.abs(Math.cos(r.state.yaw) + 1) < 1e-6);
});
test('Local hair guides lag the head, damp at rest, freeze, and reset when seeking', () => {
  for (const fps of [12, 30, 60]) {
    const spring = createHairSprings(),
      head = new THREE.Object3D();
    let peak = 0;
    const pose = (i, reduced = false) => {
      const t = i / fps;
      head.rotation.y = Math.min(0.94, t * 4);
      head.position.y = 1.72 + 0.031 * Math.sin(Math.min(t, 1) * 6 * Math.PI);
      head.updateMatrixWorld();
      return spring.update(t, head.matrixWorld, reduced).map((v) => v.length());
    };
    for (let i = 0; i <= fps; i++) {
      const d = pose(i);
      assert.equal(d.length, 9);
      assert.ok(d.every((n) => n < 0.007));
      peak = Math.max(peak, ...d);
      assert.deepEqual(pose(i), d);
    }
    assert.ok(peak > 0.001);
    for (let i = fps + 1; i <= 2 * fps; i++) pose(i);
    assert.ok(Math.max(...pose(2 * fps)) < 0.0001);
    assert.ok(pose(5).every((n) => n === 0));
    assert.ok(pose(6, true).every((n) => n === 0));
  }
});
