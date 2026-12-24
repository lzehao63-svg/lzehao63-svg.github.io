import * as T from 'three';
import { photo } from './head.js?v=17';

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
      `
      float moisture(vec2 pos) {
        vec2 cell=floor(pos);
        vec3 random=fract(cell.xyx*vec3(.1031,.1030,.0973));
        random+=dot(random,random.yzx+33.33);
        random=fract((random.xxy+random.yxx)*random.zyx);
        vec2 offset=(fract(pos)-.245-.51*random.xy)*vec2(1.1,.91);
        return (1.-smoothstep(.0,.041,dot(offset,offset)))*smoothstep(.65,1.,random.z);
      }
      float roll(float distanceToSeam, float radius) {
        float a=distanceToSeam/radius;
        return 1./(1.+a*a);
      }
      ` +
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
    // The cuff is a 20 mm ribbed surface. Keep a narrow, continuous
    // seam above the forearm despite variance in the scan colour.
    float sleeve=y-.55*ax-1.209;
    float onArm=smoothstep(.48,.83,arm)*smoothstep(.159,.193,ax);
    float cuff=onArm*smoothstep(-.002,.003,sleeve)*(1.-smoothstep(.044,.054,sleeve));
    float piping=1.-smoothstep(.0031,.0047,abs(sleeve-.023));
    float notch=1.-smoothstep(.0007,.0016,abs(sleeve-.037));
    vec3 cuffCloth=ink*(.69+.11*sin(921.*p.x+1372.*p.z));
    base=mix(base,mix(cuffCloth,gold,piping+.63*notch),cuff);
    skin*=1.-cuff;
    base*=1.-.65*onArm*smoothstep(-.036,.006,sleeve)*(1.-smoothstep(.006,.017,sleeve));
    // Bound the knitted cuff to the sock, below the patella. Fade at both
    // borders so the knee stays skin during the kick and follow-through.
    float sock=1.-smoothstep(.449,.453,y);
    if(y<.454) {
      float cable=.077*cos(1200.*ax+733.*p.z);
      float knitRing=.11*cos(1094.*y)*smoothstep(.403,.426,y);
      float stripe=1.-smoothstep(.0033,.0052,abs(y-.433));
      float trimLine=1.-smoothstep(.0008,.0018,abs(y-.422));
      vec3 blackSock=ink*(.80+cable+knitRing);
      base=mix(base,mix(blackSock,gold*(.79+cable),stripe+.70*trimLine),sock);
      skin*=1.-sock;
    }
    if(y<.219) {
      float lace=smoothstep(.25,.48,arm);
      float welt=1.-smoothstep(.0018,.0045,abs(y-.035));
      float ridge=smoothstep(.078,.18,-p.z);
      float channel=roll(y-.064+.23*p.z,.0017)*smoothstep(.02,.088,-p.z);
      float studs=1.-smoothstep(.015,.025,y);
      float suede=.86+.21*sin(354.*p.x+67.*p.y)*ridge+.075*cos(572.*y);
      vec3 cleat=mix(ink*suede,gold*.8,max(max(lace,welt),.63*channel));
      cleat=mix(cleat,vec3(.07,.065,.054),studs);
      base=mix(cleat,base,smoothstep(.162,.217,y));
    }
    float collar=length(vec2(p.x,(y-1.639)*.99))+.16*p.z;
    if(y>1.51&&ax<.14){
      float rear=smoothstep(.00,.043,p.z);
      float band=mix(collar-.067,y-1.601,rear);
      float rib=1.-smoothstep(.005,.013,abs(band));
      base=mix(base,ink*.67,rib);
      base=mix(base,gold*.78,1.-smoothstep(.0013,.0027,abs(band)));
    }
    if(skin>.3&&ax<.126&&y>1.565){
       float shadow=mix(.195,.48,smoothstep(.0,.095,ax)+smoothstep(-.065,.044,p.z));
       base*=min(1.,shadow+.41);
    }
    float logo=max(backDetail*backPrint,detail*badge)*printZone;
    float cloth=(1.-skin)*smoothstep(.90,1.02,y)*(1.-smoothstep(1.553,1.604,y));
    vec2 fp=vec2(ax+.16*p.z,y-.185*ax);
    float fader=1.-smoothstep(.0012,.0034,max(length(dFdx(fp)),length(dFdy(fp))));
    float weave=sin(fp.x*1570.)*cos(fp.y*1390.)*fader;
    vec2 cell=fract((fp.x+fp.yx*vec2(1.,-2.))*28.);
    float panel=step(.50,cell.x)*step(.50,cell.y)+(1.-step(.50,cell.x))*(1.-step(.50,cell.y));
    float stripe=1.-smoothstep(.015,.047,abs(cell.x-.5));
    float emboss=(panel*.65+stripe*.63)*fader;
    float grain=(fract(52.982*fract(dot(floor(fp*1370.),vec2(.06711,.005837))))-.5)*fader;
    float salt=moisture((p.xy+p.z*vec2(.42,.18))*133.);
    float bead=moisture((p.xy+p.z*vec2(.22,.62))*258.);
    float drop=min(1.,salt+bead*.53)*smoothstep(.15,.95,fader);
    // Raglan cut from the neck to the undersleeve, on both sides.
    float armhole=ax-.075-(1.58-y)*.53-.008*sin((1.59-y)*27.);
    float reach=smoothstep(1.328,1.383,y)*(1.-smoothstep(1.545,1.578,y))*cloth;
    float pipingLine=1.-smoothstep(.00045,.00165,abs(armhole-.0038));
    float stitchLine=roll(armhole+.004,.0007)*(.5+.45*sin(y*980.));
    float edge=roll(armhole,.0028);
    float heave=reach*(edge+.42*stitchLine+.23*pipingLine);
    // Layer small radiating folds over the scan's larger creases.
    float side=smoothstep(.092,.190,ax);
    float taper=roll(y-1.36,.133)*cloth;
    float foldY=y-.445*ax+.022*sin(8.*ax+4.*p.z-4.*y);
    float fold=sin(foldY*151.+2.1*sin(y*19.+ax*17.))*.74+sin(foldY*271.+sin(ax*55.))*.19;
    fold*=side*taper;
    float tuck=(y-1.07)+.052*sin(9.*ax-7.*p.z);
    float waist=roll(y-1.098,.078)*cloth;
    float sag=waist*(sin(tuck*178.)*.37+sin(tuck*99.)*.65);
    float warmth=1.-abs(2.*logo-1.);
    float height=cloth*((.000052*weave+.000048*grain)*fader+.000083*emboss+.00068*heave+.00134*fold+.00188*sag);
    height+=.000285*drop+.00029*logo+.00033*cuff*piping+.000058*skin*grain*fader;
    float foil=max(logo,cuff*piping);
    float textile=.75+.29*emboss+.105*weave+.14*grain+.15*fold+.19*sag;
    base*=mix(vec3(.54,.68,.80),vec3(.84,.68,.62),skin);
    base=mix(base,base*textile+vec3(.0018,.0029,.0044)*emboss,(1.-foil)*cloth);
    base*=1.-.52*heave;
    base=mix(base,gold*(.95+.12*grain+.16*weave),pipingLine*reach*.75);
    vec3 gild=gold*(.96+.22*grain+.062*sin(p.x*37.+y*26.)+.05*weave);
    base=mix(base,gild,foil*.55);
    base=mix(base,base*vec3(1.,.893,.56),foil);
    diffuseColor.rgb=base;
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(mix(.58,.53,skin)-.113*foil-.16*drop+.041*weave+.064*grain+.05*emboss,.23,.79);
   `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
    #include <metalnessmap_fragment>
    metalnessFactor=.16*foil;
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    // World-scale surface gradients, following Three.js bumpmap_pars_fragment.
    vec3 ds=dFdx(-vViewPosition),dt=dFdy(-vViewPosition);
    vec3 uGrad=cross(dt,normal),vGrad=cross(normal,ds);
    float jac=dot(ds,uGrad);
    vec3 grad=(uGrad*dFdx(height)+vGrad*dFdy(height))*sign(jac);
    float filterWidth=1.-smoothstep(.0031,.008,max(length(ds),length(dt)));
    normal=normalize(normal-filterWidth*grad/max(1.e-9,abs(jac)));
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    outgoingLight*=1.-.25*smoothstep(1.54,1.64,y)*(1.-smoothstep(.038,.085,ax));
    float graz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    float edgeTop=smoothstep(1.24,1.58,y);
    outgoingLight*=1.-cloth*(1.-foil)*.24;
    outgoingLight+=graz*vec3(1.,.78,.53)*(.11+edgeTop*.48)*(.58+.42*normal.x);
    outgoingLight+=vec3(.39,.62,.91)*graz*(.19+.16*skin)*(.56-.42*normal.x);
    outgoingLight+=vec3(.064,.069,.074)*drop*(.24+edgeTop+.72*skin);
    // Fill from the opposing light banks, masked to the darker folds.
    float shade=1.-smoothstep(.011,.075,outgoingLight.g);
    outgoingLight+=base*vec3(.19,.24,.29)*cloth*shade*(1.-foil);
    // Keep shadowed fingers lit by the same warm bounce as the jaw.
    outgoingLight+=vec3(.068,.028,.016)*shade*skin*arm;
    outgoingLight+=gild*(foil*(.122+.076*(1.-smoothstep(.043,.21,outgoingLight.g)))+.034*warmth);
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
  // The inside of the neckband sits in shadow between the collar and skin.
  const inset = new T.TubeGeometry(path, 80, 0.012, 10, true);
  const lining = new T.Mesh(inset, new T.MeshStandardMaterial({ color: 0x10121b, roughness: 0.91 }));
  lining.scale.set(0.9, 1, 0.92);
  lining.position.y = -0.006;
  group.add(lining);
  const rim = new T.TubeGeometry(path, 80, 0.0022, 6, true);
  const stitch = new T.Mesh(rim, new T.MeshStandardMaterial({ color: 0xd9a752, roughness: 0.52 }));
  stitch.position.y = 0.0074;
  stitch.scale.set(1.046, 1, 1.046);
  group.add(stitch);
  return group;
}
