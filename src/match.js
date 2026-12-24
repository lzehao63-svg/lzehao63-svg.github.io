import { lensAt } from './sequence.js?v=20';
import { applyScissors } from './scissors.js?v=18';
import { applyFinish } from './finish.js?v=18';
import { applyStride } from './stride.js?v=18';
import { performanceAt, breathe, setupDuration } from './performance.js?v=18';
import * as T from 'three';
import { createStadium } from './stadium.js?v=18';
import { createBall } from './ball.js?v=18';

const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, v) => a + (b - a) * v;
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const V = (...args) => new T.Vector3(...args);
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { createPlayer } from './player.js?v=18';
import { matchKit, crewNeck } from './kit.js?v=18';
import { customHead } from './head.js?v=18';
import { sampleStrike, loadMotion } from './motion.js?v=18';
const { PI, cos, sin } = Math;
function shadow(scaleX, scaleZ, alpha) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d'),
    shade = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  shade.addColorStop(0, '#000');
  shade.addColorStop(0.32, '#0009');
  shade.addColorStop(1, '#0000');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(scaleX, scaleZ),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cv),
      transparent: true,
      opacity: alpha,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  return mesh;
}
function rainfall(scene, mobile) {
  const n = mobile ? 480 : 1320;
  const g = new T.BufferGeometry(),
    a = new Float32Array(n * 6);
  for (let i = 0; i < n * 6; i += 6) {
    a[i + 3] = (a[i] = (Math.random() - 0.5) * 25) + 0.011;
    a[i + 4] = (a[i + 1] = Math.random() * 10) + 0.04 + Math.random() * 0.06;
    a[i + 5] = (a[i + 2] = 8 - Math.random() * 31) - 0.004;
  }
  const pos = new T.BufferAttribute(a, 3);
  g.setAttribute('position', pos);
  const drops = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      color: 0xcfe8f9,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  drops.frustumCulled = false;
  scene.add(drops);
  let last = 0;
  return (t) => {
    const dy = Math.min(0.084, Math.max(0, t - last)) * 3.32;
    last = t;
    for (let i = 1; i < a.length; i += 6) {
      const step = a[i] < dy ? dy - 10 : dy;
      a[i] -= step;
      a[i + 3] -= step;
    }
    pos.needsUpdate = true;
  };
}
// Short exposures show fast rain as fine, uneven streaks in the close cameras.
// The local precipitation volume follows the player, with depth testing against
// the shirt and face. Using the match clock keeps reduced-motion frames still.
function closeRain(mobile) {
  const count = mobile ? 1050 : 3250;
  const geo = new T.BufferGeometry();
  let s = 19;
  const rand = () => (s = Math.imul(16807, s) >>> 0) / 4294967296;
  const vertices = new Float32Array(count * 6);
  const drops = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const x = rand() * 4.2 - 2.1,
      y = rand() * 2.4 - 1.2,
      z = rand() * 3.8 - 1.9;
    vertices.set([x, y, z, x, y, z], i * 6);
    const speed = rand();
    drops.set([speed, 0, speed, 1], i * 4);
  }
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3));
  geo.setAttribute('streak', new T.BufferAttribute(drops, 2));
  const material = new T.ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
     uniform float seconds;
     attribute vec2 streak;
     varying float alpha;
     void main(){
        float speed=streak.x;
        vec3 p=position;
        float y=mod(position.y-seconds*(1.31+1.34*speed),2.4)-1.2;
        p.y=y+(.011+.030*speed)*streak.y;
        p.x-=.128*p.y;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=-mv.z;
        alpha=(.12+.19*speed)*(.19+.81*streak.y)*smoothstep(1.25,2.09,d)*(1.-smoothstep(2.38,4.,d));
        gl_Position=projectionMatrix*mv;
     }`,
    fragmentShader: `
    varying float alpha;
    void main(){ gl_FragColor=vec4(.80,.89,1.,alpha*.84); }`,
  });
  const drops3D = new T.LineSegments(geo, material);
  drops3D.frustumCulled = false;
  drops3D.renderOrder = 5;
  return {
    object: drops3D,
    update(active, pos, t) {
      drops3D.visible = active;
      if (active) {
        drops3D.position.copy(pos);
        material.uniforms.seconds.value = t;
      }
    },
  };
}

function squad(scene, gltf, mobile) {
  const men = [];
  const visitors = { shirt: '#e8e9dc', shorts: '#366495', trim: '#174985', name: 'AWAY' };
  const add = (role, index, x, z, turn = PI) => {
    const keeper = role === 'keeper',
      home = role === 'home';
    const player = createPlayer(gltf, {
      lite: true,
      number: index,
      ...(home
        ? { name: 'HOME' }
        : keeper
          ? { name: 'KEEPER', shirt: '#f25925', shorts: '#e44520', trim: '#151928' }
          : visitors),
    });
    player.root.rotation.y = turn;
    const stature = role === 'wall' ? [0.972, 1.03, 0.955, 1.006][men.length] : 1;
    player.root.scale.set(0.94 + (index % 5) * 0.019, stature, 1);

    const spot = shadow(1.5, 0.91, 0.87);
    scene.add(player.root, spot);
    const points = Object.fromEntries(Object.entries(player.restPose).map(([k, p]) => [k, p.clone()]));
    men.push({ player, x, z, role, turn, spot, points });
  };
  // The defensive wall stands 9.15 metres from the spot.
  for (let i = 0; i < 4; i++)
    add('wall', [18, 4, 6, 15][i], -1.91 + i * 0.56, -9.23 - 0.055 * i, PI - 0.12 + i * 0.053);
  add('keeper', 1, 0.46, -17.53);
  add('home', 9, 4.16, -10.5, -0.3);
  add('mark', 5, 4.52, -11.22, PI + 0.37);
  add('home', 17, -5.38, -8.68, 0.25);
  add('mark', 22, -5.82, -9.46, PI - 0.35);
  if (!mobile) {
    add('home', 8, 8.24, -3, 0.8);
    add('mark', 12, 7.9, -6.2, PI + 0.67);
    add('home', 11, -9.1, -2.1, -0.5);
  }
  function update(t, clock, target, near, drill = null) {
    const dive = smooth((t - 0.265) / 0.65),
      drop = smooth((t - 0.85) / 0.47),
      lean = smooth((t + 0.33) / 0.43);
    for (let i = 0; i < men.length; i++) {
      const { player: p, x, z, role, spot, points: b, turn } = men[i];
      const keeper = role === 'keeper',
        barrier = role === 'wall';
      p.root.visible = spot.visible = !near && (!drill || keeper);
      if (!p.root.visible) continue;
      const breath = sin(clock * 2.05 + i * 8.63);
      const r = p.restPose;
      for (const k in r) b[k].copy(r[k]);
      let X = x,
        Z = z,
        Y = 0,
        angle = 0;
      if (keeper && drill) {
        const k = drill.keeper;
        const fly = smooth(k.dive),
          land = smooth((drill.shotAge - 0.72) / 0.55);
        X = k.x;
        const stretch = fly * Math.abs(k.dir),
          lift = clamp((k.height - 0.42) / 1.38);
        angle = k.dir * (1.37 * fly + 0.13 * land * fly);
        Y = (0.24 + lift * 0.66) * stretch * (1 - land) + 0.12 * stretch * land;
        const crouch = (0.125 + 0.013 * breath) * (1 - stretch);
        for (const sign of [-1, 1]) {
          const l = sign === 1 ? 'r' : 'l';
          b[l + 'Elbow'].set(sign * mix(0.405, 0.245, stretch), 1.29 + 0.44 * stretch, -0.115);
          b[l + 'Wrist'].set(sign * mix(0.59, 0.21, stretch), 1.09 + 0.85 * stretch, -0.205);
          b[l + 'Hand'].set(sign * mix(0.68, 0.18, stretch), 1.06 + 0.99 * stretch, -0.22);
          if (!k.dir && drill.shotAge > 0) {
            const high = clamp(k.height / 1.91);
            b[l + 'Hand'].lerp(V(sign * 0.12, 0.55 + high * 1.41, -0.33), fly);
            b[l + 'Wrist'].lerp(V(sign * 0.17, 0.69 + high * 1.1, -0.24), fly);
          }
          b[l + 'Knee'].z -= 0.167 * (1 - stretch);
          b[l + 'Knee'].x += 0.058 * sign;
          b[l + 'Ankle'].x += 0.13 * sign;
          b[l + 'Toe'].x += 0.145 * sign;
        }
        for (const k of Object.keys(b)) if (!/Toe|Ankle|Knee/.test(k)) b[k].y -= crouch;
      } else if (keeper) {
        if (target === 0) {
          b.lElbow.set(-0.32, 1.62, -0.15);
          b.rElbow.set(0.32, 1.62, -0.15);
          for (let sign of [-1, 1]) {
            const side = sign === 1 ? 'r' : 'l';
            b[side + 'Wrist'].set(sign * 0.11, 1.85, -0.22);
            b[side + 'Hand'].set(sign * 0.06, 1.96, -0.2);
          }
          Y = 0.27 * Math.max(0, sin(((t - 0.42) * PI) / 0.85)) * (t < 1.27 && t > 0.42);
          X = x * (1 - dive);
        } else {
          X = x * (1 - dive) + target * (1.36 * dive + 0.39 * drop);
          Y = 0.82 * dive - 0.69 * drop;
          angle = target * 1.43 * dive;
          for (const sign of [-1, 1]) {
            const k = sign === 1 ? 'r' : 'l';
            b[k + 'Elbow'].set(sign * mix(0.425, 0.25, dive), 1.33 + 0.323 * dive, -0.115);
            b[k + 'Wrist'].set(sign * mix(0.62, 0.195, dive), 1.16 + 0.734 * dive, -0.165);
            b[k + 'Hand'].set(sign * mix(0.745, 0.15, dive), 1.1 + 0.955 * dive, -0.18);
            b[k + 'Knee'].z += -0.136 * (1 - dive) + 0.085 * sign * dive;
            b[k + 'Ankle'].x += sign * 0.138;
            b[k + 'Toe'].x += sign * 0.16;
          }
        }
        const squat = 0.105 * (1 - dive) * (0.42 + 0.58 * lean);
        for (let key of Object.keys(b)) if (!/Toe|Ankle|Knee/.test(key)) b[key].y -= squat;
      } else if (barrier) {
        const phase = clamp((t + 0.04 + 0.025 * i) / 0.69);
        Y = 0.32 * 4 * phase * (1 - phase);
        for (const sign of [-1, 1]) {
          const k = sign === 1 ? 'r' : 'l';
          b[k + 'Elbow'].set(sign * 0.235, 1.26, -0.032);
          b[k + 'Wrist'].set(sign * 0.128, 1.062, -0.143);
          b[k + 'Hand'].set(sign * 0.018, 1.006, -0.164);
        }
        b.head.y += breath * 0.006;
        b.crown.x += 0.01 * sin(clock * 0.83 + i * 0.54) + [0.015, -0.017, 0.014, -0.01][i];
        b.crown.z += [-0.01, 0.003, -0.008, 0.005][i];
        b.head.x += 0.007 * sin(clock * 0.66 + i * 1.22);
        b.lElbow.x += 0.026 * sin(i);
        b.rElbow.x += 0.018 * cos(i * 2);
        b.lWrist.y += i === 1 ? 0.13 : 0.03 * i;
        b.rWrist.y += i === 1 ? 0.094 : 0.015 * i;
        if (i === 2) {
          b.lElbow.set(-0.231, 1.21, 0.012);
          b.lWrist.set(-0.24, 1.005, -0.09);
          b.lHand.set(-0.23, 0.904, -0.108);
        }
        if (i === 3) {
          b.rElbow.set(0.22, 1.26, -0.07);
          b.rWrist.set(0.065, 1.39, -0.177);
          b.rHand.set(-0.072, 1.44, -0.149);
        }
      } else {
        const stride = smooth((t + 0.66) / 2);
        X -= Math.sign(x) * stride * 0.78;
        Z -= stride * (role === 'home' ? 1.93 : 1.37);
        for (const sign of [-1, 1]) {
          const k = sign === 1 ? 'r' : 'l',
            leg = sign * sin(t * 10 + i) * sin(PI * stride);
          b[k + 'Knee'].z += leg * 0.14;
          b[k + 'Ankle'].z += leg * 0.29;
          b[k + 'Toe'].z += leg * 0.29;
          b[k + 'Ankle'].y += Math.max(0, leg) * 0.13;
          b[k + 'Toe'].y += Math.max(0, leg) * 0.18;
          b[k + 'Elbow'].x = sign * 0.237;
          b[k + 'Wrist'].x = sign * 0.254;
          b[k + 'Hand'].x = sign * 0.253;
          b[k + 'Wrist'].z -= leg * 0.255;
          b[k + 'Hand'].z -= leg * 0.32;
        }
        b.head.y += breath * 0.006;
      }
      p.root.position.set(X, Y, Z);
      p.root.rotation.set(0, turn, angle, 'YXZ');
      spot.position.set(
        X + (keeper ? (drill ? drill.keeper.dir * drill.keeper.dive * 0.82 : target * dive * 0.77) : 0),
        0.008,
        Z,
      );
      spot.material.opacity = 0.84 - Y * 0.45;
      p.pose(b);
      if (barrier) {
        p.head.rotateY([-0.22, 0.045, 0.16, -0.15][i]);
        p.head.scale.set(1 + 0.082 * cos(i * 3), 0.98 - 0.045 * sin(i * 8), 1);
      }
    }
  }
  return update;
}
function blurredBackground(renderer, scene, player, ball) {
  const target = new T.WebGLRenderTarget(320, 200, { depthBuffer: true });
  const copy = new T.Scene(),
    orth = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new T.ShaderMaterial({
    uniforms: {
      background: { value: target.texture },
      defocus: { value: 1 },
      stepUV: { value: new T.Vector2() },
      film: { value: new T.Vector2() },
      orient: { value: new T.Matrix3() },
    },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
        uniform sampler2D background;
        uniform float defocus;
        uniform vec2 stepUV,film;
        uniform mat3 orient;
        varying vec2 v;
        vec3 rand3(vec2 p){
          vec3 c=fract(p.xyx*vec3(.1031,.1030,.0973));
          c+=dot(c,c.yzx+31.32);
          return fract((c.xxy+c.yzz)*c.zyx);
        }
        // Defocused phone lights and openings on the far stands. Anchor them to
        // the world ray so they track the continuous focal length and pan.
        vec3 standLights(vec2 polar,float freq,float fraction,float size) {
          vec2 grid=polar*freq;
          vec3 h=rand3(floor(grid));
          vec2 delta=(fract(grid)-.5)-.55*(h.xy-.5);
          float radius=size*(.43+.57*h.x);
          float r=length(delta)/radius;
          float disk=1.-smoothstep(.64,1.16,r);
          float intensity=smoothstep(1.-fraction,1.,h.z);
          float halo=exp(-1.51*r*r);
          vec3 tint=mix(vec3(.91,.50,.17),vec3(.52,.76,1.),smoothstep(.37,.55,h.y));
          return tint*intensity*(.64*disk+.36*halo);
        }
        void main(){
          vec3 sum=vec3(0.);
          float weight=0.;
          for(int i=0;i<13;i++){
            float a=float(i)*2.39996;
            vec2 tap=vec2(sin(a),cos(a))*sqrt(float(i))*stepUV;
            vec3 c=texture2D(background,v+tap).rgb;
            float w=1.+2.2*max(c.r,c.b);
            sum+=c*w;weight+=w;
          }
          vec3 bg=sum/weight;
          vec3 ray=normalize(orient*vec3((2.*v-1.)*film,-1.));
          vec2 polar=vec2(atan(ray.x,abs(ray.z)),ray.y);
          float stands=smoothstep(-.022,.018,polar.y)*(1.-smoothstep(.135,.197,polar.y));
          float boxes=exp(-pow(abs(polar.y-.087)*33.,2.));
          vec3 windows=standLights(polar,69.,.36,.177)*.15;
          windows+=standLights(polar+8.74,32.,.48,.146)*(.045+.28*boxes);
          windows+=standLights(polar+.48,128.,.27,.26)*.034;
          float lamp=smoothstep(.074,.57,max(bg.g,bg.r));
          float fade=.56+.44*smoothstep(.50,1.,v.y);
          bg=mix(bg,vec3(dot(bg,vec3(.26,.59,.15))),.2);
          bg*=mix(vec3(.29,.375,.45),vec3(.88,.97,1.),lamp)*fade;
          bg+=windows*stands;
          vec2 uv=(v-.5)*vec2(film.x/film.y,1.);
          float mist=exp(-dot(uv-vec2(-.36,.56),uv-vec2(-.36,.56))*5.4);
          float spill=exp(-dot(uv-vec2(.61,.42),uv-vec2(.61,.42))*4.8);
          bg+=mist*vec3(.072,.048,.032)+spill*vec3(.025,.045,.072);
          gl_FragColor=vec4(bg+vec3(.001,.002,.004),defocus);
          #include <colorspace_fragment>
        }`,
  });
  copy.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return (camera, aspect, close, focus) => {
    if (!close) {
      renderer.render(scene, camera);
      return;
    }
    const w = Math.max(110, Math.round(226 * aspect));
    if (w !== target.width) {
      target.setSize(w, 226);
      material.uniforms.stepUV.value.set(1.16 / w, 1.16 / 226);
    }
    camera.updateMatrixWorld();
    const halfY = Math.tan((camera.fov * PI) / 360);
    material.uniforms.film.value.set(halfY * aspect, halfY);
    material.uniforms.orient.value.setFromMatrix4(camera.matrixWorld);
    const bg = scene.background;
    const hidden = [];
    player.root.visible = false;
    ball.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    // Pull focus as the camera clears the shoulder. Blend two passes
    // at the same camera pose so the stands stay registered in both.
    material.uniforms.defocus.value = 1 - focus;
    if (focus > 0) {
      ball.visible = true;
      renderer.render(scene, camera);
      renderer.autoClear = false;
    }
    for (const part of scene.children)
      if (part.visible && !part.isLight) {
        hidden.push(part);
        part.visible = false;
      }
    player.root.visible = true;
    ball.visible = false;
    scene.background = null;
    renderer.render(copy, orth);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
    ball.visible = true;
    scene.background = bg;
    hidden.forEach((o) => (o.visible = true));
  };
}
export async function initMatch(container) {
  const mobile = matchMedia('(max-width:800px)').matches;
  const [gltf, face, athlete, kit] = await Promise.all([
    new GLTFLoader().loadAsync(new URL('../assets/player.glb', import.meta.url).href),
    customHead(mobile),
    new GLTFLoader().loadAsync(new URL('../assets/athlete.glb', import.meta.url).href),
    matchKit(),
    loadMotion(),
    document.fonts.load('32px Anton'),
  ]);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.027, 260);
  stage.background = new T.Color(0x07121d);
  stage.fog = new T.FogExp2(0x122433, 0.008);
  const field = createStadium(stage, { mobile }),
    player = createPlayer(athlete, { material: kit }),
    ball = createBall();
  // A fine contour only where a boot or leg hides the ball. Render the
  // camera-facing plane just in front of the ball, with inverted depth.
  const occluded = new T.Mesh(
    new T.RingGeometry(0.096, 0.109, 48),
    new T.MeshBasicMaterial({
      color: 0xffedc2,
      depthFunc: T.GreaterDepth,
      depthWrite: false,
      transparent: true,
      opacity: 0.65,
      toneMapped: false,
    }),
  );
  occluded.renderOrder = 12;
  stage.add(occluded);
  const spray = closeRain(mobile);
  player.root.add(spray.object);
  player.head.add(face);
  player.bones.neck.add(crewNeck());
  face.position.set(0, -0.016, -0.009);
  const ambient = new T.HemisphereLight(0xe1f1ff, 0x827363, 1.27);
  const key = new T.DirectionalLight(0xffe3c5, 2.32);
  key.position.set(5, 6, 1);
  const rim = new T.DirectionalLight(0xddefff, 3.15);
  rim.position.set(-2, 3, -4);
  const edge = new T.DirectionalLight(0xffeedb, 2.66);
  edge.position.set(-5, 2, 3);
  const contact = shadow(0.42, 0.39, 0.94),
    base = shadow(1.08, 0.83, 0.73),
    fall = shadow(1.11, 2.9, 0.5);
  const feet = [shadow(0.39, 0.55, 0.85), shadow(0.39, 0.55, 0.85)];
  stage.add(ambient, key, rim, edge, player.root, ball, base, contact, fall, ...feet);
  const crowd = squad(stage, gltf, mobile),
    rain = rainfall(stage, mobile),
    render = blurredBackground(renderer, stage, player, ball);
  const el = renderer.domElement;
  container.replaceChildren(el);
  let software = false;
  let W = 0,
    H = 0;
  function resize() {
    W = container.clientWidth || innerWidth;
    H = container.clientHeight || innerHeight;
    cam.aspect = W / H;
    const gl = renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info');
    const cpu = info && /SwiftShader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    software = !!cpu;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, mobile ? 1.85 : 1.55, Math.sqrt((cpu ? 920000 : 2660000) / (W * H))),
    );
    renderer.setSize(W, H, false);
  }
  resize();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const resting = performanceAt(0, 0, false, true);
  const neckTarget = new T.Quaternion();
  function frame(
    t,
    wall,
    view = 'back',
    pan = 0,
    target = 1,
    progress = 1,
    wearing = false,
    clock = wall,
    setup = -1,
    runner = null,
    story = null,
  ) {
    if (W !== container.clientWidth || H !== container.clientHeight) resize();
    const training = !!runner;
    const duel = runner?.ball ? runner : null;
    const detail = training && runner.zoom && !duel?.kick;
    if (duel) wall = clock = duel.now;
    if (training) {
      player.root.position.set(runner.x, 0, runner.z);
      player.root.rotation.y = runner.yaw;
    } else {
      player.root.position.set(0, 0, 0);
      player.root.rotation.y = 0;
    }
    const shooting = setup >= 0;
    const closePlayer = view === 'face' || view === 'back';
    const waiting = !training && t < -1.6;
    const acting = waiting && (closePlayer || shooting);
    const playhead = shooting ? setup : clock;
    const act = detail ? {} : acting ? performanceAt(playhead, target, shooting, reduced.matches) : resting;
    const b = training
      ? applyStride(player, wall, runner.distance, runner.speed, undefined, runner.turn, duel)
      : sampleStrike(t, player.restPose, !acting);
    if (duel?.trick) applyScissors(player, b, duel);
    if (duel?.kick) {
      const k = duel.kick,
        dx = k.x - duel.x,
        dz = k.z - duel.z;
      applyFinish(
        player,
        b,
        k.t,
        k.foot,
        dx * cos(duel.yaw) - dz * sin(duel.yaw),
        dx * sin(duel.yaw) + dz * cos(duel.yaw),
        duel,
      );
    }
    if (acting) {
      const shoulder = performanceAt(Math.max(0, playhead - 0.135), target, shooting, reduced.matches).volume;
      breathe(b, act.volume, shoulder);
    }
    if (training) {
      const effort = clamp(runner.speed / 5.8);
      neckTarget.setFromEuler(
        new T.Euler(
          -0.06 + 0.054 * effort - (duel && !duel.kick ? 0.105 : 0),
          -0.18 * runner.turn,
          0.026 * runner.turn,
          'YXZ',
        ),
      );
      player.head.quaternion.slerp(neckTarget, 0.81);
      if (detail) {
        // Keep lids and breath alive while the mocap controls the body.
        const a = performanceAt(clock, 0, false, reduced.matches);
        Object.assign(act, {
          ...a,
          x: a.x * 0.34 + runner.turn * 5,
          y: a.y * 0.13,
          jaw: 0.08 + 0.4 * effort + a.volume * 0.1,
        });
      }
    } else player.pose(b);
    if (waiting) {
      const weight = smooth((-t - 1.6) / 0.6);
      const pitch = act.pitch - (view === 'face' && !shooting ? 0.024 * Math.abs(pan) : 0);
      neckTarget.setFromEuler(
        new T.Euler(pitch, act.yaw - (view === 'face' && !shooting ? 0.17 * pan : 0), act.roll, 'YXZ'),
      );
      player.head.quaternion.slerp(neckTarget, weight * (acting ? 0.98 : 0.85));
      if (acting) player.bones.neck.quaternion.slerp(neckTarget, 0.12 * weight);
    }
    face.userData.wearing = wearing && view === 'face' && !shooting;
    face.userData.alignCollar(player.bones.neck, wall, detail ? 'face' : view, act, runner?.speed ?? 0);
    if (training) {
      // Apply the root transform to the shadow anchors only, never to the skeleton twice.
      for (const key of ['hips', 'head', 'lAnkle', 'rAnkle']) {
        b[key].applyQuaternion(player.root.quaternion).add(player.root.position);
      }
    }
    const root = b.hips,
      head = b.head;
    base.position.set(root.x, 0.008, root.z);
    fall.position.set(root.x - 0.5, 0.007, root.z + 0.66);
    fall.rotation.z = -0.68;
    [b.lAnkle, b.rAnkle].forEach((p, i) => {
      feet[i].position.set(
        p.x - Math.sin(player.root.rotation.y) * 0.08,
        0.01,
        p.z - Math.cos(player.root.rotation.y) * 0.08,
      );
      feet[i].rotation.z = -player.root.rotation.y;
      feet[i].material.opacity = 0.86 * (1 - clamp((p.y - 0.12) * 3));
    });
    // A 19.5 m free kick. The near wall forces the left shot over a jumping defender.
    const f = clamp(t / 0.884),
      s = f * (1.1 - 0.1 * f),
      after = Math.max(0, t - 0.884),
      y = target < 0 ? 1.87 : target > 0 ? 1.78 : 1.72;
    const x = target * 2.65,
      pulse = after && target ? Math.sin(Math.min(PI, after * 5.2)) * Math.exp(-2.2 * after) * 1.67 : 0;
    const height = 0.11 + (y - 0.11) * s + (target === -1 ? 5.98 : target === 0 ? 5.94 : 3.67) * s * (1 - s);
    ball.position.set(
      x * s + target * 0.88 * sin(s * PI) - 0.31 * target * clamp((after - 0.18) * 1.5),
      Math.max(
        0.11,
        height -
          Math.min(y - 0.11, Math.max(0, after - 0.12) ** 2 * 4.8) +
          0.17 * Math.abs(sin(Math.max(0, after - 0.713) * 10)) * Math.exp(-Math.max(0, after - 0.713) * 3),
      ),
      -19.53 * s - 0.77 * pulse + 1.03 * (1 - Math.exp(-Math.max(0, after - 0.3) * 2)),
    );
    if (target === 0 && t >= 0.76) {
      const u = Math.max(0, t - 0.76);
      ball.position.set(
        -0.782 * u,
        0.11 + Math.abs(cos(u * 2.71)) * 1.98 * Math.exp(-0.8 * u),
        -17.05 + 3.44 * (1 - Math.exp(-1.4 * u)),
      );
    }
    ball.rotation.set(-s * 14.1 - after * 1.8, -s * 25.1 - after * 1.24, 0.47 + s * 4.3);
    if (duel) {
      const { x, y, z, rx, ry, rz } = duel.ball;
      ball.position.set(x, y, z);
      ball.rotation.set(rx, ry, rz);
    }
    contact.position.set(ball.position.x, 0.009, ball.position.z);
    contact.material.opacity = 0.88 / (ball.position.y + 0.89) ** 2;
    contact.scale.setScalar(0.95 + ball.position.y * 0.55);
    const aim = V(),
      pos = V(),
      p = ball.position,
      narrow = clamp((1.25 - cam.aspect) * 1.35),
      sweep = pan * 0.45 + sin(wall * 0.42) * 0.1;
    let lens = 33,
      close = false;
    const z = 1 - progress;
    if (training) {
      if (detail) {
        const theta = runner.camYaw + 0.285;
        aim.set(runner.x, 1.64 + 0.25 * (head.y - 1.72) - 0.041 * narrow, runner.z);
        pos.copy(aim).add(V(-2.36 * sin(theta), 0.016, -2.36 * cos(theta)));
        lens = 15.3 + 8.5 * narrow;
        close = true;
      } else if (duel) {
        const a = duel,
          touch = duel.ball,
          flight = Math.max(0, a.shotAge),
          range = Math.hypot(a.x - touch.x, a.z - touch.z);
        const track = smooth((flight - 0.036) / 0.67);
        // Hold the goal in frame after a miss instead of following the ball into the stand.
        const focusZ = Math.max(-20.3, touch.z);
        const focusX = touch.z < -18 ? Math.max(-4.7, Math.min(4.7, touch.x)) : touch.x;
        if (duel.replay) {
          // A second camera on the recorded attempt, preserving every bounce.
          const f = smooth((a.shotAge + 0.1) / 0.72);
          const sign = (a.kick?.goal ?? 2) > 0 ? -1 : 1;
          const originX = a.kick?.x ?? a.x,
            originZ = a.kick?.z ?? a.z;
          const standoff = 7.8 + 3.7 * narrow;
          pos.set(originX + sign * standoff, 1.28 + 2.5 * f, originZ + 0.91 - 3.35 * f);
          aim.set(
            mix(a.x, focusX, 0.42 + 0.58 * f),
            mix(0.83, touch.y, 0.86 * f),
            mix(a.z, focusZ, 0.36 + 0.64 * f),
          );
          lens = 27 + narrow * 11 + f * 4;
        } else if (duel.tele) {
          const x = mix(a.x, focusX, 0.28 + 0.65 * track);
          const z = mix(a.z, focusZ, 0.28 + 0.65 * track);
          // A diagonal high camera for portrait screens, a lower sideline lens on desktop.
          const depth = Math.max(4, 18 + z);
          const slope = Math.max(-0.55, Math.min(0.55, x / depth));
          const lead = clamp(depth / 21) * (1 - track);
          pos.set(x - 13 + 11.2 * narrow + slope * 12 * narrow, 6.9 + 2.2 * narrow, z + 9.1 + 4.5 * narrow);
          aim.set(x - slope * 3 * narrow, 1.04 + touch.y * 0.22, z - 0.8 - (4.4 - 0.65 * narrow) * lead);
          lens = 34.5 + narrow * 16;
        } else {
          // Steady long-lens follow, easing towards the ball after contact.
          const space = clamp(a.speed / 5.8);
          const gap = clamp((range - 1.05) / 4.1) * (1 - track);
          const trackX = reduced.matches ? a.x : a.camX;
          const trackZ = reduced.matches ? a.z : a.camZ;
          const ahead = clamp((a.z + 18) / 18);
          const tx = mix(a.x, touch.x, 0.24 + 0.26 * gap);
          const tz = mix(a.z, touch.z, 0.24 + 0.26 * gap);
          const wide = gap * Math.min(10, range * 0.71);
          const cameraZ = mix(trackZ + 5.5 + narrow * 0.82, Math.max(-10.6, touch.z + 8.4), track);
          // Point the shoulder camera down the line to goal, even on a narrow pitch view.
          const depth = Math.max(3, 18 + a.z),
            shift = Math.max(-0.48, Math.min(0.48, a.x / depth));
          const shoulder = 2.55 - 1.36 * narrow;
          pos.set(
            mix(trackX + shoulder + shift * (5.6 + narrow * 0.82), focusX * 0.38, track),
            3.18 + 0.94 * space + 0.52 * narrow + wide * 0.74 + track * 0.55,
            cameraZ + wide * (1 - track),
          );
          aim.set(
            mix(tx - 1.1 * shift + 0.54 + 0.15 * narrow, focusX * 0.82, track),
            mix(1.24 - 0.16 * narrow + 0.26 * space, Math.max(0.76, touch.y * 0.76), track),
            mix(tz - 0.76 - 0.53 * ahead, focusZ - 0.58, track),
          );
          lens =
            38 +
            11 * narrow +
            space * 2.4 +
            track * (2 + 18 * narrow) +
            narrow * (1 - track) * 21 * clamp((15 - depth) / 10);
        }
      } else {
        const space = runner.speed / 4.6;
        const trackX = reduced.matches ? runner.x : runner.camX;
        const trackZ = reduced.matches ? runner.z : runner.camZ;
        pos.set(trackX + 0.28, 1.82 + 0.41 * space, trackZ + 4.76 + 0.52 * space);
        aim.set(runner.x, 1.03 + 0.16 * narrow, runner.z - 0.34);
        lens = 34 + 8 * narrow;
      }
    } else if (view === 'face') {
      const turn = -pan * 0.954 + 0.042 * sin(wall * 0.44);
      const distance = 1.9 + 0.38 * z;
      // Pivot on the middle of the face, not on the neck.
      const fx = 0.007,
        fz = -0.048,
        bearing = -0.082 + turn + 0.28 * z;
      pos
        .copy(head)
        .add(
          V(
            fx - Math.sin(bearing) * distance,
            -0.098 + 0.03 * z - 0.014 * narrow + 0.043 * Math.abs(pan),
            fz - Math.cos(bearing) * distance,
          ),
        );
      aim.copy(head).add(V(fx, -0.021 - 0.019 * narrow, fz));
      lens = Math.max(10.9 + narrow * 5.28 + Math.abs(pan) * narrow * 0.48, 7.61 / cam.aspect);
      if (shooting) {
        // A single long lens dolly. Aim follows the sternum, leaving room for
        // the chin to move and the jersey to rise independently of the lens.
        const q = smooth(setup / setupDuration);
        const azimuth = 0.35 - 0.38 * q;
        const range = 2.42 - 0.39 * q;
        const anchor = V(root.x - 0.027, root.y + 0.745, root.z - 0.09);
        const drift = 0.0012 * sin(setup * 3.2);
        pos.copy(anchor).add(V(-sin(azimuth) * range, -0.09 + 0.115 * q + drift, -cos(azimuth) * range));
        aim.copy(anchor).add(V(-0.009 * (1 - q), -0.05 + 0.034 * q - 0.031 * narrow, 0.015));
        lens = Math.max(10.4 - 1.22 * q + narrow * 5.65, 7.28 / cam.aspect);
      }
      close = true;
    } else if (view === 'back') {
      pos.copy(root).add(V(-0.49 + 0.69 * sweep - z * 0.57, 0.155 + z * 0.27, 1.97 + 0.76 * z));
      aim.copy(root);
      aim.y = 1.543;
      aim.x += 0.018 * pan;
      lens = 22.3 + narrow * 13.4;
      close = true;
    } else if (view === 'wide') {
      const track = smooth((t + 0.31) / 1.35);
      pos.set(-30 + 7 * narrow, 13 + 3 * narrow, 3 + 2.25 * sweep + 16 * narrow);
      aim.set(-0.35 + target * track, 0.89, -7.9 - 6.5 * track + 0.55 * narrow * (1 - track));
      lens = (32 + z * 4 - 10 * track) * (1 + narrow * 0.98);
    } else if (view === 'tunnel') {
      pos.set(-0.18 + 0.27 * sweep, 2.87, 0.92 + z * 0.2);
      aim.set(0, 0.82, -18);
      lens = Math.max(18 + z * 1.8, (2 * Math.atan(0.24 / cam.aspect) * 180) / PI);
    } else if (view === 'aim') {
      pos.set(-0.67 + 0.38 * sweep, 1.75 + 0.55 * z, 6.46 + z * 2.35 + narrow * 1.35);
      aim.set(-0.18 - 1.2 * narrow, 0.95, -5.9);
      lens = 26 + narrow * 34;
    } else if (view === 'run') {
      pos.copy(root).add(V(-5.2, 0.24, -2.5 + sweep * 0.4 + z * 1.65));
      aim.copy(root);
      aim.z -= 0.51;
      aim.y = 0.9;
      lens = 25 + 26 * narrow;
    } else if (view === 'boot') {
      pos.set(1.42, 0.29, -0.47 + sweep);
      aim.set(-0.145, 0.255, 0);
      lens = 27 + narrow * 15;
    } else if (view === 'net') {
      if (t < 0.52) {
        pos.set(3.19, 1.16, -19.2);
        aim.set(0.28, 1.01, -3.4);
        lens = 61 + narrow * 28;
      } else {
        pos.set(1.14 * (target || 1), 1.02, -18.77);
        aim.copy(p);
        aim.y += 0.025;
        lens = 46 + narrow * 19;
      }
    } else if (view === 'chase') {
      pos.copy(p).add(V(-0.68 * (target || 1), 0.095, 1.45));
      aim.copy(p);
      aim.y += 0.06;
      lens = 46 + narrow * 22;
    } else if (view === 'save') {
      pos.set(-2.97, 1.27, -13.66);
      aim.set(0.16, 1.54, -17.31);
      lens = 35 + narrow * 21;
    } else if (view === 'line') {
      pos.set(-4.55, 1.17, -16.1);
      aim.set(0.35, 1.18, target === 0 ? -17.05 : -15.74);
      lens = 58 + 29 * narrow;
    } else {
      const w = smooth((t - 0.015) / 0.98);
      pos.set(-1.77 + sweep, -0.23 * w + 1.74, 6.8 - w * 4.28);
      aim.set(-0.48 * (1 - w) + 0.57 * p.x * w, 1.02 + w * 0.31, -1.9 - 14.9 * w);
      lens = 31 + narrow * 35 - w * 13;
      pos.x += w * 4.05;
    }
    if (story !== null) {
      const shot = lensAt(story, cam.aspect, root, ball.position, pos, aim);
      close = shot.close;
      lens = shot.lens;
      cam.setViewOffset(W, H, W * shot.offsetX, H * shot.offsetY, W, H);
    } else if (cam.view?.enabled) cam.clearViewOffset();
    // A bank of cool stadium lamps, a warmer key and an edge light from the tunnel.
    const portrait =
      story === null
        ? Number(view === 'face' || detail)
        : smooth((story - 1.41) / 0.79) * (1 - smooth((story - 3.79) / 0.85));
    const focus = story === null ? 0 : smooth((story - 4.28) / 0.62);
    if (close) {
      ambient.intensity = T.MathUtils.lerp(1.29, 0.72, portrait);
      ambient.color.setHex(0xc9ddff);
      ambient.groundColor.setHex(0x8a7166);
      key.position.set(4.0, 5.8, T.MathUtils.lerp(4.0, -3.6, portrait));
      key.color.setHex(0xffead7);
      key.intensity = T.MathUtils.lerp(2.58, 2.35, portrait);
      rim.position.set(-4.3, 2.65, T.MathUtils.lerp(-4.7, 0.42, portrait));
      rim.color.setHex(0x97c7ff);
      rim.intensity = T.MathUtils.lerp(4.52, 3.63, portrait);
      edge.position.set(2.2, 3.1, T.MathUtils.lerp(-3.7, 4.8, portrait));
      edge.color.setHex(0xffddaa);
      edge.intensity = T.MathUtils.lerp(3.92, 4.48, portrait);
    }
    if (close && focus > 0) {
      ambient.intensity = T.MathUtils.lerp(ambient.intensity, 1.27, focus);
      rim.intensity = T.MathUtils.lerp(rim.intensity, 3.15, focus);
      key.intensity = T.MathUtils.lerp(key.intensity, 2.32, focus);
      edge.intensity = T.MathUtils.lerp(edge.intensity, 2.66, focus);
      ambient.color.lerp(new T.Color(0xe1f1ff), focus);
      ambient.groundColor.lerp(new T.Color(0x827363), focus);
      key.color.lerp(new T.Color(0xffe3c5), focus);
      rim.color.lerp(new T.Color(0xddefff), focus);
      edge.color.lerp(new T.Color(0xffeedb), focus);
      key.position.lerp(V(5, 6, 1), focus);
      rim.position.lerp(V(-2, 3, -4), focus);
      edge.position.lerp(V(-5, 2, 3), focus);
    } else if (!close) {
      ambient.color.setHex(0xe1f1ff);
      ambient.groundColor.setHex(0x827363);
      ambient.intensity = 1.27;
      rim.intensity = 3.15;
      key.intensity = 2.32;
      edge.intensity = 2.66;
      key.color.setHex(0xffe3c5);
      rim.color.setHex(0xddefff);
      edge.color.setHex(0xffeedb);
      key.position.set(5, 6, 1);
      rim.position.set(-2, 3, -4);
      edge.position.set(-5, 2, 3);
    }
    crowd(t, wall, target, (close && !focus) || (training && !duel), duel);
    ball.visible = contact.visible = !training || (!!duel && !detail);
    if (duel) field.update(wall, duel.net, duel.netX, duel.netY);
    else field.update(wall, pulse, x, y);
    rain(wall);
    cam.position.copy(pos);
    cam.fov = lens;
    cam.lookAt(aim);
    cam.updateProjectionMatrix();
    spray.update(close, detail ? V(0, 1.64, 0) : aim, wall);
    // Keep the silhouette through the cut to the tracking camera.
    face.userData.groom.visible = close || cam.position.distanceTo(head) < 12;
    face.userData.groom.children[0].visible = close || cam.position.distanceTo(head) < 4;
    occluded.visible = !!duel && !detail && !duel.replay && duel.shotAge < 0;
    if (occluded.visible) {
      occluded.quaternion.copy(cam.quaternion);
      occluded.position
        .copy(ball.position)
        .addScaledVector(V().subVectors(cam.position, ball.position).normalize(), 0.116);
    }
    render(cam, cam.aspect, close, focus);
    if (story !== null) {
      const screen = ball.position.clone().project(cam);
      return [(1 + screen.x) * 0.5, (1 - screen.y) * 0.5];
    }
    if (duel && duel.charging) {
      const target = V(
        duel.aim * (2.69 + 1.2 * clamp((duel.power - 0.78) / 0.22)),
        0.25 + 2 * clamp((duel.power - 0.3) / 0.7),
        -18,
      ).project(cam);
      return [(1 + target.x) * 50, (1 - target.y) * 50];
    }
    if (view === 'tunnel') {
      return [-1, 0, 1].map((d) => {
        const c = V(2.65 * d, 1.79, -18).project(cam);
        return [(1 + c.x) * 50, (1 - c.y) * 50];
      });
    }
  }
  return { canvas: el, frame, resize, software };
}
