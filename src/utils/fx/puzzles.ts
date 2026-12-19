import {
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
} from "three";
import { createCanvas } from "./kit";
import { puzzleGeometry } from "./puzzle";

// Piezas de rompecabezas doradas que cruzan la pantalla rebotando mientras se baja.
// El canvas se crea al aparecer una pieza y se libera cuando sale.
const MARKS = [0.3, 0.7]; // avance del scroll que dispara cada pieza
const FOV = 30;

function runPiece(fromLeft: boolean, onDone: () => void) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;inset:0;z-index:55;pointer-events:none";
  document.body.append(host);

  const stage = createCanvas(host, "puzzle-3d", 1.25);
  if (!stage) {
    host.remove();
    onDone();
    return;
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, stage.width / stage.height, 10, 5000);
  camera.position.z = stage.height / 2 / Math.tan((FOV * Math.PI) / 360);
  scene.add(new AmbientLight(0xffffff, 1.3));
  const key = new DirectionalLight(0xfff0c0, 2);
  key.position.set(-0.5, 0.8, 1);
  scene.add(key);

  const material = new MeshLambertMaterial({
    color: 0xf2c230,
    flatShading: true,
    emissive: 0x8a5a00,
    emissiveIntensity: 0.45,
  });
  const geometry = puzzleGeometry(0.26);
  const piece = new Mesh(geometry, material);
  const holder = new Group();
  holder.add(piece);
  scene.add(holder);

  const W = stage.width;
  const H = stage.height;
  const size = Math.max(44, Math.min(70, W * 0.11));
  const floor = -H / 2 + size * 1.1 + 40; // por encima de los botones flotantes
  let x = fromLeft ? -W / 2 - size : W / 2 + size;
  let y = H / 2 - size * 2.5;
  const vx = (fromLeft ? 1 : -1) * (W / 3.6); // cruza en unos 3.6 s
  let vy = 0;
  const g = 1500;
  let squash = 0;
  let spin = 0;

  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    vy -= g * dt;
    x += vx * dt;
    y += vy * dt;
    if (y < floor) {
      y = floor;
      vy = Math.abs(vy) * 0.8 + 260;
      squash = 1;
    }
    squash *= Math.pow(0.001, dt);
    spin += dt * 3.2;
    holder.position.set(x, y, 0);
    holder.scale.set(size * (1 + squash * 0.18), size * (1 - squash * 0.22), size);
    holder.rotation.y = spin;
    holder.rotation.z = Math.sin(spin * 0.7) * 0.25;
    stage.renderer.render(scene, camera);

    const out = fromLeft ? x > W / 2 + size * 1.5 : x < -W / 2 - size * 1.5;
    if (out || document.hidden) {
      geometry.dispose();
      material.dispose();
      stage.dispose();
      host.remove();
      onDone();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

let watching = false;

export function watchPuzzles() {
  if (watching) return;
  watching = true;
  const fired = new Set<number>();
  let active = false;
  let count = 0;

  const check = () => {
    if (active || document.documentElement.dataset.invitation !== "open") return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const progress = window.scrollY / max;
    const next = MARKS.findIndex((mark, i) => progress >= mark && !fired.has(i));
    if (next === -1) return;
    fired.add(next);
    active = true;
    runPiece(count++ % 2 === 0, () => (active = false));
  };

  window.addEventListener("scroll", check, { passive: true });
}
