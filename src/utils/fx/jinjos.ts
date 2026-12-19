import {
  AnimationMixer,
  Box3,
  Group,
  LoopOnce,
  LoopRepeat,
  Mesh,
  PerspectiveCamera,
  Scene,
  Vector3,
  type AnimationAction,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createCanvas, createLoop } from "./kit";

type CompanionState =
  "WAITING" | "HERO_FLYING" | "HERO_LANDING" | "HERO_IDLE" | "FLYING" | "LANDING" | "CARD_IDLE";
type OrangeState = "WAITING" | "GREETING" | "HAPPY_JUMP" | "IDLE";

// Independent source scenes already contain independent skeletons. No extra clones needed.
function character(gltf: GLTF) {
  const root = new Group();
  const mixer = new AnimationMixer(gltf.scene);
  const idle = gltf.animations.find((clip) => clip.name === "Jinjo Idle");
  if (idle) mixer.clipAction(idle).play();
  mixer.update(0);
  gltf.scene.updateMatrixWorld(true);
  // Measure the posed vertices, not a cached bind-pose bounding box.
  const bounds = new Box3().setFromObject(gltf.scene, true);
  const center = bounds.getCenter(new Vector3());
  const height = bounds.max.y - bounds.min.y;
  const offset = new Group();
  const restOffset = new Vector3(-center.x, -bounds.min.y, -center.z);
  offset.position.copy(restOffset);
  offset.add(gltf.scene);
  const normalized = new Group();
  normalized.add(offset);
  normalized.scale.setScalar(1 / height);
  root.add(normalized);
  const meshes: Mesh[] = [];
  gltf.scene.traverse((object) => {
    if (object instanceof Mesh) {
      meshes.push(object);
      // Animated source bounds do not include our root-motion compensation.
      object.frustumCulled = false;
    }
  });
  const poseBounds = new Box3();
  const vertex = new Vector3();
  let settling = 0;
  let active: AnimationAction | undefined = idle ? mixer.clipAction(idle) : undefined;
  return {
    root,
    mixer,
    stabilizeFlight(flying: boolean, dt: number) {
      settling = flying ? 0.3 : Math.max(0, settling - dt);
      if (settling === 0) {
        offset.position.copy(restOffset);
        return;
      }
      // Rescue clips contain an ascending spiral. Keep their skeletal poses,
      // but let the HTML-based trajectory own the translation of the character.
      root.updateMatrixWorld(true);
      poseBounds.makeEmpty();
      for (const mesh of meshes) {
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          poseBounds.expandByPoint(mesh.getVertexPosition(i, vertex));
        }
      }
      offset.position.set(
        -(poseBounds.min.x + poseBounds.max.x) / 2,
        -poseBounds.min.y,
        -(poseBounds.min.z + poseBounds.max.z) / 2,
      );
    },
    play(name: string, once = false, reduced = false) {
      const clip = gltf.animations.find((item) => item.name === name);
      if (!clip) throw new Error(`Missing Jinjo animation: ${name}`);
      const next = mixer.clipAction(clip);
      if (next === active) return;
      next.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
      next.clampWhenFinished = once;
      next.play();
      if (active) next.crossFadeFrom(active, reduced ? 0 : 0.22, false);
      active = next;
      if (reduced) mixer.update(0);
    },
    restPose() {
      if (!idle) return;
      mixer.stopAllAction();
      active = mixer.clipAction(idle);
      active.reset().setLoop(LoopRepeat, Infinity).play();
      mixer.update(0);
      settling = 0;
      offset.position.copy(restOffset);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
      const geometries = new Set<Mesh["geometry"]>();
      const materials = new Set<import("three").Material>();
      const textures = new Set<import("three").Texture>();
      gltf.scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material)
          ? object.material
          : [object.material]) {
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value && typeof value === "object" && "isTexture" in value)
              textures.add(value as import("three").Texture);
          }
        }
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
      textures.forEach((item) => item.dispose());
    },
  };
}

export async function mountJinjos(host: HTMLElement, anchor: HTMLElement, hero: HTMLElement) {
  const farewell = document.querySelector<HTMLElement>("[data-jinjo-farewell]");
  const start = hero.querySelector<HTMLElement>("[data-jinjo-start]");
  const trigger = document.querySelector<HTMLButtonElement>("[data-jinjo-trigger]");
  const destinations = ["mass", "lunch"].map((id) =>
    document.querySelector<HTMLElement>(`[data-jinjo-landing="${id}"]`),
  );
  if (!farewell || !start || !trigger || destinations.some((element) => !element)) return null;
  const loader = new GLTFLoader();
  // N64 source metadata is not the pivot-container convention of Three.js r187.
  loader.register((parser) => ({
    name: "N64_SOURCE_METADATA",
    beforeRoot() {
      for (const node of parser.json.nodes ?? []) {
        if (node.extras?.sourceBoneIndex !== undefined && node.extras.pivot) {
          node.extras.sourcePivot = node.extras.pivot;
          delete node.extras.pivot;
        }
      }
      return null;
    },
  }));
  const results = await Promise.allSettled(
    ["blue", "green", "orange"].map((color) =>
      loader.loadAsync(`/models/jinjo/${color}-jinjo.glb`),
    ),
  );
  if (results.some((result) => result.status === "rejected")) {
    for (const result of results)
      if (result.status === "fulfilled") character(result.value).dispose();
    console.error("No se pudieron cargar los Jinjos locales.");
    return null;
  }
  const [blue, green, orange] = results.map((result) =>
    character((result as PromiseFulfilledResult<GLTF>).value),
  );
  const companions = [blue, green].map((model, index) => ({
    ...model,
    perch: destinations[index]!,
    state: "WAITING" as CompanionState,
    x: 0,
    y: 0,
    size: 96,
    sourceX: 0,
    sourceY: 0,
    elapsed: 0,
    idleTime: 0,
    pokeTime: 1,
    notified: false,
  }));
  const stage = createCanvas(host, "jinjos-3d", 1.5);
  if (!stage) {
    [blue, green, orange].forEach((model) => model.dispose());
    return null;
  }
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 10000);
  scene.add(blue.root, green.root, orange.root);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let opened = document.documentElement.dataset.invitation === "open";
  let entranceStarted = false;
  let launched = false;
  let launchRequested = false;
  let orangeTime = 0;
  let orangeState: OrangeState = "WAITING";
  let talking = false;
  let dialogueOpen = false;
  const setState = (companion: (typeof companions)[number], state: CompanionState) => {
    if (companion.state === state) return;
    companion.state = state;
    host.dataset[companion === companions[0] ? "blueState" : "greenState"] = state;
    companion.play(
      state === "FLYING" || state === "HERO_FLYING"
        ? "Jinjo Fly Start"
        : state === "LANDING" || state === "HERO_LANDING"
          ? "Jinjo Fly End"
          : "Jinjo Idle",
      state === "FLYING" ||
        state === "LANDING" ||
        state === "HERO_FLYING" ||
        state === "HERO_LANDING",
      reduced.matches,
    );
  };
  const setOrange = (state: OrangeState) => {
    if (orangeState === state) return;
    orangeState = state;
    host.dataset.orangeState = state;
    orange.play(
      state === "GREETING"
        ? "Jinjo Help"
        : state === "HAPPY_JUMP"
          ? "Jinjo Jump [0031, 0.75s]"
          : "Jinjo Idle",
      state === "HAPPY_JUMP",
      reduced.matches,
    );
  };
  [blue, green, orange].forEach((model) => model.play("Jinjo Idle"));
  host.dataset.blueState = host.dataset.greenState = "WAITING";
  const place = (root: Group, x: number, feet: number, height: number) => {
    root.scale.setScalar(height);
    root.position.set(x - stage.width / 2, stage.height / 2 - feet, 0);
  };
  const resize = () => {
    stage.resize();
    camera.aspect = stage.width / stage.height;
    camera.position.z = stage.height / 2 / Math.tan(Math.PI / 12);
    camera.updateProjectionMatrix();
  };
  resize();
  // The observer only requests a launch. It never reverses or resets an arrival.
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) launchRequested = true;
    },
    { threshold: 0.05 },
  );
  observer.observe(anchor);
  const onOpen = () => {
    opened = true;
  };
  const onTalk = (event: Event) => {
    const detail = (event as CustomEvent<{ open: boolean; talking: boolean }>).detail;
    dialogueOpen = detail.open;
    talking = detail.talking;
    const companion = companions[0];
    if (companion.state !== "HERO_IDLE" && companion.state !== "CARD_IDLE") return;
    if (talking && !reduced.matches) companion.play("Jinjo Help");
    else companion.restPose();
  };
  const onPoke = () => {
    const companion = companions[0];
    if (
      !companion.root.visible ||
      (companion.state !== "HERO_IDLE" && companion.state !== "CARD_IDLE")
    )
      return;
    companion.pokeTime = 0;
    document.dispatchEvent(new CustomEvent("jinjo:interact", { detail: { color: "blue" } }));
  };
  document.addEventListener("invitation:open", onOpen);
  document.addEventListener("jinjo:dialog", onTalk);
  trigger.addEventListener("click", onPoke);
  window.addEventListener("resize", resize, { passive: true });
  const smooth = (value: number) => value * value * (3 - 2 * value);
  const loop = createLoop(host, (_time, dt) => {
    const H = stage.height;
    const intro = start.getBoundingClientRect();
    // The open event precedes the envelope fade. Start when the hero is revealed,
    // so the entrance is visible instead of playing behind the closed letter.
    if (opened && !entranceStarted && document.documentElement.dataset.invitation === "open") {
      entranceStarted = true;
      for (const [index, companion] of companions.entries()) {
        companion.sourceX = index === 0 ? -140 : stage.width + 140;
        companion.sourceY = intro.bottom + window.scrollY + 100;
        companion.elapsed = -0.25 - index * 0.2;
        setState(companion, reduced.matches ? "HERO_IDLE" : "HERO_FLYING");
      }
    }
    if (
      opened &&
      launchRequested &&
      !launched &&
      companions.every((item) => item.state === "HERO_IDLE")
    ) {
      launched = true;
      observer.disconnect();
      for (const [index, companion] of companions.entries()) {
        companion.sourceX = intro.left + intro.width * (index === 0 ? 0.3 : 0.7);
        // Re-enter from above the viewport once the locations are reached.
        // Store document coordinates so scrolling back cannot pin them to the screen.
        companion.sourceY = Math.max(intro.bottom + window.scrollY, window.scrollY - 24);
        companion.elapsed = -index * 0.18;
        setState(companion, "FLYING");
      }
    }
    for (const [index, companion] of companions.entries()) {
      companion.size = Math.min(100, Math.max(76, stage.width * 0.2));
      const perch = companion.perch.getBoundingClientRect();
      const targetX = perch.left + perch.width / 2;
      const targetY = perch.bottom;
      let turn = 0;
      if (companion.state === "WAITING" || companion.state === "HERO_IDLE") {
        companion.x = intro.left + intro.width * (index === 0 ? 0.3 : 0.7);
        companion.y = intro.bottom;
      } else if (companion.state === "HERO_FLYING" || companion.state === "HERO_LANDING") {
        companion.elapsed += dt;
        const u = reduced.matches ? 1 : Math.min(1, Math.max(0, companion.elapsed / 3.2));
        const ease = 1 - Math.pow(1 - u, 2.2);
        const homeX = intro.left + intro.width * (index === 0 ? 0.3 : 0.7);
        const homeY = intro.bottom;
        // Face inward during the entrance, then turn toward the guest to land.
        turn =
          index === 0
            ? Math.PI * (1 - smooth(Math.min(1, Math.max(0, (companion.elapsed - 1.5) / 0.8))))
            : 0;
        const sourceY = companion.sourceY - window.scrollY;
        const controlX = homeX + (index === 0 ? -90 : 90);
        // Keep the animated head below the introductory text on narrow screens.
        const controlY = homeY + 12;
        companion.x =
          (1 - ease) ** 2 * companion.sourceX +
          2 * (1 - ease) * ease * controlX +
          ease ** 2 * homeX;
        companion.y =
          (1 - ease) ** 2 * sourceY +
          2 * (1 - ease) * ease * controlY +
          ease ** 2 * homeY +
          Math.sin(u * Math.PI) * companion.size * 0.65;
        if (companion.elapsed >= 1.5 && companion.state === "HERO_FLYING")
          setState(companion, "HERO_LANDING");
        if (reduced.matches || companion.elapsed >= 3.8) {
          setState(companion, "HERO_IDLE");
          companion.x = homeX;
          companion.y = homeY;
        }
      } else if (companion.state === "FLYING" || companion.state === "LANDING") {
        companion.elapsed += dt;
        const u = reduced.matches ? 1 : Math.min(1, Math.max(0, companion.elapsed / 3.6));
        const ease = 1 - Math.pow(1 - u, 3);
        const sourceY = companion.sourceY - window.scrollY;
        companion.x =
          companion.sourceX +
          (targetX - companion.sourceX) * ease +
          Math.sin(u * Math.PI) * (index === 0 ? -45 : 45);
        companion.y = sourceY + (targetY - sourceY) * ease - Math.sin(u * Math.PI) * 40;
        // A single happy turn on approach; never an orbit or scroll-driven reversal.
        turn = Math.PI * 2 * smooth(Math.min(1, Math.max(0, (u - 0.35) / 0.5)));
        if (u >= 0.72 && companion.state === "FLYING") setState(companion, "LANDING");
        if (reduced.matches || companion.elapsed >= 4.75) {
          setState(companion, "CARD_IDLE");
          if (index === 0 && !companion.notified) {
            companion.notified = true;
            document.dispatchEvent(new CustomEvent("fx:landed"));
          }
        }
      } else {
        companion.x = targetX;
        companion.y = targetY;
      }
      // Landing is a one-way state: scrolling up leaves each Jinjo on its card.
      if (companion.state === "CARD_IDLE") {
        companion.x = targetX;
        companion.y = targetY;
        turn = 0;
      }
      companion.root.visible =
        opened &&
        companion.state !== "WAITING" &&
        companion.y > -24 &&
        companion.y - companion.size < H;
      if (companion.root.visible) {
        if (!reduced.matches) {
          const reading =
            index === 0 &&
            dialogueOpen &&
            (companion.state === "CARD_IDLE" || companion.state === "HERO_IDLE");
          if (!reading || talking) companion.mixer.update(dt);
          companion.pokeTime += dt;
          if (!reading && companion.pokeTime < 0.4)
            companion.y -= Math.sin((companion.pokeTime / 0.4) * Math.PI) * 18;
          if (index === 0 && dialogueOpen && talking)
            companion.y -= Math.abs(Math.sin(_time * 8)) * 2;
          if (!reading && (companion.state === "CARD_IDLE" || companion.state === "HERO_IDLE")) {
            companion.idleTime += dt;
            companion.play(companion.idleTime % 8 < 2 ? "Jinjo Help" : "Jinjo Idle");
          }
        } else companion.play("Jinjo Idle", false, true);
        companion.stabilizeFlight(
          companion.state === "HERO_FLYING" ||
            companion.state === "HERO_LANDING" ||
            companion.state === "FLYING" ||
            companion.state === "LANDING",
          dt,
        );
        place(companion.root, companion.x, companion.y, companion.size);
        companion.root.rotation.set(0, reduced.matches ? 0 : turn, 0);
      } else if (
        companion.state === "FLYING" ||
        companion.state === "LANDING" ||
        companion.state === "HERO_FLYING" ||
        companion.state === "HERO_LANDING"
      ) {
        if (!reduced.matches) companion.mixer.update(dt);
        companion.stabilizeFlight(true, dt);
      }
    }
    const speaker = companions[0];
    trigger.hidden =
      !speaker.root.visible || (speaker.state !== "HERO_IDLE" && speaker.state !== "CARD_IDLE");
    if (!trigger.hidden) {
      trigger.style.width = trigger.style.height = `${speaker.size}px`;
      trigger.style.transform = `translate(${speaker.x - speaker.size / 2}px, ${speaker.y - speaker.size}px)`;
    }
    const end = farewell.getBoundingClientRect();
    orange.root.visible = opened && end.bottom > 0 && end.top < H;
    if (orange.root.visible) {
      if (!reduced.matches) orangeTime += dt;
      const phase = orangeTime % 10;
      setOrange(
        reduced.matches
          ? "IDLE"
          : phase < 3
            ? "GREETING"
            : phase >= 7 && phase < 7.75
              ? "HAPPY_JUMP"
              : "IDLE",
      );
      if (!reduced.matches) orange.mixer.update(dt);
      place(orange.root, end.left + end.width / 2, end.bottom, Math.min(100, end.height));
      orange.root.rotation.set(0, 0, 0);
    } else setOrange("WAITING");
    stage.renderer.render(scene, camera);
  });
  host.dataset.three = "ready";
  const dispose = () => {
    loop.dispose();
    observer.disconnect();
    document.removeEventListener("invitation:open", onOpen);
    document.removeEventListener("jinjo:dialog", onTalk);
    document.removeEventListener("astro:before-swap", dispose);
    trigger.removeEventListener("click", onPoke);
    trigger.hidden = true;
    window.removeEventListener("resize", resize);
    [blue, green, orange].forEach((model) => model.dispose());
    stage.dispose();
    delete host.dataset.three;
  };
  document.addEventListener("astro:before-swap", dispose, { once: true });
  return { dispose };
}
