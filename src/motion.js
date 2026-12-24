import { Vector3 } from 'three';

// CMU Graphics Lab trials 10_06 and 10_03, BVH conversion by Bruce Hahne.
// Both takes are the same player. The approach and the finish are blended on
// the last support step, then retargeted with planted-foot constraints and
// two-bone leg IK. Coordinates are in millimetres at the original 120 Hz.
let clip;
let loading;

export function loadMotion() {
  if (!loading) {
    loading = fetch(new URL('../assets/strike.json', import.meta.url))
      .then((response) => {
        if (!response.ok) throw new Error('Motion data unavailable');
        return response.json();
      })
      .then((data) => {
        clip = data;
      })
      .catch((error) => {
        loading = undefined;
        throw error;
      });
  }
  return loading;
}

function cubic(a, b, c, d, f) {
  const m = (c - a) * 0.5;
  const n = (d - b) * 0.5;
  return (b + f * (m + f * (3 * (c - b) - 2 * m - n + f * (2 * (b - c) + m + n)))) * 0.001;
}

function smooth(t) {
  const f = Math.min(1, Math.max(0, t));
  return f * f * (3 - 2 * f);
}

// Time is relative to contact with the ball, in seconds. During a hold only
// the ribcage, head and arms move. Both supporting feet stay fixed.
export function sampleStrike(seconds, restPose, breathing = true) {
  const pose = {};
  let breath;
  if (clip) {
    const { mm, joints, rate, contact } = clip;
    const end = mm.length - 1;
    const t = Math.min(end, Math.max(0, seconds * rate + contact));
    const ramp = 24;
    const gap = Math.min(t, end - t);
    const edge = Math.min(1, gap / ramp);
    const frame = gap < ramp ? t + (t > end / 2 ? 1 : -1) * gap * (1 - edge) ** 2 : t;
    const i = Math.floor(frame);
    const f = frame - i;
    const a = mm[Math.max(0, i - 1)];
    const b = mm[i];
    const c = mm[Math.min(end, i + 1)];
    const d = mm[Math.min(end, i + 2)];
    const coord = (k) => cubic(a[k], b[k], c[k], d[k], f);
    for (let k = 0; k < joints.length; ++k) {
      const j = 3 * k;
      pose[joints[k]] = new Vector3(coord(j), coord(j + 1), coord(j + 2));
    }
    breath = 1 - smooth(gap / 75);
  } else {
    for (const [name, p] of Object.entries(restPose)) {
      pose[name] = new Vector3(p.x - 1.61, p.y, p.z + 2.56);
    }
    breath = 1;
  }
  if (breath && breathing) {
    const lift = Math.sin(seconds * 1.87) * 0.006 * breath;
    const swell = Math.cos(seconds * 1.87) * 0.004 * breath;
    for (const key of [
      'chest',
      'neck',
      'head',
      'crown',
      'lShoulder',
      'rShoulder',
      'lElbow',
      'rElbow',
      'lWrist',
      'rWrist',
      'lHand',
      'rHand',
    ]) {
      const joint = pose[key];
      if (!joint) continue;
      joint.y += lift * (key === 'chest' ? 0.65 : 1);
      joint.z -= swell;
    }
  }
  return pose;
}
