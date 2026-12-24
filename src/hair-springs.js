import { Object3D, Vector3, Quaternion } from 'three';
import { VRMSpringBoneJoint } from './spring-joint.js?v=18';

// Rest guides in mm, from the negative X fringe across the brow, temples,
// crown and nape. The rendered roots stay pinned to the original hair edit.
// root, tail relative to root, stiffness, drag, translation coupling, tip cap
const guides = [
  [-43, 104, -67, -12, -65, -20, 0.84, 0.24, 0.86, 5.3],
  [-18, 112, -75, -10, -72, -27, 0.66, 0.2, 0.95, 6.0],
  [6, 109, -78, -5, -62, -32, 0.53, 0.17, 1.0, 6.9],
  [21, 113, -75, 11, -74, -24, 0.62, 0.19, 0.96, 6.2],
  [43, 103, -65, 16, -66, -22, 0.79, 0.22, 0.89, 5.4],
  [-61, 85, -25, -11, -61, -13, 1.04, 0.27, 0.76, 3.7],
  [61, 85, -25, 11, -60, -14, 0.95, 0.26, 0.78, 3.8],
  [1, 112, -11, -32, 11, -35, 0.63, 0.18, 0.94, 4.1],
  [5, 93, 68, -7, -73, 35, 0.71, 0.21, 0.89, 4.6],
];
const H = 1 / 120;

export function createHairSprings() {
  const scalp = new Object3D();
  const offsets = guides.map(() => new Vector3());
  const prevP = new Vector3(),
    prevQ = new Quaternion();
  const p = new Vector3(),
    q = new Quaternion(),
    scale = new Vector3();
  const nodes = guides.map(([x, y, z, dx, dy, dz, k, d, c, limit]) => {
    const bone = new Object3D(),
      tip = new Object3D();
    bone.position.set(x, y, z).multiplyScalar(0.001);
    tip.position.set(dx, dy, dz).multiplyScalar(0.001);
    scalp.add(bone);
    bone.add(tip);
    bone.updateMatrix();
    const spring = new VRMSpringBoneJoint(bone, tip, { stiffness: k, dragForce: d });
    return { spring, bone, rest: tip.position, coupling: c, cap: limit * 0.001 };
  });
  scalp.updateMatrixWorld(true);
  for (const n of nodes) n.spring.setInitState();
  const motionScale = new Vector3(0.06, 0.55, 0.06);
  let last = null,
    carried = 0;
  function update(t, matrix, reduced = false) {
    const dt = last == null ? 0 : t - last;
    if (!reduced && last !== null && !dt) return offsets;
    matrix.decompose(p, q, scale);
    q.normalize();
    const jump =
      last === null ||
      dt < 0 ||
      dt > 0.21 ||
      p.distanceTo(prevP) > 0.085 + dt * 7.5 ||
      prevQ.angleTo(q) > 0.28 + dt * 8;
    if (reduced || jump) {
      carried = 0;
      scalp.position.copy(p).multiply(motionScale);
      scalp.quaternion.copy(q);
      scalp.updateMatrixWorld(true);
      for (let i = 0; i < nodes.length; i++) {
        nodes[i].spring.reset();
        offsets[i].set(0, 0, 0);
      }
    } else {
      // Integrate at the solver's tuned step even when rendering at 12 Hz.
      // Interpolate head transforms to avoid applying an entire stride at once.
      const count = Math.floor((carried + dt + 1e-10) / H);
      for (let j = 1; j <= count; j++) {
        const u = Math.min(1, (j * H - carried) / dt);
        scalp.position.lerpVectors(prevP, p, u).multiply(motionScale);
        scalp.quaternion.slerpQuaternions(prevQ, q, u);
        scalp.updateMatrixWorld(true);
        for (const n of nodes) n.spring.update(H);
      }
      carried = Math.max(0, carried + dt - count * H);
      if (count)
        for (let i = 0; i < nodes.length; i++) {
          const { bone, rest, coupling, cap } = nodes[i];
          const tip = offsets[i].copy(rest).applyQuaternion(bone.quaternion).sub(rest);
          // Soft limit the projected response. A forehead guide cannot swing
          // backwards through the brow; the reverse limit applies to the nape.
          tip.multiplyScalar(coupling / Math.hypot(1, (tip.length() * coupling) / cap));
          if (i < 5 && tip.z > 0) tip.z = 0.0017 * Math.tanh(tip.z / 0.0017);
          if (i === 8 && tip.z < 0) tip.z = 0.0017 * Math.tanh(tip.z / 0.0017);
        }
    }
    last = t;
    prevP.copy(p);
    prevQ.copy(q);
    return offsets;
  }
  return { update, offsets };
}
