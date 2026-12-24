import * as T from 'three';
import { createHairMaterials } from '../vendor/hair-shader.js?v=16';

// Each strip is a bundle of fibres. R records strand coverage, G stores
// distance from the root, and B is an independently sampled strand tone.
function comb(random) {
  const W = 1024,
    H = 512;
  const buf = new Uint8Array(4 * W * H);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  for (let k = 0; k < 8; k++) {
    const n = k < 5 ? 53 : k < 7 ? 24 : 10;
    for (let j = 0; j < n; j++) {
      const x0 = (random() + random() * 0.24 - 0.62) * 87,
        span = 0.69 + random() * 0.3;
      const skew = (random() - 0.5) * 26,
        wav = random() * 8,
        phase = random() * 6;
      const seed = 20 + random() * 223;
      for (let i = 0; i < H * span; i++) {
        const t = i / (span * H);
        const x = k * 128 + 64 + x0 * (1 - 0.55 * t ** 3) + skew * t * t + Math.sin(t * 5 + phase) * wav;
        for (let p = Math.floor(x) - 1; p <= Math.ceil(x) + 1; p++) {
          const a = clamp(1.3 - Math.abs(x - p)) * clamp(t * 14) * clamp((1 - t) * 10);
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
    const w = Math.max(high, blend * Math.max(browGuard, temple), around);
    base.setXYZ(i, x * (1 - 0.192 * w), y - 0.019 * upper, z * (1 - 0.112 * w));
  }
  base.needsUpdate = true;
  g.computeVertexNormals();
  const atlas = comb(rnd);
  const flexibility = [];
  const tips = [],
    finish = [],
    tipIndex = [];
  let salt = 4511;
  const fr = () => (salt = (Math.imul(salt, 1664525) + 1013904223) >>> 0) / 4294967296;
  function edge(curve, phase) {
    const len = 0.85 + 0.145 * fr(),
      first = 0.02 + fr() * 0.18;
    const kink = (fr() - 0.5) * 0.014,
      br = fr() ** 2;
    const radius = 0.0025 + 0.005 * fr();
    for (let j = 0; j < 4; j++) {
      const hue = 0.014 + fr() ** 2 * 0.091,
        u = fr() - 0.5;
      const drift = (fr() - 0.5) * 0.0036;
      const strandEnd = Math.min(0.993, len + 0.021 * fr());
      for (let i = 0; i <= steps; i++) {
        const t = first + ((strandEnd - first) * i) / steps;
        const v = curve.getPoint(Math.min(t, 1)).multiplyScalar(0.001);
        const dir = curve.getTangent(Math.min(t, 1));
        const normal = new V(v.x, v.y - 0.048, v.z + 0.003).normalize();
        const lateral = new V().crossVectors(normal, dir).normalize();
        const span = t * Math.PI;
        const bell = Math.sin((Math.PI * i) / steps);
        v.addScaledVector(
          lateral,
          drift * bell + kink * Math.sin(phase + t * 7) * Math.sin(span) + 0.0006 * u,
        );
        v.addScaledVector(normal, bell * (radius + 0.002 * br) - 0.002 * (1 - bell) + u * 0.001);

        const sheen = br ** 2 * 0.21 * Math.max(0, Math.cos(phase * 0.57 + 11 * t)) ** 8;
        const q = (hue + sheen + 0.005) * (0.34 + 0.66 * bell);
        if (i) tipIndex.push(tips.length / 3 - 1, tips.length / 3);
        tips.push(v.x, v.y, v.z);
        flexibility.push(t);
        finish.push(q, q * 0.58, q * 0.35);
      }
    }
  }
  const steps = mobile ? 15 : 20;
  // Compact bundles follow the haircut. Place the widest cards beneath
  // the flyaways; identical atlas UV lengths on each side would read as a cap.
  let serial = 0;
  function bundle(guide, fine, phase, width, loose = false) {
    const curve = new T.CatmullRomCurve3(guide.map(([x, y, z]) => new V(x, y, z)));
    serial++;
    if (loose) {
      edge(curve, phase);
      return;
    }
    const strip = fine ? 5 + Math.floor(rnd() * 3) : Math.floor(rnd() * 5);
    let normal = new V();
    const roll = delta() * 1.1;
    if (fine || serial % 2 === 0) edge(curve, phase);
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
      w.multiplyScalar(width * 0.5 * (0.44 + 0.56 * Math.sin(t * 2.8)));
      const j = positions.length / 3;
      for (const s of [-1, 1]) {
        const v = p.clone().addScaledVector(w, s).multiplyScalar(0.001);
        positions.push(v.x, v.y, v.z);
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
  // Two asymmetric banks on the forehead with a gap offset to one side.
  // A few longer tendrils are free to cross the forehead independently.
  for (const side of [-1, 1]) {
    const n = mobile ? 35 : 43;
    for (let i = 0; i < n; i++) {
      const u = (i * 0.618033989) % 1,
        fine = i >= n * 0.48,
        loose = i > n * 0.81;
      const dx = delta() * 13,
        dy = delta() * 12,
        fly = fine ? 2 + rnd() * 9 : delta() * 8;
      const offset = side > 0 ? 1 : 5;
      const start = 11 + dx * 0.32,
        end = 10 + side * (u * 42 + 30) + dx * 1.1;
      const drop = (fine ? 15 : 22) + delta() * 16 + 4 * Math.cos(u * 17) + (side < 0 ? 3 : 0);
      const z = -102 + 31 * u * u;
      const lift = fly + offset - 9 * u;
      const sway = side * (5 + delta() * 7);
      bundle(
        [
          [start, 111, -53 + u * 16],
          [start + side * (4 + u * 19) + dx, 133 + lift, -64 + u * 13],
          [11 + side * (15 + u * 30) + dx, 116 + lift + dy, -92 + u * u * 20 - fly],
          [10 + side * (13 + u * 40) + dx, 94 + lift + dy, z - 3 - fly],
          [end - sway * 1.5, 77 + dy, z - 5 - fly],
          [end - sway * 0.6, 53 + drop * 0.54 + dy, z - 5 - fly * 0.78],
          [end + sway, 26 + drop + offset * 0.18, z + 3 - fly * 0.7],
        ],
        fine,
        rnd() * 6,
        (fine ? 5 : 11) + rnd() * 4,
        loose,
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const t = rnd(),
      z = delta() * 4;
    bundle(
      [
        [14, 110, -78],
        [14 + delta() * 17, 104, -100],
        [7 + t * 12, 78, -114 + z],
        [7 - t * 20, 54 + t * 10, -108 + z],
        [-12 - t * 14, 43 + delta() * 15, -101 + z],
      ],
      true,
      rnd() * 6,
      3,
      i > 2,
    );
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
  // Closer, finer locks cross the part. Start below the surface and fan
  // them clear of the skin so the light travels over curved fibres.
  for (let i = 0; i < (mobile ? 31 : 44); i++) {
    const t = rnd(),
      sign = t > 0.47 ? 1 : -1;
    const group = i % 5;
    const shift = delta() * 8,
      f = fr(),
      fly = delta() * 9;
    const x = 6 + shift * 0.8,
      y = 128 + f * 9;
    const bend = sign * (22 + 13 * f);
    const low = 16 + (i % 2 === 0 ? -18 : -5) * f + delta() * 20;
    const drift = sign * 31 + Math.cos(group * 0.71) * 8 + shift;
    bundle(
      [
        [x + 5, 112, -35],
        [x + delta() * 7, y, -51 + shift],
        [x + bend * 0.53, 129 + fly, -73 + shift],
        [x + bend * 0.7, 115 + 6 * f, -97 + shift],
        [x + bend * 0.86 + 4, 94 + shift, -101 - fly * 0.8],
        [x + drift, 62 + f * 16, -112 - fly],
        [6 + sign * 38 + (low - 12) * 0.46, 44 + (i % 3) * 5 + shift * 1.3, -98 + shift],
      ],
      i % 9 !== 0,
      rnd() * 6,
      4 + rnd() * 3,
      i % 2 === 1,
    );
  }
  // Off-centre crown cowlick and scattered contour strands.
  for (let i = 0; i < 58; i++) {
    const s = i % 2 === 0 ? 1 : -1;
    const t = rnd(),
      r = delta() * 11,
      phase = t * 6.28;
    const z = -86 + t * 152;
    if (i < 13) {
      bundle(
        [
          [11, 108, -57],
          [22 + r, 135 + r, -63 + r],
          [19 + r, 119 + r, -94 + r * 0.7],
          [22 + r, 91 + r, -102 + r],
          [28 + r, 76 + r, -104 + r],
          [27 + r, 46 + r, -98 - r],
        ],
        i % 3 !== 0,
        phase,
        8 + rnd() * 4,
        false,
      );
    } else {
      const ge = [
        [5, 121, -52 + 91 * t],
        [s * 22, 135 + r, -54 + 89 * t],
        [s * 49, 117 + r, z * 0.84],
        [s * 67, 94 + r, z * 0.76 + r],
        [s * (74 + r), 60 + r, z * 0.61 + r],
        [s * (69 + r), 37 + r, z * 0.65 + r],
      ];
      const hair = new T.CatmullRomCurve3(ge.map(([x, y, z]) => new V(x, y, z)));
      edge(hair, phase);
    }
  }
  // Forward strands start behind the part and curve across the highest
  // point of the head. Broad inner cards prevent exposed polygon edges.
  for (let j = 0; j < 21; j++) {
    const s = delta() * 16,
      dr = delta() * 7;
    const x = 9 + s;
    bundle(
      [
        [x, 108, -25],
        [x - 6, 128 + dr, -50],
        [x, 125 + dr, -78],
        [x + 5, 109 + dr, -98],
        [x - 12 + dr * 2, 98, -102],
        [x - 38 + dr, 79 + s * 0.69, -102],
        [x - 46 + dr, 58 + s, -93],
      ],
      j > 9,
      rnd() * 6.28,
      j < 11 ? 11 : 5,
    );
  }
  // Soft individual strands interlace the broken fringe.
  for (let j = 0; j < 14; j++) {
    const f = fr(),
      k = delta() * 6;
    const x = 9 + f * 25;
    bundle(
      [
        [10, 124, -64],
        [x, 106 + k, -91],
        [x + 5, 80 + k, -109],
        [x + k * 2, 64 + k, -112],
        [x - k * 1.4 - 9, 42 + 8 * Math.sin(j) + k, -101],
      ],
      true,
      fr() * 6,
      3,
      j % 11 !== 0,
    );
  }
  for (let i = 0; i < 21; i++) {
    const sign = i % 3 === 1 ? -1 : 1,
      f = rnd(),
      m = delta() * 8;
    const guide = [
      [10, 124, -44],
      [13 + sign * 6, 119, -79],
      [13 + sign * 15, 105, -98],
      [10 + sign * 20 + m, 81, -109],
      [8 + sign * 24 * f + m * 1.7, 58 + m * 2, -109 + m],
      [12 + sign * (30 * f + 3), 42 + m * 3, -103 + f * 8],
    ];
    edge(new T.CatmullRomCurve3(guide.map(([a, b, c]) => new V(a, b, c))), 6 * rnd());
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
    color: '#35261e',
    density: 1.12,
    rootDarkening: 0.47,
    seedVariation: 0.95,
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
       outgoingLight+=vec3(.019,.017,.016)*tipLight*shaftEdge*shaftEdge;
       float silver=dot(outgoingLight,vec3(.27,.61,.12));
       outgoingLight=mix(outgoingLight,vec3(1.,.85,.72)*silver,.52);
       outgoingLight*=.57+.39*hairCoverage;
       outgoingLight+=vec3(.0035,.0025,.0014)*hairSeed;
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
  outer.specularIntensity = 0.44;
  outer.anisotropy = 0.56;
  outer.anisotropyRotation = 1.5;
  const mesh = new T.Mesh(geometry, outer);
  const tipsMesh = new T.BufferGeometry();
  tipsMesh.setAttribute('position', new T.Float32BufferAttribute(tips, 3));
  tipsMesh.setAttribute('color', new T.Float32BufferAttribute(finish, 3));
  tipsMesh.setIndex(tipIndex);
  mesh.add(
    new T.LineSegments(
      tipsMesh,
      new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false }),
    ),
  );
  // Damp the free ends in head coordinates. Cards and silhouette hairs
  // share the same motion field, and the roots are always pinned.
  const motion = { value: new T.Vector3() };
  const flex = (obj, parameter) => {
    const mat = obj.material;
    const basePatch = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      basePatch.call(mat, shader, renderer);
      shader.uniforms.hairMotion = motion;
      shader.vertexShader =
        'uniform vec3 hairMotion;\n' +
        (parameter === 'strandT' ? 'attribute float strandT;\n' : '') +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float freeEnd=smoothstep(.12,1.,${parameter});
        float lag=sin(hairMotion.z+position.x*39.+position.z*14.);
        transformed.x+=freeEnd*freeEnd*(hairMotion.x+hairMotion.y*(.65+.35*lag));
        transformed.y+=freeEnd*hairMotion.y*(.12+.18*lag);
        transformed.z+=freeEnd*(.21*hairMotion.x+hairMotion.y*lag*.38);
        `,
        );
    };
  };
  tipsMesh.setAttribute('strandT', new T.Float32BufferAttribute(flexibility, 1));
  flex(mesh, 'uv.y');
  flex(mesh.children[0], 'strandT');
  const prev = new T.Quaternion(),
    dq = new T.Quaternion();
  let last = -1,
    offset = 0,
    speed = 0;
  mesh.userData.follow = (now, rotation, active, reduced) => {
    const step = now - last;
    if (reduced || !active || last < 0 || step > 0.22 || step < 0) {
      offset = speed = 0;
      motion.value.set(0, 0, 0);
    } else if (step > 0) {
      dq.copy(prev).invert().multiply(rotation);
      const drag = T.MathUtils.clamp((dq.y * 0.009) / step, -0.0028, 0.0028);
      const steps = Math.ceil(step * 90),
        h = step / steps;
      for (let i = 0; i < steps; i++) {
        speed += h * ((drag - offset) * 116 - 14 * speed);
        offset += speed * h;
      }
      motion.value.set(offset, 0.0011 * Math.sin(2.86 * now) + 0.00044 * Math.sin(5.46 * now), now * 3.8);
    }
    last = now;
    prev.copy(rotation);
  };
  mesh.name = 'Swept fringe';
  return mesh;
}
