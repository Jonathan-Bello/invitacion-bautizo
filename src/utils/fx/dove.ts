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
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  Shape,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { createCanvas, createLoop, rand } from "./kit";

function wingShape(): Shape {
  // Ala que se extiende hacia +Y, con plumas en la punta
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.25, 0.25, 0.3, 0.7, 0.12, 1.15);
  s.bezierCurveTo(0.06, 1.28, -0.02, 1.2, -0.05, 1.05);
  s.bezierCurveTo(-0.2, 0.9, -0.42, 0.55, -0.55, 0.12);
  s.bezierCurveTo(-0.4, 0.2, -0.2, 0.18, 0, 0);
  return s;
}

function buildDove() {
  const white = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    emissive: 0x1d2e5d,
    emissiveIntensity: 0.06,
  });
  const goldMat = new MeshStandardMaterial({ color: 0xc4a86a, roughness: 0.4, metalness: 0.4 });
  const wingMat = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    side: DoubleSide,
    emissive: 0xffffff,
    emissiveIntensity: 0.6,
  });

  const dove = new Group();

  const body = new Mesh(new SphereGeometry(0.5, 20, 14), white);
  body.scale.set(1.25, 0.72, 0.62);
  dove.add(body);

  const head = new Mesh(new SphereGeometry(0.22, 16, 12), white);
  head.position.set(0.68, 0.24, 0);
  dove.add(head);

  const beak = new Mesh(new ConeGeometry(0.06, 0.2, 8), goldMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.93, 0.22, 0);
  dove.add(beak);

  const tail = new Mesh(new SphereGeometry(0.3, 12, 8), white);
  tail.scale.set(1.5, 0.12, 0.7);
  tail.position.set(-0.82, 0.02, 0);
  tail.rotation.z = 0.18;
  dove.add(tail);

  const wingGeo = new ExtrudeGeometry(wingShape(), { depth: 0.015, bevelEnabled: false });
  const makeWing = (side: 1 | -1) => {
    const pivot = new Group();
    pivot.position.set(0.05, 0.22, 0.14 * side);
    pivot.scale.z = side;
    const mesh = new Mesh(wingGeo, wingMat);
    mesh.scale.set(1.3, 1.3, 1);
    mesh.rotation.x = Math.PI / 2; // +Y pasa a +Z
    mesh.rotation.y = 0.0;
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
      white.dispose();
      goldMat.dispose();
      wingMat.dispose();
    },
  };
}

const TRAIL = 70;
const TRAIL_VERT = /* glsl */ `
  attribute float aLife;
  uniform float uDpr;
  varying float vLife;
  void main() {
    vLife = aLife;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aLife * 14.0 * uDpr;
  }
`;
const TRAIL_FRAG = /* glsl */ `
  precision mediump float;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.0, 0.5, d)) * vLife;
    if (a < 0.01) discard;
    gl_FragColor = vec4(1.0, 0.86, 0.5, a);
  }
`;

// Paloma 3D que cruza la portada, deja una estela dorada y se posa junto a la foto.
// `anchor` es el elemento (la paloma SVG) cuya posición toma como destino.
export function mountDove(host: HTMLElement, anchor: HTMLElement, hero: HTMLElement) {
  const stage = createCanvas(host, "dove-3d", 1.5);
  if (!stage) return null;

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, stage.width / stage.height, 0.1, 50);
  camera.position.z = 12;
  scene.add(new AmbientLight(0xffffff, 1.1));
  const key = new DirectionalLight(0xffffff, 2);
  key.position.set(-3, 4, 6);
  scene.add(key);

  const { dove, wingR, wingL, dispose: disposeDove } = buildDove();
  dove.scale.setScalar(0.42);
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

  // Convierte píxeles de la portada a coordenadas del mundo (plano z = 0)
  const toWorld = (px: number, py: number) => {
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const halfW = halfH * camera.aspect;
    return new Vector3(
      (px / stage.width - 0.5) * 2 * halfW,
      -(py / stage.height - 0.5) * 2 * halfH,
      0,
    );
  };

  let flightStart = -1;
  const FLIGHT = 3.2;
  let startPos = new Vector3();
  let ctrl = new Vector3();
  let endPos = new Vector3();

  const anchorWorld = () => {
    const a = anchor.getBoundingClientRect();
    const h = hero.getBoundingClientRect();
    return toWorld(a.left + a.width / 2 - h.left, a.top + a.height / 2 - h.top);
  };

  const launch = (t: number) => {
    endPos = anchorWorld();
    startPos = toWorld(-stage.width * 0.2, stage.height * 0.92);
    ctrl = toWorld(stage.width * 0.35, stage.height * 0.05);
    flightStart = t;
    dove.visible = true;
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
      launch(t);
    }

    if (flightStart >= 0) {
      const u = Math.min(1, (t - flightStart) / FLIGHT);
      const e = 1 - Math.pow(1 - u, 2.4); // frena al llegar
      // Bézier cuadrática
      tmp.copy(startPos).multiplyScalar((1 - e) * (1 - e));
      tmp.addScaledVector(ctrl, 2 * (1 - e) * e);
      tmp.addScaledVector(endPos, e * e);
      const hover = u >= 1 ? Math.sin(t * 1.7) * 0.07 : 0;
      const prevX = dove.position.x;
      const prevY = dove.position.y;
      dove.position.set(tmp.x, tmp.y + hover, 0);

      // Orientación: mira hacia donde vuela; al llegar, de frente hacia la derecha
      const vx = dove.position.x - prevX;
      const vy = dove.position.y - prevY;
      const moving = u < 1 ? Math.min(1, Math.hypot(vx, vy) * 60) : 0;
      const targetRot = u < 1 ? Math.atan2(vy, Math.max(vx, 0.0001)) * 0.8 : 0.1;
      dove.rotation.z += (targetRot - dove.rotation.z) * 0.1;
      dove.rotation.y = Math.sin(t * 0.9) * 0.15;

      // Aleteo: rápido en vuelo, lento al posarse
      const freq = u < 1 ? 13 : 3.2;
      const amp = u < 1 ? 0.95 : 0.35;
      const flap = Math.sin(t * freq) * amp + (u < 1 ? 0.1 : 0.15);
      wingR.rotation.x = flap;
      wingL.rotation.x = flap;

      // Estela
      if (moving > 0.05) {
        for (let k = 0; k < 2; k++) {
          const i = trailCursor;
          trailCursor = (trailCursor + 1) % TRAIL;
          positions.set(
            [dove.position.x - 0.6 + rand(-0.1, 0.1), dove.position.y + rand(-0.15, 0.15), 0],
            i * 3,
          );
          velocities.set([rand(-0.2, 0.1), rand(-0.5, -0.1)], i * 2);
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
    camera.aspect = stage.width / stage.height;
    camera.updateProjectionMatrix();
    if (flightStart >= 0 && dove.visible) {
      // Reposiciona el destino si cambió el tamaño
      endPos = anchorWorld();
    }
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
