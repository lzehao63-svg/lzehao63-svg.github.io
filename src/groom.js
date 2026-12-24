import * as T from 'three';
import { createHairMaterials } from '../vendor/hair-shader.js?v=15';

// Each strip is a bundle of fibres. R records strand coverage, G stores
// distance from the root, and B is an independently sampled strand tone.
function comb(random) {
  const W = 1024,
    H = 512;
  const buf = new Uint8Array(4 * W * H);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  for (let k = 0; k < 8; k++) {
    const n = k < 5 ? 67 : k < 7 ? 26 : 8;
    for (let j = 0; j < n; j++) {
      const x0 = (random() + random() * 0.24 - 0.62) * 87,
        span = 0.71 + random() * 0.28;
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

// Radii sampled from the head at the crown, fringe, temple and occiput.
// Guides are expressed as (height,radius) pairs, in millimetres.
const guides = [
  [0, 146, 34, 142, 70, 119, 98, 85, 114, 58, 112, 32, 109],
  [30, 145, 34, 140, 68, 116, 100, 86, 115, 53, 114, 28, 111],
  [55, 145, 30, 138, 55, 107, 91, 74, 104, 50, 104, 25, 93],
  [78, 143, 26, 133, 47, 106, 82, 79, 96, 51, 101, 20, 90],
  [96, 142, 22, 133, 44, 101, 80, 73, 96, 50, 99, 24, 92],
  [107, 142, 20, 129, 48, 97, 87, 68, 98, 31, 92, 13, 84],
  [123, 142, 17, 122, 63, 90, 93, 52, 99, 15, 95, -26, 79],
  [150, 141, 15, 120, 70, 84, 100, 42, 116, -4, 108, -51, 76],
  [180, 141, 14, 121, 69, 82, 105, 39, 117, -7, 109, -57, 74],
];
function guide(theta, i) {
  const a = Math.min(Math.abs(theta), 179.999);
  const j = guides.findIndex((x) => x[0] > a);
  const low = guides[j - 1],
    high = guides[j];
  return T.MathUtils.lerp(low[i], high[i], (a - low[0]) / (high[0] - low[0]));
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
    base.setXYZ(i, x * (1 - 0.098 * blend), y - 0.008 * upper, z * (1 - 0.043 * blend));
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
    const kink = (fr() - 0.5) * 0.013,
      br = fr() ** 2;
    const radius = 0.0019 + 0.0039 * fr();
    for (let j = 0; j < 4; j++) {
      const hue = 0.017 + fr() ** 2 * 0.087,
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

        const sheen = br ** 2 * 0.24 * Math.max(0, Math.cos(phase * 0.57 + 11 * t)) ** 8;
        const q = (hue + sheen + 0.008) * (0.34 + 0.66 * bell);
        if (i) tipIndex.push(tips.length / 3 - 1, tips.length / 3);
        tips.push(v.x, v.y, v.z);
        flexibility.push(t);
        finish.push(q, q * 0.58, q * 0.35);
      }
    }
  }
  const steps = mobile ? 14 : 19;
  const count = mobile ? 293 : 357;
  for (let k = 0; k < count; k++) {
    const a = ((k * 137.508) % 360) - 180;
    const front = T.MathUtils.smoothstep(85 - Math.abs(a), 0, 60);
    const side = a < 1 ? -1 : 1;
    const fine = k > count * 0.69;
    const layer = fine ? 2 + rnd() * 7 : delta() * 7;
    const phase = rnd() * Math.PI * 2;
    const sway = delta() * 18;
    const puff = rnd() * 10.5;
    const guides3 = [];
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      const bowl = guide(a, 1 + 2 * i),
        radius = guide(a, 2 + 2 * i);
      const lift = layer * Math.sin(u * Math.PI * 0.92) + puff * (1 - u) * 0.65;
      const yaw =
        ((a +
          front * (7 * (1 - u) - side * 5 * Math.sin(u * Math.PI) + side * 10 * u + 9 * u ** 3) +
          sway * (1 - u) +
          Math.sin(phase + u * 8.5) * 7.1) *
          Math.PI) /
        180;
      const r = radius + lift + delta() * 3;
      const x = Math.sin(yaw) * r + (1 - u) ** 3 * 6;
      const z = -Math.cos(yaw) * r - 20 * (1 - u) ** 3;
      const y =
        bowl +
        delta() * 7 -
        3.5 * Math.abs(Math.cos(yaw)) * Math.sin(u * 2.1) +
        lift * (1 - u) +
        (i === 5 ? delta() * 22 + front * 9 + 6 * (1 - T.MathUtils.smoothstep(Math.abs(a), 0, 18)) : 0) +
        puff * (1 - u) ** 2;
      const sideHeight = T.MathUtils.smoothstep(y, 12, 60);
      const parting = 1 - T.MathUtils.smoothstep(Math.abs(x - 8), 0, 16);
      const slim = 1 - 0.135 * sideHeight;
      const top = T.MathUtils.smoothstep(y, 79, 153);
      guides3.push(
        new V(
          x * slim,
          y - 11 * top - top * parting * 1.4 - front * side * 3.2 + (fine ? 3.6 : 0) * top,
          z * 0.934,
        ),
      );
    }
    const curve = new T.CatmullRomCurve3(guides3);
    const strip = fine ? 5 + Math.floor(rnd() * 3) : Math.floor(rnd() * 5);
    const width = (fine ? 10 : 16) * (1 + rnd() * 0.5);
    let normal = new V();
    const roll = delta() * 1.5;
    if (fine || k % 2 === 0) edge(curve, phase);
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
  // Finish the short sideburns and nape. These follow the contours instead of the long fringe.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const dy = (fr() - 0.5) * 0.012;
      const s = fr() * 0.011;
      const root = new V(side * (0.066 + 0.008 * fr()), 0.053 + dy, -0.064 + s * 0.9);
      const v = new V(side * (0.07 + fr() * 0.002), 0.024 + dy, -0.047 + s * 0.85);
      const tip = new V(side * (0.068 + fr() * 0.003), -0.001 + dy, -0.047 + s * 0.92);
      const end = new V(side * (0.064 + fr() * 0.003), -0.008 + dy * 0.67, -0.048 + s * 0.97);
      const curve = new T.CatmullRomCurve3([root, v, tip, end].map((pt) => pt.multiplyScalar(1000)));
      edge(curve, fr() * 3);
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
    color: '#463024',
    density: 1.42,
    rootDarkening: 0.47,
    seedVariation: 0.95,
    roughness: 0.49,
    roughnessFloor: 0.41,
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
  outer.specularIntensity = 0.71;
  outer.anisotropy = 0.62;
  outer.anisotropyRotation = 1.5;
  const mesh = new T.Mesh(geometry, outer);
  const tipsMesh = new T.BufferGeometry();
  tipsMesh.setAttribute('position', new T.Float32BufferAttribute(tips, 3));
  tipsMesh.setAttribute('color', new T.Float32BufferAttribute(finish, 3));
  tipsMesh.setIndex(tipIndex);
  mesh.add(
    new T.LineSegments(
      tipsMesh,
      new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.46, depthWrite: false }),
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
