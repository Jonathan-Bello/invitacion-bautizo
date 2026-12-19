import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  SphereGeometry,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  Shape,
  ShaderMaterial,
  Vector3,
} from "three";
import { createCanvas, createLoop, rand } from "./kit";

// Ala angulosa: solo líneas rectas, como una paloma low poly de N64
function wingShape(): Shape {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.3, 0.12);
  s.lineTo(0.42, 0.55);
  s.lineTo(0.3, 0.7);
  s.lineTo(0.34, 1.05);
  s.lineTo(0.16, 0.95);
  s.lineTo(0.08, 1.3);
  s.lineTo(-0.04, 1.0);
  s.lineTo(-0.28, 0.82);
  s.lineTo(-0.2, 0.4);
  s.lineTo(-0.5, 0.1);
  s.closePath();
  return s;
}

// Criatura voladora original (avecita low poly): cuerpo redondo, ojos grandes,
// penacho dorado, alas cortas y patas naranjas. Sustituye a la paloma SVG.
function buildDove() {
  const body = new MeshLambertMaterial({
    color: 0xcfe6ff,
    flatShading: true,
    emissive: 0x8fb4e6,
    emissiveIntensity: 0.3,
  });
  const belly = new MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
    emissive: 0xbcd4f0,
    emissiveIntensity: 0.3,
  });
  const wingMat = new MeshLambertMaterial({
    color: 0x9fc8f5,
    flatShading: true,
    side: DoubleSide,
    emissive: 0x6f9fdc,
    emissiveIntensity: 0.3,
  });
  const gold = new MeshLambertMaterial({
    color: 0xf2c230,
    flatShading: true,
    emissive: 0x8a5a00,
    emissiveIntensity: 0.45,
  });
  const orange = new MeshLambertMaterial({
    color: 0xf0883a,
    flatShading: true,
    emissive: 0x7a3a10,
    emissiveIntensity: 0.3,
  });
  const dark = new MeshLambertMaterial({ color: 0x1d2e5d, flatShading: true });
  const eyeWhite = new MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
  });

  const dove = new Group();

  const torso = new Mesh(new IcosahedronGeometry(0.55, 1), body);
  torso.scale.set(1, 1.08, 0.9);
  dove.add(torso);

  const tummy = new Mesh(new IcosahedronGeometry(0.4, 1), belly);
  tummy.scale.set(0.95, 1, 0.6);
  tummy.position.set(0, -0.18, 0.3);
  dove.add(tummy);

  // Penacho: tres conitos dorados
  for (const [x, rz, h] of [
    [-0.16, 0.45, 0.34],
    [0, 0, 0.44],
    [0.16, -0.45, 0.34],
  ] as const) {
    const feather = new Mesh(new ConeGeometry(0.07, h, 4), gold);
    feather.position.set(x, 0.62 + h / 2 - 0.05, 0);
    feather.rotation.z = rz;
    dove.add(feather);
  }

  // Cara: ojos enormes con pupilas que miran a la cámara, y pico corto
  const face = new Group();
  face.position.set(0, 0.16, 0.42);
  const eyes: { lid: Mesh; pupil: Mesh }[] = [];
  for (const x of [-0.2, 0.2]) {
    const eye = new Mesh(new SphereGeometry(0.17, 10, 8), eyeWhite);
    eye.position.set(x, 0, 0);
    face.add(eye);
    const pupil = new Mesh(new SphereGeometry(0.085, 8, 6), dark);
    pupil.position.set(x, 0, 0.13);
    face.add(pupil);
    eyes.push({ lid: eye, pupil });
  }
  const beak = new Mesh(new ConeGeometry(0.1, 0.22, 4), orange);
  beak.rotation.x = Math.PI / 2;
  beak.rotation.z = Math.PI / 4;
  beak.position.set(0, -0.2, 0.06);
  face.add(beak);
  dove.add(face);

  // Patitas
  for (const x of [-0.2, 0.2]) {
    const foot = new Mesh(new ConeGeometry(0.09, 0.26, 3), orange);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(x, -0.62, 0.12);
    dove.add(foot);
  }

  // Alas cortas, planas, en el plano de la pantalla
  const wingGeo = new ExtrudeGeometry(wingShape(), { depth: 0.03, bevelEnabled: false });
  const makeWing = (side: 1 | -1) => {
    const pivot = new Group();
    pivot.position.set(0.52 * side, 0.02, 0);
    pivot.scale.x = side;
    const mesh = new Mesh(wingGeo, wingMat);
    mesh.scale.set(0.62, 0.62, 1);
    mesh.rotation.z = -Math.PI / 2;
    pivot.add(mesh);
    dove.add(pivot);
    return pivot;
  };
  const wingR = makeWing(1);
  const wingL = makeWing(-1);

  return {
    dove,
    beak,
    wingR,
    wingL,
    eyes,
    dispose() {
      dove.traverse((o) => {
        const m = o as Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      [body, belly, wingMat, gold, orange, dark, eyeWhite].forEach((m) => m.dispose());
    },
  };
}

const TRAIL = 60;
const TRAIL_VERT = /* glsl */ `
  attribute float aLife;
  uniform float uDpr;
  varying float vLife;
  void main() {
    vLife = aLife;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aLife * 16.0 * uDpr;
  }
`;
const TRAIL_FRAG = /* glsl */ `
  precision mediump float;
  varying float vLife;
  void main() {
    // estrellita cuadrada: casi sin transparencia, estilo pixel
    vec2 p = abs(gl_PointCoord - 0.5);
    if (max(p.x, p.y) > 0.28) discard;
    gl_FragColor = vec4(1.0, 0.86, 0.45, min(1.0, vLife * 2.0));
  }
`;

// Paloma low poly (estilo Rareware) que cruza la portada, deja estela dorada y se
// posa junto a la foto. Sustituye a la paloma SVG.
// Trabaja en píxeles de la portada: 1 unidad = 1 px en el plano z = 0.
export function mountDove(host: HTMLElement, anchor: HTMLElement, hero: HTMLElement) {
  const stage = createCanvas(host, "dove-3d", 1.5);
  if (!stage) return null;

  const FOV = 30;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, stage.width / stage.height, 10, 5000);
  scene.add(new AmbientLight(0xffffff, 1.2));
  const key = new DirectionalLight(0xfff6df, 2.1);
  key.position.set(-0.4, 0.8, 1);
  scene.add(key);

  const { dove, beak, wingR, wingL, eyes, dispose: disposeDove } = buildDove();
  dove.visible = false;
  scene.add(dove);

  // Estela
  const positions = new Float32Array(TRAIL * 3);
  const lives = new Float32Array(TRAIL);
  const velocities = new Float32Array(TRAIL * 2);
  const trailGeo = new BufferGeometry();
  trailGeo.setAttribute("position", new BufferAttribute(positions, 3));
  trailGeo.setAttribute("aLife", new BufferAttribute(lives, 1));
  trailGeo.boundingSphere = null;
  const trailMat = new ShaderMaterial({
    vertexShader: TRAIL_VERT,
    fragmentShader: TRAIL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uDpr: { value: stage.renderer.getPixelRatio() } },
  });
  const trail = new Points(trailGeo, trailMat);
  trail.frustumCulled = false;
  scene.add(trail);
  let trailCursor = 0;

  let W = stage.width;
  let H = stage.height;
  // píxeles de la portada (origen arriba a la izquierda) -> mundo
  const toWorld = (px: number, py: number, out = new Vector3()) =>
    out.set(px - W / 2, H / 2 - py, 0);

  const FLIGHT = 3.4;
  let flightStart = -1;
  let size = 46;
  const startPos = new Vector3();
  const ctrl = new Vector3();
  const endPos = new Vector3();

  const layout = () => {
    W = stage.width;
    H = stage.height;
    camera.aspect = W / H;
    camera.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();
    // La pieza mide 1 unidad; con las alas abiertas ocupa unas 2.8
    size = Math.max(60, Math.min(92, W * 0.17));
    dove.scale.setScalar(size);
    // Destino estable: esquina superior derecha de la foto (el SVG se anima, no sirve de guía)
    const photo = anchor.getBoundingClientRect();
    const h = hero.getBoundingClientRect();
    const ax = Math.min(W - size * 1.6, photo.right - h.left - size * 0.2);
    const ay = Math.max(size * 1.1, photo.top - h.top + size * 0.15);
    toWorld(ax, ay, endPos);
    toWorld(-size * 2, Math.min(H * 0.55, 480), startPos);
    toWorld(W * 0.4, size * 0.3, ctrl);
  };

  let wantLaunch = document.documentElement.dataset.invitation === "open";
  const onOpen = () => {
    window.setTimeout(() => (wantLaunch = true), 1300);
  };
  document.addEventListener("invitation:open", onOpen);

  let hop = -1;
  const onPoke = (e: PointerEvent) => {
    if (!landed) return;
    const r = hero.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const wx = px - W / 2;
    const wy = H / 2 - py;
    if (Math.hypot(wx - dove.position.x, wy - dove.position.y) < size * 1.1) {
      hop = 0;
      document.dispatchEvent(new CustomEvent("plumin:poke"));
    }
  };
  window.addEventListener("pointerdown", onPoke);

  let talking = false;
  let landed = false;
  const onTalk = (e: Event) => {
    talking = !!(e as CustomEvent<boolean>).detail;
  };
  document.addEventListener("dialog:talking", onTalk);

  const tmp = new Vector3();
  const loop = createLoop(hero, (t, dt) => {
    if (wantLaunch && flightStart < 0) {
      wantLaunch = false;
      layout();
      flightStart = t;
      dove.visible = true;
    }

    if (flightStart >= 0) {
      const u = Math.min(1, (t - flightStart) / FLIGHT);
      const e = 1 - Math.pow(1 - u, 2.2);
      tmp.copy(startPos).multiplyScalar((1 - e) * (1 - e));
      tmp.addScaledVector(ctrl, 2 * (1 - e) * e);
      tmp.addScaledVector(endPos, e * e);
      const hover = u >= 1 ? Math.sin(t * 1.7) * size * 0.08 : 0;
      const prevX = dove.position.x;
      const prevY = dove.position.y;
      dove.position.set(tmp.x, tmp.y + hover, 0);

      const vx = dove.position.x - prevX;
      const vy = dove.position.y - prevY;
      const moving = u < 1;
      if (!moving && !landed) {
        landed = true;
        document.dispatchEvent(new CustomEvent("fx:landed"));
      }
      if (hop >= 0) {
        hop += dt;
        dove.position.y += Math.sin(Math.min(1, hop / 0.4) * Math.PI) * size * 0.25;
        if (hop > 0.4) hop = -1;
      }
      if (!moving) {
        const bob = talking ? Math.abs(Math.sin(t * 16)) * 0.35 : 0;
        beak.rotation.x = Math.PI / 2 + bob;
        if (talking) dove.position.y += Math.abs(Math.sin(t * 8)) * size * 0.03;
      }
      const lean = Math.max(
        -0.35,
        Math.min(0.35, Math.atan2(vy, Math.max(Math.abs(vx), 0.0001)) * 0.5),
      );
      const targetRot = moving ? lean : Math.sin(t * 1.3) * 0.05;
      dove.rotation.z += (targetRot - dove.rotation.z) * 0.12;
      dove.rotation.y = Math.sin(t * 0.9) * 0.18;

      const freq = moving ? 12 : 3;
      const amp = moving ? 0.85 : 0.2;
      const flap = Math.sin(t * freq) * amp + 0.25;
      wingR.rotation.z = flap;
      wingL.rotation.z = flap;

      // Al posarse, saluda a la cámara con el ala derecha cada ~4 s
      if (!moving) {
        const cycle = (t - flightStart - FLIGHT) % 4;
        if (cycle >= 0 && cycle < 1.6) {
          wingR.rotation.z = 1.25 + Math.sin(cycle * 14) * 0.35;
          dove.rotation.z = -0.06;
        }
      }

      // Parpadeo
      const blink = t % 3.4 > 3.28 ? 0.12 : 1;
      for (const { lid, pupil } of eyes) {
        lid.scale.y = blink;
        pupil.visible = blink > 0.5;
      }

      // Rebote suave (squash and stretch) al volar y al posarse
      const squash = 1 + Math.sin(t * (moving ? 12 : 3)) * (moving ? 0.05 : 0.025);
      dove.scale.set(size / squash, size * squash, size);

      if (moving) {
        for (let k = 0; k < 2; k++) {
          const i = trailCursor;
          trailCursor = (trailCursor + 1) % TRAIL;
          positions.set(
            [
              dove.position.x - size * 1.2 + rand(-6, 6),
              dove.position.y + rand(-size * 0.3, size * 0.3),
              0,
            ],
            i * 3,
          );
          velocities.set([rand(-12, 4), rand(-30, -6)], i * 2);
          lives[i] = 1;
        }
      }
    }

    for (let i = 0; i < TRAIL; i++) {
      if (lives[i] <= 0) continue;
      lives[i] = Math.max(0, lives[i] - dt * 0.9);
      positions[i * 3] += velocities[i * 2] * dt;
      positions[i * 3 + 1] += velocities[i * 2 + 1] * dt;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aLife.needsUpdate = true;

    stage.renderer.render(scene, camera);
  });

  const onResize = () => {
    stage.resize();
    layout();
  };
  onResize();
  window.addEventListener("resize", onResize, { passive: true });
  host.dataset.three = "ready";

  return {
    dispose() {
      loop.dispose();
      document.removeEventListener("invitation:open", onOpen);
      document.removeEventListener("dialog:talking", onTalk);
      window.removeEventListener("pointerdown", onPoke);
      window.removeEventListener("resize", onResize);
      disposeDove();
      trailGeo.dispose();
      trailMat.dispose();
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
