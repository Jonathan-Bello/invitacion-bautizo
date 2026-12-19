import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { createCanvas, createLoop, createTilt } from "./kit";

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// La profundidad se calcula con la luminosidad suavizada y un óvalo central:
// lo brillante y lo central se "acerca", el fondo se aleja.
const FRAG = /* glsl */ `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform sampler2D uMap;
  uniform vec2 uTilt;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) / 1.07 + 0.5;
    vec3 soft = texture2D(uMap, uv, 3.0).rgb;
    float lum = dot(soft, vec3(0.299, 0.587, 0.114));
    float center = 1.0 - clamp(length((uv - vec2(0.5, 0.45)) * vec2(1.1, 0.9)) * 1.5, 0.0, 1.0);
    float depth = 0.55 * lum + 0.45 * center;
    vec2 offset = uTilt * (depth - 0.45) * 0.07;
    vec3 col = texture2D(uMap, uv + offset).rgb;
    // brillo suave que sigue la inclinación
    float shine = 1.0 - smoothstep(0.0, 0.35, abs((vUv.x + vUv.y * 0.6) - (0.9 + uTilt.x * 1.4 + sin(uTime * 0.5) * 0.1)));
    col += vec3(1.0, 0.95, 0.8) * shine * 0.08;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// Sustituye la imagen por una versión con efecto de profundidad (parallax).
export function mountPhoto(
  host: HTMLElement,
  img: HTMLImageElement,
): Promise<{ dispose: () => void } | null> {
  const stage = createCanvas(host, "photo-3d", 1.5);
  if (!stage) return Promise.resolve(null);

  const src = img.currentSrc || img.src;
  return new Promise((resolve) => {
    new TextureLoader().load(
      src,
      (texture) => {
        texture.colorSpace = SRGBColorSpace;
        const scene = new Scene();
        const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const material = new ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: FRAG,
          uniforms: {
            uMap: { value: texture },
            uTilt: { value: { x: 0, y: 0 } },
            uTime: { value: 0 },
          },
        });
        const quad = new Mesh(new PlaneGeometry(2, 2), material);
        scene.add(quad);

        const tilt = createTilt();
        const loop = createLoop(host, (t) => {
          tilt.update();
          material.uniforms.uTilt.value.x = tilt.tilt.x;
          material.uniforms.uTilt.value.y = tilt.tilt.y;
          material.uniforms.uTime.value = t % 62.8318;
          stage.renderer.render(scene, camera);
        });

        const onResize = () => stage.resize();
        window.addEventListener("resize", onResize, { passive: true });
        stage.renderer.render(scene, camera);
        host.dataset.three = "ready";

        resolve({
          dispose() {
            loop.dispose();
            tilt.dispose();
            window.removeEventListener("resize", onResize);
            texture.dispose();
            material.dispose();
            quad.geometry.dispose();
            stage.dispose();
            delete host.dataset.three;
          },
        });
      },
      undefined,
      () => {
        stage.dispose();
        resolve(null);
      },
    );
  });
}
