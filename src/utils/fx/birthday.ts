import {
  AmbientLight,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createCanvas, createLoop, createTilt, rand } from "./kit";

function oneShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.14, -0.55);
  s.lineTo(0.16, -0.55);
  s.lineTo(0.16, 0.55);
  s.lineTo(0.03, 0.55);
  s.lineTo(-0.38, 0.24);
  s.lineTo(-0.29, 0.1);
  s.lineTo(-0.14, 0.2);
  s.closePath();
  return s;
}

const BALLOON_COLORS = [0x6590d0, 0xc4a86a, 0xf1f9ff, 0x86b2e3, 0xeadfc4];

// "1" dorado en 3D con globos que suben; al tocar salen más globos.
export function mountBirthday(host: HTMLElement) {
  const stage = createCanvas(host, "birthday-3d", 1.5);
  if (!stage) return null;

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, stage.width / stage.height, 0.1, 40);
  camera.position.z = 8;

  const pmrem = new PMREMGenerator(stage.renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.add(new AmbientLight(0xffffff, 0.5));
  const key = new DirectionalLight(0xfff4d6, 2.2);
  key.position.set(-2, 3, 5);
  scene.add(key);

  const goldMat = new MeshStandardMaterial({
    color: 0xd4b36a,
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 1.3,
  });
  const one = new Mesh(
    new ExtrudeGeometry(oneShape(), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.045,
      bevelSegments: 4,
    }),
    goldMat,
  );
  one.position.z = -0.14;
  const oneGroup = new Group();
  oneGroup.add(one);
  oneGroup.scale.setScalar(2.1);
  scene.add(oneGroup);

  // Globos
  const stringMat = new LineBasicMaterial({ color: 0xa88a4b, transparent: true, opacity: 0.7 });
  const knotGeo = new CylinderGeometry(0.0, 0.06, 0.1, 8);
  const balloonGeo = new SphereGeometry(0.34, 24, 18);
  const mats = BALLOON_COLORS.map(
    (color) =>
      new MeshPhysicalMaterial({
        color,
        roughness: 0.25,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
      }),
  );

  interface Balloon {
    group: Group;
    speed: number;
    phase: number;
    baseX: number;
  }
  const balloons: Balloon[] = [];
  const halfH = () => Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
  const halfW = () => halfH() * camera.aspect;

  const spawn = (x: number, y: number) => {
    const group = new Group();
    const body = new Mesh(balloonGeo, mats[Math.floor(Math.random() * mats.length)]);
    body.scale.set(1, 1.18, 1);
    group.add(body);
    const knot = new Mesh(knotGeo, body.material);
    knot.position.y = -0.43;
    knot.rotation.x = Math.PI;
    group.add(knot);
    const line = new Line(
      new BufferGeometry().setFromPoints([
        new Vector3(0, -0.48, 0),
        new Vector3(0.05, -0.9, 0),
        new Vector3(-0.04, -1.4, 0),
      ]),
      stringMat,
    );
    group.add(line);
    group.position.set(x, y, rand(-1.2, 0.8));
    const s = rand(0.75, 1.1);
    group.scale.setScalar(s);
    scene.add(group);
    balloons.push({ group, speed: rand(0.5, 0.95), phase: rand(0, 6), baseX: x });
  };

  // globos iniciales alrededor del "1"
  const initial = [-2.1, -1.5, 1.7, 2.3, 0.2];
  initial.forEach((x, i) => spawn(x, -halfH() * rand(0.2, 1.2) + i * 0.1));

  const burst = (px: number) => {
    const x = (px / stage.width - 0.5) * 2 * halfW();
    for (let i = 0; i < 6; i++) spawn(x + rand(-0.6, 0.6), -halfH() - rand(0.3, 1.2));
  };
  const onPointerDown = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    burst(event.clientX - rect.left);
  };
  host.addEventListener("pointerdown", onPointerDown);

  const tilt = createTilt();
  const loop = createLoop(host, (t, dt) => {
    tilt.update();
    oneGroup.rotation.y = Math.sin(t * 0.6) * 0.5 + tilt.tilt.x * 0.8;
    oneGroup.rotation.x = tilt.tilt.y * 0.4;
    oneGroup.position.y = Math.sin(t * 1.1) * 0.08;

    const top = halfH() + 1.6;
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i];
      b.group.position.y += b.speed * dt * 0.55;
      b.group.position.x = b.baseX + Math.sin(t * 0.8 + b.phase) * 0.18;
      b.group.rotation.z = Math.sin(t * 0.9 + b.phase) * 0.12;
      if (b.group.position.y > top) {
        scene.remove(b.group);
        b.group.traverse((o) => {
          if (o instanceof Line) o.geometry.dispose();
        });
        balloons.splice(i, 1);
        // Los iniciales se reponen para que siempre haya globos
        if (balloons.length < 5) spawn(rand(-2.6, 2.6), -halfH() - 1);
      }
    }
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
      host.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      one.geometry.dispose();
      goldMat.dispose();
      balloonGeo.dispose();
      knotGeo.dispose();
      stringMat.dispose();
      mats.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
