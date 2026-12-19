import {
  AmbientLight,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Shape,
  TorusGeometry,
  WebGLRenderer,
} from "three";

const BLUE = 0x365598;
const BLUE_LIGHT = 0x4a72b6;
const GOLD = 0xd9c595;

// Lacre festoneado, igual que el SVG (9 lóbulos)
function sealShape(): Shape {
  const shape = new Shape();
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const t = (Math.PI * 2 * i) / n;
    const r = 0.86 + 0.06 * Math.cos(9 * t);
    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}

export interface SealHandle {
  dispose: () => void;
}

// Monta el sello 3D dentro de `host`. Devuelve null si no se pudo.
export function mountSeal(host: HTMLElement): SealHandle | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }

  const size = 72;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size, size);
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.className = "seal-3d";
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 0, 5.6);

  scene.add(new AmbientLight(0xffffff, 0.9));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-2, 3, 4);
  scene.add(key);
  const rim = new DirectionalLight(GOLD, 1.4);
  rim.position.set(3, -2, 2);
  scene.add(rim);

  const blue = new MeshStandardMaterial({
    color: BLUE,
    roughness: 0.5,
    metalness: 0.1,
    flatShading: true,
  });
  const blueLight = new MeshStandardMaterial({
    color: BLUE_LIGHT,
    roughness: 0.35,
    metalness: 0.1,
  });
  const gold = new MeshStandardMaterial({
    color: GOLD,
    roughness: 0.35,
    metalness: 0.55,
    flatShading: true,
  });

  const group = new Group();

  const body = new Mesh(
    new ExtrudeGeometry(sealShape(), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 1,
      curveSegments: 4,
    }),
    blue,
  );
  body.position.z = -0.08;
  group.add(body);

  const inner = new Mesh(new CylinderGeometry(0.7, 0.7, 0.05, 18), blueLight);
  inner.rotation.x = Math.PI / 2;
  inner.position.z = 0.15;
  group.add(inner);

  const ring = new Mesh(new TorusGeometry(0.62, 0.025, 4, 18), gold);
  ring.position.z = 0.18;
  group.add(ring);

  const ring2 = new Mesh(new TorusGeometry(0.54, 0.018, 4, 18), gold);
  ring2.position.z = 0.18;
  group.add(ring2);

  // La C: un arco de toro, con el hueco hacia la derecha
  const letter = new Mesh(new TorusGeometry(0.27, 0.08, 4, 8, Math.PI * 1.5), gold);
  letter.rotation.z = Math.PI / 4;
  letter.position.set(0.04, 0, 0.2);
  group.add(letter);

  scene.add(group);

  let targetX = 0;
  let targetY = 0;
  const onPointer = (event: PointerEvent) => {
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    targetY = x * 0.7;
    targetX = y * 0.7;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  let raf = 0;
  let running = true;
  const t0 = performance.now();

  const frame = (now: number) => {
    if (!running) return;
    const t = (now - t0) / 1000;
    group.rotation.y += (targetY + Math.sin(t * 1.1) * 0.25 - group.rotation.y) * 0.08;
    group.rotation.x += (targetX + Math.cos(t * 0.9) * 0.12 - group.rotation.x) * 0.08;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  host.dataset.three = "ready";

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((obj) => {
        if (obj instanceof Mesh) obj.geometry.dispose();
      });
      [blue, blueLight, gold].forEach((m) => m.dispose());
      renderer.dispose();
      canvas.remove();
      delete host.dataset.three;
    },
  };
}
