// Matchday | geometry in metres. Camera-independent, no network assets.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const unlit = (props) =>
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false, ...props });
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const clock = () => ({ value: 0 });
const out = `
  gl_FragColor = sRGBTransferEOTF(vec4(max(rgb,0.0), alpha));
  #include <colorspace_fragment>
`;

function canvasMap(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function geo(pos, idx, uv, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (idx) g.setIndex(idx);
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}
function add(root, geometry, material, name) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

// Single turf draw call. Paint is evaluated in metres, so the edges stay
// crisp both at boot level and high over the penalty area.
function pitch(root, rng, mobile) {
  const grains = new Uint8Array(512 * 512 * 4);
  for (let i = 0; i < grains.length; i += 4) {
    const g = rng();
    grains[i] = g * 255;
    grains[i + 1] = rng() * 255;
    grains[i + 2] = rng() * 255;
    grains[i + 3] = 255;
  }
  const turf = new THREE.DataTexture(grains, 512, 512, THREE.RGBAFormat);
  turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
  turf.generateMipmaps = true;
  turf.anisotropy = 4;
  turf.minFilter = THREE.LinearMipMapLinearFilter;
  turf.magFilter = THREE.LinearFilter;
  turf.needsUpdate = true;
  const ground = add(
    root,
    new THREE.PlaneGeometry(88, 125),
    new THREE.ShaderMaterial({
      toneMapped: false,
      uniforms: { turf: { value: turf } },
      vertexShader: `
      varying vec3 local;
      void main() {
        local=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(local,1.);
      }`,
      fragmentShader: `
      uniform sampler2D turf;
      varying vec3 local;

      float box(vec2 p, vec2 halfsize) {
        vec2 d=abs(p)-halfsize;
        return length(max(d,0.))+min(max(d.x,d.y),0.);
      }

      // Integrate coverage along the normal to each painted line. Using
      // the whole footprint here makes the far touchline vanish at ground level.
      float stroke(float d) {
        float aa=max(.003,.54*fwidth(d));
        return (1.-smoothstep(.059-aa,.059+aa,abs(d)))*min(1.,.119/aa);
      }

      void main(){
        vec2 P=local.xz;
        vec2 q=abs(P-vec2(0.,34.5));
        vec2 end=vec2(q.x,52.5-q.y);
        float dist=length(cameraPosition-local);
        vec3 grain=texture2D(turf,P*vec2(.65,.27)).rgb-.5;
        vec3 tufts=texture2D(turf,P*.057).rgb-.5;
        vec3 blades=texture2D(turf,P*.013).rgb-.5;
        vec3 variation=texture2D(turf,P*.0028).rgb-.5;
        float broad=texture2D(turf,P*.00039).r-.5;
        float pen=length(end-vec2(0.,11.));
        float center=length(q);
        float bounds=box(q,vec2(34.,52.5));
        float pitchEdge=smoothstep(.4,4.,bounds);

        // Six 5.5-m passes cover the two penalty areas. Twelve 6-m passes
        // meet at halfway. Keep the stripe direction continuous at midfield.
        float pass=min(end.y,16.5)/5.5+max(end.y-16.5,0.)/6.;
        pass=mix(pass,18.-pass,step(34.5,P.y));
        float band=sin(pass*3.141593+.017*variation.r+.006*blades.g);
        float stripe=smoothstep(-.095,.095,band)-.5;
        float wear=grain.r*.41+grain.g*.29+tufts.r*.19+blades.r*.108+variation.r*.052+broad*.05;
        float trim=.009*cos(2.0944*P.y)+.011*sin(P.x*.39+blades.g*.2);
        // Overlapping banks aimed at the two penalty areas; the verge
        // falls into cool shadow beneath the canopy.
        vec2 bank=(P-vec2(0.,34.5))*vec2(.070,.10);
        float falloff=1.-.21*smoothstep(22.,39.,q.x)-.22*smoothstep(47.,56.,q.y);
        float pool=.94+.075*cos(bank.x+.12*sin(bank.y))+.062*cos(2.*bank.y+.67);
        float lampFalloff=falloff*pool;
        vec3 eye=normalize(local-cameraPosition);
        float sheen=pow(1.-abs(eye.y),3.);
        vec3 grass=vec3(.183,.431,.209)+vec3(.055,.069,.030)*stripe*(1.-.39*sheen);
        grass+=.021*vec3(1.,.84,.12)*cos(P.y*.53+P.x*.29+3.*broad);
        grass+=vec3(.053,.026,-.042)*(variation.b*.54+tufts.b*.53+blades.b*.83);
        grass*=lampFalloff+wear*.76+trim;
        float roll=.012*sin(5.93*P.y+.7*variation.r+.45*blades.g);
        grass+=roll*vec3(.94,1.,.64)*(1.-smoothstep(7.,27.,dist));

        // Goalkeepers' turning area and fixed penalty spots wear faster.
        float goalWear=1.-smoothstep(.26,1.,length((end-vec2(0.,1.16))*vec2(.24,.41)));
        float worn=max(goalWear*.85,1.-smoothstep(.09,.73,min(center,pen)));
        float chips=smoothstep(.13,.40,blades.g*.61+tufts.b*.51+variation.r*.26+.095*worn);
        grass=mix(grass,vec3(.49,.42,.26)+wear*.36,worn*(.17+.72*chips));
        grass+=vec3(.026,.044,.033)*smoothstep(.32,.48,blades.r+tufts.g*.39+grain.g*.25);
        // Anisotropic moisture reflections track the viewing direction.
        // Fine grain rolls off naturally into mip levels on the high camera.
        vec2 bearing=abs(normalize(eye.xz+vec2(.0001)));
        float spec=max(pow(dot(bearing,vec2(.371,.928)),24.),pow(dot(bearing,vec2(.894,.447)),28.));
        // Slight variations in the pile break up the hard mowing boundaries.
        float damp=clamp(.62+.31*variation.r+.48*tufts.r+.34*blades.g,.13,1.);
        vec3 tips=texture2D(turf,P*vec2(.40,.13)+.27*grain.rg*.01).rgb-.5;
        float glint=smoothstep(.335,.56,grain.r+tips.g*.55+tufts.r*.34);
        grass+=vec3(.135,.169,.22)*(.14+.86*spec)*damp*sheen;
        grass+=vec3(.18,.21,.20)*glint*(.38+.62*spec);
        grass+=vec3(.019,.032,.051)*smoothstep(9.,42.,dist)*falloff;
        grass*=1.-.52*pitchEdge;

        // 105 x 68 m. Each area starts on the goal line, with widths
        // measured from the inside of each post. Only the outer arc is painted.
        float mark=max(stroke(bounds),stroke(P.y-34.5)*step(q.x,34.));
        mark=max(mark,stroke(box(end-vec2(0.,8.25),vec2(20.16,8.25))));
        mark=max(mark,stroke(box(end-vec2(0.,2.75),vec2(9.16,2.75))));
        mark=max(mark,stroke(pen-9.15)*step(16.5,end.y));
        mark=max(mark,stroke(center-9.15));
        float spot=min(center,pen);
        float aa=max(.004,fwidth(spot)*.55);
        mark=max(mark,1.-smoothstep(.112-aa,.112+aa,spot));
        mark=max(mark,stroke(length(q-vec2(34.,52.5))-1.)*step(bounds,0.));
        grass=mix(grass,vec3(.931,.959,.925)*(.94+wear*.42)*(.72+.28*lampFalloff),mark);
        vec2 f=vec2(q.x-3.72,end.y);
        grass*=1.-.61*exp(-dot(f,f)*6.);
        grass*=1.-.32*exp(-abs(f.x)*18.)*(1.-smoothstep(0.,.25,end.y))*smoothstep(-2.2,-1.95,end.y);
        grass*=1.-.45*exp(-abs(end.y+2.)*17.)*(1.-smoothstep(3.55,3.8,q.x));
        grass*=1.-.22*(1.-smoothstep(-1.75,.12,end.y))*(1.-smoothstep(3.5,4.4,q.x));
        grass*=1.-.14*exp(-pow(abs(end.y-1.62)/.15,2.))*(1.-smoothstep(3.4,4.,q.x));
        grass*=1.-.23*exp(-pow(abs(f.x+.46*end.y)/.10,2.))*step(0.,end.y)*(1.-smoothstep(1.32,1.76,end.y));
        vec3 rgb=mix(grass,vec3(.23,.345,.41),smoothstep(8.,93.,dist)*.37);
        float alpha=1.;
        ${out}
      }`,
    }),
    'Striped turf',
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 34.5;

  // Sparse individual blades at the touch point projecting above the turf.
  const blades = [],
    shades = [];
  const tuftCount = mobile ? 5300 : 17200;
  for (let i = 0; i < tuftCount; i++) {
    const a = rng() * TAU,
      r = Math.pow(rng(), 0.72) * 2.8,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r + 0.44;
    const h = 0.005 + rng() * 0.017,
      w = 0.001 + rng() * 0.003;
    const tilt = (rng() - 0.5) * 1.25;
    blades.push(x - w, 0, z, x + w, 0, z, x + tilt * h, h, z + h * (0.16 + 0.38 * Math.sin(i)));
    const c = new THREE.Color().setRGB(0.038, 0.123, 0.047).multiplyScalar(0.84 + rng() * 0.66);
    c.toArray(shades, shades.length);
    c.toArray(shades, shades.length);
    const wet = rng();
    c.multiplyScalar(1.18 + wet * 0.81);
    if (wet > 0.936) c.addScalar((wet - 0.936) * 6);
    c.toArray(shades, shades.length);
  }
  const detail = add(root, geo(blades, null, null, shades), unlit({ vertexColors: true }), 'Grass blades');
  const count = blades.length / 9;
  // A blade projects to a fraction of a pixel from the grandstand.
  detail.onBeforeRender = (renderer, scene, camera) => {
    const distance = camera.position.length() / camera.projectionMatrix.elements[5];
    const fraction = 1 - THREE.MathUtils.smoothstep(distance, 0.8, 4.2);
    detail.geometry.setDrawRange(0, 3 * Math.round(count * fraction));
  };
}

function goal(root, pulse, impact) {
  // Tubular frame and rear braces are batched as instances.
  const rods = [];
  const rod = (a, b, radius) => {
    const d = b.clone().sub(a),
      m = new THREE.Matrix4();
    const rot = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    m.compose(a.clone().lerp(b, 0.5), rot, V(radius, d.length(), radius));
    rods.push(m);
  };
  for (const side of [-1, 1]) {
    const x = side * 3.72;
    rod(V(x, 0, -18), V(x, 2.55, -18), 0.06);
    rod(V(x, 0.027, -18), V(x, 0.027, -20.04), 0.028);
    rod(V(x, 2.49, -18), V(x, 2.49, -19.49), 0.019);
    rod(V(x, 2.49, -19.48), V(x, 2.08, -18), 0.012);
    rod(V(x, 0.02, -20.05), V(x, 2.5, -19.48), 0.014);
  }
  rod(V(-3.74, 2.5, -18), V(3.74, 2.5, -18), 0.06);
  rod(V(-3.72, 0.027, -20.04), V(3.72, 0.027, -20.04), 0.028);
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 16),
    new THREE.MeshStandardMaterial({
      color: 0xeff7ff,
      emissive: 0x737f8a,
      roughness: 0.44,
      metalness: 0.12,
    }),
    rods.length,
  );
  rods.forEach((m, i) => posts.setMatrixAt(i, m));
  posts.name = 'Goal frame';
  root.add(posts);
  const pos = [],
    idx = [],
    uv = [];
  function sheet(n, m, fn) {
    let base = pos.length / 3;
    for (let j = 0; j <= m; ++j)
      for (let i = 0; i <= n; ++i) {
        const u = i / n,
          v = j / m;
        pos.push(...fn(u, v));
        uv.push(i, j);
        const k = base + j * (n + 1) + i;
        if (i < n && j < m) idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
  }
  sheet(58, 20, (u, v) => [
    (u - 0.5) * 7.44,
    v * 2.5,
    -20.04 + 0.56 * v - 0.08 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI),
  ]);
  sheet(58, 12, (u, v) => [
    (u - 0.5) * 7.44,
    2.5 - 0.046 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
    -18 - 1.48 * v,
  ]);
  for (const sign of [-1, 1]) sheet(14, 20, (u, v) => [3.72 * sign, 2.5 * v, -18 - u * (2.04 - 0.56 * v)]);
  const net = new THREE.ShaderMaterial({
    uniforms: { pulse, impact },
    side: THREE.DoubleSide,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    vertexShader: `
      varying vec2 wire;
      varying float distanceToCam;
      uniform float pulse;
      uniform vec2 impact;
      void main(){
        vec3 p=position;
        float edge=smoothstep(.0,.44,min(3.72-abs(p.x),min(p.y,2.5-p.y)));
        float spread=length(p.xy-impact);
        float hit=exp(-spread*spread*3.2);
        float ripple=sin(spread*10.-pulse*3.)*exp(-spread*2.);
        p.z-=pulse*edge*(.80*hit+.17*ripple);
        wire=uv;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        distanceToCam=length(mv.xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 wire;
      varying float distanceToCam;
      void main(){
        vec2 d=abs(fract(wire+.5)-.5);
        vec2 fw=max(fwidth(wire),vec2(.0001));
        vec2 stroke=max(vec2(.015),fw*.52);
        vec2 line=(1.-smoothstep(stroke-fw*.48,stroke+fw*.48,d))*min(vec2(1.),.023/stroke);
        float alpha=max(line.x,line.y)*.79*smoothstep(.16,.68,distanceToCam);
        vec3 rgb=vec3(.77,.89,.98);
        ${out}
      }`,
  });
  const cord = add(root, geo(pos, idx, uv), net, 'Elastic net');
  cord.geometry.computeBoundingSphere();
  cord.geometry.boundingSphere.radius += 1;
  // The opener looks down the full length of the pitch. Share both
  // geometries with the opposite goal, but only deform the near net.
  const reverse = new THREE.Group();
  reverse.position.z = 69;
  reverse.rotation.y = Math.PI;
  const stillNet = cord.clone();
  stillNet.material = net.clone();
  stillNet.frustumCulled = true;
  reverse.add(posts.clone(), stillNet);
  root.add(reverse);
}

// Small fixtures sell the distance from the goal line to the boards in
// the high camera. Bake all opaque parts, normals and shading to one mesh.
function pitchside(root) {
  const positions = [],
    indices = [],
    colors = [];
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
  const yAxis = V(0, 1, 0);
  const light = V(0.36, 0.89, 0.26).normalize();
  const normal = new THREE.Vector3(),
    p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const part = (shape, at, size, color, rotation) => {
    const start = positions.length / 3;
    const c = new THREE.Color(color);
    for (let i = 0; i < shape.attributes.position.count; i++) {
      p.fromBufferAttribute(shape.attributes.position, i).multiply(size);
      normal.fromBufferAttribute(shape.attributes.normal, i);
      if (rotation) {
        p.applyQuaternion(rotation);
        normal.applyQuaternion(rotation);
      }
      p.add(at);
      positions.push(p.x, p.y, p.z);
      const f = 0.49 + 0.51 * Math.max(0, light.dot(normal));
      colors.push(c.r * f, c.g * f, c.b * f);
    }
    for (const i of shape.index.array) indices.push(i + start);
  };
  const box = (x, y, z, w, h, d, c) => part(cube, V(x, y, z), V(w, h, d), c);
  const rod = (a, b, r, c) => {
    const d = b.clone().sub(a);
    const h = d.length();
    part(cylinder, a.clone().lerp(b, 0.5), V(r, h, r), c, q.setFromUnitVectors(yAxis, d.normalize()));
  };
  for (const sign of [-1, 1]) {
    const x = sign * 4.24;
    rod(V(x, 0, -21.48), V(x, 2.74, -21.48), 0.028, 0x364756);
    rod(V(x, 2.72, -21.48), V(sign * 3.72, 2.5, -19.48), 0.0065, 0x9cabb3);
    box(x, 0.05, -21.48, 0.32, 0.1, 0.28, 0x27343d);
    for (const z of [-18, 87]) {
      const pole = 34 * sign;
      rod(V(pole, 0, z), V(pole, 1.59, z), 0.024, 0xf9f5d4);
      for (let i = 0; i < 8; i++) {
        const start = positions.length / 3;
        for (const j of [i, i + 1])
          for (const k of [0, 1, 2]) {
            const t = j / 8;
            positions.push(
              pole + sign * t * 0.47,
              1.57 - k * 0.143 - 0.048 * t,
              z + 0.072 * Math.sin(6 * t + 0.18 * k),
            );
            const color = new THREE.Color(i < 4 ? 0xff572b : 0xffca38);
            color.multiplyScalar(0.85 + 0.15 * Math.sin(6 * t)).toArray(colors, colors.length);
          }
        indices.push(
          start,
          start + 1,
          start + 3,
          start + 1,
          start + 4,
          start + 3,
          start + 1,
          start + 2,
          start + 4,
          start + 4,
          start + 2,
          start + 5,
        );
      }
    }
    // Remote broadcast heads, lens hoods, and two sideline microphones.
    for (const offset of [5.86, 10.1, 14.8, 21.25]) {
      const a = offset * sign,
        z = offset === 5.86 ? -21.71 : -21.98;
      const top = offset === 5.86 ? 0.42 : 0.24;
      const pivot = V(a, top, z);
      for (let j = 0; j < 3; j++) {
        const b = (TAU * j) / 3;
        rod(V(a + 0.215 * Math.sin(b), 0.016, z + 0.215 * Math.cos(b)), pivot, 0.016, 0x27323d);
      }
      const aim = V(-sign * 0.47, 0.105, 1).normalize();
      const tip = (v) => pivot.clone().addScaledVector(aim, v);
      if (top > 0.4) {
        box(a, top + 0.037, z - 0.111, 0.305, 0.224, 0.41, 0x27303a);
        box(a, top + 0.148, z - 0.08, 0.26, 0.025, 0.42, 0x687888);
        rod(tip(0.04), tip(0.39), 0.101, 0xd5dde4);
        rod(tip(0.147), tip(0.207), 0.109, 0x18212a);
        rod(tip(0.34), tip(0.49), 0.123, 0x131920);
        rod(tip(0.49), tip(0.494), 0.086, 0x2f445d);
        box(a + sign * 0.45, 0.075, z - 0.03, 0.31, 0.15, 0.38, 0x1e2936);
        box(a + sign * 0.45, 0.163, z - 0.03, 0.32, 0.026, 0.39, 0x515c69);
      } else {
        rod(tip(-0.13), tip(0.02), 0.03, 0x263440);
        rod(tip(0.01), tip(0.35), 0.083, 0x818995);
        rod(tip(0.35), tip(0.38), 0.069, 0x727f8d);
      }
    }
  }
  add(root, geo(positions, indices, null, colors), unlit({ vertexColors: true }), 'Pitchside equipment');
  cube.dispose();
  cylinder.dispose();
}

function backdrop(root) {
  add(
    root,
    new THREE.SphereGeometry(310, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
      fragmentShader: `
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec3 rgb=mix(vec3(.008,.018,.027),vec3(.095,.15,.18),exp(-max(0.,d.y)*4.0));
        float alpha=1.;
        ${out}
      }`,
    }),
    'Midnight sky',
  ).frustumCulled = false;
}

// The advertising rail, rows and upper roof follow concentric corner arcs.
// This leaves a continuous run-off on both sides of each corner flag.
function rim(t, r, h) {
  const a = ((t % TAU) + TAU) % TAU;
  const xSign = a < Math.PI ? 1 : -1;
  const zSign = Math.cos(a) > 0 ? -1 : 1;
  const theta = Math.acos(Math.abs(Math.cos(a)));
  const radius = 12 + r;
  const along = theta * ((81 * 2) / Math.PI + radius);
  const arc = THREE.MathUtils.clamp((along - 31) / radius, 0, Math.PI / 2);
  const x = Math.min(31, along) + Math.sin(arc) * radius;
  const z = 50 + Math.cos(arc) * radius - Math.max(0, along - 31 - (radius * Math.PI) / 2);
  return V(xSign * x, h, zSign * z + 34.5);
}
function stands(root, rng, mobile, time, pulse) {
  const n = mobile ? 144 : 240;
  function strip(name, sections, wrap, map, options = {}) {
    const a = [],
      uv = [],
      idx = [],
      colors = [];
    for (let j = 0; j < sections.length; j++) {
      const [r, h, col, v, wave = 0] = sections[j];
      const color = new THREE.Color(col);
      for (let i = 0; i <= n; i++) {
        const t = (TAU * i) / n,
          k = j * (n + 1) + i;
        const p = rim(t, r, h + wave * Math.sin(2 * t) ** 2);
        p.toArray(a, k * 3);
        // Local luminance falls off between the stair portals and tiers.
        const seat = name === 'Lower tier' || name === 'Upper tier';
        const factor = seat ? 0.78 + 0.21 * Math.cos(11 * t) + 0.14 * Math.cos(27 * t + 1.4) : 1;
        colors.push(color.r * factor, color.g * factor, color.b * factor);
        uv.push((wrap * i) / n, v);
        if (j && i < n) idx.push(k, k + 1, k - n - 1, k + 1, k - n, k - n - 1);
      }
    }
    return add(
      root,
      geo(a, idx, uv, colors),
      unlit({ vertexColors: true, ...(map ? { map } : {}), ...options }),
      name,
    );
  }

  // A small locally drawn sprite sheet serves both the baked distant stands
  // and the front rows with real parallax. No per-frame canvas redraws.
  const atlas = canvasMap(1024, 1024, (c) => {
    const sample = (a) => a[Math.floor(rng() * a.length)];
    const face = ['#bd8e72', '#e1b099', '#8a5943', '#d39b7b', '#9c6348', '#ecc3a9'];
    const kit = [
      '#7c94ad',
      '#d7d8d6',
      '#213353',
      '#102236',
      '#193767',
      '#1f2839',
      '#133d76',
      '#32609a',
      '#2f4457',
      '#375788',
      '#273447',
      '#3c4855',
      '#a55135',
      '#d19b47',
      '#343126',
      '#e5c17a',
    ];
    const line = (x, y, x1, y1, width, color) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x1, y1);
      c.stroke();
    };
    const oval = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, TAU);
      c.fill();
    };
    for (let i = 0; i < 128; i++) {
      c.save();
      c.translate((i % 16) * 64 + 32, Math.floor(i / 16) * 128);
      c.beginPath();
      c.rect(-32, 0, 64, 127);
      c.clip();
      const skin = sample(face),
        shirt = sample(kit);
      const head = rng() * 5 - 2.5,
        shoulder = 54 + rng() * 9;
      const cheering = rng() < 0.26,
        scarf = cheering && rng() < 0.25;
      c.lineCap = 'round';
      // Neck and collar behind the head.
      line(head, shoulder - 9, 0, shoulder + 6, 11, skin);
      const fold = c.createLinearGradient(-20, 0, 21, 14);
      fold.addColorStop(0, '#141c27');
      fold.addColorStop(0.22, shirt);
      fold.addColorStop(0.56, shirt);
      fold.addColorStop(1, '#0e1723');
      c.fillStyle = fold;
      c.beginPath();
      c.moveTo(-14, shoulder);
      c.lineTo(0, shoulder + 3);
      c.lineTo(14, shoulder);
      c.lineTo(18, 118);
      c.lineTo(-18, 118);
      c.fill();
      line(-8, shoulder, 0, shoulder + 6, 2, '#c7c9c9');
      line(0, shoulder + 6, 8, shoulder, 2, '#a3afbf');
      if (rng() < 0.44) {
        line(-6, shoulder + 5, -5, 117, 4, '#17243177');
        line(6, shoulder + 5, 4, 117, 4, '#eeeeee33');
      }
      oval(8, shoulder + 11, 2, 2.4, '#d8d4a5');
      oval(head, shoulder - 11, 9.1, 10.9, skin);
      oval(
        head - 1,
        shoulder - 16,
        9.6,
        8.1,
        sample(['#1f1d1a', '#46312a', '#171516', '#342821', '#7c5936']),
      );
      line(head - 5, shoulder - 9.6, head + 5, shoulder - 9.2, 2, '#402f2a55');
      oval(head, shoulder - 4, 2.1, cheering ? 2.3 : 0.75, '#4f332b');
      if (rng() < 0.28) {
        oval(head, shoulder - 20, 9.4, 6.5, shirt);
        line(head - 9, shoulder - 16, head + 9, shoulder - 16, 2.3, '#d4d8cb');
      }
      for (const side of [-1, 1]) {
        const raised = cheering && (scarf || rng() > 0.24);
        const x = side * (scarf ? 25 : 13 + 12 * rng());
        const y = raised ? (scarf ? 14 : 8 + rng() * 20) : 92 + 11 * rng();
        const elbowY = raised ? shoulder - 16 : shoulder + 17;
        line(side * 15, shoulder + 5, side * 25, elbowY, 12, shirt);
        line(side * 23, elbowY, x, y, 8, rng() < 0.57 ? shirt : skin);
        oval(x, y, 4.1, 5.6, skin);
      }
      if (scarf) {
        const accent = rng() < 0.65 ? '#f5d78d' : '#ecf4f7';
        c.fillStyle = '#255089';
        c.fillRect(-30, 8, 60, 11);
        for (let j = -29; j < 29; j += 12) {
          c.fillStyle = accent;
          c.fillRect(j, 8, 5, 11);
        }
      }
      const dark = c.createLinearGradient(0, shoulder, 0, 114);
      dark.addColorStop(0, '#06152900');
      dark.addColorStop(1, '#070e1afb');
      c.fillStyle = dark;
      c.fillRect(-29, shoulder, 58, 64);
      c.restore();
    }
  });
  const crowdMap = canvasMap(2048, 768, (c, w, h) => {
    c.fillStyle = '#0c1823';
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 24; row++) {
      const y = row * 32;
      for (let i = 0; i < 112; i++) {
        const v = Math.floor(rng() * 128);
        const x = ((i + rng() * 0.31) * w) / 112;
        c.globalAlpha = 0.57 + rng() * 0.43;
        c.drawImage(
          atlas.image,
          (v % 16) * 64,
          Math.floor(v / 16) * 128,
          64,
          128,
          x - 3,
          y - 17 + rng() * 9,
          23,
          62,
        );
      }
    }
    c.globalAlpha = 1;
    for (let x = 236; x < w; x += 512) {
      c.fillStyle = '#23303f';
      c.fillRect(x, 0, 48, h);
      for (let j = 0; j < h; j += 16) {
        c.fillStyle = '#47586b';
        c.fillRect(x, j, 48, 5);
        c.fillStyle = '#e6ad56';
        c.fillRect(x + 2, j, 5, 3);
      }
      c.fillStyle = '#050811';
      c.fillRect(x - 28, 170, 104, 90);
      c.fillStyle = '#445468';
      c.fillRect(x - 28, 162, 104, 9);
      c.fillStyle = '#96ede4';
      c.fillRect(x + 13, 168, 22, 6);
      c.fillStyle = '#758798';
      c.fillRect(x + 23, 260, 1, h - 260);
    }
    c.filter = 'blur(1.95px)';
    c.drawImage(c.canvas, 0, 0);
    c.filter = 'none';
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(1,6,17,.69)');
    shade.addColorStop(0.43, 'rgba(5,15,30,.29)');
    shade.addColorStop(1, 'rgba(7,18,31,.06)');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  });
  strip(
    'Lower tier',
    [
      [0, 0.24, 0x95adc2, 0],
      [14, 10.2, 0x8298be, 1],
    ],
    6,
    crowdMap,
  );
  strip(
    'Upper tier',
    [
      [13.7, 12.2, 0x93abc3, 0],
      [33, 25.8, 0x627690, 1, 4],
    ],
    8,
    crowdMap,
  );

  // One instanced draw for near spectators. Leave gaps matching the aisles.
  const people = [],
    variants = [];
  const rows = mobile ? 4 : 9;
  for (let j = 0; j < rows; j++) {
    const r = -0.57 + j * 0.68;
    const count = Math.floor((324 + TAU * (12 + r)) / 0.58);
    for (let i = 0; i < count; i++) {
      const u = (i + rng() * 0.28) / count;
      if (Math.abs(((u * 24) % 1) - 0.5) < 0.05) continue;
      const v = rim(u * TAU, r + rng() * 0.12, 0.44 + 0.48 * j + rng() * 0.12);
      people.push(v.x, v.y, v.z);
      variants.push(Math.floor(rng() * 128), rng() * TAU, 0.89 + rng() * 0.19);
    }
  }
  const plane = new THREE.PlaneGeometry(1, 1);
  const fans = new THREE.InstancedBufferGeometry();
  fans.index = plane.index;
  fans.setAttribute('position', plane.attributes.position);
  fans.setAttribute('uv', plane.attributes.uv);
  fans.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array(people), 3));
  fans.setAttribute('variant', new THREE.InstancedBufferAttribute(new Float32Array(variants), 3));
  fans.instanceCount = people.length / 3;
  add(
    root,
    fans,
    new THREE.ShaderMaterial({
      uniforms: { atlas: { value: atlas }, time, hit: pulse },
      toneMapped: false,
      vertexShader: `
      attribute vec3 seat,variant;
      uniform float time, hit;
      varying vec2 tex;
      varying float shade;
      void main() {
        vec4 p=modelViewMatrix*vec4(seat,1.);
        float wave=sin(variant.y*1.31 + time * (1.9 + variant.z));
        float lift=hit*(.12+.12*variant.z)+.024*wave;
        p.x += position.x * .73 + wave*.033*uv.y;
        p.y += (uv.y*1.42-.06)*variant.z+lift*uv.y;
        float accent=.35+.65*pow(.5+.5*cos(.39*seat.x+.28*seat.z),2.);
        float shaft=.8+.27*sin(seat.x*.75+seat.z*.34+seat.y*.61);
        float rowFade=1.-.47*smoothstep(2.2,5.1,seat.y);
        shade=(.34 + .027*wave + .105*hit + .106*accent) * shaft * rowFade * (1.-smoothstep(30.,95.,-p.z)*.26);
        tex=(vec2(mod(variant.x,16.),7.-floor(variant.x/16.))+.025+.95*uv)/vec2(16.,8.);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec2 tex;
      varying float shade;
      uniform sampler2D atlas;
      void main() {
        vec4 s=texture2D(atlas,tex,1.63);
        if(s.a<.42)discard;
        gl_FragColor=vec4(s.rgb*shade*shade+vec3(.003,.008,.015),1.);
        #include <colorspace_fragment>
      }`,
    }),
    'Front rows',
  ).frustumCulled = false;
  strip(
    'Run-off',
    [
      [-3.5, 0.012, 0x222e38, 0],
      [-0.7, 0.016, 0x131920, 1],
    ],
    1,
  );
  strip(
    'Front barrier',
    [
      [-0.9, 0.01, 0x121c28, 0],
      [-0.9, 0.91, 0x273a54, 1],
      [-0.9, 0.98, 0x45556a, 1],
      [-0.7, 0.99, 0x425063, 1],
    ],
    1,
  );
  const windows = canvasMap(1024, 64, (c, w, h) => {
    c.fillStyle = '#09172a';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      c.fillStyle = rng() < 0.19 ? '#e5a75b' : '#244062';
      c.globalAlpha = 0.11 + rng() * 0.48;
      c.fillRect(i * 16, 8, 14, 24);
      c.fillStyle = '#f4c88c';
      c.globalAlpha = rng();
      if (rng() < 0.36) c.fillRect(i * 16, 8, 13, 3);
      c.fillStyle = '#6886a5';
      c.fillRect(i * 16, 47, 16, 1);
    }
  });
  strip(
    'Suites',
    [
      [14.2, 10.07, 0xffffff, 0],
      [14.2, 12.22, 0xffffff, 1],
    ],
    12,
    windows,
  );
  strip(
    'Cantilever',
    [
      [33, 25.8, 0x0d192c, 0, 4],
      [32.4, 29.5, 0x081626, 0, 4],
      [9, 21, 0x091220, 0, 3],
      [8.9, 20.8, 0xa4bfd6, 0, 3],
      [8.8, 20.6, 0x1d3551, 0, 3],
      [8.8, 19.2, 0x12223a, 0, 3],
      [8.8, 19.14, 0x607998, 0, 3],
      [8.8, 18.96, 0x172d45, 0, 3],
      [33, 25.78, 0x070f1e, 0, 4],
    ],
    1,
  );
  const lattice = [],
    lit = [];
  function beam(a, b, color) {
    lattice.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const c = new THREE.Color(color);
    c.toArray(lit, lit.length);
    c.toArray(lit, lit.length);
  }
  for (let i = 0; i < n; i++) {
    const t = (i * TAU) / n,
      t2 = ((i + 1) * TAU) / n;
    const p = (angle, r, y, w = 3) => rim(angle, r, y + w * Math.sin(2 * angle) ** 2);
    beam(p(t, 8.77, 19.21), p(t2, 8.77, 20.59), 0x343736);
    beam(p(t, 8.77, 20.59), p(t2, 8.77, 19.21), 0x2e405a);
    beam(p(t, 25, 29, 4), p(t2, 25, 29, 4), 0x435366);
    beam(p(t, 8.77, 19.9), p(t2, 8.77, 19.9), 0x375071);
    if (i % 2 === 0) beam(p(t, 8.8, 19), p(t, 32, 25, 4), 0x35435f);
    if (i % 2 === 0) {
      beam(p(t, 8.8, 21), p(t, 25, 29, 4), 0x30455a);
      beam(p(t, 25, 29, 4), p(t, 31, 26, 4), 0x374455);
      beam(p(t, 8.8, 21), p(t2, 25, 29, 4), 0x1b3041);
    }
  }
  root.add(
    new THREE.LineSegments(
      geo(lattice, null, null, lit),
      new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }),
    ),
  );

  const ledMap = canvasMap(1536, 96, (c, w, h) => {
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = 'italic 900 66px Arial, sans-serif';
    for (let i = 0; i < 3; i++) {
      const x = i * 512;
      const b = c.createLinearGradient(0, 0, 0, h);
      b.addColorStop(0, i === 1 ? '#1668a4' : '#0d3152');
      b.addColorStop(1, i === 1 ? '#093c65' : '#091d32');
      c.fillStyle = b;
      c.fillRect(x, 0, 512, h);
      c.fillStyle = i === 1 ? '#acdaf9' : '#ffc95c';
      c.save();
      c.transform(1, 0, -0.44, 1, x + 84, 0);
      for (let j = 0; j < 3; j++) c.fillRect(j * 16, 24, 8 + j * 1.8, 48);
      c.restore();
      c.fillStyle = '#f7fafc';
      c.fillText('LEEZY 10', x + 273, 53);
    }
    c.fillStyle = 'rgba(0,0,0,.14)';
    for (let j = 0; j < w; j += 3) c.fillRect(j, 0, 1, h);
    for (let j = 0; j < h; j += 3) c.fillRect(0, j, w, 1);
    c.fillStyle = '#090f19';
    c.fillRect(0, 0, w, 5);
    c.fillRect(0, h - 4, w, 4);
  });
  strip(
    'Pitch boards',
    [
      [-3.8, 0, 0xb7cde1, 0],
      [-3.7, 0.99, 0xc6deff, 1],
      [-3.5, 0.99, 0x434e68, 1],
    ],
    18,
    ledMap,
  );
  const fascia = canvasMap(1024, 80, (c, w, h) => {
    c.fillStyle = '#0d1823';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#394351';
    c.fillRect(0, 1, w, 3);
    c.fillStyle = '#445971';
    c.fillRect(0, h - 5, w, 1);
    c.fillStyle = '#0e1419';
    c.fillRect(0, h - 3, w, 3);
    for (let x = 0; x < w; x += 256) {
      c.fillStyle = '#1d2932';
      c.fillRect(x, 0, 4, h);
      const glint = c.createRadialGradient(x + 84, 12, 0, x + 84, 12, 65);
      glint.addColorStop(0, '#9e7b4e');
      glint.addColorStop(1, '#161b2400');
      c.fillStyle = glint;
      c.fillRect(x + 15, 0, 136, 78);
      c.fillStyle = '#e9c999';
      c.fillRect(x + 68, 12, 30, 3);
    }
  });
  strip(
    'Score fascia',
    [
      [13.1, 11.48, 0xb4d0df, 0],
      [13.1, 12.63, 0xe3f2fd, 1],
    ],
    13,
    fascia,
  );
  const lamps = canvasMap(1024, 64, (c, w, h) => {
    c.fillStyle = '#081831';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#5a7faa';
      c.fillRect(128 * i + 4, 7, 91, 50);
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 2; k++) {
          c.fillStyle = rng() < 0.85 ? '#f5ffff' : '#c1d4fb';
          c.fillRect(i * 128 + j * 18 + 5, 9 + 24 * k, 16, 21);
        }
    }
  });
  strip(
    'Canopy lamps',
    [
      [8.9, 18.38, 0xe2ebff, 0, 3],
      [8.8, 19, 0xffffff, 1, 3],
    ],
    22,
    lamps,
  );

  // A shallow volume of floodlit rain between the stands and the boards.
  // Occupying actual world space keeps the light behind players and posts.
  const mist = canvasMap(2048, 384, (c, w, h) => {
    const soft = (x, y, rx, ry, colour) => {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const fill = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      fill.addColorStop(0, colour);
      fill.addColorStop(1, 'rgba(63,99,123,0)');
      c.fillStyle = fill;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    const fade = c.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(78,117,157,0)');
    fade.addColorStop(0.36, 'rgba(66,102,135,.10)');
    fade.addColorStop(0.89, 'rgba(65,104,138,.16)');
    fade.addColorStop(1, 'rgba(64,91,113,0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const x = 90 + (w - 180) * rng(),
        y = 40 + 245 * rng();
      soft(x, y, 105 + 105 * rng(), 95 + 90 * rng(), 'rgba(79,120,153,.078)');
    }
    // Sparse warm lamps at the lower crossing, below the dark upper shelf.
    for (let i = 0; i < 42; i++) {
      const x = 24 + (w - 48) * rng(),
        y = 190 + 134 * rng();
      soft(x, y, 19, 9, 'rgba(227,162,82,.075)');
      soft(x, y, 5, 3, 'rgba(248,198,127,.17)');
    }
  });
  mist.wrapT = THREE.ClampToEdgeWrapping;
  strip(
    'Light spill',
    [
      [-2.2, 1, 0xffffff, 0],
      [-2.2, 17, 0xffffff, 1],
    ],
    4,
    mist,
    additive,
  );

  // Tiny independent camera flashes with soft circles of confusion.
  const pos = [],
    colors = [],
    attr = [];
  for (let i = 0; i < (mobile ? 4400 : 9600); i++) {
    const t = rng() * TAU,
      level = rng(),
      low = i % 2;
    const r = low ? 14 * level - 1.72 : 12 + 19 * level;
    const h = low ? 1 + level * 9.1 : 12.72 + level * (12.8 + 4 * Math.sin(2 * t) ** 2);
    const v = rim(t, r, h);
    const intensity = rng();
    pos.push(v.x, v.y, v.z);
    colors.push(...(rng() < 0.53 ? [0.99, 0.7, 0.4] : [0.65, 0.8, 0.95]));
    attr.push(rng() * TAU, 0.77 + Math.pow(intensity, 4) * 3.06, 0.3 + 0.7 * rng());
  }
  const g = geo(pos, null, null, colors);
  g.setAttribute('params', new THREE.Float32BufferAttribute(attr, 3));
  const cameras = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { t: time, hit: pulse },
      vertexColors: true,
      ...additive,
      toneMapped: false,
      vertexShader: `
      uniform float t,hit;
      attribute vec3 params;
      varying vec3 col;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        float flicker=sin(params.x * 51. + t*(params.z*1.3+1.));
        float snap=pow(max(0.,flicker),440.)*step(.91,params.z);
        float energy=.66+.20*flicker+snap*.43+hit*.20;
        col=color*params.z*energy+snap*.52;
        gl_PointSize=clamp((params.y+snap*3.3)*49./(-mv.z),1.1,6.2);
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      varying vec3 col;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float alpha=(exp(-r*5.)*.47+(1.-smoothstep(.32,1.,r))*.43);
        vec3 rgb=min(col,vec3(1.));
        ${out}
      }`,
    }),
  );
  cameras.name = 'Crowd flashes';
  root.add(cameras);
}

// Fog-lit arrays. Beam glow is a separate additive pass so it never
// overwrites a foreground player or the net.
function floods(root, rng) {
  const lamp = canvasMap(1024, 512, (c, w, h) => {
    c.fillStyle = '#263b53';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 10; x++) {
        const u = ((x + 0.5) * w) / 10,
          v = ((y + 0.5) * h) / 4;
        c.fillStyle = '#8daac6';
        c.fillRect(u - 48, v - 57, 96, 114);
        c.fillStyle = rng() > 0.14 ? '#fffef4' : '#c5e9fd';
        c.beginPath();
        c.ellipse(u, v, 43, 53, 0, 0, TAU);
        c.fill();
      }
  });
  const glowMap = canvasMap(768, 512, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.scale(w / 2, h / 2);
    const halo = (sx, sy, pairs) => {
      c.save();
      c.scale(sx, sy);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      pairs.forEach(([stop, a]) => g.addColorStop(stop, a));
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    const white = 'rgba(244,248,244,';
    const ice = 'rgba(151,181,205,';
    c.globalCompositeOperation = 'lighter';
    halo(1, 1, [
      [0, ice + '.86)'],
      [0.2, ice + '.40)'],
      [0.5, ice + '.18)'],
      [1, ice + '0)'],
    ]);
    halo(0.53, 0.41, [
      [0, white + '.62)'],
      [0.17, white + '.51)'],
      [0.4, white + '.26)'],
      [1, ice + '0)'],
    ]);
    halo(0.97, 0.017, [
      [0, white + '.75)'],
      [0.25, white + '.38)'],
      [1, ice + '0)'],
    ]);
    halo(0.041, 0.48, [
      [0, white + '.50)'],
      [0.65, ice + '.09)'],
      [1, ice + '0)'],
    ]);
  });
  glowMap.wrapS = glowMap.wrapT = THREE.ClampToEdgeWrapping;
  const fixture = new THREE.InstancedMesh(new THREE.PlaneGeometry(), unlit({ map: lamp }), 18);
  const haze = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(),
    unlit({ map: glowMap, ...additive, side: THREE.FrontSide }),
    18,
  );
  const m = new THREE.Object3D();
  let k = 0;
  for (let flip = 0; flip < 2; flip++)
    for (const a of [-1, -0.78, -0.52, -0.29, 0.29, 0.52, 0.78, 1, 1.57]) {
      const p = rim(a + flip * Math.PI, 8.2, 17.7 + 3 * Math.sin(2 * a) ** 2);
      m.position.copy(p);
      m.lookAt(0, 1, flip ? 61 : 8);
      m.scale.set(4.95, 1.66, 1);
      m.updateMatrix();
      fixture.setMatrixAt(k, m.matrix);
      m.translateZ(5.8);
      m.scale.set(37, 26, 1);
      m.updateMatrix();
      haze.setMatrixAt(k, m.matrix);
      k++;
    }
  root.add(fixture, haze);
}

export function createStadium(scene, { mobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'Matchday Stadium';
  let state = 0x0b07;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const t = clock(),
    hit = clock();
  backdrop(root);
  pitch(root, random, mobile);
  const impact = { value: new THREE.Vector2(2.65, 1.78) };
  goal(root, hit, impact);
  pitchside(root);
  stands(root, random, mobile, t, hit);
  floods(root, random);
  scene.add(root);
  return {
    update(timeSeconds, goalPulse = 0, x = 2.65, y = 1.78) {
      impact.value.set(x, y);
      t.value = timeSeconds;
      hit.value = Math.min(1, Math.max(0, goalPulse));
    },
  };
}
