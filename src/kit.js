import * as T from 'three';
import { photo } from './head.js?v=11';

// Keep both projections in bind space. Skinning moves the folds and lettering
// with the torso. The original neural colour fills the underarms and sides.
export async function matchKit() {
  const [home, away] = await Promise.all([photo('body'), photo('back')]);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { shirtFront: { value: home }, shirtBack: { value: away } });
    const vary = 'varying vec3 restP; varying vec2 projUV; varying vec2 regionMask;\n';
    s.vertexShader =
      vary +
      'attribute vec2 uv1;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    restP=position;projUV=uv;regionMask=uv1;
    float neckLine=1.563+.043*smoothstep(-.086,.054,position.z);
    float under=smoothstep(neckLine,neckLine+.024,position.y)*(1.-smoothstep(.068,.097,abs(position.x)));
    transformed.xz=mix(position.xz,vec2(0.,-.022),.49*under);
  `,
      );
    s.fragmentShader =
      vary +
      'uniform sampler2D shirtFront,shirtBack;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec3 p=restP;
    float y=p.y,ax=abs(p.x);
    float skin=regionMask.x;
    float arm=regionMask.y;
    vec3 base=vColor.rgb;
    vec4 frontTex=texture2D(shirtFront,projUV);
    vec2 backUV=vec2(.5+(p.x+.002)*.765,.156+(1.61-y)*.548);
    vec4 rearTex=texture2D(shirtBack,backUV);
    float detail=smoothstep(.012,.083,-p.z)*smoothstep(.65,.99,frontTex.a)*smoothstep(.225,.264,y);
    detail*=1.-arm*(1.-smoothstep(1.07,1.12,y));
    float frontMatch=1.-smoothstep(.15,.34,abs(frontTex.r-base.r));
    float torso=1.-smoothstep(.14,.187,ax);
    float backDetail=smoothstep(.001,.078,p.z)*smoothstep(.60,.98,rearTex.a)*smoothstep(.9,1.02,y);
    backDetail*=torso*(1.-smoothstep(1.58,1.615,y));
    vec3 gold=vec3(.80,.439,.106);
    vec3 ink=vec3(.008,.0095,.013);
    float printZone=(1.-smoothstep(.097,.125,ax))*smoothstep(1.19,1.25,y)*(1.-smoothstep(1.536,1.56,y));
    float badge=smoothstep(.20,.47,frontTex.r)*smoothstep(.05,.19,frontTex.r-frontTex.b);
    float backPrint=smoothstep(.17,.54,rearTex.r)*smoothstep(.05,.16,rearTex.r-rearTex.b);
    base=mix(base,frontTex.rgb,detail*max(frontMatch,printZone*badge));
    base=mix(base,rearTex.rgb,backDetail*max(1.-smoothstep(.11,.33,abs(rearTex.r-base.r)),printZone));
    if(y>1.06&&y<1.575&&skin<.1){
       if(p.z>0.&&ax<.134&&y>1.16&&y<1.553)
         base=mix(base,rearTex.rgb,backDetail);
       if(p.z<-.03&&ax<.094&&y>1.23&&y<1.48)
         base=mix(base,frontTex.rgb,detail);
    }
    float armPhoto=smoothstep(.53,.78,arm)*smoothstep(1.064,1.11,y)*(1.-smoothstep(1.30,1.36,y))*smoothstep(.44,.83,skin);
    base=mix(base,frontTex.rgb,.44*smoothstep(.72,.98,frontTex.a)*smoothstep(.17,.49,frontTex.r)*armPhoto);
    float sleeve=y-.55*ax;
    if(arm>.75&&y>1.331&&ax>.188&&skin<.23) {
      float piping=1.-smoothstep(.003,.0055,abs(sleeve-1.236));
      base=mix(base,gold,piping);
    }
    if(y<.515&&y>.26){
       base=mix(ink*.76+base*.24,gold,1.-smoothstep(.003,.006,abs(y-.432)));
    }
    if(y<.21) {
      float lace=smoothstep(.24,.49,arm);
      float welt=1.-smoothstep(.003,.006,abs(y-.035));
      base=mix(ink*.9,gold*.82,max(lace,welt));
    }
    float collar=length(vec2(p.x,(y-1.639)*.99))+.16*p.z;
    if(y>1.51&&ax<.14){
      float rear=smoothstep(.00,.043,p.z);
      float band=mix(collar-.067,y-1.601,rear);
      float rib=1.-smoothstep(.005,.013,abs(band));
      base=mix(base,ink*.67,rib);
      base=mix(base,gold*.78,1.-smoothstep(.0013,.0027,abs(band)));
    }
    float grainY=y+ax*.409;
    if(ax>.080&&ax<.265&&y>1.47)base=mix(base,gold*.74,(1.-smoothstep(.001,.0024,abs(grainY-1.636)))*smoothstep(.080,.093,ax));
    if(skin>.3&&ax<.126&&y>1.565){
       float shadow=mix(.195,.48,smoothstep(.0,.095,ax)+smoothstep(-.065,.044,p.z));
       base*=min(1.,shadow+.41);
    }
    float weave=sin(y*1750.)*sin(p.x*1860.+p.z*1417.);
    vec2 cell=fract(p.xy*vec2(126.,139.))-.5;
    vec2 seed=floor(p.xy*vec2(126.,139.));
    float hash=fract(52.982*fract(dot(seed,vec2(.06711,.005837))));
    float drop=(1.-smoothstep(.025,.119,length(cell+vec2(.26,-.3)*(hash-.5))))*smoothstep(.60,.93,hash);
    base*=mix(vec3(.66,.77,.87)*(1.+weave*.13),vec3(.78,.65,.56),skin);
    base=mix(base,base*vec3(.88,.94,1.04),1.-skin);
    float logo=max(backDetail*backPrint,detail*badge)*printZone;
    base=mix(base,base*vec3(1.03,.83,.50),logo);
    diffuseColor.rgb=base;
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(mix(.69,.59,skin)-.14*logo-.26*drop+.025*weave,.23,.9);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    outgoingLight*=1.-.25*smoothstep(1.54,1.64,y)*(1.-smoothstep(.038,.085,ax));
    float graz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    float edge=smoothstep(1.24,1.58,y);
    outgoingLight+=graz*vec3(1.,.79,.52)*(.09+edge*.39)*(.57+.42*normal.x);
    outgoingLight+=vec3(.036,.046,.050)*drop*(.36+edge+skin);
    #include <opaque_fragment>
   `,
        );
  };
  return mat;
}

// A rib-knit collar bridges the head and shirt through the same neck transform.
export function crewNeck() {
  const group = new T.Group();
  const points = [];
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    const z = Math.cos(a),
      x = Math.sin(a);
    points.push(new T.Vector3(x * 0.071, -0.021 + 0.023 * z + 0.006 * (1 - z * z), z * 0.078 - 0.011));
  }
  const path = new T.CatmullRomCurve3(points, true);
  const fabric = new T.TubeGeometry(path, 80, 0.0086, 12, true);
  group.add(new T.Mesh(fabric, new T.MeshStandardMaterial({ color: 0x151721, roughness: 0.77 })));
  const rim = new T.TubeGeometry(path, 80, 0.0022, 6, true);
  const stitch = new T.Mesh(rim, new T.MeshStandardMaterial({ color: 0xd9a752, roughness: 0.52 }));
  stitch.position.y = 0.0074;
  stitch.scale.set(1.046, 1, 1.046);
  group.add(stitch);
  return group;
}
