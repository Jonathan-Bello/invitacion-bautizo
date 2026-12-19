import { ExtrudeGeometry, Shape } from "three";

// Pieza de rompecabezas original: cuadrado con dos pestañas (derecha y arriba)
// y dos huecos (abajo e izquierda). Mide 1 × 1 sin contar las pestañas.
const D = 0.13; // distancia del centro del botón al borde
const R = 0.17; // radio del botón
const NECK = Math.sqrt(R * R - D * D);
const ALPHA = Math.asin(D / R);
const ARC_STEPS = 9; // pocos puntos: se ve facetado, low poly

type P = [number, number];

function edge(p0: P, p1: P, out: P, knob: 1 | -1): P[] {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const u: P = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
  const mid: P = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
  const to = (x: number, y: number): P => [
    mid[0] + u[0] * x + out[0] * y,
    mid[1] + u[1] * x + out[1] * y,
  ];

  const pts: P[] = [p0, to(-len / 4, 0), to(-NECK - 0.05, 0), to(-NECK, 0)];
  // arco por el lado de afuera (pestaña) o de adentro (hueco)
  for (let i = 0; i <= ARC_STEPS; i++) {
    const t = i / ARC_STEPS;
    const phi = Math.PI + ALPHA - t * (Math.PI + 2 * ALPHA);
    pts.push(to(R * Math.cos(phi), knob * (D + R * Math.sin(phi))));
  }
  pts.push(to(NECK + 0.05, 0), to(len / 4, 0));
  return pts;
}

export function puzzleShape(): Shape {
  const h = 0.5;
  const points: P[] = [
    ...edge([-h, -h], [h, -h], [0, -1], -1), // abajo: hueco
    ...edge([h, -h], [h, h], [1, 0], 1), // derecha: pestaña
    ...edge([h, h], [-h, h], [0, 1], 1), // arriba: pestaña
    ...edge([-h, h], [-h, -h], [-1, 0], -1), // izquierda: hueco
  ];
  const shape = new Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  return shape;
}

export function puzzleGeometry(depth = 0.22): ExtrudeGeometry {
  const geo = new ExtrudeGeometry(puzzleShape(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 1,
    curveSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
