// Original match ball: spherical, individually rolled panel edges over a bladder.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const radius = 0.11;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const localAngle = (i, n) => Math.PI / 2 + (TAU * i) / n;

// Four panel prints share one atlas. UV +Y is the top of the print.
function panelMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.lineJoin = 'round';
  const ring = (r, n, color, w) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = localAngle(i, n);
      ctx.lineTo(r * Math.cos(a), -r * Math.sin(a));
    }
    ctx.closePath();
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  for (let tile = 0; tile < 4; tile++) {
    const dark = tile < 2,
      n = dark ? 5 : 6;
    const gold = ctx.createLinearGradient(-120, -150, 160, 160);
    gold.addColorStop(0, '#c48c35');
    gold.addColorStop(0.36, '#ffdf87');
    gold.addColorStop(0.69, '#cb9948');
    gold.addColorStop(1, '#f9d987');
    ctx.save();
    ctx.translate(256 + (tile % 2) * 512, 256 + (tile >> 1) * 512);
    ctx.fillStyle = dark ? '#171c23' : '#efece0';
    ctx.fillRect(-256, -256, 512, 512);
    // Recessed stitching and fine matching thread.
    ring(222, n, dark ? '#070b10' : '#bcb5a4', 2);
    ctx.setLineDash([10, 5]);
    ctx.lineCap = 'round';
    ring(221, n, dark ? '#000' : '#87816e', 4.3);
    ring(220, n, dark ? '#505152' : '#ffffff', 2.7);
    ctx.setLineDash([]);
    if (dark) {
      ring(205, n, gold, 4);
      ring(194, n, '#635137', 1.6);
      // Subtle herringbone underprint on the carbon panels.
      ctx.fillStyle = '#262a30';
      for (let i = -12; i <= 12; i++) {
        const y = i * 11;
        ctx.beginPath();
        ctx.moveTo(-104, y - 16);
        ctx.lineTo(0, y + 12);
        ctx.lineTo(104, y - 16);
        ctx.lineTo(0, y + 14);
        ctx.closePath();
        ctx.fill();
      }
      if (tile === 0) {
        ctx.save();
        ctx.transform(0.74, 0, -0.12, 1, 0, 8);
        ctx.font = '900 164px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = gold;
        ctx.fillText('07', 0, 45);
        ctx.fillRect(-54, 67, 108, 4);
        ctx.restore();
      }
    } else {
      // Interrupted gilt tracery leaves the ivory faces readable at distance.
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 3 + (tile === 3 ? Math.PI / 3 : 0));
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.moveTo(0, -206);
        ctx.lineTo(99, -149);
        ctx.lineTo(0, -189);
        ctx.lineTo(-99, -149);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#686763';
        ctx.beginPath();
        ctx.moveTo(0, -183);
        ctx.lineTo(57, -160);
        ctx.lineTo(0, -179);
        ctx.lineTo(-57, -160);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Pebbled leather relief, repeating twice per texture tile.
function leatherNormal() {
  const N = 64,
    values = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = 4 * (y * N + x);
      const dx = (((x + ((y >> 5) & 1) * 16) % 32) - 15.5) / 16,
        dy = ((y % 32) - 15.5) / 16;
      const falloff = Math.max(0, 1 - dx * dx - dy * dy);
      values[i] = 128 + dx * falloff * 49;
      values[i + 1] = 128 + dy * falloff * 49;
      values[i + 2] = 254;
      values[i + 3] = 255;
    }
  const t = new THREE.DataTexture(values, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(52, 52);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function createBall() {
  const root = new THREE.Group();
  root.name = 'Match ball 07';
  const pts = [],
    uv = [],
    shade = [],
    indices = [];
  const phi = (1 + Math.sqrt(5)) / 2;
  const axis = [];
  for (const i of [1, -1])
    for (const j of [1, -1]) {
      axis.push(V(0, i, j * phi), V(i, j * phi, 0), V(j * phi, 0, i));
    }
  const align = new THREE.Quaternion().setFromUnitVectors(
    axis[0].clone().normalize(),
    V(-0.12, 0.19, 1).normalize(),
  );
  axis.forEach((v) => v.applyQuaternion(align));
  const neighbors = axis.map((a) => axis.filter((b) => Math.abs(a.distanceToSquared(b) - 4) < 1e-6));
  const cut = (a, b) => a.clone().lerp(b, 1 / 3);

  function panel(corners, tile) {
    const n = corners.length,
      segs = 10,
      count = segs * n;
    const center = corners.reduce((a, v) => a.add(v), V(0, 0, 0)).multiplyScalar(1 / n);
    const normal = center.clone().normalize();
    const u = V(0, 1, 0).cross(normal).normalize();
    const v = normal.clone().cross(u);
    const angle = (p) => Math.atan2(p.dot(v), p.dot(u));
    corners.sort((a, b) => angle(a) - angle(b));
    const first = corners.reduce((best, p, i) => (p.y > corners[best].y ? i : best), 0);
    corners = corners.slice(first).concat(corners.slice(0, first));
    const baseU = 0.25 + 0.5 * (tile % 2),
      baseV = 0.75 - 0.5 * (tile >> 1);
    const start = pts.length / 3;
    pts.push(...normal.clone().multiplyScalar(radius).toArray());
    uv.push(baseU, baseV);
    shade.push(1, 1, 1);
    // Fractional inset, radius drop in metres, ambient occlusion.
    const rings = [
      [0.18, 0, 1],
      [0.36, 0, 1],
      [0.54, 0, 1],
      [0.7, 0, 1],
      [0.83, 0, 1],
      [0.9, 0.00003, 0.99],
      [0.952, 0.00014, 0.96],
      [0.974, 0.00041, 0.84],
      [0.986, 0.00088, 0.54],
      [0.991, 0.0021, 0.17],
    ];
    let prior = start;
    for (const [f, drop, ao] of rings) {
      const current = pts.length / 3;
      for (let i = 0; i < n; i++) {
        const a = localAngle(i, n),
          b = localAngle(i + 1, n);
        for (let s = 0; s < segs; s++) {
          const q = s / segs;
          const edge = corners[i].clone().lerp(corners[(i + 1) % n], q);
          const p = center
            .clone()
            .lerp(edge, f)
            .normalize()
            .multiplyScalar(radius - drop);
          pts.push(p.x, p.y, p.z);
          uv.push(
            baseU + f * 0.23 * ((1 - q) * Math.cos(a) + q * Math.cos(b)),
            baseV + f * 0.23 * ((1 - q) * Math.sin(a) + q * Math.sin(b)),
          );
          shade.push(ao, ao, ao);
          const j = i * segs + s,
            k = (j + 1) % count;
          if (prior === start) indices.push(start, current + j, current + k);
          else indices.push(prior + j, current + j, current + k, prior + j, current + k, prior + k);
        }
      }
      prior = current;
    }
  }

  // Truncating each icosahedron edge one third in gives 12 pentagons and 20 hexagons.
  axis.forEach((a, i) => {
    panel(
      neighbors[i].map((b) => cut(a, b)),
      i === 0 || i === 9 ? 0 : 1,
    );
    for (let j = i + 1; j < axis.length; j++) {
      const b = axis[j];
      if (!neighbors[i].includes(b)) continue;
      for (let k = j + 1; k < axis.length; k++) {
        const c = axis[k];
        if (neighbors[i].includes(c) && neighbors[j].includes(c)) {
          panel([cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)], 2 + (k % 2));
        }
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const panels = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map: panelMap(),
      normalMap: leatherNormal(),
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.04,
    }),
  );
  panels.name = 'Stitched match panels';
  panels.castShadow = true;
  panels.receiveShadow = true;
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.1086, 64, 40),
    new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.9 }),
  );
  root.add(core, panels);
  return root;
}
