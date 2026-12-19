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

function buildDove() {
  const white = new MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
    emissive: 0x9fb4d8,
    emissiveIntensity: 0.28,
  });
  const wingMat = new MeshLambertMaterial({
    color: 0xf4f8ff,
    flatShading: true,
    side: DoubleSide,
    emissive: 0x9fb4d8,
    emissiveIntensity: 0.3,
  });
  const orange = new MeshLambertMaterial({
    color: 0xf0a030,
    flatShading: true,
    emissive: 0x7a4a10,
    emissiveIntensity: 0.3,
  });
  const dark = new MeshLambertMaterial({ color: 0x1d2e5d, flatShading: true });

  const dove = new Group();

  const body = new Mesh(new IcosahedronGeometry(0.5, 1), white);
  body.scale.set(1.3, 0.8, 0.75);
  dove.add(body);

  const chest = new Mesh(new IcosahedronGeometry(0.3, 0), white);
  chest.position.set(0.38, -0.12, 0);
  dove.add(chest);

  const head = new Mesh(new IcosahedronGeometry(0.28, 0), white);
  head.position.set(0.72, 0.3, 0);
  dove.add(head);

  const beak = new Mesh(new ConeGeometry(0.09, 0.3, 4), orange);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(1.05, 0.26, 0);
  dove.add(beak);

  // Ojos grandes, muy Banjo-Kazooie
  for (const side of [-1, 1]) {
    const eye = new Mesh(new IcosahedronGeometry(0.075, 0), dark);
    eye.position.set(0.88, 0.38, 0.17 * side);
    dove.add(eye);
  }

  const tail = new Mesh(new ConeGeometry(0.22, 0.75, 3), white);
  tail.rotation.z = Math.PI / 2 + 0.15;
  tail.scale.set(1, 1, 0.35);
  tail.position.set(-0.95, 0.05, 0);
  dove.add(tail);

  const wingGeo = new ExtrudeGeometry(wingShape(), { depth: 0.02, bevelEnabled: false });
  const makeWing = (side: 1 | -1) => {
    const pivot = new Group();
    pivot.position.set(0.05, 0.25, 0.2 * side);
    pivot.scale.z = side;
    const mesh = new Mesh(wingGeo, wingMat);
    mesh.scale.set(1.5, 1.5, 1);
    mesh.rotation.x = Math.PI / 2;
    pivot.add(mesh);
    dove.add(pivot);
    return pivot;
  };
  const wingR = makeWing(1);
  const wingL = makeWing(-1);

  return {
    dove,
    wingR,
    wingL,
    dispose() {
      dove.traverse((o) => {
        const m = o as Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      [white, wingMat, orange, dark].forEach((m) => m.dispose());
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

  const { dove, wingR, wingL, dispose: disposeDove } = buildDove();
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
    // La paloma mide ~3 unidades de largo: ~30 % del ancho de la pantalla
    size = Math.max(40, Math.min(70, W * 0.115));
    dove.scale.setScalar(size);
    const a = anchor.getBoundingClientRect();
    const h = hero.getBoundingClientRect();
    // Destino: junto a la esquina superior derecha de la foto, siempre dentro de la pantalla
    const ax = Math.min(W - size * 1.9, a.left - h.left + a.width / 2);
    const ay = Math.max(size * 1.2, a.top - h.top + a.height / 2);
    toWorld(ax, ay, endPos);
    toWorld(-size * 2.2, Math.min(H * 0.6, 520), startPos);
    toWorld(W * 0.45, size * 0.4, ctrl);
  };

  let wantLaunch = document.documentElement.dataset.invitation === "open";
  const onOpen = () => {
    window.setTimeout(() => (wantLaunch = true), 1300);
  };
  document.addEventListener("invitation:open", onOpen);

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
      const targetRot = moving ? Math.atan2(vy, Math.max(Math.abs(vx), 0.0001)) * 0.7 : 0.08;
      dove.rotation.z += (targetRot - dove.rotation.z) * 0.12;
      dove.rotation.y = 0.35 + Math.sin(t * 0.9) * 0.12;

      const freq = moving ? 12 : 3;
      const amp = moving ? 0.85 : 0.3;
      const flap = Math.sin(t * freq) * amp + 0.15;
      wingR.rotation.x = flap;
      wingL.rotation.x = flap;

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
      window.removeEventListener("resize", onResize);
      disposeDove();
      trailGeo.dispose();
      trailMat.dispose();
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
