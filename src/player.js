import * as THREE from 'three';

// Mesh adapted and rigged from https://mint.gg/free-3d-models/footballer-character (CC0).
const rest = {
  hips: [0, 0.969, 0],
  chest: [0, 1.307, 0],
  neck: [0, 1.601, -0.008],
  head: [0, 1.724, -0.028],
  crown: [0, 1.86, -0.028],
  rShoulder: [0.19, 1.506, 0],
  rElbow: [0.334, 1.265, 0.02],
  rWrist: [0.446, 1.035, -0.061],
  rHand: [0.46, 0.887, -0.102],
  rHip: [0.099, 0.969, 0],
  rKnee: [0.116, 0.534, -0.04],
  rAnkle: [0.143, 0.103, 0],
  rToe: [0.166, 0.05, -0.207],
  lShoulder: [-0.19, 1.506, 0],
  lElbow: [-0.334, 1.265, 0.02],
  lWrist: [-0.446, 1.035, -0.061],
  lHand: [-0.46, 0.887, -0.102],
  lHip: [-0.099, 0.969, 0],
  lKnee: [-0.116, 0.534, -0.04],
  lAnkle: [-0.143, 0.103, 0],
  lToe: [-0.166, 0.05, -0.207],
};
const segments = [
  ['hips', 'chest'],
  ['chest', 'neck'],
  ['neck', 'head'],
  ['head', 'crown'],
  ['rShoulder', 'rElbow'],
  ['rElbow', 'rWrist'],
  ['rWrist', 'rHand'],
  ['rHip', 'rKnee'],
  ['rKnee', 'rAnkle'],
  ['rAnkle', 'rToe'],
  ['lShoulder', 'lElbow'],
  ['lElbow', 'lWrist'],
  ['lWrist', 'lHand'],
  ['lHip', 'lKnee'],
  ['lKnee', 'lAnkle'],
  ['lAnkle', 'lToe'],
];
const V = THREE.Vector3;
export const restPose = Object.fromEntries(Object.entries(rest).map(([k, p]) => [k, new V(...p)]));
const prints = new Map();
function printAtlas(name, number, lite) {
  const key = JSON.stringify([name, number, lite]);
  if (prints.has(key)) return prints.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = lite ? 256 : 1024;
  const g = canvas.getContext('2d');
  g.scale(canvas.width / 1024, canvas.height / 1024);
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const letters = [...String(name).toUpperCase()];
  g.font = '900 105px "Arial Black",Arial,sans-serif';
  const advance = Math.min(95, 728 / (letters.length || 1));
  letters.forEach((letter, i) => {
    const dx = (i - (letters.length - 1) * 0.5) * advance;
    g.save();
    g.translate(512 + dx, 107 + dx * dx * 0.0004);
    g.rotate(dx * 0.00084);
    g.fillText(letter, 0, 0, advance * 0.95);
    g.restore();
  });
  const digits = String(number);
  if (digits === '10') {
    const ten = new Path2D(
      'M 197 322 L 322 234 L 416 234 L 416 893 L 298 893 L 298 390 L 197 445 Z M 492 312 L 566 234 L 775 234 L 845 307 L 845 817 L 773 893 L 560 893 L 492 818 Z M 610 357 L 610 770 L 630 792 L 704 792 L 727 770 L 727 357 L 706 335 L 630 335 Z',
    );
    g.fill(ten, 'evenodd');
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 17;
    g.stroke(ten);
    g.restore();
    g.lineWidth = 4;
    g.stroke(ten);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 12; i++) {
      g.globalAlpha = 0.06 + i * 0.015;
      g.fillRect(170, 686 + i * 14, 720, 3);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  } else {
    g.save();
    g.translate(512, 605);
    g.scale(0.82, 1.18);
    g.font = '900 755px "Arial Black",Arial,sans-serif';
    g.fillText(digits, 0, 0, 850);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = lite ? 1 : 4;
  prints.set(key, tex);
  return tex;
}

const surface = `
  vec3 P = kitPosition;
  vec3 src = diffuseColor.rgb;
  float ax = abs(P.x);
  float knit = sin(P.y*1440.)*sin(P.x*1540.+P.z*452.);
  float grain = (fract(sin(dot(floor(P.xy*1920.), vec2(15.091,44.21)))*4513.5)-.5);
  float pin = 1.-smoothstep(.015,.043,abs(fract((P.x+.004*sin(28.*P.y+P.x*15.))*41.+.5)-.5));
  float colorMask = src.g-src.b;
  float shirtMask = smoothstep(.135,.245,colorMask)*smoothstep(.32,.58,src.r);
  float textile = (.70+src.r*.32) * (1.+knit*.071+grain*.136);
  vec3 dye = (shirtTone+vec3(.0015,.002,.003)) * textile;
  dye += vec3(.004,.004,.005)*pin;
  float fold=.074*sin(P.y*121.+P.x*38.+sin(P.y*30.)*3.)+grain*.16;
  float diamond = smoothstep(.22,.33,abs(fract((P.x+abs(P.y-1.5)*.48)*24.)-.5));
  dye*=1.+.58*fold+.125*diamond;
  vec3 gold = edgeTone*(.90+.145*P.y-.14*P.x+.06*knit+.10*grain);
  float seam = abs(ax-.166+.045*(P.y-1.3)+.003*sin(24.*P.y));
  float collar = length(vec2(P.x, (P.y-1.646)*1.05))+.08*P.z;
  float stripe = P.y+.388*ax;
  float sleeve = P.y-.875*ax;

  if (P.y>1. && ax<.415) {
    if ((abs(stripe-1.628)<.007 || abs(stripe-1.608)<.0025) && ax>.068 && P.y>1.43) dye=gold;
    if (ax>.205 && (abs(sleeve-1.116)<.0065 || abs(sleeve-1.135)<.002)) dye=gold;
    if (collar<.119 && P.y>1.49) {
      dye=gold*(.9+.1*sin(792.*P.x));
      if (collar<.081 && P.y>1.55) dye*=.65;
    }
    if (captain>.5 && P.x<-.219 && sleeve>1.174 && sleeve<1.232) {
      dye = gold*(.91+.07*knit);
      if (abs(sleeve-1.18)<.0018 || abs(sleeve-1.226)<.0018) dye*=.39;
    }
    if (ax<.193 && P.y<1.488)
      dye=mix(dye,gold,.63*(1.-smoothstep(.001,.003,seam)) * (1.-smoothstep(1.4,1.488,P.y)));
    if (ax<.202 && P.y<1.42 && seam<.014) dye*=.70;
    if (P.y<1.02) dye*=.6;
    if (P.z>.053 && ax<.177) {
      vec2 uvPrint = (P.xy-vec2(0.,1.315))/.405 + .5;
      vec4 mark=texture2D(kitPrint,clamp(uvPrint,vec2(.001),vec2(.999)));
      dye=mix(dye,gold,mark.a);
    }
    if (P.z<-.04 && P.y>1.22 && P.y<1.5) {
      vec2 uvPrint = vec2(-P.x,P.y-1.357)/.151+.5;
      if (uvPrint.y<.80) dye=mix(dye,gold,texture2D(kitPrint,clamp(uvPrint,vec2(.001),vec2(.999))).a);
      vec2 crest = P.xy-vec2(-.105,1.443);
      if (max(abs(crest.x),abs(crest.y))<.024 && crest.y>abs(crest.x)*.52-.024) {
        if (abs(crest.x)>.020 || crest.y>.020 || crest.y<abs(crest.x)*.52-.020 || abs(crest.x+crest.y*.40)<.004) dye=gold;
      }
      if (abs(P.x-.106)<.019 && abs(P.y-1.445-.35*(P.x-.106))<.0038) dye=gold;
    }
  }
  if (P.y>.15 && P.y<.55) {
    if (abs(P.y-.443)<.009 || abs(P.y-.417)<.005) dye=gold;
    dye *= .87+.075*cos(382.*P.x);
  }
  diffuseColor.rgb=mix(src*vec3(.93,.84,.86),dye,shirtMask);
  if (P.y>.571 && P.y<1.04 && ax<.31) {
    float shortsMask = 1.-smoothstep(.045,.16,src.r);
    vec3 pants=(shortsTone+.0015)*(.69+19.*src.r+.066*knit+.12*grain);
    if (P.y<.699 && P.y>.681 || abs(P.y-.710)<.002 || (ax>.185 && abs(P.z)<.005)) pants=gold;
    if (P.x>.046 && P.z<-.060) {
      vec2 digits = vec2(.121-P.x,P.y-.775)/.086+.5;
      if (digits.y<.79) pants=mix(pants,gold,texture2D(kitPrint,clamp(digits,vec2(.001),vec2(.999))).a);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,pants,shortsMask);
  }
  if (P.y<.193) {
    float leather = 1.-smoothstep(.11,.43,src.r);
    vec3 boot = (vec3(.009,.012,.017)+.20*src)*(.99+grain*.14);
    if (P.y<.021+max(0.,-.16-P.z)*.162) {
      boot=gold*.90;
      vec2 stud=vec2(abs(ax-.156)-.033,mod(P.z+.027,.054)-.027);
      if (length(stud)<.011 && P.z>-.222 && P.z<.036) boot=vec3(.025);
    }
    float edge=abs(P.y-.084-.173*P.z);
    if (edge<.008*(.09-P.z)/.18 && P.z<.03 && P.z>-.173) boot=gold;
    if (P.z>-.125 && P.z<.007 && abs(P.y-.067-.173*P.z-.004*cos(P.z*27.))<.0025) boot=gold*.75;
    if (P.z<-.159 && P.y>.04) boot*=1.+.145*sin(P.x*350.);
    if (vMapUv.x<0.) {boot=gold*(.45+vMapUv.y*148.); leather=1.;}
    diffuseColor.rgb=mix(diffuseColor.rgb,boot,leather);
  }
  if (replacement>.5 && P.y>1.553 && ax<.094) {
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.183,.116)*(.94-.5*smoothstep(1.604,1.655,P.y)),(1.-shirtMask)*smoothstep(1.554,1.609,P.y));
  }
  if (replacement<.5 && (P.y>1.598 || (P.y<1.32 && ax>.207) || P.y<.641 && P.y>.48) && src.r>src.b*1.4 && src.b>.018 && shirtMask<.2) {
      diffuseColor.rgb*=complexion;
  }
  if(replacement<.5 && P.y>1.759 && src.r<.122)diffuseColor.rgb*=hairTone;
  if (P.y>1.70 && src.r<.122) {
    diffuseColor.rgb*=vec3(.30,.42,.68)*(.78+.32*sin(P.x*800.+P.z*353.));
  }
`;

function kit(base, shirt, shorts, trim, name, number, lite, hideHead) {
  const mat = new THREE.MeshStandardMaterial({
    map: base.map,
    normalMap: lite ? null : base.normalMap,
    metalness: 0.035,
    roughness: 0.76,
  });
  if (mat.normalMap) mat.normalScale.set(0.53, -0.53);
  const uniforms = {
    replacement: { value: hideHead ? 1 : 0 },
    complexion: { value: { 18: 0.34, 4: 0.81, 6: 0.56, 15: 1.15, 22: 0.51, 1: 0.67 }[number] || 0.97 },
    hairTone: { value: { 18: 0.085, 4: 1.8, 6: 0.35, 15: 3.2, 22: 0.42, 1: 0.67 }[number] || 0.8 },
    captain: { value: name === 'LEEZY' ? 1 : 0 },
    shirtTone: { value: new THREE.Color(shirt) },
    shortsTone: { value: new THREE.Color(shorts) },
    edgeTone: { value: new THREE.Color(trim) },
    kitPrint: { value: printAtlas(name, number, lite) },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec3 kitPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nkitPosition=position;',
      );
    shader.fragmentShader =
      'varying vec3 kitPosition;\nuniform float captain, replacement, complexion, hairTone; uniform vec3 shirtTone, shortsTone, edgeTone;\nuniform sampler2D kitPrint;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + surface);
  };
  mat.customProgramCacheKey = () => 'matchday-kit-10';
  return mat;
}

// Segment orientations from body-space joint endpoints. The pelvis and sternum
// each get their own twist axis, so a shoulder turn does not steer both legs.
const up = new V(0, 1, 0),
  forwardSide = new V(1, 0, 0),
  axis = new V(),
  across = new V(),
  front = new V(),
  basis = new THREE.Matrix4();
function axes(q, dir, side) {
  front.crossVectors(side, dir).normalize();
  across.crossVectors(dir, front).normalize();
  basis.makeBasis(across, dir, front);
  return q.setFromRotationMatrix(basis);
}
export function createPlayer(
  gltf,
  {
    hideHead = false,
    shirt = '#171b25',
    shorts = '#10141e',
    trim = '#eac06a',
    number = 10,
    name = 'LEEZY',
    lite = false,
  } = {},
) {
  let source;
  gltf.scene.traverse((o) => {
    if (o.isSkinnedMesh) source = o;
  });
  const root = new THREE.Group();
  let geo = source.geometry;
  if (hideHead) {
    geo = new THREE.BufferGeometry();
    Object.assign(geo.attributes, source.geometry.attributes);
    const old = source.geometry.index.array,
      kept = [];
    // Taper the original jaw into a short continuous neck underneath a custom head.
    const p = geo.attributes.position.clone();
    const n = geo.attributes.normal.clone();
    geo.setAttribute('normal', n);
    geo.setAttribute('position', p);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 1.586 || y > 1.71) continue;
      const x = p.getX(i),
        z = p.getZ(i);
      const fit = THREE.MathUtils.smoothstep(y, 1.586, 1.604);
      const stretch = THREE.MathUtils.smoothstep(y, 1.601, 1.668);
      const shrink = Math.min(1, 1 / Math.hypot(x / 0.063, z / (0.061 + 0.007 * stretch)));
      const normal = new V(n.getX(i), n.getY(i), n.getZ(i));
      normal.lerp(new V(x, 0.001, z).normalize(), fit).normalize();
      n.setXYZ(i, normal.x, normal.y, normal.z);
      p.setXYZ(i, x * (1 + fit * (shrink - 1)), y, z * (1 + fit * (shrink - 1)));
    }
    for (let i = 0; i < old.length; i += 3) {
      if (p.getY(old[i]) + p.getY(old[i + 1]) + p.getY(old[i + 2]) < 1.695 * 3)
        kept.push(old[i], old[i + 1], old[i + 2]);
    }
    geo.setIndex(kept);
  }
  const mesh = new THREE.SkinnedMesh(
    geo,
    kit(source.material, shirt, shorts, trim, name, number, lite, hideHead),
  );
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);
  const bones = {};
  const data = segments.map(([a, b]) => {
    const bone = (bones[a] = new THREE.Bone());
    bone.name = a;
    bone.position.copy(restPose[a]);
    root.add(bone);
    const original = restPose[b].clone().sub(restPose[a]).normalize();
    return { a, b, bone, original, correction: new THREE.Quaternion().setFromUnitVectors(original, up) };
  });
  root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(data.map((v) => v.bone));
  mesh.bind(skel);
  function pose(points = restPose) {
    for (const seg of data) {
      const { a, b, bone, original } = seg;
      const q = bone.quaternion;
      bone.position.copy(points[a] || restPose[a]);
      axis.subVectors(points[b] || restPose[b], bone.position).normalize();
      if (a === 'hips' || a === 'chest' || a === 'head' || a === 'neck') {
        const left = a === 'hips' ? 'lHip' : 'lShoulder',
          right = a === 'hips' ? 'rHip' : 'rShoulder';
        across.subVectors(points[right] || restPose[right], points[left] || restPose[left]);
        if (a === 'head' || a === 'neck') across.lerp(forwardSide, 0.15);
        axes(q, axis, across);
        q.multiply(seg.correction);
      } else {
        q.setFromUnitVectors(original, axis);
      }
    }
  }
  return { root, restPose, pose, head: bones.head, mesh, bones };
}
