import * as T from 'three';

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
      (z > 0 || y > 0.036 || (Math.abs(x) > 0.066 && y > 0)) &&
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
    const length = (0.018 + rand() * 0.015) * (0.65 + height * 0.74);
    const amp = 0.002 + rand() * 0.005,
      phase = rand() * Math.PI * 2;
    const lift = (0.0025 + rand() * 0.006) * (0.64 + height * 0.55);
    const strands = mobile ? 3 : 5;
    for (let j = 0; j < strands; j++) {
      const l = length * (0.86 + 0.34 * rand()),
        drift = 0.006 * (rand() - 0.5);
      const w = (rand() - 0.5) * 0.004,
        h = lift * (0.7 + 0.5 * rand()),
        bend = rand() * 0.001;
      const tone = 0.009 + rand() ** 4 * 0.05;
      for (let m = 0; m <= 8; m++) {
        const u = m / 8,
          a = Math.sin(u * Math.PI);
        const s = r
          .clone()
          .addScaledVector(d, l * u)
          .addScaledVector(side, w * (1 - u) + drift * u + amp * a * Math.sin(4.3 * u + phase));
        s.addScaledVector(out, -0.0023 + h * a - 0.004 * u * u + bend).addScaledVector(up, -0.004 * u * u);
        const b = tone * (0.32 + 0.68 * a) + (0.011 + 0.028 * height) * a ** 4;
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
    new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  hair.name = 'Crown • strands';
  return hair;
}

export async function customHead(mobile) {
  const [data, front, back] = await Promise.all([
    fetch(new URL('../assets/portrait.bin', import.meta.url)).then((r) => r.arrayBuffer()),
    photo('head'),
    photo('nape'),
  ]);
  const g = scan(data),
    mat = new T.MeshStandardMaterial({ roughness: 0.62 });
  const collar = new T.Matrix4();
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { collar: { value: collar }, front: { value: front }, back: { value: back } });
    const vary = 'varying vec3 hp; varying vec4 capture; varying vec2 scanUV;\n';
    s.vertexShader =
      vary +
      'attribute vec4 scanColor; uniform mat4 collar;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     hp=position;capture=scanColor;scanUV=uv;
     // Bend the nape into the moving neck instead of turning it with the chin.
     float w = smoothstep(.057,.105,-position.y);
     vec2 axis = position.xz - vec2(0.,.013);
     axis /= max(.025,length(axis));
     float radius = .061 + .012*smoothstep(.092,.142,-position.y);
     radius-=.034*smoothstep(.139,.15,-position.y);
     vec3 socket = vec3(radius*axis.x,position.y+.108+.014*axis.y*smoothstep(.082,.145,-position.y),radius*axis.y-.011);
     transformed = mix(position,(collar*vec4(socket,1.)).xyz,w);
  `,
      );
    s.fragmentShader =
      vary +
      'uniform sampler2D front,back;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec2 eye=vec2(abs(scanUV.x-.505)-.115,scanUV.y-.452);
    float orbital=1.-smoothstep(.23,1.,length(eye*vec2(9.5,21.)));
    vec2 detailUV=scanUV-vec2(.0,eye.y*.20)*orbital;
    vec4 face=texture2D(front,detailUV);
    face.rgb*=1.+.29*orbital;
    vec4 nape=texture2D(back,vec2(.5+hp.x*4.27,.503-hp.y*3.25));
    vec3 baked=pow(capture.rgb,vec3(2.2));
    float hair=1.-smoothstep(.20,.54,capture.r);
    float weight=max(capture.a,smoothstep(.038,.068,-hp.z))*smoothstep(.43,.96,face.a);
    vec3 base=mix(baked,face.rgb,weight);
    float rear=smoothstep(.013,.055,hp.z)*smoothstep(.50,.98,nape.a);
    base=mix(base,nape.rgb,rear*(.86+.14*hair));
    float neck=smoothstep(.063,.116,-hp.y);
    float occlusion=mix(1.,.54,neck);
    diffuseColor.rgb=base*mix(vec3(.84,.735,.695),vec3(.47,.51,.61),hair)*occlusion;
  `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=mix(.73,.59,hair);
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    float sheen=smoothstep(.01,.118,hp.y);
    outgoingLight+=fres*(.12+.44*sheen)*vec3(1.,.76,.46)*(.55+.45*normal.x);
    float cheek=(1.-hair)*smoothstep(.045,.077,-hp.z);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*.84,.40*cheek);
    outgoingLight+=.105*diffuseColor.rgb;
    float wet=pow(max(dot(normal,normalize(vec3(-.44,.83,.36))),0.),11.);
    outgoingLight+=vec3(.088,.077,.063)*wet*(1.-hair);
    outgoingLight+=vec3(.069,.051,.033)*wet*hair;
    float shade=smoothstep(-.088,-.053,hp.z)*(1.-smoothstep(.00,.054,hp.z));
    outgoingLight*=1.-.24*shade*smoothstep(.055,.087,-hp.y);
    outgoingLight*=1.-.16*neck;
    float band=smoothstep(.121,.149,-hp.y);
    outgoingLight*=1.-.38*band;
    #include <opaque_fragment>
  `,
        );
  };
  const head = new T.Mesh(g, mat);
  head.name = 'LEEZY • head';
  head.userData.alignCollar = (neck) => {
    neck.updateMatrix();
    head.parent.updateMatrix();
    head.updateMatrix();
    collar.multiplyMatrices(head.parent.matrix, head.matrix).invert().multiply(neck.matrix);
  };
  head.userData.groom = groom(g, mobile);
  head.add(head.userData.groom);
  return head;
}
