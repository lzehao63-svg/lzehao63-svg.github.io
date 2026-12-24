import { createHairSprings } from './hair-springs.js?v=17';
import * as T from 'three';
import { createHairMaterials } from '../vendor/hair-shader.js?v=17';

// Each strip is a bundle of fibres. R records strand coverage, G stores
// distance from the root, and B is an independently sampled strand tone.
function comb(random) {
  const W = 1024,
    H = 512;
  const buf = new Uint8Array(4 * W * H);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  for (let k = 0; k < 8; k++) {
    const n = k < 5 ? 62 : k < 7 ? 28 : 14;
    for (let j = 0; j < n; j++) {
      const x0 = (random() + random() * 0.24 - 0.62) * 87,
        span = 0.74 + random() * 0.252;
      const skew = (random() - 0.5) * 17,
        wav = random() * 8,
        phase = random() * 6;
      const seed = 20 + random() * 223;
      for (let i = 0; i < H * span; i++) {
        const t = i / (span * H);
        const x = k * 128 + 64 + x0 * (1 - 0.31 * t ** 3) + skew * t * t + Math.sin(t * 5 + phase) * wav;
        for (let p = Math.floor(x) - 1; p <= Math.ceil(x) + 1; p++) {
          const a = clamp(1.26 - 0.44 * t * t * t - Math.abs(x - p)) * clamp(t * 14) * clamp((1 - t) * 6.5);
          const v = (i * W + p) * 4;
          if (a > 0) {
            buf[v] += (255 - buf[v]) * a * 0.62;
            buf[v + 1] = t * 255;
            buf[v + 2] = seed;
          }
        }
      }
    }
  }
  const map = new T.DataTexture(buf, W, H);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export function groom(g, mobile) {
  let seed = 297156;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const delta = () => rnd() - 0.5;
  const V = T.Vector3,
    positions = [],
    uv = [],
    idx = [];
  const base = g.attributes.position;
  const shade = g.attributes.scanColor;
  for (let i = 0; i < base.count; i++) {
    const x = base.getX(i),
      y = base.getY(i),
      z = base.getZ(i);
    const upper = T.MathUtils.smoothstep(y, 0.059, 0.144);
    const blend =
      T.MathUtils.smoothstep(y, 0.01, 0.052) * (1 - T.MathUtils.smoothstep(shade.getX(i), 0.23, 0.45));
    // Compress the baked crown beneath the roots. Preserve the brow and the ears.
    const high = T.MathUtils.smoothstep(y, 0.042, 0.083);
    if (y > 0.085) shade.setX(i, Math.min(shade.getX(i), 0.16));

    const around = T.MathUtils.smoothstep(z, -0.03, 0.083) * T.MathUtils.smoothstep(y, -0.045, 0.043);
    const browGuard = T.MathUtils.smoothstep(y, 0.036, 0.075);
    const temple = T.MathUtils.smoothstep(z, -0.079, -0.038);
    const fold =
      T.MathUtils.smoothstep(y, 0.015, 0.04) *
      T.MathUtils.smoothstep(-z, 0.062, 0.086) *
      T.MathUtils.smoothstep(Math.abs(x), 0.032, 0.06);
    const w = Math.max(high, fold * 0.87, blend * Math.max(browGuard, temple), around);
    base.setXYZ(i, x * (1 - 0.192 * w), y - 0.019 * upper, z * (1 - 0.112 * w));
  }
  base.needsUpdate = true;
  g.computeVertexNormals();
  const atlas = comb(rnd);
  const flexibility = [],
    followers = [],
    weights = [];
  const tips = [],
    finish = [],
    tipIndex = [];
  let salt = 4511;
  const fr = () => (salt = (Math.imul(salt, 1664525) + 1013904223) >>> 0) / 4294967296;
  // The free hairs are separate from the denser ribbons. Give each an
  // independent span and taper the last millimetres continuously to zero.
  function edge(curve, phase, fringe = false) {
    const loops = fringe ? 3 : 2;
    const curl = (fr() - 0.5) * (fringe ? 0.0016 : 0.0035);
    const height = (fringe ? 0.002 : 0.003) * fr();
    for (let j = 0; j < loops; j++) {
      const hue = 0.009 + fr() ** 2 * 0.047;
      const len = 0.83 + 0.168 * fr(),
        first = 0.08 + 0.24 * fr(),
        drift = fr() - 0.5;
      const radius = 0.001 + fr() * 0.0036;
      const light = fr();
      const w = fringe ? 0.34 + fr() * 0.26 : 0.25 + fr() * 0.27;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps,
          t = first + (len - first) * f;
        const v = curve.getPoint(t).multiplyScalar(0.001),
          d = curve.getTangent(t);
        const n = new V(v.x, v.y - 0.049, v.z + 0.003).normalize(),
          side = new V().crossVectors(n, d).normalize();
        const arc = Math.sin(f * Math.PI);
        v.addScaledVector(side, drift * radius * 2.4 * (0.35 + f) + curl * Math.sin(phase + t * 6) * arc);
        v.addScaledVector(n, height + (0.0007 + radius * 0.45) * arc - 0.0006 + f * drift * 0.001);
        const q = hue + 0.042 * light * Math.pow(Math.max(0, Math.cos(phase + 6 * t)), 7);
        const alpha = w * T.MathUtils.smoothstep(f, 0, 0.23) * (1 - T.MathUtils.smoothstep(f, 0.58, 1));
        if (i) tipIndex.push(tips.length / 3 - 1, tips.length / 3);
        tips.push(v.x, v.y, v.z);
        flexibility.push(t);
        followers.push(0.98 + 0.46 * light);
        finish.push(q, q * 0.71, q * 0.54, alpha);
      }
    }
  }
  const steps = mobile ? 18 : 23;
  // Compact bundles follow the haircut. Place the widest cards beneath
  // the flyaways; identical atlas UV lengths on each side would read as a cap.
  let serial = 0;
  function bundle(guide, fine, phase, width, loose = false, fringe = false) {
    const curve = new T.CatmullRomCurve3(guide.map(([x, y, z]) => new V(x, y, z)));
    serial++;
    if (loose) {
      edge(curve, phase, fringe);
      return;
    }
    const strip = fine ? 5 + Math.floor(rnd() * 3) : Math.floor(rnd() * 5);
    let normal = new V();
    const roll = delta() * (fringe ? 0.37 : 0.96);
    const give = (fine ? 1.06 : 0.76) + delta() * 0.21;
    if (fine || serial % 2 === 0) edge(curve, phase, fringe);
    for (let m = 0; m <= steps; m++) {
      const t = m / steps;
      const p = curve.getPoint(t),
        d = curve.getTangent(t);
      const n = new V(p.x, p.y - 55, p.z + 10).normalize();
      const w = new V()
        .crossVectors(n, d)
        .normalize()
        .applyAxisAngle(d, roll * Math.sin(4 * t + phase));
      if (w.dot(normal) < 0) w.negate();
      normal.copy(w);
      w.multiplyScalar(
        width *
          0.5 *
          ((0.43 + 0.57 * Math.sin(t * 2.8)) *
            (1 - (fringe ? 0.57 : 0.27) * T.MathUtils.smoothstep(t, 0.64, 1))),
      );
      const j = positions.length / 3;
      for (const s of [-1, 1]) {
        const v = p.clone().addScaledVector(w, s).multiplyScalar(0.001);
        positions.push(v.x, v.y, v.z);
        weights.push(give);
        uv.push((strip + 0.5 + s * 0.495) / 8, t);
      }
      if (m) idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }

  // The roots lie on a short diagonal part instead of a common centre.
  // Heights are relative to the eye plane, in millimetres.
  for (const side of [1, -1]) {
    const n = mobile ? 46 : 68;
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618033989) % 1;
      const fine = i > n * 0.65,
        air = i > n * 0.92;
      const lift = (fine ? 1 + rnd() * 7 : delta() * 7) + Math.sin(u * 12.5) * 3.5;
      const skew = delta() * 9;
      const start = 11 - 13 * u + delta() * 8;
      const wave = delta() * 10;
      const twist = delta() * 15;
      const offset = side > 0 ? -2 : 2;
      bundle(
        [
          [start, 117 - 14 * u, -59 + 113 * u],
          [start + side * (18 + delta() * 18), 133 + lift + offset - 8 * u, -65 + 117 * u + skew],
          [side * (45 + lift * 0.8), 117 + lift + wave + offset, -62 + 121 * u + wave],
          [side * (63 + lift), 88 + lift * 0.6 + skew, -53 + 120 * u + skew],
          [side * (72 + lift), 65 + wave, -42 + 105 * u + skew],
          [side * (70 + lift * 0.66), 44 + wave, -34 + 87 * u + twist],
          [
            side * (71 + lift * 0.25),
            16 + wave + delta() * 20 - Math.max(0, u - 0.78) * 117,
            -31 + 81 * u + twist * 1.3,
          ],
        ],
        fine,
        rnd() * 6.28,
        (fine ? 8 : 14) + rnd() * 5,
        air,
      );
    }
    // Fine nape edge and shorter face-framing locks just above the ear.
    for (let i = 0; i < 20; i++) {
      const z = -65 + rnd() * 32,
        y = delta() * 12,
        shift = delta() * 9;
      bundle(
        [
          [side * 56, 75 + y, z - 7],
          [side * 68, 50 + y, z - 3],
          [side * 73, 30 + y, z + 2],
          [side * 72, 12 + y, z + 4],
          [side * 67, -6 + y, z + shift + 7],
        ],
        i % 2 === 1,
        rnd() * 6,
        6 + rnd() * 5,
        i % 4 === 0,
      );
    }
  }
  // Layered occipital fall with tapered clumps below the crown.
  for (let i = 0; i < (mobile ? 82 : 112); i++) {
    const t = ((i * 0.61803399) % 1) * 2 - 1,
      a = t * 1.25;
    const fine = i % 4 === 0,
      spread = fine ? rnd() * 7 : delta() * 7;
    const dx = delta() * 15,
      p = delta() * 9;
    const guide = [
      [12, 108, 11],
      [27, 126, 44],
      [52, 103, 81],
      [73, 61, 101],
      [79, 23, 106],
      [75, -16, 99],
      [62, -51, 80],
    ];
    const g = guide.map(([rx, y, rz], k) => {
      const f = k / 6,
        s = Math.sin(f * 3.14);
      let theta = a + Math.sin(f * 8 + p) * 0.063;
      return [
        (rx + spread) * Math.sin(theta) + dx * s + 6 * (1 - f),
        y + spread * (1 - f) + p + f * f * (t * t * 30 + delta() * 14),
        (rz + spread) * Math.cos(theta) + s * delta() * 6,
      ];
    });
    bundle(g, fine, rnd() * 6, (fine ? 7 : 14) + rnd() * 6, i % 21 === 0);
  }
  // Offset parting. The exposed ends leave the forehead in roughly
  // parallel arcs. Keep their curls aligned instead of crossing the brows.
  for (const side of [-1, 1]) {
    const count = mobile ? 56 : 74;
    for (let i = 0; i < count; i++) {
      const u = (i * 0.618033989) % 1,
        thin = i >= count * 0.54;
      const drift = delta() * 4,
        volume = delta() * 8.6 + (thin ? 3.1 : 0);
      const start = 8 + drift + u * side * 8,
        lean = side < 0 ? 1 : 0;
      const arc = Math.sin(9 * u + side * 1.8);
      const e = 9 + side * ((lean ? 68 : 51) * u + 3) + drift;
      const lip = 39 - 15 * u + arc * 4.9 + delta() * 19 + (thin ? -6 : 4) + 4 * Math.exp(-15 * u);
      const b = side * (7 + 3 * u + 2 * arc + delta() * 6);
      const z = -107 + u * u * 14,
        dxJitter = drift * 0.59;
      bundle(
        [
          [start, 109, -47 + 12 * u],
          [start + side * (6 + u * 10), 128 + volume - 2 * u, -65 + 6 * u],
          [e - 0.91 * b, 114 + volume + delta() * 5, z + 14 - volume],
          [e + 0.32 * b, 92 + delta() * 7, z - 1.5 - volume],
          [e + 0.99 * b, 77 + delta() * 5, z - 4 - volume],
          [e + 0.67 * b, lip * 0.5 + 29, z - 5 - volume * 0.87],
          [e + dxJitter - 3 * side, lip, z + 0.5 - volume * 0.65],
        ],
        thin,
        rnd() * 6.28,
        (thin ? 4.2 : 9.2) + rnd() * 4,
        false,
        true,
      );
    }
  }
  // The upper temples meet the fringe diagonally, short strands point toward the ear.
  for (const side of [-1, 1]) {
    const n = mobile ? 35 : 46;
    for (let i = 0; i < n; i++) {
      const f = (i * 0.618033989) % 1;
      const lift = i > n * 0.75 ? rnd() * 7 + 1 : delta() * 10;
      const dy = delta() * 16,
        dx = delta() * 9;
      const S = side * 0.96;
      bundle(
        [
          [S * 19, 119, -58 + 8 * f],
          [S * (31 + lift), 126 + dy, -71 + 12 * f],
          [S * (48 + lift), 114 - 4 * f + dy, -89 + 22 * f],
          [S * (58 + lift + 5 * f), 84 + dy, -87 + 32 * f + dx],
          [S * (65 + lift + 7 * f), 62 + dy, -79 + 41 * f + dx],
          [S * (72 + lift), 43 + dy, -67 + 51 * f + dx],
          [S * (70 + lift * 0.56), 27 + dy + delta() * 19, -50 + 52 * f + dx * 0.5],
        ],
        i > n * 0.58,
        fr() * 6,
        9 + rnd() * 6,
        i > n * 0.88,
      );
    }
  }
  // A soft, asymmetric sweep across the parting. The longer strands
  // fan out below shorter layers and stay clear of the eye sockets.
  for (let i = 0; i < (mobile ? 38 : 52); i++) {
    const t = (i * 0.618033989) % 1,
      loose = i % 4 === 0,
      h = delta() * 6;
    const x = 17 - 42 * t,
      dx = delta() * 5;
    const y = 36 + delta() * 16 + 4 * Math.cos(6 * t) + h;
    const z = -108 + 3 * t + delta() * 4;
    bundle(
      [
        [9 + dx, 113, -49],
        [10 + dx - 6 * t, 128 + h, -70],
        [x * 0.6 + 18, 111 + h, z + 9],
        [x + 1.5, 86 + h, z - 5],
        [x + 3, 58 + h, z - 6],
        [x + 16 + dx, y - 3, z - 1],
      ],
      i % 7 !== 0,
      rnd() * 6.28,
      3.5 + fr() * 4,
      loose,
      true,
    );
  }
  for (let i = 0; i < 62; i++) {
    const s = i % 2 === 0 ? 1 : -1,
      t = rnd(),
      r = delta() * 9;
    const z = -76 + t * 142;
    const ge = [
      [7, 119, -52 + 91 * t],
      [s * 22, 134 + r, -54 + 89 * t],
      [s * 49, 117 + r, z * 0.84],
      [s * 67, 94 + r, z * 0.76 + r],
      [s * (73 + r), 60 + r, z * 0.61 + r],
      [s * (69 + r), 37 + r, z * 0.65 + r],
    ];
    edge(new T.CatmullRomCurve3(ge.map((v) => new V(...v))), t * 6.28);
  }
  for (let j = 0; j < 27; j++) {
    const u = j / 26,
      f = delta() * 3,
      x = -35 + 55 * u;
    const lean = 10 + 4 * Math.sin(6 * u);
    bundle(
      [
        [14, 119, -68],
        [x * 0.35 + 15, 119 + f, -93],
        [x + lean + 8, 101 + f, -111 - f],
        [x + 0.8, 73 + f, -116],
        [x + 3, 50 + f, -115 + f],
        [x + 9, 32 + delta() * 14 + 4 * Math.sin(4 * u), -107],
      ],
      true,
      rnd() * 6,
      2.7 + fr() * 3.4,
      j % 3 === 0,
      true,
    );
  }
  // Temple hairs overlap the hard edge of the source scan. Comb the
  // shorter underlayer outwards, letting the surface fall back inward.
  for (const side of [-1, 1])
    for (let j = 0; j < 48; j++) {
      const u = (j * 0.618033989) % 1,
        x = side * (19 + 42 * u),
        lift = delta() * 5;
      const z = -107 + u * u * 16 + lift,
        dy = delta() * 12;
      const end = 29 + dy - 5 * u + 4 * Math.cos(u * 9);
      bundle(
        [
          [9, 105, -70],
          [x * 0.68, 118 + lift, z + 8],
          [x, 91 + dy, z - 5],
          [x + side * 7, 67 + dy, z - 4],
          [x + side * 8, 46 + dy, z - 1],
          [x + side * 3, end, z + 7],
        ],
        j % 3 !== 0,
        fr() * 6,
        5 + fr() * 6,
        false,
        true,
      );
    }
  // Flyaways sweep over the denser body with a longer radius. Their
  // highlights follow their tangent under the two stadium light banks.
  for (let j = 0; j < 48; j++) {
    const sign = j % 3 === 0 ? 1 : -1,
      u = fr();
    const x = sign * (9 + u * 41),
      r = (fr() - 0.5) * 7;
    const y = 31 + fr() * 17 + Math.sin(17 * u) * 6;
    const z = -116 + 15 * u * u + r * 0.38;
    bundle(
      [
        [6 + r, 112, -44],
        [10 + r, 132 + r, -70],
        [10 + x * 0.69, 119 + r, z + 18],
        [x + sign * 8, 92 + r, z + 2],
        [x + sign * 5, 62 + r, z],
        [x - sign * 5, y, z + 9],
      ],
      true,
      rnd() * 6,
      3 + fr() * 4,
      j % 3 !== 2,
      true,
    );
  }
  // Shape the silhouette at the temples without flattening the crown.
  for (const xyz of [positions, tips]) {
    for (let i = 0; i < xyz.length; i += 3) {
      const x = xyz[i],
        y = xyz[i + 1],
        z = xyz[i + 2];
      const wing = T.MathUtils.smoothstep(Math.abs(x), 0.059, 0.084) * T.MathUtils.smoothstep(y, 0.04, 0.076);
      xyz[i] = x * (1 - 0.077 * wing);
      // Gentle bend in the free lower third, consistent across each lock.
      const fade = T.MathUtils.smoothstep(-z, 0.083, 0.106) * (1 - T.MathUtils.smoothstep(y, 0.039, 0.09));
      xyz[i] += 0.004 * fade * Math.sin(73 * x + 58 * y + 1);
      xyz[i + 1] += fade * 0.0037 * Math.cos(245 * x + 0.5);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  geometry.computeTangents();
  const { outer } = createHairMaterials(T, null, {
    mode: 'a2c',
    atlas,
    color: '#2e241f',
    density: 1.34,
    rootDarkening: 0.47,
    seedVariation: 0.65,
    roughness: 0.55,
    roughnessFloor: 0.48,
  });
  const patch = outer.onBeforeCompile;
  outer.onBeforeCompile = (shader, renderer) => {
    patch(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
       // A thin, grazing floodlight reflection on the raised tips.
       float shaftEdge=1.-abs(dot(normal,normalize(vViewPosition)));
       float tipLight=smoothstep(.04,.56,normal.y);
       // A broken secondary lobe across the shafts, shifted between fibres.
       vec3 shaft=normalize(dFdy(vViewPosition)*dFdx(vAlphaMapUv.x)-dFdx(vViewPosition)*dFdy(vAlphaMapUv.x)+vec3(1.e-15));
       float ribbon=abs(dot(shaft,normalize(vec3(-.28,.49,1.)+normalize(vViewPosition))));
       float sheen=exp(-32.*pow(abs(ribbon-.13-.13*hairSeed),2.));
       outgoingLight+=vec3(.041,.028,.021)*sheen*(.1+.9*hairSeed)*smoothstep(.09,.39,vAlphaMapUv.y);
       outgoingLight+=vec3(.019,.017,.016)*tipLight*shaftEdge*shaftEdge;
       float silver=dot(outgoingLight,vec3(.27,.61,.12));
       outgoingLight=mix(outgoingLight,vec3(1.,.85,.72)*silver,.52);
       outgoingLight*=.57+.39*hairCoverage;
       outgoingLight+=vec3(.006,.0046,.0033)*hairSeed+vec3(.011,.009,.008)*tipLight;
       #include <opaque_fragment>
      `,
    );
    // When the driver cannot provide multisampling, clip the empty
    // part of each strip, without introducing an opaque rectangular edge.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      'if(diffuseColor.a < .07) discard;',
    );
  };
  outer.specularIntensity = 0.66;
  outer.anisotropy = 0.67;
  outer.anisotropyRotation = 1.5;
  const mesh = new T.Mesh(geometry, outer);
  const tipsMesh = new T.BufferGeometry();
  tipsMesh.setAttribute('position', new T.Float32BufferAttribute(tips, 3));
  tipsMesh.setAttribute('color', new T.Float32BufferAttribute(finish, 4));
  tipsMesh.setIndex(tipIndex);
  mesh.add(
    new T.LineSegments(
      tipsMesh,
      new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false }),
    ),
  );
  // Damp the free ends in head coordinates. Cards and silhouette hairs
  // share the same motion field, and the roots are always pinned.
  geometry.setAttribute('give', new T.Float32BufferAttribute(weights, 1));
  tipsMesh.setAttribute('give', new T.Float32BufferAttribute(followers, 1));
  const flow = createHairSprings();
  const draft = { value: 0 };
  let lastTime = null;
  // Interpolate neighbours instead of assigning one motion per ribbon.
  // Adjacent fine fibres carry further than the heavier underlayer.
  const flex = (obj, strand) => {
    const mat = obj.material,
      patch = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      patch.call(mat, shader, renderer);
      shader.uniforms.hairDraft = draft;
      shader.uniforms.hairFlow = { value: flow.offsets };
      shader.vertexShader =
        `
        uniform vec3 hairFlow[9];
        uniform float hairDraft;
        attribute float give;
        ${strand ? 'attribute float strandT;' : ''}
        ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float u = clamp(2.+(position.x-.003)/.021,0.,3.9999);
        int iGuide = int(u);
        vec3 fore = mix(hairFlow[iGuide],hairFlow[iGuide+1],fract(u));
        vec3 temple = mix(hairFlow[5],hairFlow[6],smoothstep(-.022,.022,position.x));
        vec3 baseFlow = mix(fore,temple,smoothstep(-.092,-.053,position.z));
        baseFlow = mix(baseFlow,hairFlow[8],smoothstep(.021,.069,position.z));
        baseFlow = mix(baseFlow,hairFlow[7],smoothstep(.078,.125,position.y));
        float endWeight = smoothstep(.12,1.,${strand ? 'strandT' : 'uv.y'});
        vec3 lag=baseFlow*give*endWeight*endWeight;
        // The top layer sees the oncoming air during a sprint.
        float lift=hairDraft*endWeight*give*give;
        float separate=sin(give*18.+position.x*53.);
        float bow=smoothstep(.059,.105,-position.z);
        lag.y+=lift*(.0016+.0015*bow+.0008*separate);
        lag.z+=lift*(.0026-.004*bow);
        lag.x+=lift*(.0015*separate+.001*sign(position.x));
        // Forehead clearance at full deflection, leaving the upper arch free.
        float front = smoothstep(.072,.096,-position.z) * (1.-smoothstep(.05,.09,position.y));
        lag.z -= max(lag.z-.001,0.) * front;
        transformed+=lag;
      `,
        );
    };
  };
  tipsMesh.setAttribute('strandT', new T.Float32BufferAttribute(flexibility, 1));
  flex(mesh, false);
  flex(mesh.children[0], true);
  mesh.userData.follow = (time, reduced, pace = 0) => {
    const elapsed = lastTime === null ? 0 : time - lastTime;
    lastTime = time;
    if (reduced || elapsed < 0 || elapsed > 0.28) draft.value = 0;
    else draft.value += (Math.min(1, (pace * pace) / 21.16) - draft.value) * (1 - Math.exp(-elapsed * 8));
    mesh.updateWorldMatrix(true, false);
    flow.update(time, mesh.matrixWorld, reduced);
  };
  mesh.name = 'Swept fringe';
  return mesh;
}
