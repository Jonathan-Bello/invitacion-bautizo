import {
  AmbientLight,
  DirectionalLight,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Scene,
} from "three";
import { createCanvas, createLoop, createTilt, rand } from "./kit";

// Cielo de la portada en low poly (estilo Rareware): nubes facetadas sin transparencias,
// así es ligero y no se ve "estático" en pantallas de iPhone.
export function mountSky(host: HTMLElement, hero: HTMLElement) {
  const stage = createCanvas(host, "sky-3d", 1);
  if (!stage) return null;

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, stage.width / stage.height, 0.1, 80);
  camera.position.z = 10;

  scene.add(new AmbientLight(0xe8f1ff, 1.35));
  const sun = new DirectionalLight(0xfff3d6, 1.6);
  sun.position.set(4, 6, 5);
  scene.add(sun);

  const cloudMat = new MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
    emissive: 0xd6e6f9,
    emissiveIntensity: 0.6,
  });
  const puffGeo = new IcosahedronGeometry(1, 1);
  const starGeo = new OctahedronGeometry(0.35, 0);
  const starMat = new MeshLambertMaterial({
    color: 0xe6c36a,
    flatShading: true,
    emissive: 0x6b5316,
  });

  const clouds: { group: Group; baseX: number; speed: number }[] = [];

  const makeCloud = (x: number, y: number, z: number, scale: number) => {
    const group = new Group();
    const parts = [
      [0, 0, 0, 1],
      [1.1, -0.15, 0.2, 0.8],
      [-1.1, -0.2, -0.1, 0.75],
      [0.5, 0.45, 0, 0.7],
      [-0.5, 0.3, 0.2, 0.6],
    ];
    for (const [px, py, pz, ps] of parts) {
      const puff = new Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(ps * 1.15, ps * 0.8, ps);
      puff.rotation.set(rand(0, 3), rand(0, 3), 0);
      group.add(puff);
    }
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    scene.add(group);
    clouds.push({ group, baseX: x, speed: rand(0.05, 0.12) * (Math.random() < 0.5 ? -1 : 1) });
  };

  makeCloud(-6.2, 3.4, -2, 0.8);
  makeCloud(6.6, 0.4, -4, 0.9);
  makeCloud(-6.4, -4.4, 0, 1.0);
  makeCloud(5.6, -5.2, -1, 0.9);
  makeCloud(3.5, 8.4, -6, 0.9);

  // Estrellas doradas girando, como los coleccionables de los juegos de N64
  const stars: Mesh[] = [];
  const starSpots = [
    [-3.8, 1.2, 1],
    [3.9, 2.6, 0.5],
    [3.2, -2.2, 1.2],
    [-3.4, -1.6, 0.8],
  ];
  for (const [x, y, z] of starSpots) {
    const star = new Mesh(starGeo, starMat);
    star.position.set(x, y, z);
    star.scale.set(1, 1.5, 0.6);
    scene.add(star);
    stars.push(star);
  }

  const tilt = createTilt();
  const loop = createLoop(hero, (t) => {
    tilt.update();
    const heroH = hero.offsetHeight || 1;
    const progress = Math.min(1, Math.max(0, window.scrollY / heroH));
    camera.position.z = 10 - progress * 6;
    camera.position.x = tilt.tilt.x * 1.4;
    camera.position.y = -tilt.tilt.y * 0.8 - progress * 1.2;
    for (const c of clouds) {
      c.group.position.x = c.baseX * (1 + progress * 0.7) + Math.sin(t * c.speed) * 0.9;
    }
    stars.forEach((star, i) => {
      star.rotation.y = t * 1.4 + i;
      star.position.y += Math.sin(t * 1.5 + i) * 0.002;
    });
    stage.renderer.render(scene, camera);
  });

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
      puffGeo.dispose();
      starGeo.dispose();
      cloudMat.dispose();
      starMat.dispose();
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
