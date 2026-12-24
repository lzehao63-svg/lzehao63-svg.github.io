import test from 'node:test';
import assert from 'node:assert/strict';
import { createAttack } from '../src/attack.js';

const step = 1 / 120;
function run(c, count, ...keys) {
  for (let i = 0; i < count; i++) c.tick(step, ...keys);
  return c.state;
}
const gap = ({ x, z, ball }) => Math.hypot(x - ball.x, z - ball.z);
function finish(c, side, power) {
  c.press();
  c.release(side, side === 0 ? 1 : 0, power);
  run(c, 640);
  assert.equal(c.state.mode, 'done');
  return c.state.outcome;
}
test('Sprinting gives a longer free roll, without snapping the ball to the runner', () => {
  function dribble(sprint) {
    let peak = 0;
    const c = createAttack();
    for (let i = 0; i < 355; i++) {
      const { x, z } = c.state.ball;
      const s = c.tick(step, 0, -1, sprint);
      assert.ok(Math.hypot(s.ball.x - x, s.ball.z - z) < 9 * step);
      peak = Math.max(peak, gap(s));
    }
    assert.ok(c.state.contacts >= 3);
    return peak;
  }
  const jog = dribble(false),
    sprint = dribble(true);
  assert.ok(jog > 0.61 && sprint > jog + 0.26);
});
test('The ball keeps rolling through a stop or reversal and has to be chased down', () => {
  const a = createAttack();
  run(a, 135, 0, -1);
  const { z } = a.state.ball;
  run(a, 70);
  assert.ok(a.state.ball.z < z - 0.56);
  run(a, 189, 0, 1);
  assert.ok(a.state.loose);
  a.press();
  assert.equal(a.state.mode, 'play');
  const old = a.state.contacts;
  run(a, 224, 0, -1, true);
  assert.ok(a.state.contacts > old);
});
test('Scissors clear a stationary ball before the outside touch, in either direction', () => {
  for (const side of [-1, 1]) {
    const a = createAttack();
    const { x, z } = a.state.ball;
    a.feint(side);
    run(a, 96);
    assert.equal(a.state.ball.x, x);
    assert.equal(a.state.ball.z, z);
    run(a, 16);
    assert.ok((a.state.ball.x - x) * side > 0.04);
    run(a, 78, side, -1);
    run(a, 80, 0, -1);
    run(a, 65, -side, 0);
    run(a, 146, 0, -1, true);
    assert.ok(gap(a.state) < 1.55);
    assert.ok(a.state.contacts >= 5);
    assert.ok(a.state.z < -4);
    assert.equal(finish(a, 1, 0.64), 'goal');
  }
});
test('A strike needs a windup, and the shot can be saved, score, hit the frame or miss', () => {
  const c = createAttack();
  c.press();
  c.release(1, 0, 0.61);
  run(c, 12);
  assert.equal(c.state.mode, 'windup');
  assert.equal(c.state.attempts, 0);
  run(c, 15);
  assert.equal(c.state.attempts, 1);
  assert.ok(c.state.pace > 80);
  assert.equal(finish(createAttack(), 0, 0.64), 'saved');
  assert.equal(finish(createAttack(), 1, 0.64), 'goal');
  assert.equal(finish(createAttack(), -1, 0.86), 'goal');
  assert.equal(finish(createAttack(), 1, 1), 'miss');
  assert.equal(finish(createAttack(), 1, 0.01), 'short');
  const rush = createAttack();
  run(rush, 360, 0, -1, true);
  assert.equal(finish(rush, 1, 1), 'frame');
});
test('The keeper anticipates repeated attempts and can be wrong-footed', () => {
  const c = createAttack();
  for (const [side, outcome] of [
    [1, 'goal'],
    [1, 'goal'],
    [1, 'saved'],
    [-1, 'goal'],
  ]) {
    c.reset();
    run(c, 100);
    assert.equal(finish(c, side, 0.64), outcome);
  }
  assert.equal(c.state.tally, 3);
  c.reset(true);
  assert.equal(c.state.tally, 0);
  assert.equal(c.state.attempts, 0);
});
test('The replay follows the recorded strike once without another goal or player input', () => {
  const c = createAttack();
  finish(c, 1, 0.7);
  const result = structuredClone(c.state);
  c.replay();
  assert.ok(c.tick(0.04).replay);
  let struck = false,
    goal = false;
  for (let i = 0; i < 740 && c.replaying; i++) {
    const s = c.tick(0.02, 0, -1, true);
    struck ||= s.shotAge >= 0;
    goal ||= s.outcome === 'goal';
  }
  assert.ok(struck && goal && !c.replaying);
  assert.deepEqual(c.state, result);
});
test('A touch has the same trajectory at 30, 60 and 120 fps', () => {
  function sim(rate) {
    const c = createAttack();
    for (let i = 0; i < rate * 3; i++) c.tick(1 / rate, 0, -1, true);
    return c.state;
  }
  assert.deepEqual(sim(30), sim(120));
  assert.deepEqual(sim(30), sim(60));
});
test('A straight run into the six-yard box lets the keeper close the angle', () => {
  for (const sprint of [false, true]) {
    const c = createAttack();
    const s = run(c, 1170, 0, -1, sprint);
    assert.equal(s.outcome, 'saved');
    assert.equal(s.tally, 0);
    assert.equal(s.attempts, 0);
  }
});
