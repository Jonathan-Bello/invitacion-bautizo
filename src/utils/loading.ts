// El sobre funciona como pantalla de carga: no deja abrir la invitación hasta que
// todo lo importante esté listo (página, fuentes, canción y efectos 3D).
export type LoadKey = "page" | "fonts" | "music" | "fx";

const KEYS: LoadKey[] = ["page", "fonts", "music", "fx"];
const done = new Set<LoadKey>();
const listeners = new Set<(progress: number, ready: boolean) => void>();

type LoadingWindow = Window & { __loading?: { done: Set<LoadKey> } };
// Comparte el estado entre módulos aunque se carguen por separado
const shared = (window as LoadingWindow).__loading ?? { done };
(window as LoadingWindow).__loading = shared;

function emit() {
  const progress = shared.done.size / KEYS.length;
  listeners.forEach((fn) => fn(progress, shared.done.size >= KEYS.length));
}

export function markLoaded(key: LoadKey) {
  if (shared.done.has(key)) return;
  shared.done.add(key);
  emit();
}

export function onLoadProgress(fn: (progress: number, ready: boolean) => void) {
  listeners.add(fn);
  fn(shared.done.size / KEYS.length, shared.done.size >= KEYS.length);
  return () => listeners.delete(fn);
}

// Marca "page" y "fonts" por su cuenta; "music" y "fx" las marcan quienes las cargan.
export function trackPageLoading() {
  if (document.readyState === "complete") markLoaded("page");
  else window.addEventListener("load", () => markLoaded("page"), { once: true });
  document.fonts.ready.then(
    () => markLoaded("fonts"),
    () => markLoaded("fonts"),
  );
}

// Descarga la canción a la caché para que suene al instante al abrir
export function preloadMusic(src: string | undefined) {
  if (!src) return markLoaded("music");
  fetch(src)
    .then((res) => res.blob())
    .catch(() => {})
    .finally(() => markLoaded("music"));
}
