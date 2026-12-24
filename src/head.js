import * as T from 'three';
import { eyewear } from './eyewear.js?v=14';

// Decimated TripoSR surface in metres relative to the head joint.
// Rest positions, front UVs, sRGB + projection confidence and triangle indices.
function scan(buffer) {
  const [count, triangles] = new Uint32Array(buffer, 0, 2);
  if (!count || count > 65535 || 8 + count * 20 + triangles * 6 !== buffer.byteLength)
    throw Error('Incomplete portrait');
  const g = new T.BufferGeometry();
  const attr = (k, A, offset, n) =>
    g.setAttribute(
      k,
      new T.BufferAttribute(new A(buffer, 8 + count * offset, n * count), n, A !== Float32Array),
    );
  attr('position', Float32Array, 0, 3);
  attr('uv', Uint16Array, 12, 2);
  attr('scanColor', Uint8Array, 16, 4);
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer, 8 + count * 20, triangles * 3), 1));
  g.computeVertexNormals();
  return g;
}

export async function photo(name) {
  const t = await new T.TextureLoader().loadAsync(
    new URL('../assets/' + name + '11.webp', import.meta.url).href,
  );
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Reconstruct the locks from the actual crown surface. Each guide has its own
// bend, direction of growth and highlight, with finer hairs off the silhouette.
function groom(g, mobile) {
  const { position: p, normal: n, scanColor: c } = g.attributes;
  const roots = [],
    v = [],
    col = [],
    indices = [];
  const V = T.Vector3;
  let seed = 457;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i),
      x = p.getX(i);
    if (
      c.getX(i) < 0.28 &&
      y > -0.043 &&
      (z > 0 || y > 0.061 || (Math.abs(x) > 0.069 && y > 0)) &&
      n.getY(i) > -0.56
    )
      roots.push(i);
  }
  const up = new V(0, 1, 0);
  for (let k = 0; k < (mobile ? 510 : 1080); k++) {
    const i = roots[Math.floor(rand() * roots.length)];
    const r = new V().fromBufferAttribute(p, i);
    const out = new V()
      .fromBufferAttribute(n, i)
      .lerp(new V(r.x, r.y - 0.043, r.z * 0.83).normalize(), 0.68)
      .normalize();
    const height = T.MathUtils.smoothstep(r.y, -0.02, 0.139);
    const d = new V(r.x * 0.75 + 0.025 * Math.sin(110 * r.z), -0.124 + height * 0.095, r.z * 0.76 + 0.019);
    d.addScaledVector(out, -d.dot(out)).normalize();
    const side = new V().crossVectors(d, out).normalize();
    const length = (0.015 + rand() * 0.016) * (0.65 + height * 0.74);
    const amp = 0.002 + rand() * 0.005,
      phase = rand() * Math.PI * 2;
    const lift = (0.0022 + rand() * 0.0043) * (0.64 + height * 0.55);
    const strands = mobile ? 3 : 5;
    for (let j = 0; j < strands; j++) {
      const l = length * (0.86 + 0.34 * rand()),
        drift = 0.006 * (rand() - 0.5);
      const w = (rand() - 0.5) * 0.004,
        h = lift * (0.7 + 0.5 * rand()),
        bend = rand() * 0.001;
      const tone = 0.014 + rand() ** 4 * 0.056;
      for (let m = 0; m <= 8; m++) {
        const u = m / 8,
          a = Math.sin(u * Math.PI);
        const s = r
          .clone()
          .addScaledVector(d, l * u)
          .addScaledVector(side, w * (1 - u) + drift * u + amp * a * Math.sin(4.3 * u + phase));
        s.addScaledVector(out, -0.0023 + h * a - 0.004 * u * u + bend).addScaledVector(up, -0.004 * u * u);
        const b = tone * (0.32 + 0.68 * a) + (0.007 + 0.018 * height) * a ** 4;
        const index = v.length / 3;
        v.push(s.x, s.y, s.z);
        col.push(b, b * 0.77, b * 0.62);
        if (m) indices.push(index - 1, index);
      }
    }
  }
  const strands = new T.BufferGeometry();
  strands.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  strands.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  strands.setIndex(indices);
  const hair = new T.LineSegments(
    strands,
    new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.23, depthWrite: false }),
  );
  hair.name = 'Crown • strands';
  return hair;
}

// Each lid follows the scanned orbital surface. First fit a patch in the
// per-eye UV region, then interpolate the margin along that arc when blinking.
function eyelids(scan, map) {
  const source = scan.attributes.position,
    uv = scan.attributes.uv,
    indices = scan.index.array;
  const tris = [],
    point = new T.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const v = indices[i];
    if (source.getZ(v) > -0.07 || uv.getY(v) < 0.38 || uv.getY(v) > 0.52) continue;
    const face = [v, indices[i + 1], indices[i + 2]];
    tris.push({
      face,
      tri: new T.Triangle(...face.map((j) => new T.Vector3(uv.getX(j) * 1101, uv.getY(j) * 1428, 0))),
    });
  }
  const uvPos = new T.Vector3(),
    bary = new T.Vector3();
  function locate(u, v) {
    uvPos.set(u, v, 0);
    for (const { face, tri } of tris) {
      if (!tri.getBarycoord(uvPos, bary) || Math.min(bary.x, bary.y, bary.z) < -0.001) continue;
      const result = new T.Vector3();
      face.forEach((idx, j) =>
        result.addScaledVector(point.fromBufferAttribute(source, idx), bary.getComponent(j)),
      );
      return result;
    }
    return null;
  }
  const vertices = [],
    coords = [],
    closed = [],
    indices2 = [];
  for (const [center, sign] of [
    [432, 1],
    [685, -1],
  ]) {
    for (const upper of [true, false]) {
      for (let x = 0; x <= 24; x++) {
        const t = x / 12 - 1;
        const u = center + sign * t * 57;
        const top = 628.8 + 15.9 * t * t + 1.2 * t;
        const bottom = 663.1 - 14.2 * t * t + 1.4 * t;
        const edge = upper ? top : bottom;
        const seam = bottom - (bottom - top) * 0.14 + (upper ? 0.55 : -0.55);
        const margin = upper ? -22 : 17;
        for (let y = 0; y <= 7; y++) {
          const v = [0, 0.22, 0.41, 0.58, 0.73, 0.875, 0.953, 1][y];
          const rest = edge + margin * (1 - v);
          const shut = rest + (seam - edge) * v;
          const a = locate(u, rest),
            b = locate(u, shut);
          if (!a || !b) return null;
          const idx = vertices.length / 3;
          vertices.push(a.x, a.y, a.z - 0.00022);
          closed.push(b.x, b.y, b.z - 0.00038 - 0.00034 * Math.sin(v * Math.PI));
          coords.push(u / 1101, (edge + margin * (1 - v * 0.85)) / 1428);
          if (x && y) indices2.push(idx - 9, idx - 8, idx, idx, idx - 1, idx - 9);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  g.setIndex(indices2);
  g.morphAttributes.position = [new T.Float32BufferAttribute(closed, 3)];
  const colors = [];
  for (let i = 0; i < vertices.length / 3; i++) {
    const col = Math.floor(i / 8) % 25;
    const margin = Math.min(col, 24 - col);
    const upper = Math.floor(i / 200) % 2 === 0;
    const j = i % 8;
    const tone = (
      upper
        ? [0.26, 0.255, 0.25, 0.28, 0.25, 0.205, 0.057, 0.014]
        : [0.52, 0.46, 0.4, 0.41, 0.35, 0.26, 0.074, 0.017]
    )[j];
    const opacity = T.MathUtils.smoothstep(j, 0, 3) * T.MathUtils.smoothstep(margin, 0, 3);
    colors.push(tone, tone * 0.68, tone * 0.56, opacity);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const mat = new T.MeshBasicMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  });
  return new T.Mesh(g, mat);
}

export async function customHead(mobile) {
  const [data, front, back] = await Promise.all([
    fetch(new URL('../assets/portrait14.bin', import.meta.url)).then((r) => r.arrayBuffer()),
    photo('head'),
    photo('nape'),
  ]);
  const g = scan(data),
    mat = new T.MeshStandardMaterial({ roughness: 0.62 });
  const collar = new T.Matrix4();
  const look = { value: new T.Vector3() };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      look,
      collar: { value: collar },
      front: { value: front },
      back: { value: back },
    });
    const vary = 'varying vec3 hp; varying vec4 capture; varying vec2 scanUV;\n';
    s.vertexShader =
      vary +
      'attribute vec4 scanColor; uniform mat4 collar; uniform vec3 look;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     hp=position;capture=scanColor;scanUV=uv;
     float lowerFace=smoothstep(.046,.084,-position.y)*smoothstep(.045,.085,-position.z);
     transformed.y-=look.z*.00097*lowerFace;
     transformed.z+=look.z*.00043*lowerFace;
     // Bend the nape into the moving neck instead of turning it with the chin.
     // Keep submental skin on the mandible. Only the throat and sides blend into the collar.
     float mandible = smoothstep(.039,.070,-position.z)*(1.-smoothstep(.097,.116,-position.y));
     float w = smoothstep(.072,.122,-position.y)*(1.-mandible);
     vec2 axis = position.xz - vec2(0.,.013);
     axis /= max(.025,length(axis));
     float radius = .055 + .018*smoothstep(.090,.142,-position.y);
     radius-=.034*smoothstep(.139,.15,-position.y);
     vec3 socket = vec3(radius*axis.x,position.y+.108+.014*axis.y*smoothstep(.082,.145,-position.y),radius*axis.y-.009);
     transformed = mix(transformed,(collar*vec4(socket,1.)).xyz,w);
  `,
      );
    s.fragmentShader =
      vary +
      `uniform sampler2D front,back;
      uniform vec3 look;
      vec2 randomPair(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.xx+q.yz)*q.zy);
      }
      // Local droplet coordinates are attached to the surface. A small
      // highlight and meniscus move with the camera under stadium lights.
      vec3 dew(vec2 p, float density){
        vec2 seed=floor(p), h=randomPair(seed);
        vec2 d=fract(p)-.5+.51*(h-.5);
        d.y*=.83;
        float k=length(d)/(.051+.148*randomPair(seed+14.).y);
        float mask=(1.-smoothstep(.62,1.,k))*smoothstep(1.-density,1.04,h.x);
        return vec3(d*mask*4.,mask);
      }
     ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `

    vec2 px=scanUV*vec2(1101.,1428.);
    bool left=px.x<554.;
    vec2 ocular=vec2((px.x-(left?432.:685.))*(left?1.:-1.),px.y-646.);
    float eyeshell=(1.-smoothstep(.18,1.,length(ocular*vec2(.011,.020))))*smoothstep(.059,.077,-hp.z);
    float lidCurve=ocular.x/56.;
    float upper=631.+14.*lidCurve*lidCurve+2.*lidCurve;
    float lower=662.-10.*lidCurve*lidCurve+2.*lidCurve;
    float aperture= (1.-smoothstep(.83,1.02,abs(lidCurve)))*smoothstep(upper-2.,upper+2.,px.y)*(1.-smoothstep(lower-1.,lower+2.,px.y))*smoothstep(.06,.077,-hp.z);
    vec4 face=texture2D(front,scanUV);
    // Keep the rear projection inside the hairline as the camera orbits the ear.
    float temple=smoothstep(.046,.076,abs(hp.x))*(1.-smoothstep(.005,.061,hp.y));
    vec4 nape=texture2D(back,vec2(.5+hp.x*mix(4.13,3.12,temple),.503-hp.y*3.25));
    vec3 baked=pow(capture.rgb,vec3(2.2));
    float hair=(1.-smoothstep(.2,.55,capture.r))*(1.-smoothstep(.046,.081,-hp.z)*(1.-smoothstep(.017,.058,hp.y)));
    float weight=max(capture.a,smoothstep(.034,.071,-hp.z))*smoothstep(.43,.96,face.a);
    vec3 base=mix(baked,face.rgb,weight);
    float rear=smoothstep(.002,.043,hp.z)*smoothstep(.50,.98,nape.a);
    base=mix(base,nape.rgb,rear*(.86+.14*hair));
    float neck=smoothstep(.070,.126,-hp.y);
    float occlusion=mix(1.,.56,neck*(1.-smoothstep(.048,.084,-hp.z)));
    float lips=1.-smoothstep(.35,1.,length((px-vec2(561.,944.))/vec2(126.,45.)));
    float skin=(1.-hair)*(1.-eyeshell)*(1.-neck)*(1.-lips)*smoothstep(.10,.43,base.r);
    // Preserve fine albedo but keep broad illumination out of the colour map.
    vec3 tones=mix(vec3(.794,.778,.77),vec3(1.15,.91,.75),hair);
    diffuseColor.rgb=base*tones*occlusion;
    diffuseColor.rgb*=1.+.31*eyeshell+.31*lips;
    // Keep natural shadow detail in the eyelids, brow, nostrils and lip line.
    float midface=smoothstep(.043,.078,-hp.z)*(1.-smoothstep(.043,.076,hp.y))*(1.-smoothstep(.081,.106,-hp.y));
    float soft=max(eyeshell,midface);
    diffuseColor.rgb+=vec3(.026,.022,.018)*soft*(1.-smoothstep(.015,.23,base.r));
    diffuseColor.rgb+=vec3(.027,.0122,.0069)*hair;
    float browShade=smoothstep(.007,.038,hp.y)*(1.-smoothstep(.041,.073,hp.y))*smoothstep(.049,.091,-hp.z);
    diffuseColor.rgb*=1.-.055*browShade;
    vec2 surface=hp.xy+vec2(.53,.17)*hp.z;
    float size=length(fwidth(surface))*1000.;
    vec3 wet=dew(surface*178.,.40)+.52*dew(surface*432.+79.,.44);
    wet*=skin*(1.-smoothstep(.88,1.82,size));
    float water=wet.z;
    vec2 pore=randomPair(floor(hp.xy*2200.+hp.z*472.))-.5;
    pore*=1.-smoothstep(.67,1.2,size);
    vec2 specTiles=randomPair(floor(surface*748.))-.5;
    float forehead=1.-smoothstep(.7,1.,length((hp.xy-vec2(.0,.045))/vec2(.068,.026)));
    float nose=1.-smoothstep(.0,.021,abs(hp.x));
    float sheen=skin*(.64+.22*forehead+.14*nose);
  `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(.64-.196*sheen+.092*hair-.11*lips-.21*water+specTiles.x*.021,.27,.79);
  `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     // Microrelief remains in object space across the head turn.
     vec3 tangent=normalize(vec3(1.,0.,0.)-normal*normal.x);
     vec3 binorm=normalize(cross(normal,tangent));
     vec2 perturb=vec2(-wet.x,wet.y)*.48+skin*(pore*.078+specTiles*.032);
     float strand=dot(base,vec3(.2126,.7152,.0722));
     vec2 grad=vec2(dFdx(strand),dFdy(strand));
     perturb+=clamp(grad*1.36,vec2(-.24),vec2(.24))*hair;
     normal=normalize(normal+tangent*perturb.x+binorm*perturb.y);
       `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 view=normalize(vViewPosition);
    float fres=1.-clamp(dot(normal,view),0.,1.);
    vec3 side=mix(vec3(1.,.71,.39),vec3(.52,.74,1.),smoothstep(-.1,.19,normal.x));
    float edge=pow(fres,2.93)*(.093+.32*smoothstep(-.034,.072,hp.y));
    // Warm scattering on thin features and cooler reflected light on the shadow side.
    float ear=smoothstep(.067,.081,abs(hp.x))*(1.-smoothstep(.009,.043,abs(hp.y+.007)));
    float wrap=clamp(.59+.34*normal.y-.47*normal.x,0.,1.);
    vec3 warm=diffuseColor.rgb*vec3(1.,.84,.8);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.48+.48*wrap),skin*.43);
    outgoingLight+=warm*(.16+.17*ear+.105*(1.-wrap))*(1.-hair);
    outgoingLight+=side*edge*(.20+.42*hair);
    float spec=pow(max(dot(normal,normalize(vec3(-.49,.43,.78))),0.),47.);
    float sheen2=pow(max(dot(normal,normalize(vec3(.67,.31,.58))),0.),39.);
    outgoingLight+=vec3(1.,.89,.76)*spec*(.036*sheen+.08*lips+.018*hair);
    outgoingLight+=vec3(.56,.75,1.)*sheen2*(.022*sheen+.04*lips+.043*hair);
    outgoingLight+=vec3(1.,.95,.85)*water*(.044+.6*spec+.58*sheen2);
    // Light reflected by individual wet locks rather than a plastic cap.
    float glintHair=smoothstep(.009,.083,strand);
    outgoingLight=mix(outgoingLight,outgoingLight*(.70+.40*glintHair)+side*edge*(.09+.38*glintHair),hair);
    // Keep the colour of the original eyelids and lips under the stadium key.
    float noseWing = 1.-smoothstep(.40,1.,length((px-vec2(559.,826.))/vec2(108.,46.)));
    float feature = clamp(.61*eyeshell+.65*lips+.26*noseWing,0.,1.)*midface;
    vec3 fill = (.56+.24*wrap)*base+vec3(.032,.026,.025);
    outgoingLight=mix(outgoingLight,fill,feature);
    vec3 irisPos=vec3((ocular.x-1.)*(left?-1.:1.),-ocular.y-4.,0.);
    irisPos.xy-=look.xy;
    float d=length(irisPos.xy);
    float irisMask=1.-smoothstep(22.6,26.4,d);
    float angle=atan(irisPos.y,irisPos.x);
    vec3 iris=vec3(.084,.034,.012)*(.84+.12*sin(angle*55.)+.08*cos(angle*79.))*(.67-.38*irisPos.y/24.);
    iris*=1.-.62*smoothstep(17.,23.,d);
    iris*=.12+.88*smoothstep(8.,11.,d);
    vec3 eyeColor=mix(vec3(.205,.147,.13)*(.19+.81*max(0.,1.-abs(lidCurve))),iris,irisMask);
    eyeColor*=.34+.43*smoothstep(upper,upper+17.,px.y);
    vec2 lamp=irisPos.xy-vec2(-5.,4.)-normal.xy*5.;
    float sparkle=exp(-dot(lamp,lamp)*.13)+exp(-dot(lamp+vec2(6.,-.7),lamp+vec2(6.,-.7))*.37)*.48;
    eyeColor+=vec3(.22,.28,.34)*sparkle+vec3(.015,.017,.022)*smoothstep(-2.,9.,irisPos.y);
    outgoingLight=mix(outgoingLight,eyeColor,aperture*.145);
    outgoingLight+=aperture*vec3(.082,.095,.11)*sparkle;
    float jawline=.089-.052*pow(min(1.,abs(hp.x)/.072),1.72);
    float recess=(1.-smoothstep(.045,.087,-hp.z))*smoothstep(.0,.04,-hp.z)*smoothstep(jawline-.01,jawline+.008,-hp.y);
    outgoingLight*=1.-.22*recess;
    // Small local variation from the reference at the cheek. Keep the detail on the mesh.
    float spot=length((px-vec2(330.,702.))/vec2(5.4,6.4));
    outgoingLight*=1.-.47*(1.-smoothstep(.25,1.,spot))*midface;
    // Ease the reflected fill into the throat below the jaw.
    float throat=smoothstep(.089,.109,-hp.y)*(1.-smoothstep(.043,.077,-hp.z));
    outgoingLight=mix(outgoingLight,base*vec3(.35,.33,.32)+.014,throat*.43);
    float band=smoothstep(.121,.149,-hp.y);
    outgoingLight*=1.-.38*band;
    #include <opaque_fragment>
  `,
        );
  };
  const head = new T.Mesh(g, mat);
  const specs = eyewear(g);
  head.add(specs);
  head.userData.specs = specs;
  const lids = eyelids(g, front);
  if (lids) {
    lids.visible = false;
    head.add(lids);
  } else console.warn('eyelids could not bind');
  head.name = 'LEEZY • head';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let portraitStart;
  head.userData.alignCollar = (neck, t, view) => {
    const close = view === 'face';
    specs.visible = close && head.userData.wearing !== false;
    // Fast closure, slower reopening. Avoid blinking in static frames.
    if (!close || reduced.matches) portraitStart = undefined;
    else if (portraitStart === undefined) portraitStart = t;
    const timer = portraitStart === undefined ? 0 : (t - portraitStart) % 11.56;
    const a = Math.min(
      ...[2.92, 7.64, 10.81].map((start) => (timer >= start ? timer - start : 11.56 + timer - start)),
    );
    const shut = T.MathUtils.smoothstep(a, 0, 0.095) * (1 - T.MathUtils.smoothstep(a, 0.118, 0.256));
    if (lids) {
      lids.visible = close && shut > 0.015;
      lids.material.opacity = T.MathUtils.smoothstep(shut, 0, 0.27);
      lids.morphTargetInfluences[0] = shut;
    }
    look.value.set(
      close ? 2.4 * Math.tanh(9 * Math.sin(t * 0.95)) - 0.7 : 0,
      close ? 1.22 * Math.sin(t * 0.73) : 0,
      Math.sin(t * 2.18),
    );

    neck.updateMatrix();
    head.parent.updateMatrix();
    head.updateMatrix();
    collar.multiplyMatrices(head.parent.matrix, head.matrix).invert().multiply(neck.matrix);
  };
  head.userData.groom = groom(g, mobile);
  head.add(head.userData.groom);
  return head;
}
