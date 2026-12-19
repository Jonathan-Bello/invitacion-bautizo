import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
} from "three";
import { createCanvas, createLoop, createTilt, rand } from "./kit";

function puffTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.95)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

const RAY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RAY_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uSeed;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
    across = pow(max(across, 0.0), 1.6);
    float along = pow(1.0 - vUv.y, 1.3);
    float shimmer = 0.75 + 0.25 * sin(uTime * 0.8 + uSeed * 6.0 + vUv.y * 4.0);
    float a = across * along * shimmer * uAlpha;
    gl_FragColor = vec4(1.0, 0.93, 0.74, a);
  }
`;

// Cielo del fondo de la portada: nubes con profundidad y rayos de luz.
// Devuelve null si no se pudo crear (queda el cielo SVG).
export function mountSky(host: HTMLElement, hero: HTMLElement) {
  const stage = createCanvas(host, "sky-3d", 1.25);
  if (!stage) return null;

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, stage.width / stage.height, 0.1, 60);
  camera.position.z = 10;

  const puff = puffTexture();
  const clouds: { group: Group; baseX: number; speed: number }[] = [];

  const makeCloud = (x: number, y: number, z: number, scale: number) => {
    const group = new Group();
    const count = 9;
    for (let i = 0; i < count; i++) {
      const sprite = new Sprite(
        new SpriteMaterial({
          map: puff,
          transparent: true,
          opacity: rand(0.55, 0.9),
          depthWrite: false,
          color: 0xfaf7f2,
        }),
      );
      const s = rand(1.6, 2.8) * scale;
      sprite.scale.set(s, s * 0.7, 1);
      sprite.position.set(rand(-1.8, 1.8) * scale, rand(-0.35, 0.45) * scale, rand(-0.4, 0.4));
      group.add(sprite);
    }
    group.position.set(x, y, z);
    scene.add(group);
    clouds.push({ group, baseX: x, speed: rand(0.05, 0.14) * (Math.random() < 0.5 ? -1 : 1) });
  };

  makeCloud(-5.5, 3.6, -2, 1.1);
  makeCloud(5.8, 0.6, -4, 1.3);
  makeCloud(-6.5, -4.2, 0, 1.5);
  makeCloud(4.5, -5, -1, 1.2);
  makeCloud(0.5, 6.2, -6, 1.4);
  makeCloud(-2.5, -0.5, -9, 1.7);

  // Rayos de luz dorada que bajan desde arriba a la derecha
  const rays = new Group();
  const rayMats: ShaderMaterial[] = [];
  for (let i = 0; i < 4; i++) {
    const mat = new ShaderMaterial({
      vertexShader: RAY_VERT,
      fragmentShader: RAY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: i / 4 },
        uAlpha: { value: 0.16 + i * 0.03 },
      },
    });
    rayMats.push(mat);
    const mesh = new Mesh(new PlaneGeometry(2.6 + i * 0.8, 26), mat);
    mesh.position.set(0, -11, 0);
    mesh.rotation.z = (i - 1.5) * 0.17;
    rays.add(mesh);
  }
  rays.position.set(6.5, 14, -11);
  rays.rotation.z = 0.35;
  scene.add(rays);

  const tilt = createTilt();
  const loop = createLoop(
    hero,
    (t) => {
      tilt.update();
      const heroH = hero.offsetHeight || 1;
      const progress = Math.min(1, Math.max(0, window.scrollY / heroH));
      camera.position.z = 10 - progress * 7;
      camera.position.x = tilt.tilt.x * 1.6;
      camera.position.y = -tilt.tilt.y * 1.0 - progress * 1.2;
      for (const c of clouds) {
        // las nubes se abren al avanzar el scroll
        c.group.position.x = c.baseX * (1 + progress * 0.7) + Math.sin(t * c.speed) * 0.9;
      }
      rays.rotation.z = 0.35 + tilt.tilt.x * 0.25 + Math.sin(t * 0.25) * 0.04;
      for (const m of rayMats) m.uniforms.uTime.value = t;
      stage.renderer.render(scene, camera);
    },
    () => {
      // Equipo lento: quita los rayos
      rays.visible = false;
    },
  );

  const onResize = () => {
    stage.resize();
    camera.aspect = stage.width / stage.height;
    camera.updateProjectionMatrix();
  };
  onResize();
  window.addEventListener("resize", onResize, { passive: true });

  host.dataset.three = "ready";

  return {
    dispose() {
      loop.dispose();
      tilt.dispose();
      window.removeEventListener("resize", onResize);
      puff.dispose();
      scene.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = (mesh as { material?: { dispose?: () => void } }).material;
        mat?.dispose?.();
      });
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
