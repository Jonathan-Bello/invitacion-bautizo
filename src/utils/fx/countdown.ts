import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
} from "three";
import { createCanvas, createLoop, createTilt } from "./kit";

const KEYS = ["days", "hours", "minutes", "seconds"] as const;

function drawCard(value: string, font: string): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 320;
  const g = c.getContext("2d")!;

  const r = 28;
  const x = 8;
  const y = 8;
  const w = 240;
  const h = 304;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  const bg = g.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, "#365598");
  bg.addColorStop(1, "#1d2e5d");
  g.fillStyle = bg;
  g.fill();

  // borde dorado
  const gold = g.createLinearGradient(0, 0, 256, 320);
  gold.addColorStop(0, "#eadfc4");
  gold.addColorStop(0.5, "#c4a86a");
  gold.addColorStop(1, "#eadfc4");
  g.lineWidth = 6;
  g.strokeStyle = gold;
  g.stroke();

  // línea central de la "tarjeta de calendario"
  g.fillStyle = "rgba(19, 30, 63, 0.55)";
  g.fillRect(x + 6, 158, w - 12, 4);

  // número dorado con relieve
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillText(value, 130, 172);
  const text = g.createLinearGradient(0, 80, 0, 250);
  text.addColorStop(0, "#fbf3dc");
  text.addColorStop(0.5, "#e2cf9d");
  text.addColorStop(1, "#b99a58");
  g.fillStyle = text;
  g.fillText(value, 128, 168);

  // reflejo en la mitad superior
  const shine = g.createLinearGradient(0, 8, 0, 160);
  shine.addColorStop(0, "rgba(255,255,255,0.22)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  g.beginPath();
  g.roundRect(x, y, w, 152, [r, r, 0, 0]);
  g.fillStyle = shine;
  g.fill();

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Dígitos de la cuenta regresiva como tarjetas 3D que se voltean al cambiar.
// `grid` es el contenedor existente; sus números quedan ocultos (siguen para lectores).
export function mountCountdown(host: HTMLElement, section: HTMLElement) {
  const sample = section.querySelector<HTMLElement>("[data-unit]");
  if (!sample) return null;
  const stage = createCanvas(host, "countdown-3d", 1.5);
  if (!stage) return null;

  const style = getComputedStyle(sample);
  const font = `${style.fontWeight} 190px ${style.fontFamily}`;

  const scene = new Scene();
  // 1 unidad = 1 píxel en el plano z = 0
  const FOV = 28;
  const camera = new PerspectiveCamera(FOV, stage.width / stage.height, 1, 4000);

  const cards = KEYS.map((key, i) => {
    const material = new MeshBasicMaterial({ transparent: true });
    const mesh = new Mesh(new PlaneGeometry(1, 1), material);
    const pivot = new Group();
    pivot.add(mesh);
    scene.add(pivot);
    return {
      key,
      pivot,
      material,
      current: "",
      next: "",
      flip: -1,
      tex: undefined as CanvasTexture | undefined,
    };
  });

  const setTexture = (card: (typeof cards)[number], value: string) => {
    card.tex?.dispose();
    card.tex = drawCard(value, font);
    card.material.map = card.tex;
    card.material.needsUpdate = true;
    card.current = value;
  };

  const read = (key: string) =>
    section.querySelector<HTMLElement>(`[data-unit="${key}"]`)?.textContent?.trim() ?? "--";

  const tilt = createTilt();
  const loop = createLoop(section, (t) => {
    tilt.update();
    for (const card of cards) {
      const value = read(card.key);
      if (card.current === "") setTexture(card, value);
      else if (value !== card.current && card.flip < 0 && value !== "--") {
        card.next = value;
        card.flip = t;
      }

      let rotX = 0;
      if (card.flip >= 0) {
        const p = Math.min(1, (t - card.flip) / 0.7);
        if (p < 0.5) rotX = (p / 0.5) * (Math.PI / 2);
        else {
          if (card.current !== card.next) setTexture(card, card.next);
          rotX = -(1 - (p - 0.5) / 0.5) * (Math.PI / 2);
        }
        if (p >= 1) {
          card.flip = -1;
          rotX = 0;
        }
      }
      card.pivot.rotation.x = rotX;
      card.pivot.rotation.y = tilt.tilt.x * 0.5 + Math.sin(t * 0.8 + card.pivot.position.x) * 0.05;
      card.pivot.position.y =
        Math.sin(t * 1.1 + card.pivot.position.x * 0.02) * 2 - tilt.tilt.y * 6;
    }
    stage.renderer.render(scene, camera);
  });

  const onResize = () => {
    stage.resize();
    camera.aspect = stage.width / stage.height;
    camera.position.z = stage.height / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();
    const column = stage.width / 4;
    const ch = stage.height * 0.92;
    const cw = Math.min(ch * 0.8, column * 0.88);
    cards.forEach((card, i) => {
      card.pivot.position.x = (i - 1.5) * column;
      (card.pivot.children[0] as Mesh).scale.set(cw, ch, 1);
    });
  };
  onResize();
  window.addEventListener("resize", onResize, { passive: true });
  host.dataset.three = "ready";

  return {
    dispose() {
      loop.dispose();
      tilt.dispose();
      window.removeEventListener("resize", onResize);
      for (const card of cards) {
        card.tex?.dispose();
        card.material.dispose();
        card.pivot.children.forEach((c) => (c as Mesh).geometry.dispose());
      }
      stage.dispose();
      delete host.dataset.three;
    },
  };
}
