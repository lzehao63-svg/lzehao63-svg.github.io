// A fitted MediaPipe surface is continued around the jaw, nape and cranium.
// Coordinate convention: eye line at local Y=0, forward along -Z in metres.
import * as T from 'three';
const v = (...a) => new T.Vector3(...a);
const mix = (a, b, x) => a + (b - a) * x;
const clamp = (x) => Math.min(1, Math.max(0, x));
const { sin, cos, PI } = Math;
function mesh(root, positions, uv, indices, mat) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const o = new T.Mesh(g, mat);
  root.add(o);
  return o;
}
function surface(root, data, map) {
  const { pos, idx, uv } = data;
  const border = [
    356, 389, 251, 284, 332, 297, 338, 10, 109, 67, 103, 54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150,
    149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454,
  ];
  for (const i of border) {
    if (uv[2 * i + 1] < 0.5) uv[2 * i] = 0.502 + (uv[2 * i] - 0.502) * 0.88;
  }
  let prev = border;
  const loop = (row, i) => row[(i + 1) % row.length];
  for (let step = 1; step <= 13; step++) {
    const a = (step / 14) * Math.PI * 0.5,
      s = sin(a),
      c = cos(a);
    const row = border.map((k, j) => {
      const [x, y, z] = pos.slice(k * 3, k * 3 + 3),
        n = pos.length / 3;
      // Rounded mandibular ridge and the transition to the nape.
      const low = clamp((-y - 0.05) / 0.06);
      pos.push(
        x * c * (1 + 0.31 * s - 0.21 * low * s),
        y * c + 0.034 * s * low + 0.027 * s * s + 0.025 * sin(a * 2) * (1 - low),
        z * (1 - s) + 0.091 * s,
      );
      const b = clamp(step * 0.65);
      uv.push(mix(uv[2 * k], 0.5 - x * 1.58, b), mix(uv[2 * k + 1], y > 0.022 ? 0.644 : 0.405, b));
      return n;
    });
    row.forEach((n, j) => idx.push(loop(prev, j), prev[j], n, loop(prev, j), n, loop(row, j)));
    prev = row;
  }
  const last = pos.length / 3;
  pos.push(0, 0.025, 0.091);
  uv.push(0.6, 0.27);
  prev.forEach((n, j) => idx.push(loop(prev, j), n, last));
  const skin = new T.MeshStandardMaterial({ map, roughness: 0.69, side: T.DoubleSide, color: 0xf4dfd2 });
  mesh(root, pos, uv, idx, skin);
  for (const side of [-1, 1]) {
    const ear = new T.SphereGeometry(1, 22, 18),
      po = ear.attributes.position,
      tex = ear.attributes.uv;
    for (let i = 0; i < po.count; i++)
      tex.setXY(
        i,
        0.5 - side * (0.278 + 0.028 * side * po.getX(i) + 0.014 * po.getZ(i)),
        0.515 + 0.057 * po.getY(i),
      );
    const earMesh = new T.Mesh(ear, skin);
    earMesh.position.set(0.073 * side, -0.022, -0.011);
    earMesh.scale.set(0.014, 0.029, 0.018);
    earMesh.rotation.z = -0.18 * side;
    root.add(earMesh);
  }
}
function hair(root, map, mobile) {
  let seed = 173;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Sweep a wave across the crown and down to the nape. Each strand follows the scalp.
  function point(phi, h, r) {
    const back = (1 - cos(phi)) * 0.5;
    const limit =
      1.24 +
      1.055 * back +
      0.23 * sin(phi * 1.7) ** 2 +
      0.095 * sin(4 * phi) * (1 - back) +
      0.05 * sin(7 * phi);
    const a = h * limit,
      swirl = phi + 0.26 * sin(3.3 * h + phi * 2);
    const wave =
      (0.006 * sin(12 * swirl + 3 * h) +
        0.0025 * sin(28 * swirl + 15 * h) +
        0.0015 * sin(55 * swirl - 14 * h)) *
      sin(a);
    const radius = r + wave + 0.007 * sin(PI * h) ** 2;
    return v(
      (0.09 + radius) * sin(a) * sin(phi),
      0.009 + (0.117 + radius) * cos(a),
      -0.013 - (0.109 + radius) * sin(a) * cos(phi),
    );
  }
  const position = [],
    uv = [],
    indices = [],
    rows = 32,
    cols = 90;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const phi = (i / cols) * PI * 2,
        h = j / rows,
        p = point(phi, h, 0);
      position.push(...p.toArray());
      const x = 0.5 - p.x * 3.7,
        y = 0.58 + 2.78 * p.y;
      const visible = clamp((cos(phi) - 0.3) * 2.5);
      uv.push(
        mix(0.325 + 0.098 * cos(phi * 6 + h * 3), x, visible),
        mix(0.851 + 0.043 * sin(h * 5 + phi * 6), Math.min(0.969, Math.max(0.725, y)), visible),
      );
      const k = j * (cols + 1) + i;
      if (i && j) indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
    }
  const cap = mesh(
    root,
    position,
    uv,
    indices,
    new T.MeshStandardMaterial({ color: 0x90847e, map, roughness: 0.54, side: T.DoubleSide }),
  );
  const p = [],
    col = [];
  for (let i = 0; i < (mobile ? 1850 : 3850); i++) {
    const az = rand() * 2 * PI;
    const end = 0.25 + 0.8 * rand(),
      length = 0.18 + rand() * 0.43;
    const width = (rand() - 0.51) * 0.68,
      puff = rand() ** 2 * 0.011,
      lightness = 0.24 + 0.76 * rand();
    const dye = new T.Color([0x100e0e, 0x1d1715, 0x2d2119, 0x171414, 0x42302a][i % 5]).multiplyScalar(
      lightness,
    );
    let last;
    for (let j = 0; j <= 8; j++) {
      const k = j / 8,
        phi = az + width * (sin(k * 4.4) * 0.38 + k * 0.76);
      const a = point(
        phi,
        Math.max(0.01, end - length * (1 - k)),
        0.001 + puff * sin(PI * k) ** 0.6 + 0.0013 * sin(11 * k + az),
      );
      if (last) {
        p.push(...last.toArray(), ...a.toArray());
        col.push(...dye.toArray(), ...dye.toArray());
      }
      last = a;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  cap.add(
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.64, depthWrite: false }),
    ),
  );
}
export async function customHead(mobile = false) {
  const [data, map] = await Promise.all([
    fetch(new URL('../assets/head.json', import.meta.url)).then((r) => r.json()),
    new T.TextureLoader().loadAsync(new URL('../assets/face.webp', import.meta.url).href),
  ]);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const head = new T.Group();
  surface(head, data, map);
  hair(head, map, mobile);
  return head;
}
