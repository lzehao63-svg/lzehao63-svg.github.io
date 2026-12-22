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
      float box(vec2 p,vec2 halfsize){
        vec2 d=abs(p)-halfsize;
        return length(max(d,0.))+min(max(d.x,d.y),0.);
      }
      void main(){
        vec2 P=local.xz;
        vec2 q=abs(P-vec2(0.,34.5));
        vec2 end=vec2(q.x,52.5-q.y);
        float dist=length(cameraPosition-local);
        vec3 grain=texture2D(turf,P*vec2(.65,.27)).rgb-.5;
        float tufts=texture2D(turf,P*.063).g-.5;
        float roughnessPatch=texture2D(turf,P*.0025).b-.5;
        float broad=texture2D(turf,P*.00041).r-.5;
        float wear=grain.r*.58+grain.g*.3+tufts*.21+roughnessPatch*.106+broad*.17;
        float stripe=smoothstep(-.03,.03,cos((end.y-16.5)*.5984+roughnessPatch*.045));
        float stripes=cos(q.x*.55)*.034+stripe*.145;
        vec3 grass=mix(vec3(.066,.177,.127),vec3(.231,.346,.193),.54+.5*roughnessPatch+.35*grain.b);
        grass*=.84+stripes+wear;
        grass*=.83+.17*exp(-q.x*q.x*.002);
        float shade=smoothstep(0.,6.,box(q,vec2(34.,52.5)));
        grass*=1.-.63*shade;
        // Broad pools of reflected stadium light, aligned with the end banks.
        vec2 eye=normalize(P-cameraPosition.xz+vec2(.0001));
        vec2 lamp=normalize(vec2(23.,-43.)-vec2(abs(cameraPosition.x),cameraPosition.z));
        float glint=pow(max(0.,dot(vec2(abs(eye.x),eye.y),lamp)),13.);
        grass+=vec3(.25,.34,.39)*(.10+glint*.52)*(.6+grain.g)*smoothstep(.2,8.,dist)+.033*exp(-pow(abs(length(P)-4.)/8.,2.))*vec3(.88,1.,.6);
        grass+=vec3(.39,.46,.24)*smoothstep(.45,.5,grain.r)*smoothstep(.065,.38,grain.g);
        float pen=length(end-vec2(0.,11.));
        float center=length(q);
        float mark=min(abs(box(q,vec2(34.,52.5))),q.y);
        mark=min(mark,abs(box(end-vec2(0.,8.25),vec2(20.16,8.25))));
        mark=min(mark,abs(box(end-vec2(0.,2.75),vec2(9.16,2.75))));
        mark=min(mark,max(abs(pen-9.15),16.5-end.y));
        mark=min(mark,min(abs(center-9.15),min(center,pen)-.062));
        mark=min(mark,max(abs(length(q-vec2(34.,52.5))-1.),max(q.x-34.,q.y-52.5)));
        float aa=max(.004,.65*length(fwidth(P)));
        float line=1.-smoothstep(.057-aa,.057+aa,mark+.007*grain.g);
        line*=min(1.,.12/aa);
        grass=mix(grass,vec3(.81,.90,.85)*(.89+wear*.55),line);
        vec2 f=vec2(q.x-3.66, end.y);
        grass*=1.-.61*exp(-dot(f,f)*6.);
        grass*=1.-.32*exp(-abs(f.x)*18.)*(1.-smoothstep(0.,.25,end.y))*smoothstep(-2.2,-1.95,end.y);
        grass*=1.-.45*exp(-abs(end.y+2.)*17.)*(1.-smoothstep(3.55,3.8,q.x));
        grass*=1.-.12*exp(-pow((abs(end.y-1.45))/.21,2.))*(1.-smoothstep(3.4,4.,q.x));
        float alpha=1.;
        vec3 rgb=mix(grass,vec3(.046,.075,.088),smoothstep(4.,94.,dist)*.77);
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
  for (let i = 0; i < (mobile ? 4800 : 14500); i++) {
    const a = rng() * TAU,
      r = Math.pow(rng(), 0.72) * 2.8,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r + 0.44;
    const h = 0.007 + rng() * 0.023,
      w = 0.001 + rng() * 0.003;
    blades.push(x - w, 0, z, x + w, 0, z, x + (rng() - 0.5) * h, h, z + h * 0.4);
    const c = new THREE.Color().setRGB(0.018, 0.057, 0.024).multiplyScalar(0.55 + rng() * 0.92);
    c.toArray(shades, shades.length);
    c.toArray(shades, shades.length);
    c.multiplyScalar(rng() < 0.12 ? 2.5 : 1.38).toArray(shades, shades.length);
  }
  add(root, geo(blades, null, null, shades), unlit({ vertexColors: true }), 'Grass blades');
}

function goal(root, pulse) {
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
      color: 0xd9f1fc,
      emissive: 0x334652,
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
    uniforms: { pulse },
    side: THREE.DoubleSide,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    vertexShader: `
      varying vec2 wire;
      varying float distanceToCam;
      uniform float pulse;
      void main(){
        vec3 p=position;
        float edge=smoothstep(.0,.44,min(3.72-abs(p.x),min(p.y,2.5-p.y)));
        float spread=length(p.xy-vec2(2.65,1.78));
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
  cord.frustumCulled = false;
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

// A rounded rectangle keeps sightlines deep in the corners while bringing
// the crowd close behind both goals. Clockwise angular coordinates.
function rim(t, r, h) {
  const x = Math.sin(t),
    z = -Math.cos(t);
  const k = 1 / Math.pow((x / (43 + r)) ** 4 + (z / (62 + r)) ** 4, 0.25);
  return V(x * k, h, z * k + 34.5);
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
        color.toArray(colors, k * 3);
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

  // Alternate blocks of seats and aisles. The stochastic silhouette layer
  // and the independent flash points prevent repetition while panning.
  const crowdMap = canvasMap(2048, 512, (c, w, h) => {
    c.fillStyle = '#081527';
    c.fillRect(0, 0, w, h);
    const kit = [
      '#161d26',
      '#23343c',
      '#194059',
      '#2b3940',
      '#0c121a',
      '#232942',
      '#0e121a',
      '#0e1e24',
      '#48525b',
    ];
    for (let j = 0; j < 30; j++) {
      const y = j * 17.5;
      c.fillStyle = 'rgba(92,133,157,.23)';
      c.fillRect(0, y, w, 1);
      for (let i = 0; i < 188; i++) {
        let x = i * (w / 188) + rng() * 8 - 4;
        let z = y + 3 + rng() * 11;
        const special = rng(),
          jersey =
            special < 0.055 ? '#bd905d' : special < 0.19 ? '#8195a1' : kit[Math.floor(rng() * kit.length)];
        c.fillStyle = '#050811';
        c.fillRect(x - 1, z, 13, 17);
        const a = 4 + rng() * 2;
        c.fillStyle = jersey;
        c.beginPath();
        c.ellipse(x + 5, z + 9, a, 8, 0, 0, TAU);
        c.fill();
        c.fillStyle = rng() < 0.44 ? '#9f7b69' : '#564949';
        c.beginPath();
        c.ellipse(x + 5, z - 1, 3, 4, 0, 0, TAU);
        c.fill();
        c.fillStyle = rng() < 0.84 ? '#0f1926' : '#454552';
        c.beginPath();
        c.ellipse(x + 5, z - 3, 3.8, 3, 0, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(238,207,163,.48)';
        c.fillRect(x + 1, z + 2, 2, 1.3);
        if (rng() > 0.63) {
          c.strokeStyle = jersey;
          c.lineWidth = 2.5;
          const endL = z - rng() * 10,
            endR = z - rng() * 10;
          c.beginPath();
          c.moveTo(x - 2, endL);
          c.lineTo(x + 2, z + 5);
          c.lineTo(x + 9, z + 5);
          c.lineTo(x + 13, endR);
          c.stroke();
          c.fillStyle = '#8b7870';
          c.fillRect(x - 3, endL, 2, 2);
          c.fillRect(x + 12, endR, 2, 2);
          if (rng() > 0.57) {
            c.strokeStyle = rng() < 0.45 ? '#edba67' : '#8493a0';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(x - 2, endL);
            c.lineTo(x + 13, endR);
            c.stroke();
          }
        }
      }
    }
    for (let x = 190; x < w; x += 512) {
      c.fillStyle = '#101f30';
      c.fillRect(x, 0, 31, h);
      for (let j = 0; j < h; j += 9) {
        c.fillStyle = '#314256';
        c.fillRect(x, j, 31, 2);
        c.fillStyle = '#ac8d58';
        c.fillRect(x + 2, j, 4, 1);
      }
      c.fillStyle = '#020916';
      c.fillRect(x - 21, 152, 73, 68);
      c.fillStyle = '#324057';
      c.fillRect(x - 21, 145, 73, 6);
      c.fillStyle = '#e3ad66';
      c.fillRect(x + 7, 146, 16, 4);
    }
    c.save();
    c.filter = 'blur(1.5px)';
    c.drawImage(c.canvas, 0, 0);
    c.restore();
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(1,5,19,.8)');
    g.addColorStop(0.34, 'rgba(11,18,26,.31)');
    g.addColorStop(1, 'rgba(10,21,32,.32)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  strip(
    'Lower tier',
    [
      [0, 0.24, 0x798797, 0],
      [14, 10.2, 0x98a3b8, 1],
    ],
    6,
    crowdMap,
  );
  strip(
    'Upper tier',
    [
      [13.7, 12.2, 0xabb0b5, 0],
      [33, 25.8, 0x8b9ca9, 1, 4],
    ],
    8,
    crowdMap,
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

  const ledMap = canvasMap(1536, 80, (c, w, h) => {
    const b = c.createLinearGradient(0, 0, 0, h);
    b.addColorStop(0, '#18324c');
    b.addColorStop(0.5, '#091729');
    b.addColorStop(1, '#0a1724');
    c.fillStyle = b;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#efbd61';
    c.fillRect(0, 2, w, 2);
    c.fillRect(0, h - 3, w, 2);
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = 'italic 900 48px Arial, sans-serif';
    for (let i = 0; i < 4; i++) {
      const base = i * 384;
      c.fillStyle = i % 2 ? '#efc675' : '#e4efff';
      c.fillText(i % 2 ? 'L Z     /     0 7' : 'Z E H A O', base + 192, 43);
      c.fillStyle = '#c98d43';
      c.save();
      c.transform(1, 0, -0.45, 1, 24, 0);
      for (let j = 0; j < 4; j++) c.fillRect(base + j * 8, 23, 4, 34);
      c.restore();
    }
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (let j = 0; j < w; j += 3) c.fillRect(j, 0, 1, h);
  });
  strip(
    'Pitch boards',
    [
      [-3.8, 0, 0x627181, 0],
      [-3.7, 0.94, 0x92a1a6, 1],
      [-3.5, 0.94, 0x29384e, 1],
    ],
    14,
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
    attr.push(rng() * TAU, 1.85 + Math.pow(intensity, 3) * 7.3, 0.3 + 0.7 * rng());
  }
  const g = geo(pos, null, null, colors);
  g.setAttribute('params', new THREE.Float32BufferAttribute(attr, 3));
  const fans = new THREE.Points(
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
        float snap=pow(max(0.,flicker),240.)*step(.84,params.z);
        float energy=.62+.31*flicker+snap+hit*.23;
        col=color*params.z*energy+snap*.9;
        gl_PointSize=clamp((params.y+snap*12.)*49./(-mv.z),1.1,19.);
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      varying vec3 col;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float alpha=(exp(-r*5.)*.47+(1.-smoothstep(.32,1.,r))*.43);
        vec3 rgb=col;
        ${out}
      }`,
    }),
  );
  fans.name = 'Crowd flashes';
  root.add(fans);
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
    halo(0.62, 0.45, [
      [0, white + '.62)'],
      [0.17, white + '.51)'],
      [0.4, white + '.26)'],
      [1, ice + '0)'],
    ]);
    halo(0.97, 0.028, [
      [0, white + '.75)'],
      [0.25, white + '.38)'],
      [1, ice + '0)'],
    ]);
    halo(0.055, 0.6, [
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
      m.scale.set(4.68, 1.78, 1);
      m.updateMatrix();
      fixture.setMatrixAt(k, m.matrix);
      m.translateZ(0.12);
      m.scale.set(35, 23.33, 1);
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
  goal(root, hit);
  stands(root, random, mobile, t, hit);
  floods(root, random);
  scene.add(root);
  return {
    update(timeSeconds, goalPulse = 0) {
      t.value = timeSeconds;
      hit.value = Math.min(1, Math.max(0, goalPulse));
    },
  };
}
