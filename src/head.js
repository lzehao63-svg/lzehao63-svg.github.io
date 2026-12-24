import { rigLips } from './lips.js?v=17';
import { groom } from './groom.js?v=17';
import { loadSkinDetail, skinPars, transmission } from './skin.js?v=17';
import * as T from 'three';
import { eyewear } from './eyewear.js?v=17';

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
        const top = 623.85 + 24.5 * t * t + 3.5 * t;
        const bottom = 664.1 - 12.1 * t * t + 3.5 * t;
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
  const [data, front, back, skinMap, stroma] = await Promise.all([
    fetch(new URL('../assets/portrait15.bin', import.meta.url)).then((r) => r.arrayBuffer()),
    photo('head'),
    photo('nape'),
    loadSkinDetail(),
    new T.TextureLoader().loadAsync(new URL('../assets/iris15.webp', import.meta.url).href),
  ]);
  // Longitude and polar angle in a procedural eye atlas, sampled as linear data.
  stroma.flipY = false;
  stroma.wrapS = T.RepeatWrapping;
  const g = rigLips(scan(data)),
    mat = new T.MeshStandardMaterial({ roughness: 0.62 });
  const collar = new T.Matrix4();
  const expression = { value: new T.Vector4() };
  const tension = { value: new T.Vector2() };
  const look = { value: new T.Vector3() };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      look,
      expression,
      tension,
      collar: { value: collar },
      front: { value: front },
      stroma: { value: stroma },
      back: { value: back },
      uSkinDetailMap: { value: skinMap },
    });
    const vary =
      'varying vec2 oral; uniform vec4 expression; uniform vec2 tension; varying vec3 hp; varying vec3 localN; varying vec4 capture; varying vec2 scanUV; varying vec3 eyeLocal;\n';
    s.vertexShader =
      vary +
      'attribute vec2 lipRig; attribute vec4 scanColor; uniform mat4 collar; uniform vec3 look;\n' +
      'float sqrFace(float t){return t*t;}\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     hp=position;localN=normal;capture=scanColor;scanUV=uv;
     eyeLocal=(vec4(-(modelViewMatrix*vec4(position,1.)).xyz,0.)*modelViewMatrix).xyz;
     // Measurements are in metres. Keep the condyle and lip corners anchored.
     oral=lipRig;
     float jaw=expression.x,roundLip=expression.y,puff=expression.z,air=expression.w;
     float ax=abs(hp.x);
     float frontal=smoothstep(.057,.089,-hp.z);
     float envelope=frontal*(1.-smoothstep(.053,.082,ax));
     float mouth=1.-smoothstep(.001,.025,abs(hp.x+.0008));
     float lipBand=1.-smoothstep(.003,.023,abs(hp.y+.051));
     float chin=smoothstep(.041,.074,-hp.y);
     float opening=lipRig.x-.17;
     float jawWeight=mix(.85*chin,opening*mouth,lipBand);
     transformed.y-=jaw*envelope*.0064*jawWeight;
     transformed.z+=jaw*envelope*(.0021*chin+.0008*lipBand*lipRig.x);
     transformed.z+=lipRig.y*jaw*mouth*.007*lipRig.x*(1.-lipRig.x);
     transformed.x-=roundLip*hp.x*.20*lipBand*envelope;
     transformed.z-=roundLip*.0043*lipBand*envelope*(.43+.57*mouth);
     transformed.y-=roundLip*.0016*lipBand*(1.-mouth)*envelope;
     float cheek=exp(-sqrFace((ax-.040)*49.)-sqrFace((hp.y+.038)*48.))*frontal;
     transformed.x+=sign(hp.x)*.0032*puff*cheek;
     transformed.z-=.0025*puff*cheek;
     float ala=exp(-sqrFace((ax-.013)*118.)-sqrFace((hp.y+.024)*131.))*frontal;
     transformed.x+=sign(hp.x)*.00155*air*ala;
     transformed.y+=.00074*air*ala;
     float arch=exp(-sqrFace((ax-.023)*40.)-sqrFace((hp.y-.032)*93.))*frontal;
     transformed.y+=.0056*arch*tension.x*(hp.x>0.?1.:.83);
     transformed.x+=sign(hp.x)*.0021*min(tension.x,0.)*arch;
     float pad=exp(-sqrFace((ax-.030)*51.)-sqrFace((hp.y+.002)*89.))*frontal;
     transformed.y+=.0028*pad*tension.y;
     // Bend the nape into the moving neck instead of turning it with the chin.
     // Keep submental skin on the mandible. Only the throat and sides blend into the collar.
     float mandible = smoothstep(.039,.070,-position.z)*(1.-smoothstep(.097,.116,-position.y));
     float w = smoothstep(.072,.122,-position.y)*(1.-mandible);
     vec2 axis = position.xz - vec2(0.,.013);
     axis /= max(.025,length(axis));
     float radius = .055 + .011*smoothstep(.090,.142,-position.y);
     radius-=.034*smoothstep(.139,.15,-position.y);
     vec3 socket = vec3(radius*axis.x,position.y+.108+.014*axis.y*smoothstep(.082,.145,-position.y),radius*axis.y-.009);
     transformed = mix(transformed,(collar*vec4(socket,1.)).xyz,w);
  `,
      );
    s.fragmentShader =
      vary +
      `uniform sampler2D front,back,stroma;
      ${skinPars}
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

    // Use the reference eyelid tilt, with a slightly higher upper lid.
    float upper=626.95+24.2*lidCurve*lidCurve+4.2*lidCurve+(left?.43:-.43)-look.y*.47+3.6*tension.y+1.9*max(-tension.x,0.);
    float lower=661.7-9.*lidCurve*lidCurve+3.5*lidCurve-4.7*tension.y;
    float opening=smoothstep(.064,.081,-hp.z)*(1.-smoothstep(.88,1.02,abs(lidCurve)));
    float aperture=opening*smoothstep(upper-2.2,upper+2.8,px.y)*(1.-smoothstep(lower-3.6,lower+1.65,px.y));
    float lift=3.4*(1.-smoothstep(0.,1.,abs(lidCurve)))*(1.-smoothstep(0.,38.,abs(px.y-628.)))*eyeshell;
    vec4 face=texture2D(front,scanUV+vec2(0.,lift/1428.));
    // Keep the rear projection inside the hairline as the camera orbits the ear.
    float temple=smoothstep(.046,.076,abs(hp.x))*(1.-smoothstep(.005,.061,hp.y));
    vec4 nape=texture2D(back,vec2(.5+hp.x*mix(4.13,3.12,temple),.503-hp.y*3.25));
    vec3 baked=pow(capture.rgb,vec3(2.2));
    float hair=(1.-smoothstep(.2,.55,capture.r))*(1.-smoothstep(.046,.081,-hp.z)*(1.-smoothstep(.017,.058,hp.y)));
    float weight=max(capture.a,smoothstep(.034,.071,-hp.z))*smoothstep(.43,.96,face.a);
    vec3 base=mix(baked,face.rgb,weight);
    // Feather the projection at grazing angles to avoid a hard temple seam.
    float feather = smoothstep(.048,.070,abs(hp.x))*(1.-smoothstep(-.073,-.053,hp.z));
    base=mix(base,baked,.51*feather*(1.-hair));
    float rear=smoothstep(.002,.043,hp.z)*smoothstep(.50,.98,nape.a);
    base=mix(base,nape.rgb,rear*(.86+.14*hair));
    float belowEar=smoothstep(.008,.018,hp.z)*smoothstep(.044,.058,abs(hp.x))*(1.-smoothstep(-.008,.009,hp.y));
    float napeLine=smoothstep(-.041,-.026,hp.y+.13*(hp.z-.011));
    float fade=belowEar*napeLine;
    base=mix(base,vec3(.019,.011,.007),fade);
    hair=max(hair,fade);
    float neck=smoothstep(.070,.126,-hp.y);
    float occlusion=mix(1.,.56,neck*(1.-smoothstep(.048,.084,-hp.z)));
    float lips=1.-smoothstep(.35,1.,length((px-vec2(561.,944.))/vec2(126.,45.)));
    float skin=(1.-hair)*(1.-eyeshell)*(1.-neck)*(1.-lips)*smoothstep(.10,.43,base.r);
    // Preserve fine albedo but keep broad illumination out of the colour map.
    float tissue=(1.-hair)*(1.-eyeshell)*smoothstep(.04,.20,base.r);
    float zone=smoothstep(.041,.079,-hp.z)*smoothstep(.92,1.,face.a);
    vec3 diffused=subdermal(face.rgb,scanUV);
    base=mix(base,diffused,skin*zone*.95);
    vec3 tones=mix(vec3(.783,.743,.726),vec3(1.15,.91,.75),hair);
    diffuseColor.rgb=base*tones*occlusion;
    diffuseColor.rgb*=1.+.24*eyeshell+.34*lips;
    // Soft contact from the fringe above the brows and just below the nose.
    float fringe=smoothstep(.023,.062,hp.y);
    float nasal=length((hp.xy-vec2(0.,-.029))/vec2(.017,.009));
    diffuseColor.rgb*=1.-zone*skin*(.27*fringe+.085*(1.-smoothstep(.25,1.,nasal)));
    diffuseColor.rgb+=zone*lips*vec3(.027,.016,.007);
    // Keep natural shadow detail in the eyelids, brow, nostrils and lip line.
    float midface=smoothstep(.043,.078,-hp.z)*(1.-smoothstep(.043,.076,hp.y))*(1.-smoothstep(.081,.106,-hp.y));
    float soft=max(eyeshell,midface);
    diffuseColor.rgb+=vec3(.017,.014,.011)*soft*(1.-smoothstep(.015,.23,base.r));
    diffuseColor.rgb+=vec3(.027,.0122,.0069)*hair;
    float browShade=smoothstep(.007,.038,hp.y)*(1.-smoothstep(.041,.073,hp.y))*smoothstep(.049,.091,-hp.z);
    diffuseColor.rgb*=1.-.055*browShade;
    vec2 surface=hp.xy+vec2(.53,.17)*hp.z;
    float size=length(fwidth(surface))*1000.;
    vec3 wet=dew(surface*178.,.40)+.52*dew(surface*432.+79.,.44);
    wet*=skin*(1.-smoothstep(.88,1.82,size));
    float water=wet.z;

    vec2 specTiles=randomPair(floor(surface*748.))-.5;
    float forehead=1.-smoothstep(.7,1.,length((hp.xy-vec2(.0,.045))/vec2(.068,.026)));
    float nose=1.-smoothstep(.0,.021,abs(hp.x));
    float sheen=skin*(.69+.17*forehead+.26*nose);
  `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(.62-.23*sheen+.12*hair-.18*lips-.28*water+specTiles.x*.042,.21,.81);
  `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     // Microrelief remains in object space across the head turn.
     vec3 tangent=normalize(vec3(1.,0.,0.)-normal*normal.x);
     vec3 binorm=normalize(cross(normal,tangent));
     vec2 perturb=vec2(-wet.x,wet.y)*.55+skin*specTiles*.021;
     vec4 relief=skinMicro(hp,localN,normal,-vViewPosition);
     float skinDetailCavityTerm=relief.w;
     float amplitude=(.50-.14*forehead-.11*nose)*tissue*(1.-water);
     normal=normalize(normal+relief.xyz*amplitude);
     diffuseColor.rgb*=1.-tissue*(1.-relief.w)*.14;
     float strand=dot(base,vec3(.2126,.7152,.0722));
     vec2 grad=vec2(dFdx(strand),dFdy(strand));
     perturb+=clamp(grad*1.36,vec2(-.24),vec2(.24))*hair;
     normal=normalize(normal+tangent*perturb.x+binorm*perturb.y);
       `,
        )
        .replace('#include <lights_fragment_end>', transmission)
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
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.44+.52*wrap),skin*.235);
    outgoingLight+=warm*(.15+.195*ear+.115*(1.-wrap))*(1.-hair);
    outgoingLight+=side*edge*(.12+.34*hair);
    float spec=pow(max(dot(normal,normalize(vec3(-.49,.43,.78))),0.),47.);
    float sheen2=pow(max(dot(normal,normalize(vec3(.67,.31,.58))),0.),39.);
    outgoingLight+=vec3(1.,.89,.76)*spec*(.036*sheen+.08*lips+.018*hair);
    outgoingLight+=vec3(.56,.75,1.)*sheen2*(.022*sheen+.04*lips+.043*hair);
    outgoingLight+=vec3(1.,.95,.85)*water*(.044+.6*spec+.58*sheen2);
    outgoingLight=mix(outgoingLight,vec3(.019,.011,.008)+min(outgoingLight,vec3(.16))*.19,hair);
    // Thin highlights from the overhead row travel across the damp cheek.
    vec3 glance=reflect(-view,normal);
    float lightBar=pow(max(0.,dot(glance,normalize(vec3(-.74,.54,.44)))),24.);
    float coolBar=pow(max(0.,dot(glance,normalize(vec3(.87,.37,.32)))),36.);
    float wetLobe=mix(.048,.20,water)*skin*skinDetailCavityTerm;
    outgoingLight+=wetLobe*(vec3(1.,.89,.75)*lightBar+vec3(.52,.72,1.)*coolBar);
    // Keep the colour of the original eyelids and lips under the stadium key.
    float noseWing = 1.-smoothstep(.40,1.,length((px-vec2(559.,826.))/vec2(108.,46.)));
    float feature = clamp(.61*eyeshell+.65*lips+.26*noseWing,0.,1.)*midface;
    vec3 fill = (.56+.24*wrap)*base+vec3(.027,.021,.019);
    outgoingLight=mix(outgoingLight,fill,feature);
    // Give the iris its own focus instead of moving the photographed pupil.
    if(eyeshell>.005 && abs(lidCurve)<1.14 && abs(ocular.y)<33.){
      vec3 eyeDir=normalize(eyeLocal);
      vec2 eyeToLens=vec2(-eyeDir.x,eyeDir.y);
      vec2 sight=look.xy+vec2(7.1,3.3)*eyeToLens;
      // Locate the pupil in the fitted orbital tangent plane. The scan UVs
      // have uneven density near the lids, which would distort the limbus.
      vec2 socket=left?vec2(29.87,15.46):vec2(-28.51,15.77);
      vec2 keyPos=(hp.xy*1000.-socket)*vec2(-4.63,4.74)-sight;
      vec2 lensPos=keyPos+eyeToLens*3.1;
      float r=length(lensPos)/25.9;
      float phi=atan(lensPos.y,lensPos.x+1.e-4)*.15915494+.5;
      vec3 mapEye=textureLod(stroma,vec2(phi,.015+min(3.,r)*.141),1.35).rgb;
      float ring=1.-smoothstep(.91,1.085,r);
      float pupil=1.-smoothstep(.40,.50,r);
      vec3 iris=vec3(.042,.023,.012)*(.43+.98*mapEye.b)*(.92-.65*clamp(lensPos.y/24.,-1.,1.));
      iris=mix(vec3(.004,.003,.005),iris,smoothstep(.39,.52,r));
      iris*=1.-.76*smoothstep(.79,.995,r);
      iris+=vec3(.002,.0016,.0016);
      float tarsus=px.y-upper;
      float tear=lower-px.y;
      float edgeEye=smoothstep(.5,1.,abs(lidCurve));
      vec3 sclera=vec3(.219,.182,.166)*(.57+.38*mapEye.rgb);
      sclera*=.96-.61*edgeEye;
      sclera=mix(sclera,vec3(.11,.044,.033),smoothstep(.57,.93,lidCurve));
      vec3 eyeball=mix(sclera,iris,ring);
      eyeball*=.31+.69*smoothstep(0.,21.,tarsus);
      eyeball*=1.-.40*edgeEye;
      // A wet corneal interface reflecting two narrow banks of floodlights.
      vec2 v=keyPos-eyeToLens*11.;
      vec2 l=v-vec2(-6.5,4.45);
      vec2 a=v-vec2(8.,2.9);
      float line=exp(-dot(l,l*vec2(.099,.432)))*(.72+.28*cos(l.x*2.));
      float lamps=.55*line+.20*exp(-dot(a,a*vec2(.14,.22)));
      float sky=smoothstep(-6.,6.,v.y)*(.46+.54*pupil);
      eyeball+=vec3(.013,.018,.023)*sky;
      eyeball+=vec3(.79,.90,1.)*lamps;
      float tearFilm=exp(-.39*(tear-1.)*(tear-1.))*(.016+.042*smoothstep(-.54,.84,lidCurve));
      eyeball+=tearFilm*vec3(.9,.91,1.);
      float lash=(1.-smoothstep(.75,4.,abs(tarsus+1.)))*opening;
      outgoingLight*=1.-.47*lash;
      outgoingLight=mix(outgoingLight,eyeball,aperture);
    }
    float knit=exp(-dot((hp.xy-vec2(0.,.025))*vec2(81.,117.),(hp.xy-vec2(0.,.025))*vec2(81.,117.)));
    // Occlusion under the arc of the fringe, above the brows.
    float bangShade= smoothstep(.014,.067,hp.y) * smoothstep(.047,.085,-hp.z);
    outgoingLight *= 1.-.46*bangShade*skin;
    outgoingLight*=1.-midface*knit*.19*max(-tension.x,0.);
    float jawline=.092-.052*pow(min(1.,abs(hp.x)/.072),1.72);
    float recess=(1.-smoothstep(.045,.087,-hp.z))*smoothstep(.0,.04,-hp.z)*smoothstep(jawline-.01,jawline+.008,-hp.y);
    outgoingLight*=1.-.22*recess;
    // Small local variation from the reference at the cheek. Keep the detail on the mesh.
    // Damp the baked side reflection to keep the oblique cheek lit by the pitch.
    float jawSide=smoothstep(.041,.055,abs(hp.x))*(1.-smoothstep(.058,.068,abs(hp.x)));
    float sideY=1.-smoothstep(.016,.041,abs(hp.y+.016));
    float sideZ=smoothstep(.018,.042,-hp.z)*(1.-smoothstep(.054,.072,-hp.z));
    vec3 cheekLight=vec3(.385,.198,.12)*(.66+.39*wrap);
    outgoingLight=mix(outgoingLight,cheekLight,.36*jawSide*sideY*sideZ*skin);
    float spot=length((px-vec2(330.,702.))/vec2(6.3,7.9));
    outgoingLight*=1.-.61*(1.-smoothstep(.25,1.,spot))*midface;
    // Ease the reflected fill into the throat below the jaw.
    float throat=smoothstep(.089,.109,-hp.y)*(1.-smoothstep(.043,.077,-hp.z));
    outgoingLight=mix(outgoingLight,base*vec3(.35,.33,.32)+.014,throat*.43);
    float band=smoothstep(.113,.141,-hp.y);
    outgoingLight*=1.-.70*band;
    if(oral.y>.5){
      // The recessed inner lip is dark. Catch just the occluded edge of the teeth.
      float edge=abs(oral.x-.5)*2.;
      float dental=1.-smoothstep(.13,.25,oral.x);
      dental*=smoothstep(.40,.83,expression.x)*(1.-smoothstep(.006,.014,abs(hp.x)));
      outgoingLight=vec3(.009,.002,.0025)+vec3(.047,.008,.007)*edge*edge+vec3(.084,.066,.053)*dental;
    }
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

  head.userData.alignCollar = (neck, t, view, act, pace = 0) => {
    const close = view === 'face';
    specs.visible = close && head.userData.wearing !== false;
    const lowerGaze = T.MathUtils.smoothstep(-act.y, 4, 21) * 0.38;
    const shut = lowerGaze + (1 - lowerGaze) * act.blink;
    const crease = act.squint;
    tension.value.set(act.brow, crease);
    expression.value.set(act.jaw, act.round, act.puff, act.volume);
    look.value.set(act.x, act.y, 0);
    if (lids) {
      lids.visible = close && shut > 0.012;
      lids.material.opacity = T.MathUtils.smoothstep(shut, 0.01, 0.22);
      lids.morphTargetInfluences[0] = shut;
    }
    head.userData.groom.userData.follow(t, reduced.matches, pace);
    neck.updateMatrix();
    head.parent.updateMatrix();
    head.updateMatrix();
    collar.multiplyMatrices(head.parent.matrix, head.matrix).invert().multiply(neck.matrix);
  };
  head.userData.groom = groom(g, mobile);
  head.add(head.userData.groom);
  return head;
}
