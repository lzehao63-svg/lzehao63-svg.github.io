import * as T from 'three';
import { mergeGeometries, mergeVertices } from '../vendor/utils/BufferGeometryUtils.js';

// Work in millimetres and fit the frame directly to the scanned nose.
function fit(g) {
  const p = g.attributes.position;
  let left = 0,
    right = 0,
    bridge = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 1000,
      y = p.getY(i) * 1000,
      z = p.getZ(i) * 1000;
    if (Math.abs(x) < 6 && y > 1 && y < 9) bridge = Math.min(bridge, z);
    if (y > 6 && y < 23 && z < -52) {
      left = Math.max(left, x);
      right = Math.min(right, x);
    }
  }
  return {
    x: T.MathUtils.clamp(0.5 * (left + right), -2, 2),
    z: T.MathUtils.clamp(bridge - 3.2, -112.7, -106.7),
  };
}

// A swept, slightly pantoscopic acetate front. The two inner contours are
// also used as the boundaries of the convex optical surfaces.
const curve = (x, y) => 0.0028 * x * x + (14 - y) * 0.084;
function opening(side) {
  return new T.CatmullRomCurve3(
    [
      [8.5, 18.4],
      [13.5, 23.2],
      [27.5, 26.1],
      [42.7, 26.3],
      [53.8, 23.9],
      [58.1, 18.9],
      [57.8, 6.9],
      [54.2, -5.7],
      [47.6, -11.2],
      [35.8, -13.1],
      [22.4, -12.4],
      [15.1, -9.2],
      [10.8, -1.0],
      [8.4, 10.2],
    ].map(([x, y]) => new T.Vector3(x * side, y, 0)),
    true,
  );
}

function front(rings) {
  const path = new T.Shape();
  const outline = [
    [0, 21.5],
    [5, 22],
    [13, 26.2],
    [25.8, 28.6],
    [42.1, 28.9],
    [55.8, 28],
    [66.8, 26.5],
    [68.1, 25.9],
    [68.3, 20.1],
    [65.5, 19.3],
    [62.8, 17.4],
    [61.6, 14],
    [59.9, 5.6],
    [55.8, -6.6],
    [48.1, -12.7],
    [36, -14.9],
    [22, -14.3],
    [13.8, -10.4],
    [8.2, 0.8],
    [5.6, 11.7],
    [4.4, 15.8],
    [2.8, 17.5],
    [0, 17.9],
  ];
  const edge = new T.CatmullRomCurve3(
    [
      ...outline,
      ...outline
        .slice(1, -1)
        .reverse()
        .map(([x, y]) => [-x, y]),
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
    true,
  );
  path.setFromPoints(edge.getPoints(192));
  for (const ring of rings) path.holes.push(new T.Path(ring));
  const geometry = new T.ExtrudeGeometry(path, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.55,
    bevelSize: 0.46,
    bevelSegments: 3,
  });
  const v = geometry.attributes.position;
  for (let i = 0; i < v.count; i++) v.setZ(i, v.getZ(i) - 1.55 + curve(v.getX(i), v.getY(i)));
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const smooth = mergeVertices(geometry, 0.0001);
  smooth.computeVertexNormals();
  return smooth;
}

function lenses(rings) {
  const xyz = [],
    index = [];
  for (const ring of rings) {
    const cx = ring[0].x > 0 ? 33 : -33,
      cy = 7;
    const base = xyz.length / 3;
    xyz.push(cx, cy, curve(cx, cy) - 1.05);
    const slices = ring.length - 1;
    for (let j = 1; j <= 5; j++) {
      const t = j / 5;
      for (let i = 0; i < slices; i++) {
        const x = T.MathUtils.lerp(cx, ring[i].x, t),
          y = T.MathUtils.lerp(cy, ring[i].y, t);
        const k = xyz.length / 3,
          next = k + 1 - (i === slices - 1 ? slices : 0);
        xyz.push(x, y, curve(x, y) - 1.05 * (1 - t * t));
        if (j === 1) index.push(base, k, next);
        else index.push(k - slices, k, next, k - slices, next, next - slices);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // A soft anti-reflection coating with the moving stadium strip lights.
  // Draw one thin surface only so the eyes stay clear on mobile GPUs.
  const coating = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 n;
      varying vec3 eye;
      void main() {
        vec4 v = modelViewMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        eye = -v.xyz;
        gl_Position = projectionMatrix * v;
      }
    `,
    fragmentShader: `
      varying vec3 n;
      varying vec3 eye;
      void main(){
        vec3 dir=normalize(eye);
        vec3 norm=normalize(n);
        vec3 r=reflect(-dir,norm);
        float a=abs(dot(dir,norm));
        float f=pow(1.-a,2.);
        float lamps=1.-smoothstep(.012,.043,abs(r.y-.19-.08*r.x));
        lamps*=.15+.85*(1.-smoothstep(.33,.46,abs(fract(14.*r.x)-.5)));
        float haze=smoothstep(.04,.37,r.y+.15*r.x);
        vec3 tint=mix(vec3(.04,.26,.48),vec3(.52,.78,.96),haze+lamps*.5);
        float flange=1.-smoothstep(.065,.095,abs(r.y+.14*r.x-.09));
        float aqua=flange*smoothstep(.03,.36,abs(r.x));
        tint+=vec3(.01,.18,.17)*aqua;
        gl_FragColor=vec4(tint,.016+.21*f+.068*haze+.092*lamps+.052*aqua);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return new T.Mesh(g, coating);
}

// Project a soft occlusion patch onto only the visible orbital surface.
// Reuse the head positions, so the shadow turns with the nose and temples.
function contact(g, anchor) {
  const p = g.attributes.position;
  const index = [];
  for (let k = 0; k < g.index.count; k += 3) {
    const j = g.index.getX(k);
    if (p.getZ(j) < -0.044 && p.getY(j) > -0.029 && p.getY(j) < 0.049 && Math.abs(p.getX(j)) < 0.078) {
      index.push(j, g.index.getX(k + 1), g.index.getX(k + 2));
    }
  }
  const patch = new T.BufferGeometry();
  patch.setAttribute('position', p);
  patch.setIndex(index);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: { cx: { value: anchor.x } },
    vertexShader: `
      varying vec3 pos;
      void main(){
        pos=position*1000.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float cx;
      varying vec3 pos;
      void main(){
        float x=abs(pos.x-cx);
        float y=pos.y;
        float gap=max(0.,110.+pos.z);
        float pad=length(vec2((x-10.4+y*.24)*1.5,(y-6.)*.65));
        float arms=smoothstep(46.,62.,x)*(1.-smoothstep(64.,70.,x));
        float wing=clamp((x-35.)*.033,-1.,1.);
        float rim=abs(y-26.1+5.*wing*wing+.29*gap);
        float lower=length(vec2((x-33.)/24.2,(y-6.)/19.3));
        float shade=.18*(1.-smoothstep(.6,8.,pad));
        shade+=.16*(1.-smoothstep(.6,7.+.23*gap,rim));
        shade+=.14*arms*(1.-smoothstep(2.,18.,abs(y-15.)));
        shade+=.066*(1.-smoothstep(.05,.33,abs(lower-1.12)));
        gl_FragColor=vec4(.045,.016,.014,shade*smoothstep(53.,83.,-pos.z));
      }
    `,
  });
  const shadow = new T.Mesh(patch, mat);
  shadow.position.set(-anchor.x, 0, -anchor.z);
  shadow.scale.setScalar(1000);
  shadow.renderOrder = 1;
  return shadow;
}

export function eyewear(g) {
  const group = new T.Group();
  const anchor = fit(g);
  group.name = 'Acetate spectacles';
  group.position.set(anchor.x * 0.001, 0, anchor.z * 0.001);
  group.scale.setScalar(0.001);
  const rings = [opening(-1).getPoints(72), opening(1).getPoints(72)];
  const acetate = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
    transparent: true,
    depthWrite: true,
  });
  acetate.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float heightMM;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nheightMM=position.y;');
    s.fragmentShader =
      'varying float heightMM;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      float black=smoothstep(-1.,18.,heightMM);
      diffuseColor=vec4(mix(vec3(.42,.32,.28),vec3(.012,.010,.012),pow(black,.28)),mix(.26,1.,black));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float fres=1.-abs(dot(normal,normalize(vViewPosition)));
      vec3 glint = reflect(-normalize(vViewPosition),normal);
      float strip = 1.-smoothstep(.025,.21,abs(glint.y+.38*glint.x-.45));
      float horizon = smoothstep(.13,.33,abs(glint.y));
      outgoingLight+=vec3(.44,.52,.68)*pow(fres,1.65)*.30;
      outgoingLight+=vec3(.38,.42,.5)*strip*(1.-.61*black);
      diffuseColor.a+=clamp(.08+horizon*.31+strip*.49+fres*.47,0.,.88)*(1.-black);
      outgoingLight+=vec3(.51,.44,.39)*(1.-black)*(.41+.59*horizon);
      #include <opaque_fragment>
    `,
        );
  };
  const frame = new T.Mesh(front(rings), acetate);
  frame.renderOrder = 3;
  const glass = lenses(rings);
  glass.renderOrder = 2;
  group.add(frame, glass, contact(g, anchor));
  const black = [],
    silver = [],
    pads = [];
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3(
      [
        [65, 23, 10],
        [65.9, 23, 17],
        [68, 22.5, 29],
        [71.5, 22, 48],
        [74.2, 20.6, 78],
        [74.4, 20.7, 94],
        [74, 20.2, 110],
        [73, 12, 126],
        [70, -4, 133],
      ].map(([x, y, z]) => new T.Vector3(x * side, y, z)),
    );
    const arm = new T.TubeGeometry(path, 32, 1.55, 12);
    const v = arm.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const t = Math.floor(i / 13) / 32;
      const c = path.getPointAt(t);
      const h =
        1.31 + 1.03 * (1 - T.MathUtils.smoothstep(t, 0, 0.31)) + 0.4 * T.MathUtils.smoothstep(t, 0.68, 0.88);
      v.setY(i, c.y + h * (v.getY(i) - c.y));
    }
    arm.computeVertexNormals();
    black.push(arm);
    const bar = new T.SphereGeometry(1, 16, 10);
    const b = bar.attributes.position;
    const flatten = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.49);
    for (let i = 0; i < b.count; i++) b.setXYZ(i, flatten(b.getX(i)), flatten(b.getY(i)), flatten(b.getZ(i)));
    bar.computeVertexNormals();
    bar
      .scale(2.85, 0.75, 0.44)
      .rotateY(-side * 0.32)
      .translate(side * 63.6, 23.8, curve(63.6, 23.8) - 2.21);
    silver.push(bar);
    const screw = new T.CylinderGeometry(0.94, 0.94, 4.2, 12);
    screw.translate(side * 65.5, 23, 14);
    silver.push(screw);
    const pad = new T.SphereGeometry(1, 12, 10);
    pad
      .scale(1.75, 6.8, 4.95)
      .rotateZ(side * 0.26)
      .translate(side * 8.85, 6.8, 6.4);
    pads.push(pad);
  }
  group.add(
    new T.Mesh(
      mergeGeometries(black),
      new T.MeshPhysicalMaterial({ color: 0x100f13, roughness: 0.39, clearcoat: 0.43 }),
    ),
  );
  group.add(
    new T.Mesh(
      mergeGeometries(silver),
      new T.MeshStandardMaterial({ color: 0xe9e5de, metalness: 0.48, roughness: 0.23, emissive: 0x696d73 }),
    ),
  );
  group.add(
    new T.Mesh(
      mergeGeometries(pads),
      new T.MeshStandardMaterial({
        color: 0xefe0d9,
        roughness: 0.29,
        transparent: true,
        depthWrite: false,
        opacity: 0.22,
      }),
    ),
  );
  return group;
}
