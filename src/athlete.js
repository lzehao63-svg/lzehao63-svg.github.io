import * as THREE from 'three';

// Original Matchday player. Dimensions are metres; the player faces local -Z.
const { sin, cos, PI, sqrt, min, max, acos, abs, exp } = Math;
const TAU = 2 * PI,
  { Vector3: V, Quaternion: Q, Color: C } = THREE;
const clamp = (x) => min(1, max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const blend = (a, b, f) => a + (b - a) * f;

// A cross-section is [height, halfWidth, halfDepth, centreZ, centreX].
// Neighbouring sections share vertices for soft silhouettes at grazing angles.
function loft(rows, steps, color, warp) {
  const positions = [],
    uv = [],
    colors = [],
    indices = [],
    stride = steps + 1;
  const fixed = typeof color === 'function' ? null : new C(color);
  const bottom = rows[0][0],
    height = rows[rows.length - 1][0] - bottom;
  for (let row = 0; row < rows.length; row++) {
    const [y, a, b, z0 = 0, x0 = 0] = rows[row],
      v = (y - bottom) / height;
    for (let col = 0; col <= steps; col++) {
      const u = col / steps,
        x = -cos(TAU * u),
        z = sin(TAU * u);
      let p = [a * x + x0, y, b * z + z0];
      if (warp) p = warp(p, x, z, u, v, row);
      positions.push(...p);
      uv.push(u, v);
      const c = fixed || color(y, x, z, u, v, row);
      colors.push(c.r, c.g, c.b);
      if (col < steps && row > 0) {
        const i = (row - 1) * stride + col;
        indices.push(i, i + 1, i + stride, i + stride, i + 1, i + 1 + stride);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let a = 0; a < n.count; a += stride) {
    const b = a + steps,
      t = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, t.x, t.y, t.z);
    n.setXYZ(b, t.x, t.y, t.z);
  }
  return g;
}

// Bake decorative details together before rendering.
function join(parts) {
  const positions = [],
    normals = [],
    colors = [],
    uv = [],
    indices = [];
  for (const g of parts) {
    const v = positions.length / 3;
    for (const n of g.index.array) indices.push(n + v);
    for (const [target, key] of [
      [positions, 'position'],
      [normals, 'normal'],
      [colors, 'color'],
      [uv, 'uv'],
    ]) {
      for (const f of g.attributes[key].array) target.push(f);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [a, key] of [
    [positions, 'position'],
    [normals, 'normal'],
    [colors, 'color'],
    [uv, 'uv'],
  ]) {
    g.setAttribute(key, new THREE.Float32BufferAttribute(a, key === 'uv' ? 2 : 3));
  }
  g.setIndex(indices);
  return g;
}
const oval = (color, r, depth = 10) =>
  loft(
    Array.from({ length: 9 }, (_, i) => {
      const a = ((i - 4) * PI) / 8;
      return [r[1] * sin(a), r[0] * cos(a), r[2] * cos(a)];
    }),
    depth,
    color,
  );

function stroke(color, a, b, r, steps = 6) {
  const d = new V().subVectors(b, a);
  const g = loft(
    [
      [0, 0.00001, 0.00001],
      [0.0002, r, r],
      [d.length(), r, r],
      [d.length() + 0.0002, 0.00001, 0.00001],
    ],
    steps,
    color,
  );
  return g.applyQuaternion(new Q().setFromUnitVectors(new V(0, 1, 0), d.normalize())).translate(...a);
}
function add(parent, geometry, material) {
  const obj = new THREE.Mesh(geometry, material);
  parent.add(obj);
  return obj;
}
function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Knit artwork is painted once, including the custom die-cut number and badge.
function jerseyTexture(mobile) {
  const c = document.createElement('canvas');
  const S = mobile ? 1024 : 2048;
  c.width = S;
  c.height = S / 2;
  const g = c.getContext('2d');
  g.scale(S / 2048, S / 2048);
  const stripe = '#d9ae59',
    coal = '#151925';
  g.fillStyle = coal;
  g.fillRect(0, 0, 2048, 1024);
  for (let i = -3; i < 36; i++) {
    const p = 64 * i;
    g.fillStyle = i % 2 ? '#1d222c' : '#191e29';
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p + 53, 0);
    g.lineTo(p + 53, 1024);
    g.lineTo(p, 1024);
    g.fill();
    g.fillStyle = '#30303a';
    g.fillRect(p + 60, 0, 1, 1024);
  }
  for (let j = 0; j < 1024; j += 44) {
    for (const xc of [512, 1536]) {
      g.lineWidth = 3;
      g.strokeStyle = '#d8cdb30b';
      g.beginPath();
      g.moveTo(xc - 512, j - 100);
      g.lineTo(xc, j + 80);
      g.lineTo(xc + 512, j - 100);
      g.stroke();
    }
  }
  for (const x of [0, 1024, 2048]) {
    g.fillStyle = '#0b0c14';
    g.fillRect(x - 50, 0, 100, 1024);
    g.fillStyle = stripe;
    for (const side of [-1, 1]) g.fillRect(x + side * 50 - 3, 0, 6, 1024);
  }
  function seven(x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    const gold = g.createLinearGradient(-135, 0, 115, 452);
    gold.addColorStop(0, '#ffe49d');
    gold.addColorStop(0.47, '#f6c866');
    gold.addColorStop(1, '#d49f49');
    const seven = new Path2D('M-139 0H139V65L-20 443H-119L43 78H-139Z');
    g.lineWidth = 14;
    g.strokeStyle = '#a87a30';
    g.stroke(seven);
    g.lineWidth = 10;
    g.strokeStyle = '#151824';
    g.stroke(seven);
    g.fillStyle = gold;
    g.fill(seven);
    g.clip(seven);
    g.strokeStyle = '#6e521e39';
    g.lineWidth = 1;
    for (let j = 170; j < 712; j += 5) {
      g.beginPath();
      g.moveTo(-160, j);
      g.lineTo(160, j - 220);
      g.stroke();
    }
    g.restore();
  }
  // The back surface spans 0..1024; the front spans 1024..2048.
  seven(512, 318, 1.04);
  g.fillStyle = '#f7cf79';
  g.font = '900 105px Arial, sans-serif';
  g.textAlign = 'center';
  Array.from('ZEHAO').forEach((s, i) => {
    const n = i - 2;
    g.save();
    g.translate(512 + 78 * n, 249 + 4 * n * n);
    g.rotate(n * 0.09);
    g.scale(0.89, 1);
    g.fillText(s, 0, 0);
    g.restore();
  });
  seven(1536, 418, 0.46);
  // Original angular monogram.
  g.save();
  g.translate(1700, 307);
  g.strokeStyle = stripe;
  g.lineWidth = 5;
  g.stroke(new Path2D('M-42 -44L0 -50L42 -44V12L0 50L-42 12Z'));
  g.fillStyle = stripe;
  g.fill(new Path2D('M-21 -27H28L-10 8H19L9 20H-33L4 -14H-29Z'));
  for (const k of [-1, 0, 1]) g.fillRect(k * 21 - 4, -70, 8, 8);
  g.restore();
  g.fillStyle = stripe;
  for (let i = -1; i < 1; i++) {
    g.beginPath();
    const x = 1362 + i * 24;
    g.moveTo(x, 306);
    g.lineTo(x + 16, 306);
    g.lineTo(x + 33, 278);
    g.lineTo(x + 17, 278);
    g.fill();
  }
  g.fillStyle = stripe;
  g.fillRect(394, 976, 91, 17);
  g.fillStyle = coal;
  g.fillRect(405, 980, 69, 9);
  for (let j = 0; j < 1024; j += 7) {
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let x = (j % 2) * 3; x < 2048; x += 7) g.fillRect(x, j, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const skin = '#b47451',
  gold = '#e8ba60',
  shadowSkin = '#814835';
const dark = '#181d28',
  carbon = '#0f131b',
  trim = '#373a42';

function makeTorso(torso, mat, cloth, shirtMat, n) {
  // Waist, ribs, chest and yoke; soft diagonal tension folds at the waist.
  const pattern = [
    [0.017, 0.145, 0.101],
    [0.0175, 0.177, 0.132],
    [0.027, 0.184, 0.134],
    [0.04, 0.18, 0.129],
    [0.055, 0.181, 0.13],
    [0.073, 0.174, 0.127],
    [0.093, 0.175, 0.128],
    [0.125, 0.163, 0.117],
    [0.161, 0.157, 0.111],
    [0.193, 0.158, 0.113],
    [0.225, 0.164, 0.114],
    [0.263, 0.171, 0.12],
    [0.32, 0.186, 0.124],
    [0.358, 0.199, 0.128],
    [0.395, 0.206, 0.13],
    [0.431, 0.211, 0.133],
    [0.46, 0.216, 0.129],
    [0.493, 0.223, 0.12],
    [0.523, 0.226, 0.106],
    [0.55, 0.212, 0.092],
    [0.568, 0.182, 0.082],
    [0.583, 0.135, 0.073],
    [0.602, 0.091, 0.068],
    [0.613, 0.078, 0.065],
    [0.617, 0.048, 0.043],
  ];
  const rings = [];
  pattern.forEach((r, i) => {
    rings.push(r);
    if (i && i < 22)
      rings.splice(
        -1,
        0,
        r.map((x, j) => (x + pattern[i - 1][j]) * 0.5),
      );
  });
  const shirt = loft(rings, n * 2, '#ffffff', ([x, y, z], a, b, u, v) => {
    const t = u * TAU;
    const fold =
      (0.0036 * sin(13 * t + v * 6) + 0.0018 * sin(t * 22 - v * 10) + 0.0018 * sin(9 * t - v * 13)) *
        (1 - 0.74 * v) +
      exp(-((v - 0.14) ** 2) * 48) *
        (0.006 * sin(68 * v + 3 * a + sin(5 * t)) + 0.004 * cos(116 * v - 6 * a + 2 * b));
    const pec = exp(-((v - 0.697) ** 2) * 72) * (b < 0 ? -1 : 0) * 0.008 * (1 - abs(a * a - 0.48));
    const trap =
      0.01 * (1 - abs(a)) * smooth((v - 0.83) * 6) - 0.021 * smooth((v - 0.89) * 9) * max(0, -b) ** 3;
    return [
      x + a * fold,
      y + trap + 0.007 * sin(t * 2.0 + 0.9) * (1 - v),
      z + b * fold + pec - 0.012 * smooth(v),
    ];
  });
  add(torso, shirt, shirtMat);
  const neck = loft(
    [
      [0.54, 0.069, 0.073, 0.0],
      [0.58, 0.073, 0.07, -0.009],
      [0.62, 0.06, 0.063, -0.022],
      [0.657, 0.053, 0.062, -0.028],
      [0.7, 0.061, 0.066, -0.037],
      [0.735, 0.054, 0.052, -0.048],
    ],
    n,
    (y) => new C(shadowSkin).lerp(new C(skin), clamp((y - 0.591) * 18)),
  );
  add(torso, neck, mat);
  const details = [];
  details.push(
    loft(
      [
        [0.579, 0.093, 0.086, -0.013],
        [0.584, 0.093, 0.086, -0.013],
        [0.594, 0.089, 0.082, -0.013],
        [0.603, 0.085, 0.077, -0.013],
        [0.608, 0.084, 0.076, -0.013],
        [0.614, 0.081, 0.074, -0.013],
        [0.62, 0.078, 0.072, -0.013],
        [0.621, 0.051, 0.048, -0.013],
      ],
      n,
      (y, x, z) => new C(y > 0.587 && y < 0.609 ? gold : carbon),
      ([x, y, z], a, b) => [x, y - 0.012 * max(0, -b) ** 4 + 0.004 * b + 0.007, z + b * 0.0045],
    ),
  );
  for (const s of [-1, 1]) {
    for (const [z, width] of [
      [-0.031, 0.004],
      [0.001, 0.0018],
    ]) {
      const track = [
        [0.072, 0.611],
        [0.121, 0.594],
        [0.174, 0.573],
        [0.201, 0.563],
        [0.229, 0.55],
      ];
      for (let i = 0; i < track.length - 1; i++) {
        const [x0, y0] = track[i],
          [x1, y1] = track[i + 1];
        details.push(stroke(gold, new V(s * x0, y0, z), new V(s * x1, y1, z), width));
      }
    }
  }
  add(torso, join(details), cloth);
}

function makeHead(torso, skinMat, mat, hairMat, n) {
  const head = group(torso, 0, 0.68, -0.047);
  // Jaw, brow ridge and cheek planes.
  const face = [
    [-0.053, 0.015, 0.016, -0.062],
    [-0.051, 0.028, 0.035, -0.055],
    [-0.042, 0.044, 0.054, -0.041],
    [-0.026, 0.055, 0.069, -0.024],
    [-0.009, 0.065, 0.078, -0.014],
    [0.008, 0.069, 0.086, -0.008],
    [0.022, 0.073, 0.09, -0.003],
    [0.037, 0.078, 0.096, 0.002],
    [0.053, 0.08, 0.096, 0.005],
    [0.066, 0.08, 0.095, 0.006],
    [0.077, 0.08, 0.099, 0.005],
    [0.088, 0.08, 0.099, 0.005],
    [0.114, 0.078, 0.097, 0.011],
    [0.132, 0.071, 0.087, 0.014],
    [0.15, 0.057, 0.07, 0.014],
    [0.163, 0.033, 0.042, 0.013],
    [0.169, 0.001, 0.002, 0.011],
  ];
  const base = loft(
    face,
    n + 12,
    (y, x, z) => {
      const eye = exp(-((y - 0.055) ** 2) * 4700 - (abs(x) - 0.42) ** 2 * 8) * max(0, -z);
      return new C('#bb7856').lerp(
        new C('#5d301f'),
        min(0.87, eye * 0.78 + 0.23 * max(0, z) + 0.15 * (y < -0.02)),
      );
    },
    ([x, y, z], a, b) => {
      const mask = max(0, -b);
      const cheek = exp(-((y - 0.029) ** 2) * 1430 - (abs(a) - 0.62) ** 2 * 12);
      const ridge = exp(-((y - 0.04) ** 2) * 690 - a * a * 29);
      const lip = exp(-((y + 0.008) ** 2) * 1580 - a * a * 4.5);
      return [x, y, z - mask * (cheek * 0.0095 + 0.011 * ridge + 0.009 * a * a + 0.003 * lip)];
    },
  );
  const ears = [base],
    defs = [];
  for (const s of [-1, 1]) {
    ears.push(
      oval('#a56347', [0.013, 0.0265, 0.017])
        .rotateX(-0.17)
        .translate(s * 0.078, 0.028, 0.009),
    );
    ears.push(oval('#743d2b', [0.006, 0.015, 0.009]).translate(s * 0.086, 0.028, 0.009));
    // Eyes stay in the shadow of the brows.
    function detail(col, x, y, z, r, tilt = 0) {
      defs.push(
        oval(col, r, 14)
          .rotateZ(s * tilt)
          .rotateY(-s * 0.33)
          .translate(x * s, y, z),
      );
    }
    detail('#663d30', 0.033, 0.055, -0.088, [0.017, 0.0063, 0.004], 0.1);
    detail('#d0a185', 0.033, 0.053, -0.0895, [0.015, 0.004, 0.0035], 0.095);
    detail('#362622', 0.033, 0.054, -0.093, [0.005, 0.0046, 0.0015]);
    detail('#151315', 0.033, 0.054, -0.094, [0.003, 0.0039, 0.001]);
    detail('#efefce', 0.0318, 0.0556, -0.095, [0.00095, 0.00075, 0.0005]);
    detail('#231915', 0.034, 0.058, -0.091, [0.017, 0.0018, 0.0024], 0.11);
    detail('#231915', 0.033, 0.07, -0.091, [0.019, 0.0038, 0.003], 0.16);
    detail('#32201d', 0.049, 0.071, -0.0838, [0.009, 0.002, 0.003], -0.22);
    detail('#98543a', 0.033, 0.046, -0.089, [0.015, 0.0009, 0.001], 0.1);
    defs.push(oval('#69352a', [0.004, 0.002, 0.005]).translate(s * 0.009, 0.014, -0.104));
  }
  ears.push(
    loft(
      [
        [0.011, 0.007, 0.004, -0.096],
        [0.014, 0.015, 0.012, -0.097],
        [0.021, 0.014, 0.015, -0.099],
        [0.029, 0.01, 0.014, -0.097],
        [0.051, 0.008, 0.011, -0.093],
        [0.067, 0.006, 0.006, -0.094],
      ],
      10,
      '#ae6746',
    ),
  );
  defs.push(oval('#ac6252', [0.018, 0.0055, 0.0065], 16).translate(0, -0.011, -0.091));
  defs.push(oval('#5f3026', [0.021, 0.0013, 0.005], 18).translate(0, -0.009, -0.094));
  add(head, join(ears), skinMat);
  add(head, join(defs), mat);

  let seed = 777;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const hair = [];
  hair.push(
    loft(
      [
        [0.024, 0.077, 0.096, 0.011],
        [0.04, 0.081, 0.1, 0.011],
        [0.074, 0.086, 0.106, 0.01],
        [0.091, 0.087, 0.112, 0.009],
        [0.123, 0.087, 0.114, 0.008],
        [0.158, 0.072, 0.091, 0.005],
        [0.175, 0.052, 0.066, 0.012],
        [0.18, 0.002, 0.01, 0.012],
      ],
      n,
      '#141315',
      ([x, y, z], a, b, u, v) => [
        x,
        y + (1 - v) ** 2 * (0.093 * max(0, -b) ** 0.8 + 0.016 + 0.012 * cos(TAU * 4 * u) - 0.046 * max(0, b)),
        z,
      ],
    ),
  );
  // Layered tapered locks, swept across the brow.
  for (let i = 0; i < (n < 25 ? 78 : 138); i++) {
    const t = i * 2.399963,
      h = rnd(),
      r = sqrt(1 - h * h),
      x = -cos(t) * r,
      z = sin(t) * r;
    const l = 0.029 + 0.018 * rnd(),
      w = 0.013 + 0.012 * rnd(),
      dz = 0.014 + rnd() * 0.013;
    const sh = new C('#151519').lerp(new C('#28242a'), rnd() * 0.48);
    const strand = loft(
      [
        [0, w * 0.55, w * 0.75],
        [l * 0.3, w, w, 0.001],
        [l * 0.65, w * 0.74, w * 0.75, dz * 0.28, -0.004],
        [l * 0.93, w * 0.3, w * 0.29, dz * 0.83, -0.008],
        [l, 0.001, 0.001, dz, -0.012],
      ],
      6,
      sh,
    );
    strand
      .rotateX(0.59 + z * 0.32)
      .rotateZ(-x * 0.24 - 0.34)
      .translate(0.07 * x, 0.09 + 0.069 * h - 0.004 * rnd(), 0.008 + z * 0.1);
    hair.push(strand);
  }
  for (let i = -16; i <= 16; i++) {
    const t = i / 16,
      c = rnd();
    const strand = loft(
      [
        [0, 0.007, 0.005],
        [0.014, 0.016, 0.013, 0.008],
        [0.041, 0.012, 0.016, 0.027, 0.012],
        [0.055, 0.001, 0.003, 0.06, 0.025],
      ],
      7,
      '#1d1b1e',
    );
    strand
      .rotateZ(t * 0.14 - 0.095)
      .translate(0.071 * t, 0.092 + 0.018 * (1 - abs(t)) - 0.009 * c, -0.1 + 0.059 * t * t);
    hair.push(strand);
  }
  add(head, join(hair), hairMat);
  return head;
}

// Two-bone binding with a blended strip of skin at elbows/knees.
function bindLimb(geometry, material, dist, blendWidth) {
  const node = new THREE.Group();
  const upper = new THREE.Bone(),
    lower = new THREE.Bone();
  node.add(upper);
  upper.add(lower);
  lower.position.y = -dist;
  const vertex = geometry.attributes.position;
  const joint = [],
    weight = [];
  for (let i = 0; i < vertex.count; i++) {
    const t = smooth(0.5 + (-vertex.getY(i) - dist) / blendWidth);
    joint.push(0, 1, 0, 0);
    weight.push(1 - t, t, 0, 0);
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joint, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
  const mesh = new THREE.SkinnedMesh(geometry, material);
  node.add(mesh);
  node.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([upper, lower]));
  mesh.frustumCulled = false;
  return { node, upper, lower };
}

function armRig(torso, s, mat, skinMat, n) {
  const arm = bindLimb(
    loft(
      [
        [-0.601, 0.026, 0.027],
        [-0.582, 0.028, 0.03],
        [-0.566, 0.03, 0.031],
        [-0.537, 0.031, 0.034],
        [-0.477, 0.037, 0.042, -0.006],
        [-0.427, 0.043, 0.046, -0.008],
        [-0.377, 0.048, 0.05, -0.005],
        [-0.338, 0.043, 0.046, 0.001],
        [-0.312, 0.039, 0.044, 0.008],
        [-0.296, 0.039, 0.043, 0.008],
        [-0.274, 0.044, 0.047, 0.005],
        [-0.235, 0.049, 0.055, 0.002],
        [-0.185, 0.054, 0.066, -0.001],
        [-0.139, 0.053, 0.062, 0],
        [-0.076, 0.061, 0.067, 0],
        [-0.013, 0.059, 0.055, 0],
        [0.036, 0.052, 0.057],
      ],
      n,
      (y) => new C(skin).lerp(new C(shadowSkin), smooth((y + 0.26) / 0.092)),
    ),
    skinMat,
    0.309,
    0.134,
  );
  torso.add(arm.node);
  arm.node.position.set(s * 0.201, 0.495, -0.008);
  const sleeve = loft(
    [
      [-0.204, 0.052, 0.06],
      [-0.203, 0.063, 0.072],
      [-0.198, 0.063, 0.072],
      [-0.197, 0.064, 0.072],
      [-0.189, 0.064, 0.072],
      [-0.188, 0.065, 0.072],
      [-0.178, 0.066, 0.075],
      [-0.17, 0.066, 0.076],
      [-0.149, 0.067, 0.078],
      [-0.123, 0.069, 0.081],
      [-0.092, 0.067, 0.084],
      [-0.068, 0.071, 0.088],
      [-0.043, 0.073, 0.089],
      [-0.015, 0.073, 0.09],
      [0.015, 0.068, 0.077],
      [0.036, 0.052, 0.062],
      [0.055, 0.03, 0.033],
      [0.06, 0.002, 0.003],
    ],
    n + 8,
    (y, a, b) => {
      if (y >= -0.197 && y <= -0.189) return new C(gold);
      if (y < -0.17) return new C(carbon);
      return new C((abs(b + 0.13) < 0.086 || abs(b - 0.16) < 0.052) && s * a > 0.87 ? gold : dark);
    },
    ([x, y, z], a, b, u, v) => {
      const k = 0.002 * min(1, 3 * v) * (sin(17 * TAU * u + 5 * v) + 0.8 * sin(10 * TAU * u - 4 * v));
      return [x + a * k, y + 0.007 * b * (1 - v), z + b * k];
    },
  );
  const cloth = [sleeve];
  if (s === -1) {
    cloth.push(
      loft(
        [
          [-0.147, 0.067, 0.079],
          [-0.146, 0.072, 0.084],
          [-0.144, 0.072, 0.085],
          [-0.142, 0.072, 0.085],
          [-0.097, 0.072, 0.087],
          [-0.095, 0.072, 0.087],
          [-0.091, 0.069, 0.083],
        ],
        n + 8,
        (y) => new C(y > -0.096 || y < -0.144 ? carbon : gold),
      ),
    );
    for (let side of [-1, 1]) {
      cloth.push(stroke(carbon, new V(-0.073, -0.13, side * 0.013), new V(-0.073, -0.13, 0), 0.0025));
      cloth.push(stroke(carbon, new V(-0.073, -0.11, side * 0.013), new V(-0.073, -0.11, 0), 0.0025));
    }
    cloth.push(stroke(carbon, new V(-0.073, -0.13, 0.013), new V(-0.073, -0.11, -0.013), 0.0025));
  }
  if (s === 1) {
    cloth.push(
      loft(
        [
          [-0.576, 0.029, 0.031],
          [-0.575, 0.031, 0.032],
          [-0.546, 0.033, 0.036],
          [-0.545, 0.032, 0.035],
        ],
        n,
        '#c8c6b7',
      ).translate(0, 0.309, 0),
    );
    add(arm.lower, cloth.pop(), mat);
  }
  add(arm.upper, join(cloth), mat);
  const hand = group(arm.lower, 0, -0.274, -0.003);
  const palm = loft(
    [
      [-0.098, 0.013, 0.023, -0.003],
      [-0.084, 0.019, 0.037],
      [-0.05, 0.024, 0.041],
      [-0.024, 0.024, 0.034],
      [0.008, 0.024, 0.023],
    ],
    14,
    skin,
  );
  const fingers = [palm];
  for (let f = 0; f < 4; f++) {
    const len = [0.083, 0.089, 0.082, 0.066][f],
      z = (f - 1.5) * 0.0174;
    const r = [0.009, 0.0093, 0.009, 0.008][f],
      x = f * 0.002;
    fingers.push(
      loft(
        [
          [-len, 0.0015, 0.002, 0, -0.029 * s],
          [-0.94 * len, 0.007, 0.007, 0, -0.026 * s],
          [-0.72 * len, 0.0075, 0.008, 0, -0.015 * s],
          [-0.54 * len, r, 0.008, 0, -0.008 * s],
          [-0.35 * len, r, r * 0.92, 0, -0.003 * s],
          [-0.11 * len, r * 1.02, r],
          [0.008, r, r],
        ],
        8,
        skin,
      ).translate(x * s, -0.078, z),
    );
  }
  fingers.push(
    oval(skin, [0.014, 0.046, 0.014], 10)
      .rotateZ(-0.44 * s)
      .rotateX(0.5)
      .translate(-0.016 * s, -0.059, -0.034),
  );
  add(hand, join(fingers), skinMat);
  hand.rotation.set(0.13, -s * 0.52, -0.08 * s);
  return arm;
}
function makeBoot(parent, s, mat, n) {
  const boot = group(parent);
  const pieces = [];
  const last = [
    [-0.068, 0.045, 0.136, -0.059],
    [-0.061, 0.052, 0.144, -0.065],
    [-0.051, 0.053, 0.144, -0.065],
    [-0.038, 0.054, 0.139, -0.063],
    [-0.024, 0.049, 0.128, -0.052],
    [-0.014, 0.046, 0.096, -0.016],
    [0.004, 0.045, 0.075, -0.001],
    [0.022, 0.043, 0.061, 0.004],
    [0.034, 0.041, 0.053, 0.001],
    [0.042, 0.034, 0.038, 0.001],
    [0.044, 0.012, 0.02],
  ];
  const shoeWarp = ([x, y, z], a, b) => {
    const w = 1 - 0.13 * b;
    return [x * w - 0.003 * s * max(0, -b), y + max(0, -b) ** 4 * 0.019, z];
  };
  const leather = loft(
    last,
    n + 6,
    (y, a, b) => new C(b > 0.84 || y < -0.059 ? '#272329' : y > 0.024 ? carbon : gold),
    shoeWarp,
  );
  pieces.push(leather);
  pieces.push(
    loft(
      [
        [-0.074, 0.035, 0.134, -0.063],
        [-0.071, 0.047, 0.14, -0.063],
        [-0.063, 0.053, 0.146, -0.065],
        [-0.06, 0.051, 0.145, -0.065],
      ],
      n + 6,
      carbon,
      shoeWarp,
    ),
  );
  // Lacing over the boot tongue.
  const seam = [
    [-0.042, 0.032],
    [-0.067, 0.019],
    [-0.092, 0.007],
    [-0.122, -0.005],
    [-0.144, -0.013],
  ];
  for (let j = 0; j < seam.length - 1; j++) {
    const [z0, y0] = seam[j],
      [z1, y1] = seam[j + 1];
    for (const hand of [-1, 1])
      pieces.push(stroke('#513b26', new V(hand * 0.016, y0, z0), new V(-hand * 0.016, y1, z1), 0.0025));
  }
  for (const side of [-1, 1]) {
    const panel = [
      [0.044, -0.021, 0.019],
      [0.052, -0.053, -0.033],
      [0.054, -0.017, -0.022],
      [0.055, -0.04, -0.093],
    ];
    for (let j = 1; j < panel.length; j++) {
      const a = panel[j - 1],
        b = panel[j];
      pieces.push(stroke(carbon, new V(a[0] * side, a[1], a[2]), new V(b[0] * side, b[1], b[2]), 0.0038));
    }
    for (const z of [-0.149, -0.097, -0.045, 0.012, 0.042]) {
      const y = z < -0.13 ? 0.006 : 0;
      pieces.push(
        loft(
          [
            [-0.086, 0.006, 0.006],
            [-0.073, 0.008, 0.009],
            [-0.063, 0.008, 0.009],
          ],
          6,
          z < 0 ? gold : carbon,
        ).translate(side * (z > 0.025 ? 0.018 : 0.027), y, z),
      );
    }
  }
  add(boot, join(pieces), mat);
  return boot;
}

function legRig(pelvis, s, skinMat, mat, n) {
  const body = loft(
    [
      [-0.59, 0.052, 0.054, 0.015],
      [-0.546, 0.056, 0.061, 0.01],
      [-0.512, 0.053, 0.056, 0.006],
      [-0.481, 0.054, 0.057, -0.001],
      [-0.459, 0.058, 0.061, -0.007],
      [-0.442, 0.059, 0.066, -0.007],
      [-0.425, 0.061, 0.067, -0.005],
      [-0.393, 0.065, 0.068],
      [-0.365, 0.067, 0.075],
      [-0.328, 0.071, 0.081],
      [-0.284, 0.078, 0.086],
      [-0.24, 0.082, 0.096],
      [-0.2, 0.083, 0.092],
      [-0.12, 0.084, 0.094, 0.004],
      [-0.05, 0.081, 0.092, 0.003],
      [0, 0.057, 0.077, 0.007],
    ],
    n,
    (y, x, z) => new C(skin).lerp(new C('#683328'), 0.75 * smooth((y + 0.37) / 0.147) + 0.08 * max(0, z)),
  );
  const leg = bindLimb(body, skinMat, 0.453, 0.156);
  pelvis.add(leg.node);
  leg.node.position.set(0.094 * s, 0, 0);
  const trunks = loft(
    [
      [-0.294, 0.082, 0.087],
      [-0.293, 0.09, 0.099],
      [-0.29, 0.091, 0.101],
      [-0.288, 0.09, 0.102],
      [-0.282, 0.091, 0.102],
      [-0.28, 0.091, 0.102],
      [-0.269, 0.092, 0.102],
      [-0.244, 0.092, 0.102],
      [-0.207, 0.093, 0.107],
      [-0.15, 0.095, 0.11, 0.003],
      [-0.101, 0.099, 0.111, 0.009],
      [-0.044, 0.099, 0.12, 0.016],
      [-0.004, 0.09, 0.115, 0.017],
      [0.036, 0.083, 0.098, 0.01],
      [0.052, 0.079, 0.083, 0.002],
    ],
    n + 10,
    (y, a, b) => {
      if ((y >= -0.288 && y <= -0.282) || (s * a > 0.9 && abs(b) < 0.085)) return new C(gold);
      return new C(s * a > 0.9 ? carbon : dark);
    },
    ([x, y, z], a, b, u, v) => {
      const k = (1 - 0.5 * v) * (0.004 * sin(7 * u * TAU + v * 3) + 0.003 * cos(13 * u * TAU - v * 4));
      return [x + a * k, y + 0.008 * sin(4 * PI * u) + 0.019 * s * a * (1 - v) ** 3, z + b * k];
    },
  );
  const shortsParts = [trunks];
  if (s === -1) {
    shortsParts.push(stroke(gold, new V(0.017, -0.186, -0.109), new V(-0.018, -0.186, -0.108), 0.005));
    shortsParts.push(stroke(gold, new V(-0.018, -0.186, -0.108), new V(0.003, -0.244, -0.106), 0.005));
  }
  add(leg.upper, join(shortsParts), mat);
  const stocking = loft(
    [
      [-0.449, 0.035, 0.041],
      [-0.411, 0.037, 0.044],
      [-0.396, 0.039, 0.044],
      [-0.374, 0.037, 0.044],
      [-0.356, 0.04, 0.046],
      [-0.334, 0.04, 0.046],
      [-0.297, 0.042, 0.05, 0.003],
      [-0.24, 0.049, 0.059, 0.009],
      [-0.196, 0.055, 0.066, 0.013],
      [-0.156, 0.06, 0.07, 0.015],
      [-0.129, 0.062, 0.07, 0.015],
      [-0.102, 0.062, 0.071, 0.013],
      [-0.099, 0.062, 0.072, 0.013],
      [-0.092, 0.062, 0.072, 0.012],
      [-0.089, 0.062, 0.072, 0.012],
      [-0.08, 0.061, 0.07, 0.011],
      [-0.078, 0.061, 0.071, 0.011],
      [-0.067, 0.061, 0.069, 0.011],
      [-0.066, 0.061, 0.067, 0.011],
      [-0.059, 0.06, 0.066, 0.011],
      [-0.058, 0.055, 0.061, 0.011],
    ],
    n,
    (y, a) =>
      new C(
        (y >= -0.099 && y <= -0.092) || (y >= -0.078 && y <= -0.067) ? gold : abs(a) < 0.95 ? dark : trim,
      ),
    ([x, y, z], a, b, u, v) => {
      const q = 0.0015 * sin(u * 10 * TAU) + 0.0018 * cos(v * 86 + a * 1.6) * (1 - v) ** 3;
      return [x + q * a, y, z + q * b];
    },
  );
  add(leg.lower, stocking, mat);
  leg.boot = makeBoot(pelvis, s, mat, n);
  return leg;
}

// Shape-preserving C1 interpolation keeps feet on the turf during contacts.
function frame(keys, t) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const a = keys[i - 1],
    b = keys[i],
    p = keys[max(0, i - 2)],
    q = keys[min(i + 1, keys.length - 1)];
  const h = b[0] - a[0],
    u = clamp((t - a[0]) / h);
  const slope = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y));
  const result = [];
  for (let k = 1; k < a.length; k++) {
    const v = (b[k] - a[k]) / h,
      m1 = slope(v, (a[k] - p[k]) / max(1e-6, a[0] - p[0])),
      m2 = slope(v, (q[k] - b[k]) / max(1e-6, q[0] - b[0]));
    result.push(blend(a[k], b[k], smooth(u)) + h * u * (1 - u) * ((1 - u) * m1 - u * m2));
  }
  return result;
}
const X = new V(1, 0, 0);
function placeLeg(leg, s, bodyY, bodyX, foot) {
  const [x, y, z, pitch, yaw] = foot;
  const ankle = leg.boot.position;
  ankle.set(x - bodyX, y - bodyY, z);
  leg.boot.rotation.set(pitch, yaw, 0, 'YXZ');
  const legDir = new V().subVectors(leg.node.position, ankle);
  const a = 0.453,
    b = 0.438,
    d = min(a + b - 0.00001, legDir.length());
  const yAxis = legDir.normalize(),
    xAxis = new V().crossVectors(yAxis, new V(0.067 * s, 0, 1)).normalize();
  const zAxis = new V().crossVectors(xAxis, yAxis);
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  leg.upper.quaternion
    .setFromRotationMatrix(basis)
    .multiply(new Q().setFromAxisAngle(X, acos(min(1, (a * a + d * d - b * b) / (2 * a * d)))));
  leg.lower.rotation.x = acos(max(-1, (a * a + b * b - d * d) / (2 * a * b))) - PI;
}

const RIGHT = [
  [0, 0.219, 0.086, 0.07, 0, -0.19],
  [0.18, 0.219, 0.086, 0.07, 0, -0.19],
  [0.223, 0.18, 0.23, 0.36, -0.58, -0.1],
  [0.25, 0.138, 0.306, 0.19, -0.79, -0.09],
  [0.286, 0.118, 0.15, -0.303, 0.14, -0.02],
  [0.303, 0.121, 0.086, -0.226, 0, 0],
  [0.347, 0.141, 0.092, 0.159, -0.112, -0.03],
  [0.393, 0.139, 0.34, 0.438, -1.08, -0.04],
  [0.43, 0.108, 0.188, 0.064, -0.65, -0.04],
  [0.46, 0.121, 0.086, -0.217, 0, -0.043],
  [0.496, 0.154, 0.11, 0.159, -0.19, -0.09],
  [0.532, 0.2, 0.313, 0.54, -1.1, -0.17],
  [0.554, 0.216, 0.49, 0.664, -1.23, -0.15],
  [0.574, 0.185, 0.294, 0.436, -0.9, -0.11],
  [0.59, 0.172, 0.152, 0.164, -0.42, -0.044],
  [0.6, 0.16, 0.119, -0.01, -0.118, -0.01],
  [0.618, 0.123, 0.182, -0.424, 0.034, 0.022],
  [0.65, -0.001, 0.45, -0.739, 0.11, 0.13],
  [0.678, -0.04, 0.582, -0.717, 0.125, 0.163],
  [0.714, 0.018, 0.372, -0.507, -0.27, 0.08],
  [0.756, 0.108, 0.086, -0.208, 0, -0.085],
  [0.795, 0.124, 0.086, 0.063, -0.012, -0.14],
  [0.835, 0.224, 0.12, 0.203, -0.13, -0.17],
  [0.891, 0.209, 0.086, 0.079, 0, -0.21],
  [1, 0.209, 0.086, 0.079, 0, -0.21],
];
const LEFT = [
  [0, -0.204, 0.086, -0.074, 0, 0.175],
  [0.18, -0.204, 0.086, -0.074, 0, 0.175],
  [0.222, -0.162, 0.086, 0.045, 0, 0.12],
  [0.251, -0.118, 0.109, 0.246, -0.216, 0.1],
  [0.29, -0.147, 0.304, 0.431, -0.93, 0.081],
  [0.329, -0.112, 0.232, 0.09, -0.49, 0.056],
  [0.368, -0.113, 0.086, -0.226, 0.015, 0.01],
  [0.428, -0.117, 0.113, 0.213, -0.262, 0.01],
  [0.47, -0.154, 0.327, 0.469, -1.01, 0.03],
  [0.517, -0.162, 0.18, -0.218, -0.2, 0.06],
  [0.557, -0.164, 0.088, -0.344, 0, 0.058],
  [0.6, -0.168, 0.086, -0.267, 0, 0.073],
  [0.643, -0.163, 0.096, -0.051, -0.073, 0.081],
  [0.694, -0.146, 0.121, 0.172, -0.227, 0.074],
  [0.737, -0.156, 0.24, 0.336, -0.805, 0.061],
  [0.77, -0.157, 0.287, 0.2, -0.71, 0.112],
  [0.846, -0.195, 0.086, -0.091, 0, 0.15],
  [1, -0.195, 0.086, -0.091, 0, 0.15],
];
// height, centre of mass shift, torso lean, turn, lateral tilt, head pitch
const BODY = [
  [0, 0.957, -0.014, -0.056, 0.017, 0.026, 0.021],
  [0.155, 0.953, -0.014, -0.071, 0.026, 0.03, -0.037],
  [0.186, 0.905, -0.039, -0.24, -0.04, 0.046, -0.2],
  [0.225, 0.951, -0.035, -0.29, 0.035, 0.028, -0.061],
  [0.268, 0.975, 0.005, -0.251, 0.18, 0.01, -0.079],
  [0.31, 0.913, 0.023, -0.254, 0.08, 0.06, -0.048],
  [0.354, 0.949, 0.004, -0.228, -0.172, -0.08, -0.087],
  [0.385, 0.91, -0.02, -0.218, -0.08, -0.054, -0.068],
  [0.428, 0.945, 0.012, -0.244, 0.16, 0.064, -0.044],
  [0.468, 0.91, 0.021, -0.25, 0.035, 0.031, -0.105],
  [0.511, 0.954, -0.029, -0.277, -0.23, -0.115, -0.11],
  [0.555, 0.903, -0.064, -0.224, -0.516, -0.204, -0.247],
  [0.59, 0.89, -0.073, -0.181, -0.19, -0.225, -0.351],
  [0.6, 0.883, -0.071, -0.159, 0.014, -0.206, -0.389],
  [0.634, 0.92, -0.049, -0.259, 0.445, -0.154, 0.109],
  [0.678, 0.946, -0.037, -0.203, 0.607, -0.154, 0.219],
  [0.722, 0.911, 0.021, -0.199, 0.431, -0.032, 0.123],
  [0.771, 0.922, 0.033, -0.196, 0.266, 0.053, 0.082],
  [0.831, 0.942, 0.028, -0.097, 0.126, 0.007, 0.121],
  [0.916, 0.965, 0.002, 0.047, 0.013, 0.006, 0.143],
  [1, 0.956, -0.008, 0.03, 0.006, 0.008, 0.117],
];
// Shoulder forward / outward, elbow flexion. Right arm then left arm.
const ARMS = [
  [0, -0.12, 0.185, 0.263, 0.017, 0.235, 0.182],
  [0.169, -0.12, 0.185, 0.263, 0.017, 0.235, 0.182],
  [0.229, -0.2, 0.251, 0.831, -0.56, 0.392, 1.09],
  [0.278, -1.058, 0.407, 0.97, 0.37, 0.413, 1.166],
  [0.314, -0.734, 0.321, 1.12, 0.197, 0.269, 1.058],
  [0.368, 0.58, 0.334, 1.22, -1.137, 0.339, 1.1],
  [0.432, -0.93, 0.257, 1.117, 0.396, 0.395, 1.214],
  [0.479, -0.69, 0.449, 0.985, 0.25, 0.604, 1.04],
  [0.548, 0.457, 0.648, 0.677, -0.747, 1.332, 0.399],
  [0.595, -0.418, 0.581, 0.943, -0.243, 1.539, 0.287],
  [0.644, -0.712, 0.87, 0.564, 0.283, 1.545, 0.213],
  [0.696, -0.781, 0.679, 0.613, 0.425, 1.01, 0.686],
  [0.757, 0.184, 0.429, 0.654, -0.27, 0.562, 0.723],
  [0.812, -0.157, 0.853, 0.431, -0.271, 0.721, 0.414],
  [0.904, -0.143, 1.694, 0.205, -0.139, 1.721, 0.264],
  [1, -0.22, 2.089, 0.327, -0.174, 2.261, 0.342],
];

export function createAthlete({ mobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'Zehao · 7';
  const n = mobile ? 19 : 32;
  const material = (roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness });
  const skinMat = material(0.62),
    fabric = material(0.82),
    details = material(0.51, 0.11),
    hair = material(0.75);
  const shirt = material(0.75, 0.025);
  shirt.map = jerseyTexture(mobile);
  const pelvis = group(root);
  const torso = group(pelvis);
  makeTorso(torso, skinMat, fabric, shirt, n);
  const head = makeHead(torso, skinMat, details, hair, n);
  const waist = loft(
    [
      [-0.122, 0.071, 0.066, 0.015],
      [-0.09, 0.147, 0.094, 0.013],
      [-0.06, 0.169, 0.114, 0.012],
      [-0.03, 0.183, 0.127, 0.011],
      [-0.001, 0.181, 0.129, 0.009],
      [0.031, 0.175, 0.12],
      [0.063, 0.158, 0.105],
      [0.07, 0.11, 0.08],
    ],
    n,
    dark,
  );
  add(pelvis, waist, fabric);
  const arms = [armRig(torso, 1, details, skinMat, n), armRig(torso, -1, details, skinMat, n)];
  const legs = [legRig(pelvis, 1, skinMat, details, n), legRig(pelvis, -1, skinMat, details, n)];

  function pose(phase = 0, timeSeconds = 0) {
    const t = clamp(phase);
    const [height, offset, lean, rotation, tilt, nod] = frame(BODY, t);
    const ra = frame(RIGHT, t),
      la = frame(LEFT, t),
      amp = frame(ARMS, t);
    const idle = 1 - smooth((t - 0.16) / 0.04) + smooth((t - 0.82) / 0.16);
    const inhale = sin(timeSeconds * 2.22) * idle;
    const px = offset + 0.007 * idle * cos(timeSeconds * 1.48);
    let py = height + 0.002 * inhale;
    // Enforce heel contact and a small bend in the supporting knee.
    for (const foot of [ra, la]) {
      const hipX = px + (foot === ra ? 0.094 : -0.094);
      py = min(py, foot[1] + sqrt(max(0.01, 0.889 ** 2 - foot[2] ** 2 - (foot[0] - hipX) ** 2)));
    }
    pelvis.position.set(px, py, 0);
    torso.rotation.set(lean + inhale * 0.008, rotation, tilt, 'YXZ');
    torso.scale.y = 1 + inhale * 0.004;
    head.rotation.set(
      nod + 0.014 * inhale,
      -rotation * 0.62 + sin(timeSeconds * 0.93) * 0.074 * idle,
      -tilt * 0.56,
      'YXZ',
    );
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1,
        arm = arms[i];
      arm.upper.rotation.set(
        amp[i * 3] + 0.012 * inhale,
        -0.035 * s,
        s * (amp[i * 3 + 1] + 0.015 * inhale),
        'ZXY',
      );
      arm.lower.rotation.set(amp[i * 3 + 2], 0.07 * s, -0.075 * s, 'XYZ');
      placeLeg(legs[i], s, py, px, i ? la : ra);
    }
  }
  pose(0, 0);
  return { root, pose };
}
