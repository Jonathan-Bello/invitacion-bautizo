import { WebGLRenderer } from "three";

// Inclinación suave a partir del puntero o del giroscopio (rango -0.5 a 0.5)
export function createTilt() {
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  const onPointer = (event: PointerEvent) => {
    tilt.tx = event.clientX / window.innerWidth - 0.5;
    tilt.ty = event.clientY / window.innerHeight - 0.5;
  };
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.gamma == null || event.beta == null) return;
    tilt.tx = Math.max(-0.5, Math.min(0.5, event.gamma / 60));
    tilt.ty = Math.max(-0.5, Math.min(0.5, (event.beta - 45) / 90));
  };

  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("deviceorientation", onOrientation, { passive: true });

  return {
    tilt,
    update() {
      tilt.x += (tilt.tx - tilt.x) * 0.07;
      tilt.y += (tilt.ty - tilt.y) * 0.07;
    },
    dispose() {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
    },
  };
}

export interface Canvas3D {
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  resize: () => void;
  dispose: () => void;
}

// Crea un canvas transparente que se ajusta al tamaño de `host`
export function createCanvas(host: HTMLElement, className: string, maxDpr = 1.5): Canvas3D | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);

  const api: Canvas3D = {
    renderer,
    canvas,
    width: 1,
    height: 1,
    resize() {
      api.width = Math.max(1, host.clientWidth);
      api.height = Math.max(1, host.clientHeight);
      renderer.setSize(api.width, api.height, false);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    },
    dispose() {
      renderer.dispose();
      canvas.remove();
    },
  };
  api.resize();
  return api;
}

// Corre `frame` solo mientras `el` está en pantalla y la pestaña visible.
// Si el equipo va lento, avisa con `onSlow` (una sola vez).
export function createLoop(
  el: Element,
  frame: (time: number, dt: number) => void,
  onSlow?: () => void,
) {
  let raf = 0;
  let inView = false;
  let running = false;
  let last = 0;
  let acc = 0;
  let count = 0;
  let warned = false;

  const tick = (now: number) => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame(now / 1000, dt);
    acc += dt * 1000;
    if (++count === 120) {
      if (!warned && acc / count > 36) {
        warned = true;
        onSlow?.();
      }
      acc = 0;
      count = 0;
    }
    raf = requestAnimationFrame(tick);
  };

  const sync = () => {
    const should = inView && !document.hidden;
    if (should && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries.some((e) => e.isIntersecting);
      sync();
    },
    { rootMargin: "80px" },
  );
  observer.observe(el);
  document.addEventListener("visibilitychange", sync);

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    },
  };
}

export const rand = (min: number, max: number) => min + Math.random() * (max - min);
