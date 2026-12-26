import * as THREE from "three";

/** Punto de perfil: ancho (semieje x), altura y radio de redondeo. */
type Node = [w: number, y: number, r?: number];

/** Redondea las esquinas de una polilínea y la muestrea. */
function fillet(nodes: Node[], steps = 7): [number, number][] {
  const out: [number, number][] = [];
  nodes.forEach(([x, y, r = 0], i) => {
    const prev = nodes[i - 1];
    const next = nodes[i + 1];
    if (!r || !prev || !next) {
      out.push([x, y]);
      return;
    }
    const a = new THREE.Vector2(prev[0] - x, prev[1] - y);
    const b = new THREE.Vector2(next[0] - x, next[1] - y);
    const d = Math.min(r, a.length() * 0.49, b.length() * 0.49);
    a.setLength(d);
    b.setLength(d);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      out.push([
        x + a.x * u * u + b.x * t * t,
        y + a.y * u * u + b.y * t * t,
      ]);
    }
  });
  // Puntos intermedios en tramos largos para que las normales queden suaves.
  const dense: [number, number][] = [];
  out.forEach((p, i) => {
    const q = out[i - 1];
    if (q) {
      const len = Math.hypot(p[0] - q[0], p[1] - q[1]);
      const n = Math.min(8, Math.floor(len / 0.12));
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1);
        dense.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t]);
      }
    }
    dense.push(p);
  });
  return dense;
}

interface LoftOptions {
  segments?: number;
  /** Relación profundidad/ancho según la altura. */
  depth?: (w: number, y: number) => number;
  /** Exponente de la superelipse: 2 = círculo, 5 = rectángulo redondeado. */
  power?: (w: number, y: number) => number;
  /** Modula el radio según el ángulo (estrías). */
  flute?: (angle: number, y: number) => number;
}

/** Genera una superficie suave apilando superelipses. */
export function loft(nodes: Node[], options: LoftOptions = {}): THREE.BufferGeometry {
  const { segments = 72, depth = () => 1, power = () => 2, flute = () => 1 } = options;
  const profile = fillet(nodes);
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];

  profile.forEach(([w, y], row) => {
    const n = power(w, y);
    const k = depth(w, y);
    for (let s = 0; s < segments; s++) {
      const angle = (s / segments) * Math.PI * 2;
      // Distribuye más vértices en las esquinas.
      const c = Math.cos(angle);
      const z = Math.sin(angle);
      const f = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(z), n), -1 / n);
      const m = flute(angle, y);
      position.push(c * f * w * m, y, z * f * w * k * m);
      uv.push(s / segments, row / (profile.length - 1));
    }
  });

  for (let row = 0; row < profile.length - 1; row++) {
    for (let s = 0; s < segments; s++) {
      const a = row * segments + s;
      const b = row * segments + ((s + 1) % segments);
      const c = a + segments;
      const d = b + segments;
      index.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const NECK_Y = 0.86;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** De frasco rectangular redondeado a cuello circular. */
const bodyDepth = (w: number, y: number) =>
  mix(0.66, 1, clamp((y - 0.52) / (NECK_Y - 0.52)) ** 1.4);
const bodyPower = (_w: number, y: number) =>
  mix(4.6, 2, clamp((y - 0.5) / (NECK_Y - 0.5)));

export function buildBottle(detail: "alto" | "medio") {
  const seg = detail === "alto" ? 96 : 64;

  const glass = loft(
    [
      [0.0001, -0.97],
      [0.5, -0.97, 0.1],
      [0.56, -1, 0.05],
      [0.74, -1, 0.12],
      [0.8, 0.62, 0.3],
      [0.31, 0.84, 0.12],
      [0.285, 0.95, 0.04],
      [0.285, 1.02, 0.02],
      [0.31, 1.045, 0.02],
      [0.285, 1.07, 0.02],
      [0.285, 1.13, 0.02],
      [0.31, 1.155, 0.02],
      [0.285, 1.18, 0.02],
      [0.285, 1.27, 0.03],
      [0.22, 1.29, 0.03],
      [0.205, 1.2],
    ],
    { segments: seg, depth: bodyDepth, power: bodyPower },
  );

  const liquid = loft(
    [
      [0.0001, -0.74],
      [0.655, -0.76, 0.16],
      [0.715, 0.56, 0.24],
      [0.4, 0.69, 0.05],
      [0.0001, 0.69],
    ],
    { segments: seg, depth: bodyDepth, power: bodyPower },
  );

  // Película de esmalte que queda en el interior del cuello.
  const residue = loft(
    [
      [0.33, 0.7],
      [0.235, 0.82, 0.08],
      [0.215, 1.0],
      [0.205, 1.24],
    ],
    { segments: 40 },
  );

  const flutes = 34;
  const cap = loft(
    [
      [0.0001, 1.02],
      [0.34, 1.02],
      [0.36, 0.98, 0.01],
      [0.4, 0.98, 0.014],
      [0.4, 1.12, 0.014],
      [0.37, 1.125, 0.004],
      [0.369, 1.14],
      [0.367, 1.19],
      [0.366, 1.2],
      [0.337, 2.44],
      [0.337, 2.45],
      [0.336, 2.49],
      [0.352, 2.5, 0.006],
      [0.352, 2.6, 0.045],
      [0.0001, 2.635],
    ],
    {
      segments: detail === "alto" ? flutes * 8 : flutes * 6,
      flute: (angle, y) => {
        const on = clamp((y - 1.121) / 0.004) * clamp((2.49 - y) / 0.04);
        return 1 - on * 0.06 * (0.5 + 0.5 * Math.cos(angle * flutes)) ;
      },
    },
  );

  const stem = loft(
    [
      [0.17, 1.0],
      [0.17, 0.92, 0.03],
      [0.06, 0.86, 0.04],
      [0.045, 0.3],
      [0.04, 0.0],
      [0.058, -0.01, 0.01],
      [0.058, -0.14],
    ].reverse() as Node[],
    { segments: 24 },
  );

  const bristles = loft(
    [
      [0.0001, -0.7],
      [0.07, -0.68, 0.04],
      [0.115, -0.58, 0.06],
      [0.12, -0.44, 0.08],
      [0.085, -0.26, 0.08],
      [0.056, -0.12],
    ],
    {
      segments: 72,
      depth: () => 0.62,
      flute: (a, y) => 1 - 0.07 * Math.pow(Math.abs(Math.sin(a * 11 + y * 1.5)), 0.8) * clamp((y + 0.68) / 0.25),
    },
  );

  // Gota de esmalte: esfera estirada con punta suave.
  const drop = new THREE.SphereGeometry(1, 28, 20);
  const pos = drop.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = clamp((y + 0.1) / 1.1);
    const pinch = 1 - 0.55 * t * t;
    pos.setXYZ(i, pos.getX(i) * pinch, y > 0 ? y * 1.5 : y, pos.getZ(i) * pinch);
  }
  drop.computeVertexNormals();

  return { glass, liquid, residue, cap, stem, bristles, drop };
}

/** Panel curvo apenas por delante del vidrio, para el logo dorado. */
export function buildLabel(width: number, height: number, y: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, height, 24, 1);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const w = 0.77;
    const n = 4.6;
    const z = w * 0.66 * Math.pow(1 - Math.pow(Math.abs(x) / w, n), 1 / n);
    p.setXYZ(i, x, p.getY(i) + y, z + 0.022);
  }
  g.computeVertexNormals();
  return g;
}
