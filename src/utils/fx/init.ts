import { markLoaded } from "../loading";

type Handle = { dispose: () => void } | null | undefined;

const q = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector);

// Monta cuando el elemento se acerca a la pantalla y libera el WebGL cuando se aleja,
// para no acumular contextos en celulares.
function lazy(el: HTMLElement, mount: () => Promise<Handle> | Handle) {
  let handle: Handle;
  let mounting = false;
  const observer = new IntersectionObserver(
    async (entries) => {
      const near = entries.some((e) => e.isIntersecting);
      if (near && !handle && !mounting) {
        mounting = true;
        handle = await mount();
        mounting = false;
      } else if (!near && handle) {
        handle.dispose();
        handle = undefined;
      }
    },
    { rootMargin: "500px 0px" },
  );
  observer.observe(el);
}

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([
    promise,
    new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), ms)),
  ]);

// Une todos los efectos 3D con su lugar en la página (atributos data-fx).
async function setupFx() {
  const hero = q("#inicio");

  const sky = q("[data-fx='sky']");
  const skyTask =
    sky && hero
      ? import("./sky").then(({ mountSky }) => {
          if (mountSky(sky, hero)) hero.dataset.sky3d = "ready";
        })
      : Promise.resolve();

  const photoImg = q<HTMLImageElement>("[data-fx='photo'] img");
  const photoTask = photoImg
    ? new Promise<void>((resolve) => {
        const run = async () => {
          const { mountPhoto } = await import("./photo");
          const host = photoImg.parentElement as HTMLElement;
          await mountPhoto(host, photoImg);
          resolve();
        };
        if (photoImg.complete) run().catch(() => resolve());
        else photoImg.addEventListener("load", () => run().catch(() => resolve()), { once: true });
      })
    : Promise.resolve();

  const doveHost = q("[data-fx='dove']");
  const doveAnchor = q("[data-fx='photo']");
  const doveTask =
    doveHost && doveAnchor && hero
      ? import("./dove").then(({ mountDove }) => {
          if (mountDove(doveHost, doveAnchor, hero)) hero.dataset.dove3d = "ready";
        })
      : Promise.resolve();

  // Piezas doradas que cruzan rebotando mientras se hace scroll
  import("./puzzles").then(({ watchPuzzles }) => watchPuzzles()).catch(() => {});

  const birthday = q("[data-fx='birthday']");
  if (birthday) {
    lazy(birthday, async () => {
      const { mountBirthday } = await import("./birthday");
      return mountBirthday(birthday);
    });
  }

  // La pantalla de carga espera a que la portada esté lista (máx. 9 s)
  await withTimeout(Promise.allSettled([skyTask, photoTask, doveTask]), 9000);
}

export async function initFx() {
  try {
    await setupFx();
  } catch {
    // Si algo falla, el sitio sigue con las animaciones SVG
  } finally {
    markLoaded("fx");
  }
}
