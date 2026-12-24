import { scissorsTouch, scissorsDuration } from './scissors.js?v=18';
// One attacker and one keeper. Positions in metres, +Y up, goal at -18.
// The ball has no "owner". A contact changes velocity, never its position.
import { createRunner } from './training.js?v=18';
const { abs, hypot, sin, cos, atan2, exp, min, max, sign } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  step = 1 / 120,
  radius = 0.11;
const delta = (a) => atan2(sin(a), cos(a));
export const chargeTime = 0.93;
const drag = (v) => 1.38 + 0.39 * v + 0.074 * v * v;
const norm = (x, z) => {
  const l = hypot(x, z) || 1;
  return [x / l, z / l];
};
const blend = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
// Adapt the separate ground-power and lift curves in websoccer's kick.js
// (MIT, Mark Clausing, licenses/websoccer.txt) to a perspective 3D goal.
export function strikeParameters(power, range) {
  const q = clamp(power);
  const speed = 14 + 17.2 * q;
  const loft = clamp((q - 0.3) / 0.7);
  const time = -Math.log(max(0.06, 1 - (0.16 * range) / speed)) / 0.16;
  const height = 0.11 + 2.05 * loft + 0.88 * clamp((loft - 0.81) / 0.19) ** 2;
  return {
    speed,
    up:
      loft <= 0
        ? 0.25 + q * 1.5
        : min(12, (height - radius) / max(time, 0.12) + 4.905 * time) * clamp(loft * 7),
  };
}
function advanceBall(b, h) {
  const speed = hypot(b.vx, b.vz);
  const air = b.y > radius + 0.00001 || b.vy > 0;
  const loss = air
    ? exp(-0.16 * h)
    : max(
        0,
        1 - (h * (b.struck ? 2 + 0.24 * speed + 0.016 * speed * speed : drag(speed))) / max(speed, 0.0001),
      );
  const a = b.curve * h * Number(air);
  const vx = (cos(a) * b.vx - sin(a) * b.vz) * loss;
  const vz = (cos(a) * b.vz + sin(a) * b.vx) * loss;
  b.x += ((b.vx + vx) * h) / 2;
  b.z += ((b.vz + vz) * h) / 2;
  b.y += h * (b.vy - 4.905 * h);
  b.vy -= 9.81 * h;
  if (b.y <= radius) {
    b.y = radius;
    b.vy = b.vy < -0.93 ? -b.vy * 0.47 : 0;
  }
  b.vx = vx;
  b.vz = vz;
  b.rx += ((vz * h) / radius) * (air ? 0.24 : 1);
  b.rz -= ((vx * h) / radius) * (air ? 0.24 : 1);
  b.ry += b.curve * 47 * h;
}
const copy = (s) => ({
  ...s,
  trick: s.trick && { ...s.trick },
  ball: { ...s.ball },
  keeper: { ...s.keeper },
  kick: s.kick && { ...s.kick },
});
export function createAttack() {
  const motor = createRunner(),
    s = motor.state;
  let carry = 0,
    frames = [],
    replayIndex = -1,
    stamp = 0;
  let tally = 0,
    attempts = 0,
    lastSide = 0,
    streak = 0;
  function reset(clear = false) {
    if (clear) tally = attempts = lastSide = streak = 0;
    motor.reset();
    carry = 0;
    frames = [];
    replayIndex = -1;
    stamp = 0;
    Object.assign(s, {
      now: 0,
      mode: 'play',
      outcome: '',
      elapsed: 0,
      power: 0,
      aim: 1,
      trick: null,
      request: 0,
      touch: null,
      contacts: 0,
      kick: null,
      phase: 0.14,
      shotAge: -1,
      charging: false,
      loose: false,
      net: 0,
      netX: 0,
      netY: 0,
      pace: 0,
      tally,
      attempts,
      tele: false,
      zoom: false,
      replay: false,
      keeper: { x: -0.26, dive: 0, dir: 0, from: 0, target: 0, height: 1 },
      ball: { x: s.x + 0.138, y: radius, z: s.z - 0.445, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, curve: 0 },
    });
  }
  reset();
  function feint(side = 1) {
    if (s.mode !== 'play' || s.outcome || s.loose || replayIndex >= 0) return;
    s.zoom = false;
    s.mode = 'collect';
    s.side = side < 0 ? -1 : 1;
    s.request = s.now;
  }
  function stepOver(h) {
    const b = s.ball;
    if (!s.trick) {
      const dx = b.x - s.x,
        dz = b.z - s.z,
        d = hypot(dx, dz);
      if (d > 0.565) {
        motor.tick(h, ...norm(dx, dz), true, 5.95);
        if (s.now - s.request > 2.4) s.mode = 'play';
        return;
      }
      const yaw = d > 0.14 ? atan2(-dx, -dz) : s.yaw;
      s.trick = { x: b.x, z: b.z, px: s.x, pz: s.z, heading: s.yaw, yaw, dir: s.side, t: 0 };
      // Sole stop. Even here the ball is not moved to a foot socket.
      b.vx = b.vz = b.vy = 0;
      s.mode = 'scissors';
      s.contacts++;
    }
    const f = s.trick;
    f.t += h;
    const u = blend(f.t / 0.28),
      out = clamp((f.t - scissorsTouch) / 0.2);
    s.yaw = f.heading + delta(f.yaw - f.heading) * u - f.dir * out * 0.47;
    s.x = f.px + u * (f.x + 0.397 * sin(f.yaw) - f.px) + out * out * 0.165 * sin(f.dir * 0.91 - f.yaw);
    s.z = f.pz + u * (f.z + 0.397 * cos(f.yaw) - f.pz) - out * out * 0.165 * cos(f.dir * 0.91 - f.yaw);
    s.speed *= 0.86;
    s.turn *= 0.83;
    s.camX += (s.x - s.camX) * 0.065;
    s.camZ += (s.z - s.camZ) * 0.065;
    if (f.t >= scissorsTouch && f.t - h < scissorsTouch) {
      const a = f.dir * 0.91 - f.yaw;
      b.vx = 2.81 * sin(a);
      b.vz = -2.81 * cos(a);
      b.vy = 0.32;
      s.contacts++;
      s.touch = { time: s.now, x: b.x, z: b.z, foot: f.dir, dx: sin(a), dz: -cos(a), cut: true };
    }
    if (f.t >= scissorsDuration) {
      s.mode = 'play';
      s.trick = null;
    }
  }
  function press() {
    if (replayIndex >= 0) return;
    if (s.mode === 'done') {
      reset();
      return;
    }
    if (s.mode !== 'play' || s.outcome || s.loose) return;
    s.charging = true;
    s.power = 0;
    s.aim = s.ball.x < 0 ? 1 : -1;
    s.mode = 'charge';
    s.zoom = false;
  }
  function cancel() {
    if (s.mode === 'charge') {
      s.mode = 'play';
      s.charging = false;
      s.power = 0;
    }
  }
  function release(x = 0, z = 0, power = 0) {
    if (s.mode !== 'charge' || replayIndex >= 0) return;
    s.charging = false;
    s.mode = 'gather';
    s.request = s.now;
    s.power = max(s.power, clamp(power));
    if (abs(x) > 0.16) s.aim = clamp(x, -1, 1);
    else if (z > 0.6) s.aim = 0;
  }
  function end(kind) {
    if (s.outcome) return;
    s.outcome = kind;
    s.elapsed = 0;
    if (kind === 'goal') {
      s.tally = ++tally;
    }
  }
  function shot() {
    const k = s.kick,
      b = s.ball;
    const dx = k.goal - b.x,
      dz = -18 - b.z,
      d = hypot(dx, dz);
    const { speed, up } = strikeParameters(s.power, d);
    // Start slightly outside the target and curl back toward the chosen post.
    const curve = -k.foot * (0.064 + 0.064 * s.power);
    const theta = atan2(dz, dx) - curve * (d / speed) * 0.5 * clamp((s.power - 0.3) * 10);
    Object.assign(b, { struck: true, vx: cos(theta) * speed, vz: sin(theta) * speed, vy: up, curve });
    Object.assign(k, { x: b.x, z: b.z, speed });
    s.pace = Math.round(3.6 * hypot(speed, up));
    s.shotAge = 0;
    s.mode = 'flight';
    s.attempts = ++attempts;
    // Across attempts the keeper shades the side that the player favours.
    // Only completed strikes inform his starting stance on the next ball.
    const side = abs(k.goal) > 1 ? sign(k.goal) : 0;
    streak = side === lastSide ? min(3, streak + 1) : 1;
    lastSide = side;
    const keeper = s.keeper;
    const projected = b.x + dx * clamp((-17.32 - b.z) / dz);
    keeper.from = keeper.x;
    keeper.target = projected;
    keeper.dir = abs(projected - keeper.x) < 0.56 ? 0 : sign(projected - keeper.x);
    const t = max(0, -Math.log(max(0.09, 1 - (0.16 * hypot(projected - b.x, b.z + 17.32)) / speed)) / 0.16);
    keeper.height = clamp(0.11 + up * t - 4.905 * t * t, 0.18, 2.15);
  }
  function windup() {
    const b = s.ball;
    const ahead = { ...b };
    for (let i = 0; i < 18; i++) advanceBall(ahead, step);
    const goal = s.aim * (2.69 + 1.2 * clamp((s.power - 0.78) / 0.22));
    const yaw = atan2(ahead.x - goal, ahead.z + 18);
    const foot = (ahead.x - s.x) * cos(yaw) - (ahead.z - s.z) * sin(yaw) >= 0 ? 1 : -1;
    const x = ahead.x + sin(yaw) * 0.44 - cos(yaw) * 0.15 * foot;
    const z = ahead.z + cos(yaw) * 0.44 + sin(yaw) * 0.15 * foot;
    if (hypot(x - s.x, z - s.z) > 0.96 || abs(delta(yaw - s.yaw)) > 1.22) return false;
    s.kick = {
      foot,
      goal,
      x: ahead.x,
      z: ahead.z,
      px: x,
      pz: z,
      yaw,
      t: -0.15,
      startX: s.x,
      startZ: s.z,
      startYaw: s.yaw,
      startSpeed: s.speed,
    };
    s.mode = 'windup';
    return true;
  }
  function moveKick(h) {
    const k = s.kick;
    k.t += h;
    const u = clamp((k.t + 0.15) / 0.15);
    const follow = 0.092 * clamp(1 - (1 - clamp(k.t / 0.39)) ** 2) * (1 + min(1, k.startSpeed / 3));
    s.x = k.startX + (k.px - k.startX) * u - sin(k.yaw) * follow;
    s.z = k.startZ + (k.pz - k.startZ) * u - cos(k.yaw) * follow;
    s.yaw = k.startYaw + delta(k.yaw - k.startYaw) * blend(u);
    s.speed = k.startSpeed * (1 - blend((k.t + 0.04) / 0.33));
    s.turn = 0;
    s.camX += (s.x - s.camX) * 0.084;
    s.camZ += (s.z - s.camZ) * 0.084;
    if (s.mode === 'flight') s.shotAge += h;
  }
  function pursue(h) {
    const b = s.ball;
    if (s.mode === 'gather' && windup()) return;
    // Move the player into the path of the rolling ball, not vice versa.
    const x = b.x - s.x + 0.06 * b.vx,
      z = b.z - s.z + 0.06 * b.vz + 0.44;
    const dist = hypot(x, z);
    if (dist > 0.26) motor.tick(h, ...norm(x, z), true, min(6.1, dist * 6 + 1.5));
    else {
      motor.tick(h, 0, 0, false);
      const target = atan2(s.x - s.aim * 2.65, s.z + 18);
      s.yaw += clamp(delta(target - s.yaw), -h * 10, h * 10);
    }
  }
  function dribble(h, x, z, fast) {
    const b = s.ball,
      len = hypot(x, z),
      [dx, dz] = norm(x, z);
    const rx = b.x - s.x,
      rz = b.z - s.z,
      d = hypot(rx, rz),
      forward = rx * dx + rz * dz;
    const aligned = forward / max(0.01, d);
    const running = fast && len > 0.15;
    const age = s.touch ? s.now - s.touch.time : 100;
    const cut = (s.touch && s.touch.dx * dx + s.touch.dz * dz < 0.86) || (!s.touch && aligned < 0.55);
    const speed = running ? 5.8 : 2.85;
    const reach = cut ? 0.635 : running ? 0.485 : 0.445;
    if (
      len > 0.13 &&
      cut &&
      age > 0.045 &&
      aligned > -0.7 &&
      d > reach &&
      d < (running ? 1.04 : 1.41) &&
      s.touch
    ) {
      // Finish the current step on the old line before cutting across it.
      motor.tick(h, ...norm(rx, rz), fast, speed + 0.73);
      return;
    }
    if (
      len > 0.13 &&
      b.y < 0.21 &&
      d <= reach &&
      age > (cut ? 0.128 : 0.216) &&
      (aligned > -0.32 || d < 0.46)
    ) {
      // A roll has to slow down before the next step catches it. On a
      // sprint the stronger push makes a missed cut a real possibility.
      const wanted = speed * min(1, len);
      const lead = running ? 2.74 : 1.37;
      const v = max(0.8, min(wanted + lead, s.speed + (running ? 3.04 : 2.08)));
      const lateral = rx * -dz + rz * dx;
      const foot = abs(lateral) > 0.092 ? sign(lateral) : s.touch ? -s.touch.foot : 1;
      const cross = clamp(
        (-lateral - 0.082 * foot) * (running ? 1.17 : 1.53) + 0.085 * (b.vx * -dz + b.vz * dx),
        -1.2,
        1.2,
      );
      s.touch = { time: s.now, x: b.x, z: b.z, dx, dz, foot, cut: !!cut };
      s.contacts++;
      b.vx = v * dx - dz * cross;
      b.vz = v * dz + dx * cross;
      b.vy = running ? 0.61 : 0.27;
      b.curve = 0;
    }
    // A nearby roll bends the approach slightly, but reversing at speed
    // lets the player run away from the ball. No magnetic recovery.
    const assist = clamp((aligned - 0.14) * 1.6) * clamp((2.55 - d) * 1.25) * clamp((d - 0.3) * 2.4);
    const drift = clamp((rx * -dz + rz * dx) * 1.45, -0.62, 0.62) * assist;
    motor.tick(h, x - dz * drift, z + dx * drift, fast, speed);
  }
  function collide(h, old) {
    const b = s.ball,
      k = s.keeper;
    if (!s.kick) {
      // Narrow the angle as the attacker approaches the six-yard box.
      // A straight dribble onto the keeper should be blocked at his feet.
      const close = blend((-b.z - 11.7) / 4.1);
      const shade = lastSide * max(0, streak - 1) * 0.56;
      const line = b.x * (0.16 + close * 0.8) + shade * (1 - close);
      const stride = (1.9 + 1.6 * close) * h;
      k.x += clamp(clamp(line, -2.7, 2.7) - k.x, -stride, stride);
    } else if (s.shotAge >= 0) {
      k.dive = clamp((s.shotAge - 0.14) / 0.54);
      k.x = k.from + clamp(k.target - k.from, -1.37, 1.37) * blend(k.dive);
    }
    if (s.outcome === 'goal') {
      if (b.z <= -19.77 + 0.21 * b.y && b.vz < 0) {
        b.vz *= -0.14;
        b.vx *= 0.23;
        b.vy *= 0.35;
        s.net = 1;
        s.netX = b.x;
        s.netY = b.y;
      }
      if (b.z > -18.27 && b.vz > 0) b.vz *= 0.12;
      if (abs(b.x) > 3.46 && sign(b.x) === sign(b.vx)) b.vx *= -0.17;
      if (b.y > 2.32 && b.vy > 0) b.vy *= -0.23;
      return;
    }
    if (s.outcome) return;
    if (old.z >= -17.27 && b.z < -17.27) {
      const reach = 0.51 + (k.dir ? 0.71 : 0) * blend(k.dive);
      if (abs(b.x - k.x) < reach && b.y < 2.05 + 0.2 * k.dive) {
        b.vx = sign(b.x - k.x) * max(2.1, abs(b.vx) * 0.6);
        b.vz = abs(b.vz) * 0.27;
        b.vy = 1.7;
        b.curve = 0;
        end('saved');
        return;
      }
    }
    // Sweep the centre against the frame's expanded 6 cm cylinders.
    if (old.z > -18.18 && b.z < -17.82) {
      const dx = b.x - sign(b.x) * 3.72,
        dy = b.y - 2.5;
      const post = abs(dx) < 0.17 && b.y < 2.55,
        cross = abs(dy) < 0.17 && abs(b.x) < 3.73;
      if (post || cross) {
        const u = post ? dx : dy,
          r = Math.sqrt(max(0, 0.17 ** 2 - u * u));
        if (b.z <= -18 + r) {
          const normal = u / 0.17,
            nz = r / 0.17,
            impulse = 1.64 * ((post ? b.vx : b.vy) * normal + b.vz * nz);
          if (impulse < 0) {
            if (post) b.vx -= impulse * normal;
            else b.vy -= impulse * normal;
            b.vz -= impulse * nz;
            b.curve = 0;
            if (b.vz >= 0 || (post && sign(b.x) * b.vx > 0) || (cross && b.vy > 0)) {
              end('frame');
              return;
            }
          }
        }
      }
    }
    if (b.z < -18.11) end(abs(b.x) < 3.55 && b.y < 2.33 ? 'goal' : 'miss');
    else if (abs(b.x) > 34.11 || b.z > 87.11) end('out');
    else if (s.shotAge > 3.45 || (s.shotAge > 0.45 && hypot(b.vx, b.vz) < 0.25)) end('short');
  }
  function saveFrame() {
    if (stamp++ % 3 !== 0) return;
    frames.push(copy(s));
    if (frames.length > 266) frames.shift();
  }
  function simulate(h, x, z, fast) {
    if (s.mode === 'done') return;
    s.now += h;
    const b = s.ball,
      old = { x: b.x, z: b.z },
      d = s.distance;
    s.net *= exp(-h * 3.2);
    if (s.kick) moveKick(h);
    else if (s.outcome) {
      s.charging = false;
      s.speed = 0;
    } else if (s.mode === 'scissors' || s.mode === 'collect') stepOver(h);
    else if (s.mode === 'charge' || s.mode === 'gather') {
      if (s.mode === 'charge') {
        s.power = min(1, s.power + h / chargeTime);
        if (abs(x) > 0.16) s.aim = clamp(x, -1, 1);
        else if (z > 0.6) s.aim = 0;
      }
      pursue(h);
    } else if (!s.outcome) dribble(h, x, z, fast);
    const f = blend((s.speed - 1.7) / 2.9);
    s.phase = (s.phase + (s.distance - d) / (1.48 + 1.42 * f)) % 1;
    advanceBall(b, h);
    if (s.mode === 'windup' && s.kick.t >= -1e-6) shot();
    collide(h, old);
    s.loose = hypot(b.x - s.x, b.z - s.z) > 3.6;
    if (s.mode === 'gather' && !s.kick && s.now - (s.request ?? s.now) > 2.3) {
      s.mode = 'play';
      s.power = 0;
    }
    if (s.outcome) {
      s.elapsed += h;
      if (s.elapsed >= 1.06) {
        s.mode = 'done';
        s.charging = false;
      }
    }
    saveFrame();
  }
  function tick(dt, x = 0, z = 0, fast = false) {
    if (replayIndex >= 0) {
      replayIndex += min(dt, 0.18) * 20;
      if (replayIndex >= frames.length) replayIndex = -1;
      else return { ...frames[Math.floor(replayIndex)], replay: true, zoom: false, tele: true };
    }
    carry += clamp(dt, 0, 0.25);
    while (carry + 1e-9 >= step) {
      simulate(step, x, z, fast);
      carry -= step;
    }
    return s;
  }
  function replay() {
    if (s.mode !== 'done' || !s.kick) return;
    const contact = frames.findIndex((frame) => frame.shotAge >= 0);
    replayIndex = max(0, contact - 41);
  }
  return {
    state: s,
    tick,
    press,
    feint,
    release,
    cancel,
    reset,
    replay,
    stopReplay() {
      replayIndex = -1;
    },
    get replaying() {
      return replayIndex >= 0;
    },
  };
}
