import * as T from 'three';
import { createStadium } from './stadium.js';
import { createAthlete } from './athlete.js';
import { createBall } from './ball.js';
import { marks, where } from './timeline.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, v) => a + (b - a) * v;
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const V = (...args) => new T.Vector3(...args);
const curve = (...coordinates) => new T.CatmullRomCurve3(coordinates.map((p) => V(...p)));
const track = [
  // A pitch-level reveal, shoulder portrait and the reverse of the shirt.
  curve([0.2, 0.19, -0.82], [0.63, 0.23, -1.33], [1.42, 0.6, -2.7]),
  curve([0.97, 1.46, -0.59], [1.03, 1.61, -0.06], [0.84, 1.7, 0.58]),
  curve([-0.17, 1.37, 0.93], [-0.88, 1.18, 1.92], [-1.58, 0.79, 4.1]),
  // Run, strike, a chase camera that accelerates past the flight path.
  curve([-3.54, 0.64, 1.67], [-3.2, 0.81, 0.09], [-2.6, 0.33, -1.28]),
  curve([1.03, 0.22, -0.63], [0.75, 0.11, -0.2], [0.6, 0.2, 0.42]),
  curve([-1.5, 0.54, 1.95], [-0.85, 0.26, 1.34], [-0.47, -0.08, 1.05], [-0.42, -0.12, 1.41]),
  curve([1.29, 1.24, -19.23], [1.76, 1.52, -18.91], [1.31, 0.77, -17.91], [0.08, 0.35, -16.59]),
];
const v1 = V(),
  v2 = V();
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
export function initMatch(container) {
  const mobile = matchMedia('(max-width:800px)').matches;
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(48, 1, 0.014, 240);
  stage.background = new T.Color(0x050c14);
  stage.fog = new T.FogExp2(0x102433, 0.011);
  const field = createStadium(stage, { mobile }),
    player = createAthlete({ mobile }),
    ball = createBall();
  const ambient = new T.HemisphereLight(0xecf7ff, 0x84968e, 1.7);
  const key = new T.DirectionalLight(0xffe4b2, 2.8);
  key.position.set(5, 7, 4);
  const rim = new T.DirectionalLight(0xbcdafd, 4.3);
  rim.position.set(-1.5, 2, -3);
  const edge = new T.DirectionalLight(0xffedbd, 2.2);
  edge.position.set(-4, 2, 1);
  const contact = shadow(0.38, 0.34, 0.94),
    base = shadow(1.1, 0.65, 0.68),
    fall = shadow(0.96, 2.25, 0.43);
  stage.add(ambient, key, rim, edge, player.root, ball, base, contact, fall);
  const rain = rainfall(stage, mobile);
  const el = renderer.domElement;
  container.replaceChildren(el);
  let targetRatio,
    W = 0,
    H = 0;
  function resize() {
    W = container.clientWidth || innerWidth;
    H = container.clientHeight || innerHeight;
    cam.aspect = W / H;
    targetRatio = Math.min(devicePixelRatio || 1, mobile ? 1.65 : 1.4, Math.sqrt(2200000 / (W * H)));
    renderer.setPixelRatio(targetRatio);
    renderer.setSize(W, H, false);
  }
  resize();

  function frame(t, wall, offset = 0, drift = 0) {
    if (W !== container.clientWidth || H !== container.clientHeight) resize();
    const i = where(t),
      u = clamp((t - marks[i]) / (marks[i + 1] - marks[i])),
      v = mix(u, smooth(u), 0.56);
    const phase =
      t < 8.3
        ? (t / 8.3) * 0.17
        : t < 11.1
          ? 0.17 + (0.3 * (t - 8.3)) / 2.8
          : t < 12.65
            ? 0.47 + (0.13 * (t - 11.1)) / 1.55
            : t < 13.7
              ? 0.6 + (0.105 * (t - 12.65)) / 1.05
              : 0.705 + 0.295 * clamp((t - 13.7) / 5.85);
    player.pose(phase, wall);
    const run = clamp((phase - 0.18) / 0.42);
    const root = player.root.position;
    root.set(-0.16 - 0.47 * (1 - run), 0, 0.32 + 3.08 * (1 - run) - 0.83 * smooth((phase - 0.6) / 0.26));
    base.position.set(root.x, 0.008, root.z - 0.11);
    fall.position.set(root.x - 0.27, 0.007, root.z + 0.38);
    fall.rotation.z = -0.48;
    // About 0.84 s of flight expanded in time. A spinning ball curves toward the right post.
    const f = clamp((t - 12.65) / (17.95 - 12.65)),
      s = f * (1.12 - 0.12 * f),
      after = Math.max(0, t - 17.95);
    const pulse = after ? Math.sin(Math.min(Math.PI, after * 3.9)) * Math.exp(-1.65 * after) * 1.7 : 0;
    ball.position.set(
      2.65 * s + 1.18 * Math.sin(s * Math.PI) - 0.38 * Math.max(0, after - 0.34),
      0.11 +
        1.67 * s +
        3.27 * s * (1 - s) -
        Math.min(1.67, Math.max(0, after - 0.34) ** 2 * 1.52) +
        0.21 * Math.abs(Math.sin(Math.max(0, after - 1.39) * 6)) * Math.exp(-Math.max(0, after - 1.39) * 2.2),
      -19.53 * s - 0.77 * pulse + 1.03 * (1 - Math.exp(-Math.max(0, after - 0.37) * 1.4)),
    );
    ball.rotation.set(-s * 13.8 - after * 1.8, -s * 24.5 - after * 1.24, 0.47 + s * 4.3);
    contact.position.set(ball.position.x, 0.008, ball.position.z);
    contact.material.opacity = 0.87 / (ball.position.y + 0.89) ** 2;
    contact.scale.setScalar(0.95 + ball.position.y * 0.55);
    field.update(wall, pulse);
    rain(wall);
    const pos = track[i].getPointAt(v, v1),
      aim = v2.set(0, 0, 0);
    const narrow = clamp((1.12 - cam.aspect) * 1.6);
    let angle = [39, 34, 42, 49, 39, 49, 60][i],
      roll = 0;
    if (i === 0) {
      aim.set(-0.15, 0.24 + 0.55 * v, 1.05 + v);
      angle += 7 * v + narrow * 15;
    } else if (i === 1) {
      pos.add(root);
      aim.copy(root);
      aim.y = 1.565 - 0.083 * v;
      angle += narrow * 18;
      roll = 0.025;
    } else if (i === 2) {
      pos.add(root);
      aim.copy(root);
      aim.y = 1.36 - 0.45 * v;
      aim.x += 0.32 * v;
      angle += narrow * 16;
    } else if (i === 3) {
      pos.add(root);
      aim.set(root.x, 0.82, root.z - 0.41);
      angle += narrow * 22;
      roll = mix(0.007, -0.077, v);
    } else if (i === 4) {
      pos.z += ball.position.z;
      pos.x += ball.position.x;
      aim.copy(ball.position);
      aim.y += 0.073;
      angle += narrow * 18;
      roll = -0.055;
    } else if (i === 5) {
      pos.add(ball.position);
      aim.copy(ball.position);
      aim.y += 0.07;
      angle += narrow * 19;
      roll = 0.08 * Math.sin(v * 4);
    } else {
      aim.copy(ball.position);
      aim.y += 0.24 * smooth(after - 1);
      angle += narrow * 18;
    }
    const pan = Math.min(0.65, Math.max(0.05, pos.distanceTo(aim) * 0.056));
    pos.x += drift * pan;
    cam.position.copy(pos);
    cam.fov = angle;
    cam.lookAt(aim);
    cam.rotateZ(roll);
    cam.setViewOffset(W, H, offset * W, 0, W, H);
    cam.updateProjectionMatrix();
    renderer.render(stage, cam);
  }
  return { frame, resize, canvas: el };
}
