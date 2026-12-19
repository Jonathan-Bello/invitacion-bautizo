import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";

const GOLD = [0.769, 0.659, 0.416];
const GOLD_LIGHT = [0.918, 0.875, 0.769];
const SKY = [0.525, 0.698, 0.89];
const WHITE = [1, 1, 1];
const CONFETTI_COLORS = [GOLD, GOLD_LIGHT, SKY, WHITE];
const CONFETTI_MAX = 480;

const DUST_VERT = /* glsl */ `
  attribute vec4 aData;   // x, y, velocidad, fase
  attribute vec2 aB;      // profundidad, tamaño
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uView;
  uniform vec2 uPointer;
  uniform float uDpr;
  varying float vTwinkle;
  varying float vDepth;
  void main() {
    float y = mod(aData.y - uTime * aData.z - uScroll * aB.x * 0.35, uView.y + 40.0) - 20.0;
    float x = aData.x + sin(uTime * 0.45 + aData.w) * 14.0 + uPointer.x * aB.x * 26.0;
    y += uPointer.y * aB.x * 18.0;
    gl_Position = projectionMatrix * vec4(x, y, 0.0, 1.0);
    gl_PointSize = aB.y * uDpr * (0.7 + aB.x * 0.6);
    vTwinkle = 0.55 + 0.45 * sin(uTime * 1.6 + aData.w * 6.0);
    vDepth = aB.x;
  }
`;

const DUST_FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  uniform vec3 uColor;
  varying float vTwinkle;
  varying float vDepth;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    float core = (1.0 - smoothstep(0.0, 0.5, d));
    // destello en cruz
    float cross = max(0.0, 1.0 - abs(p.x) * 14.0) * max(0.0, 0.5 - abs(p.y)) * 2.0
                + max(0.0, 1.0 - abs(p.y) * 14.0) * max(0.0, 0.5 - abs(p.x)) * 2.0;
    float a = (core * core + cross * 0.35) * vTwinkle * (0.35 + vDepth * 0.5);
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

const BLOOM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BLOOM_FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  uniform float uP;
  uniform float uAspect;
  varying vec2 vUv;
  void main() {
    vec2 c = (vUv - vec2(0.5, 0.55)) * vec2(uAspect, 1.0);
    float d = length(c);
    float radius = 0.08 + uP * 1.5;
    float core = exp(-d * d / (radius * radius * 0.5));
    float ring = (1.0 - smoothstep(0.0, 0.1, abs(d - radius * 0.9))) * 0.5;
    float fade = sin(uP * 3.14159);
    float a = (core * 0.85 + ring) * fade;
    vec3 col = mix(vec3(1.0, 0.92, 0.7), vec3(0.85, 0.93, 1.0), clamp(d * 1.2, 0.0, 1.0));
    gl_FragColor = vec4(col, a);
  }
`;

const CONF_VERT = /* glsl */ `
  attribute vec4 aColor;  // rgb + vida (0..1)
  attribute vec2 aShape;  // tamaño, rotación
  uniform float uDpr;
  varying vec4 vColor;
  varying float vRot;
  void main() {
    vColor = aColor;
    vRot = aShape.y;
    gl_Position = projectionMatrix * vec4(position, 1.0);
    gl_PointSize = aColor.a > 0.0 ? aShape.x * uDpr : 0.0;
  }
`;

const CONF_FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  varying vec4 vColor;
  varying float vRot;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vRot);
    float s = sin(vRot);
    vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    // tira rectangular que gira (se ve como papel brillante)
    float m = step(abs(q.x), 0.5) * step(abs(q.y), 0.22);
    if (m < 0.5) discard;
    float shade = 0.75 + 0.25 * sin(vRot * 2.0);
    gl_FragColor = vec4(vColor.rgb * shade, min(1.0, vColor.a * 1.6));
  }
`;

export class MagicFx extends HTMLElement {
  private renderer?: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(0, 1, 0, 1, -10, 10);
  private dust?: Points;
  private dustMat?: ShaderMaterial;
  private confMat?: ShaderMaterial;
  private confPos = new Float32Array(CONFETTI_MAX * 3);
  private confColor = new Float32Array(CONFETTI_MAX * 4);
  private confShape = new Float32Array(CONFETTI_MAX * 2);
  private confVel = new Float32Array(CONFETTI_MAX * 3); // vx, vy, vrot
  private confLife = new Float32Array(CONFETTI_MAX * 2); // restante, total
  private confGeo?: BufferGeometry;
  private cursor = 0;
  private raf = 0;
  private last = 0;
  private running = false;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  private slowFrames = 0;
  private frames = 0;
  private frameTimeSum = 0;
  private confettiSeen = false;
  private bloom?: Mesh;
  private bloomMat?: ShaderMaterial;
  private bloomStart = -1;
  private observer?: IntersectionObserver;

  connectedCallback() {
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    this.renderer = renderer;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    renderer.setPixelRatio(this.dpr);
    renderer.setClearColor(0x000000, 0);
    this.append(renderer.domElement);

    this.resize();
    this.buildDust();
    this.buildConfetti();
    this.buildBloom();

    window.addEventListener("resize", this.resize, { passive: true });
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    document.addEventListener("invitation:open", this.onOpen);
    document.addEventListener("click", this.onClick, true);

    this.observeConfirm();
    this.start();
    requestAnimationFrame(() => this.setAttribute("data-ready", ""));
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("pointermove", this.onPointer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    document.removeEventListener("invitation:open", this.onOpen);
    document.removeEventListener("click", this.onClick, true);
    this.observer?.disconnect();
    this.dust?.geometry.dispose();
    this.dustMat?.dispose();
    this.confGeo?.dispose();
    this.confMat?.dispose();
    this.renderer?.dispose();
  }

  private resize = () => {
    if (!this.renderer) return;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.renderer.setSize(this.w, this.h);
    this.camera.left = 0;
    this.camera.right = this.w;
    this.camera.top = 0;
    this.camera.bottom = this.h;
    this.camera.updateProjectionMatrix();
    this.dustMat?.uniforms.uView.value.set(this.w, this.h);
    if (this.bloom && this.bloomMat) {
      this.bloom.position.set(this.w / 2, this.h / 2, 0);
      this.bloom.scale.set(this.w, -this.h, 1);
      this.bloomMat.uniforms.uAspect.value = this.w / this.h;
    }
  };

  private buildDust() {
    const count = Math.min(140, Math.round((this.w * this.h) / 9000));
    const data = new Float32Array(count * 4);
    const meta = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      data[i * 4] = Math.random() * this.w;
      data[i * 4 + 1] = Math.random() * this.h;
      data[i * 4 + 2] = 4 + Math.random() * 10; // sube lento
      data[i * 4 + 3] = Math.random() * Math.PI * 2;
      meta[i * 2] = Math.random();
      meta[i * 2 + 1] = 6 + Math.random() * 12;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("aData", new BufferAttribute(data, 4));
    geo.setAttribute("aB", new BufferAttribute(meta, 2));
    geo.boundingSphere = null;

    this.dustMat = new ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uView: {
          value: {
            x: this.w,
            y: this.h,
            set(x: number, y: number) {
              this.x = x;
              this.y = y;
            },
          },
        },
        uPointer: { value: { x: 0, y: 0 } },
        uDpr: { value: this.dpr },
        uColor: { value: { x: GOLD[0], y: GOLD[1], z: GOLD[2] } },
      },
    });
    this.dust = new Points(geo, this.dustMat);
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  private buildConfetti() {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(this.confPos, 3));
    geo.setAttribute("aColor", new BufferAttribute(this.confColor, 4));
    geo.setAttribute("aShape", new BufferAttribute(this.confShape, 2));
    geo.boundingSphere = null;
    this.confGeo = geo;
    this.confMat = new ShaderMaterial({
      vertexShader: CONF_VERT,
      fragmentShader: CONF_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uDpr: { value: this.dpr } },
    });
    const points = new Points(geo, this.confMat);
    points.frustumCulled = false;
    this.scene.add(points);
  }

  // Destello de luz que "atraviesa" el sobre al abrirse
  private buildBloom() {
    this.bloomMat = new ShaderMaterial({
      vertexShader: BLOOM_VERT,
      fragmentShader: BLOOM_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uP: { value: 0 }, uAspect: { value: this.w / this.h } },
    });
    this.bloom = new Mesh(new PlaneGeometry(1, 1), this.bloomMat);
    this.bloom.visible = false;
    this.bloom.frustumCulled = false;
    this.bloom.renderOrder = 10;
    this.scene.add(this.bloom);
  }

  // Lanza confeti desde (x, y) en píxeles
  private burst(x: number, y: number, amount: number, spread = 1) {
    for (let n = 0; n < amount; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CONFETTI_MAX;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1 * spread;
      const speed = 260 + Math.random() * 420;
      const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      const life = 1.6 + Math.random() * 1.0;

      this.confPos.set([x, y, 0], i * 3);
      this.confVel.set(
        [Math.cos(angle) * speed, Math.sin(angle) * speed, (Math.random() - 0.5) * 12],
        i * 3,
      );
      this.confColor.set([color[0], color[1], color[2], 1], i * 4);
      this.confShape.set([8 + Math.random() * 8, Math.random() * Math.PI * 2], i * 2);
      this.confLife.set([life, life], i * 2);
    }
  }

  // Lluvia suave desde arriba (al llegar a Confirmar)
  private rain(amount: number) {
    for (let n = 0; n < amount; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CONFETTI_MAX;
      const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      const life = 2.4 + Math.random() * 1.4;
      this.confPos.set([Math.random() * this.w, -10 - Math.random() * 120, 0], i * 3);
      this.confVel.set(
        [(Math.random() - 0.5) * 60, 80 + Math.random() * 140, (Math.random() - 0.5) * 8],
        i * 3,
      );
      this.confColor.set([color[0], color[1], color[2], 1], i * 4);
      this.confShape.set([7 + Math.random() * 7, Math.random() * Math.PI * 2], i * 2);
      this.confLife.set([life, life], i * 2);
    }
  }

  private onOpen = () => {
    this.bloomStart = performance.now() + 900;
    // Pequeño retraso para que coincida con la apertura del sobre
    window.setTimeout(() => this.burst(this.w / 2, this.h * 0.55, 150, 1.4), 350);
    window.setTimeout(() => this.burst(this.w * 0.25, this.h * 0.7, 60, 0.8), 650);
    window.setTimeout(() => this.burst(this.w * 0.75, this.h * 0.7, 60, 0.8), 800);
  };

  private onClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const button = target?.closest("[data-rsvp]");
    if (!button) return;
    const rect = button.getBoundingClientRect();
    this.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 70, 1.2);
  };

  private observeConfirm() {
    const section = document.getElementById("confirmar");
    if (!section) return;
    this.observer = new IntersectionObserver(
      (entries) => {
        if (this.confettiSeen) return;
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio > 0.35)) {
          this.confettiSeen = true;
          this.rain(110);
          this.observer?.disconnect();
        }
      },
      { threshold: [0.35] },
    );
    this.observer.observe(section);
  }

  private onPointer = (event: PointerEvent) => {
    this.pointer.tx = event.clientX / this.w - 0.5;
    this.pointer.ty = event.clientY / this.h - 0.5;
  };

  private onVisibility = () => {
    if (document.hidden) this.stop();
    else this.start();
  };

  private start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame = (now: number) => {
    if (!this.running || !this.renderer) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;

    // Si el equipo va lento, apaga el polvo en vez de ponerse pesado
    this.frames++;
    this.frameTimeSum += dt * 1000;
    if (this.frames === 90) {
      if (this.frameTimeSum / this.frames > 34) {
        this.slowFrames++;
        if (this.dust) this.dust.visible = false;
      }
      this.frames = 0;
      this.frameTimeSum = 0;
    }

    this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.06;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.06;

    if (this.dustMat && this.dust?.visible) {
      const u = this.dustMat.uniforms;
      u.uTime.value = now / 1000;
      u.uScroll.value = window.scrollY;
      u.uPointer.value.x = this.pointer.x;
      u.uPointer.value.y = this.pointer.y;
    }

    let alive = false;
    for (let i = 0; i < CONFETTI_MAX; i++) {
      const life = this.confLife[i * 2];
      if (life <= 0) continue;
      alive = true;
      const remaining = life - dt;
      this.confLife[i * 2] = remaining;
      const total = this.confLife[i * 2 + 1];
      if (remaining <= 0) {
        this.confColor[i * 4 + 3] = 0;
        continue;
      }
      // gravedad + fricción del aire
      this.confVel[i * 3] *= 1 - 1.4 * dt;
      this.confVel[i * 3 + 1] = this.confVel[i * 3 + 1] * (1 - 1.1 * dt) + 620 * dt;
      this.confPos[i * 3] += this.confVel[i * 3] * dt;
      this.confPos[i * 3 + 1] += this.confVel[i * 3 + 1] * dt;
      this.confShape[i * 2 + 1] += this.confVel[i * 3 + 2] * dt;
      const t = remaining / total;
      this.confColor[i * 4 + 3] = t < 0.25 ? t / 0.25 : 1;
    }
    if (alive && this.confGeo) {
      this.confGeo.attributes.position.needsUpdate = true;
      this.confGeo.attributes.aColor.needsUpdate = true;
      this.confGeo.attributes.aShape.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.frame);
  };
}
