// Pitch coordinates are metres. The normal follow camera faces -Z and
// the portrait lens tracks the player without changing the controls.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const approach = (v, target, step) => v + clamp(target - v, -step, step);
export const directionKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
export function createRunner() {
  const state = {};
  function reset() {
    Object.assign(state, {
      x: -1.63,
      z: 4.05,
      yaw: 0,
      turn: 0,
      speed: 0,
      distance: 0,
      camYaw: 0,
      camX: -1.63,
      camZ: 4.05,
      zoom: false,
    });
  }
  reset();
  function tick(dt, x, z, fast, pace) {
    const size = Math.hypot(x, z);
    if (size > 1) {
      x /= size;
      z /= size;
    }
    const wanted = size > 0.08 ? Math.atan2(-x, -z) : state.yaw;
    const intensity = size > 0.08 ? Math.min(1, size) : 0;
    // Accelerate along the player's own forward axis, never slide sideways
    // through a reversal. Brake to plant the foot before a sharp turn.
    const steps = Math.max(1, Math.ceil(Math.min(dt, 0.22) * 90));
    const h = Math.min(dt, 0.22) / steps;
    for (let i = 0; i < steps; i++) {
      const error = angle(wanted - state.yaw);
      const delta = clamp(error, -6.6 * h, 6.6 * h);
      state.yaw += delta;
      state.turn += (-delta / Math.max(0.00001, h * 6.6) - state.turn) * (1 - Math.exp(-10 * h));
      const desired = (pace ?? (fast ? 4.6 : 1.7)) * intensity * clamp(1.55 - Math.abs(error), 0, 1);
      const speed = approach(state.speed, desired, h * (desired < state.speed ? 16 : 9));
      const nx = clamp(state.x - Math.sin(state.yaw) * speed * h, -33.4, 33.4);
      const nz = clamp(state.z - Math.cos(state.yaw) * speed * h, -15.1, 83.4);
      const step = Math.hypot(nx - state.x, nz - state.z);
      state.distance += step;
      state.x = nx;
      state.z = nz;
      if (h > 0) state.speed = step / h;
      const response = 1 - Math.exp(-8 * h);
      state.camX += (nx - state.camX) * response;
      state.camZ += (nz - state.camZ) * response;
      state.camYaw += angle(state.yaw - state.camYaw) * response;
    }
    return state;
  }
  return { state, reset, tick };
}
export function trainingInput(stick) {
  const keys = new Set();
  let x = 0,
    z = 0,
    sprint = false,
    owner = null;
  const end = (e) => {
    if (e && e.pointerId !== owner) return;
    x = z = 0;
    sprint = false;
    owner = null;
    stick.classList.remove('held');
    stick.firstElementChild.style.transform = '';
  };
  const move = (e) => {
    if (owner !== e.pointerId) return;
    const r = stick.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dz = e.clientY - r.top - r.height / 2;
    const extent = Math.hypot(dx, dz),
      radius = 0.34 * r.width;
    const factor = Math.min(1, radius / Math.max(1, extent));
    stick.firstElementChild.style.transform = 'translate(' + dx * factor + 'px,' + dz * factor + 'px)';
    const strength = clamp((extent / radius - 0.13) / 0.54, 0, 1) / Math.max(1, extent);
    x = dx * strength;
    z = dz * strength;
    sprint = extent > 0.88 * radius;
  };
  stick.onpointerdown = (e) => {
    if (owner !== null || e.button !== 0) return;
    owner = e.pointerId;
    stick.setPointerCapture(owner);
    stick.classList.add('held');
    move(e);
  };
  stick.onpointermove = move;
  stick.onpointerup = stick.onlostpointercapture = stick.onpointercancel = end;
  const clear = () => {
    keys.clear();
    end();
  };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  const has = (a, b) => keys.has(a) || keys.has(b);
  return {
    clear,
    keys,
    input() {
      const left = +has('KeyA', 'ArrowLeft'),
        right = +has('KeyD', 'ArrowRight');
      const up = +has('KeyW', 'ArrowUp'),
        down = +has('KeyS', 'ArrowDown');
      return { x: right - left + x, z: down - up + z, fast: sprint || has('ShiftLeft', 'ShiftRight') };
    },
    update(runner, dt) {
      const { x, z, fast } = this.input();
      return runner.tick(dt, x, z, fast);
    },
  };
}
