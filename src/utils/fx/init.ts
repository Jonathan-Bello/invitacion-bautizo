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

// Une todos los efectos 3D con su lugar en la página (atributos data-fx).
export async function initFx() {
  const hero = q("#inicio");

  const sky = q("[data-fx='sky']");
  if (sky && hero) {
    const { mountSky } = await import("./sky");
    if (mountSky(sky, hero)) hero.dataset.sky3d = "ready";
  }

  const photoImg = q<HTMLImageElement>("[data-fx='photo'] img");
  if (photoImg) {
    const run = async () => {
      const { mountPhoto } = await import("./photo");
      const host = photoImg.parentElement as HTMLElement;
      if (await mountPhoto(host, photoImg)) host.dataset.three = "ready";
    };
    if (photoImg.complete) run();
    else photoImg.addEventListener("load", run, { once: true });
  }

  const doveHost = q("[data-fx='dove']");
  const doveAnchor = q(".dove:not(.dove-2)");
  if (doveHost && doveAnchor && hero) {
    const { mountDove } = await import("./dove");
    if (mountDove(doveHost, doveAnchor, hero)) hero.dataset.dove3d = "ready";
  }

  const countdown = q("[data-fx='countdown']");
  const countdownSection = q("#cuenta-regresiva");
  if (countdown && countdownSection) {
    lazy(countdownSection, async () => {
      const { mountCountdown } = await import("./countdown");
      return mountCountdown(countdown, countdownSection);
    });
  }

  const birthday = q("[data-fx='birthday']");
  if (birthday) {
    lazy(birthday, async () => {
      const { mountBirthday } = await import("./birthday");
      return mountBirthday(birthday);
    });
  }
}
