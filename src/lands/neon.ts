// «Difícil»: la ciudad de neón. Avenida, mercado nocturno, puente colgante, sala de arcade y estación elevada.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CHUNK, FLOOR, type Kit, type Land, type Seg } from "../kit";
import { FINGER_COLORS } from "../keys";

const P = {
  road: 0x2a1c4c, road2: 0x35255e, walk: 0x4a3a78, walk2: 0x584690, wall: 0x3a2a72, wall2: 0x4b3388, wall3: 0x2c2a6b, dark: 0x1a1236, steel: 0x7f78b8, white: 0xf5eeff,
  pink: 0xff4fa3, cyan: 0x3fe8ff, gold: 0xffc64a, violet: 0xa35bff, green: 0x4dffa0, red: 0xff4b4b, orange: 0xff8a3d, water: 0x241a66,
};
const NEON = [P.pink, P.cyan, P.gold, P.violet, P.green];
const finger = (i: number) => Number("0x" + FINGER_COLORS[i % 8].slice(1));

/** Edificio con ventanas encendidas en la cara que ve el jugador (+z) y en la que da a la calle. */
const tower = (k: Kit, x: number, z: number, w: number, h: number, c = k.pick([P.wall, P.wall2, P.wall3]), n = k.pick(NEON)) => {
  const s = x < 0 ? 1 : -1; k.box(w, h, w, c, { x, y: h / 2 + FLOOR, z }); k.box(w + 0.16, 0.16, w + 0.16, n, { x, y: h, z, glow: 1 }); k.box(0.12, h, 0.12, n, { x: x + (s * w) / 2, y: h / 2, z: z + w / 2, glow: 0.9 }); k.box(w * 0.5, 0.9, w * 0.5, c, { x, y: h + 0.4, z });
  const cols = Math.max(2, Math.round(w / 1.1)), rows = Math.floor((h - 1.6) / (k.lite ? 1.9 : 1.25));
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const o = ((i + 0.5) / cols - 0.5) * (w - 0.4), y = 1.7 + (r * (h - 1.6)) / rows; if (k.rand() < 0.62) k.pane(0.5, 0.55, k.rand() < 0.75 ? P.gold : n, { x: x + o, y, z: z + w / 2 + 0.02, glow: k.r(0.3, 0.9) }); if (k.rand() < 0.62) k.pane(0.5, 0.55, k.rand() < 0.75 ? P.gold : n, { x: x + s * (w / 2 + 0.02), y, z: z + o, ry: (s * Math.PI) / 2, glow: k.r(0.3, 0.9) }); }
};
/** Cartel de neón con una letra, saliendo de una pared o sobre un poste. */
const sign = (k: Kit, x: number, z: number, y: number, s: number, ch: string, c: number, ry = 0) => k.at(x, z, ry, s, () => { k.box(1.5, 1.7, 0.2, P.dark); for (const v of [-1, 1]) { k.box(1.5, 0.09, 0.26, c, { y: v * 0.82, glow: 1.2 }); k.box(0.09, 1.7, 0.26, c, { x: v * 0.72, glow: 1.2 }); } k.glyph(ch, 1.05, P.white, { z: 0.16, glow: 0.9 }); }, 0, y);
const lamp = (k: Kit, x: number, z: number, c = P.cyan) => { const v = x < 0 ? 1 : -1; k.cyl(0.07, 0.11, 4, 6, P.steel, { x, y: 1.9, z }); k.box(1.2, 0.1, 0.16, P.steel, { x: x + v * 0.5, y: 3.9, z }); k.box(0.8, 0.09, 0.24, c, { x: x + v * 0.75, y: 3.82, z, glow: 1.5 }); k.flat(0.95, c, FLOOR + 0.075, { x: x + v * 0.4, z, sz: 1.3, glow: 0.12, lit: 0.6 }, 10); };
/** Auto volador. */
const car = (k: Kit, x: number, z: number, y: number, ry: number, c: number, s = 1) => k.at(x, z, ry, s, () => { k.add(new RoundedBoxGeometry(1.5, 0.55, 3, 1, 0.2), c); k.add(new RoundedBoxGeometry(1.2, 0.5, 1.5, 1, 0.18), P.dark, { y: 0.45, z: -0.15 }); for (const v of [-1, 1]) { k.box(0.35, 0.14, 0.06, P.red, { x: v * 0.5, y: 0.05, z: 1.5, glow: 1.6 }); k.box(0.35, 0.14, 0.06, P.white, { x: v * 0.5, y: 0.05, z: -1.5, glow: 1.6 }); k.box(0.16, 0.08, 2.2, P.cyan, { x: v * 0.62, y: -0.3, glow: 1.4 }); } }, 0.18, y);
const drone = (k: Kit, x: number, z: number, y: number) => k.at(x, z, k.r(0, 3), 1, () => { k.ball(0.28, 1, P.steel); k.ball(0.12, 0, P.red, { y: -0.05, z: 0.24, glow: 1.5 }); for (const a of [0.8, 2.4, 3.9, 5.5]) { k.bar([0, 0, 0], [Math.cos(a) * 0.65, 0.1, Math.sin(a) * 0.65], 0.04, P.steel); k.cyl(0.3, 0.3, 0.03, 8, P.cyan, { x: Math.cos(a) * 0.65, y: 0.15, z: Math.sin(a) * 0.65, glow: 0.7 }); } }, 0.35, y);
const holoKey = (k: Kit, x: number, z: number, y: number, s: number, ch: string, c: number) => k.at(x, z, x < 0 ? 0.35 : -0.35, s, () => { k.add(new RoundedBoxGeometry(1.8, 1.8, 0.7, 1, 0.16), c, { glow: 0.45 }); k.add(new RoundedBoxGeometry(1.4, 1.4, 0.3, 1, 0.12), P.dark, { z: 0.3 }); k.glyph(ch, 1, c, { z: 0.5, glow: 1.4 }); }, 0.3, y);
const plant = (k: Kit, x: number, z: number, s = 1) => k.at(x, z, k.r(0, 6), s, () => { k.box(0.8, 0.5, 0.8, P.walk2, { y: 0.15 }); k.box(0.84, 0.07, 0.84, P.pink, { y: 0.4, glow: 1 }); for (let i = 0; i < 6; i++) k.add(new THREE.ConeGeometry(0.12, 1.2, 4).translate(0, 0.6, 0).rotateZ(0.45), i % 2 ? P.green : 0x2fae8a, { y: 0.35, ry: i * 1.05, sway: 0.04, glow: 0.15 }); });
const stall = (k: Kit, x: number, z: number, ry: number, s: number, c: number, ch: string) => k.at(x, z, ry, s, () => {
  k.box(3, 1, 1.4, P.wall2, { y: 0.4 }); k.box(3.1, 0.12, 1.55, P.white, { y: 0.95 }); k.box(3, 2.2, 0.16, P.wall, { y: 1.9, z: -0.62 }); for (const v of [-1, 1]) k.box(0.12, 2.6, 0.12, P.steel, { x: v * 1.45, y: 1.2, z: 0.65 });
  for (let i = 0; i < 6; i++) k.box(0.52, 0.09, 1.9, i % 2 ? P.white : c, { x: (i - 2.5) * 0.52, y: 2.68, z: 0.3, rx: 0.28, glow: i % 2 ? 0.1 : 0.35 }); for (let i = 0; i < 5; i++) k.ball(0.17, 0, [P.red, P.gold, P.green, P.orange, P.pink][i], { x: (i - 2) * 0.5, y: 1.13, z: 0.25, glow: 0.35 });
  k.glyph(ch, 0.8, c, { x: 0, y: 3.5, z: 0.1, glow: 1.5 }); k.box(1.2, 1.2, 0.1, P.dark, { y: 3.5, z: -0.05 });
});
const lanternString = (k: Kit, z: number, half: number, h: number) => { for (const v of [-1, 1]) k.cyl(0.08, 0.12, h + 0.3, 6, P.steel, { x: v * half, y: h / 2, z }); const y = (t: number) => h - Math.sin(t * Math.PI) * 0.7; for (let i = 0; i < 9; i++) { const t = i / 9, u = (i + 1) / 9; k.bar([(t - 0.5) * 2 * half, y(t), z], [(u - 0.5) * 2 * half, y(u), z], 0.025, P.steel); if (i) { const c = i % 2 ? P.red : P.gold; k.ball(0.27, 1, c, { x: (t - 0.5) * 2 * half, y: y(t) - 0.35, z, sy: 1.15, glow: 1, sway: 0.02 }); k.cyl(0.1, 0.1, 0.08, 6, P.gold, { x: (t - 0.5) * 2 * half, y: y(t) - 0.02, z }); } } };
/** Máquina de arcade; la pantalla muestra a un Vectorcito de píxeles. */
const cabinet = (k: Kit, x: number, z: number, ry: number, s: number, c: number) => k.at(x, z, ry, s, () => {
  k.shade(1.3); k.box(1.7, 1.3, 1.5, c, { y: 0.55 }); k.box(1.7, 1.9, 1, c, { y: 2.1, z: -0.25 }); k.box(1.7, 0.6, 1.4, c, { y: 3.2, z: -0.05 }); k.box(1.74, 0.12, 0.7, P.white, { y: 1.25, z: 0.45, rx: 0.2 }); k.pane(1.4, 1.25, P.dark, { y: 2.15, z: 0.27 }); k.box(1.45, 0.4, 0.08, P.gold, { y: 3.2, z: 0.66, glow: 1.2 });
  [".###.", "#o#o#", "#####", "#.#.#"].forEach((row, r) => [...row].forEach((q, i) => { if (q !== ".") k.pane(0.2, 0.2, q === "o" ? P.white : P.green, { x: (i - 2) * 0.22, y: 2.5 - r * 0.22, z: 0.29, glow: 1.2 }); }));
  k.cyl(0.04, 0.04, 0.35, 4, P.dark, { x: -0.45, y: 1.45, z: 0.5 }); k.ball(0.12, 0, P.red, { x: -0.45, y: 1.65, z: 0.5, glow: 0.6 }); for (let i = 0; i < 3; i++) k.cyl(0.08, 0.08, 0.08, 7, finger(i * 2 + 1), { x: 0.1 + i * 0.24, y: 1.35, z: 0.5, glow: 0.9 }); for (const v of [-1, 1]) k.box(0.07, 3.3, 0.1, P.cyan, { x: v * 0.86, y: 1.7, z: 0.28, glow: 1.2 });
});
/** Bloques de colores apilados: una pieza de cuatro cubos. */
const blocks = (k: Kit, x: number, z: number, y: number, s: number, c: number, cells: [number, number][], bob = 0) => k.at(x, z, x < 0 ? 0.3 : -0.3, s, () => { for (const [a, b] of cells) { k.box(0.96, 0.96, 0.96, c, { x: a, y: b, glow: 0.28 }); k.box(0.6, 0.6, 1, P.white, { x: a, y: b, lit: 0.9, glow: 0.12 }); } }, bob, y);
const T4: [number, number][][] = [[[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [1, 0], [2, 0]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]]];
const vending = (k: Kit, x: number, z: number, ry: number, c: number) => k.at(x, z, ry, 1.1, () => { k.box(1.2, 2.3, 0.9, c, { y: 1.05 }); k.pane(0.85, 1.4, P.dark, { x: -0.1, y: 1.35, z: 0.46 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) k.box(0.16, 0.28, 0.06, finger(r * 3 + i), { x: -0.38 + i * 0.27, y: 0.9 + r * 0.42, z: 0.48, glow: 0.8 }); k.box(1.22, 0.2, 0.92, P.white, { y: 2.25, glow: 0.9 }); });
const train = (k: Kit, x: number, z: number, y: number, ry: number, c: number, n: number) => k.at(x, z, ry, 1, () => { for (let i = 0; i < n; i++) { const d = -i * 6.4; k.add(new RoundedBoxGeometry(2, 2, 6, 1, 0.4), P.white, { y: 1.2, z: d }); k.box(2.06, 0.35, 6.05, c, { y: 0.6, z: d, glow: 0.6 }); for (const v of [-1, 1]) for (let j = 0; j < 4; j++) k.pane(1, 0.7, P.gold, { x: v * 1.04, y: 1.5, z: d + 2.1 - j * 1.4, ry: (v * Math.PI) / 2, glow: 1.1 }); } k.pane(1.5, 0.8, P.cyan, { y: 1.5, z: 3.04, glow: 0.8 }); for (const v of [-1, 1]) k.ball(0.14, 0, P.white, { x: v * 0.65, y: 0.6, z: 3, glow: 1.8 }); }, 0, y);

/** Base de los cinco tramos: calle con bordes de neón, aceras y dos filas de edificios (`rows`: qué tan cerca). */
function base(k: Kit, o: { rows?: number; walk?: boolean } = {}) {
  if (o.walk !== false) { for (const v of [-1, 1]) { k.box(3.6, 0.1, CHUNK, P.walk, { x: v * 4, y: FLOOR + 0.03, z: -CHUNK / 2 }); for (let i = 0; i < 24; i++) if (i % 2) k.box(3.4, 0.012, 1.9, P.walk2, { x: v * 4, y: FLOOR + 0.088, z: -1 - i * 2 }); } }
  k.box(4.3, 0.06, CHUNK, P.road, { y: FLOOR + 0.02, z: -CHUNK / 2 });
  for (const v of [-1, 1]) k.box(0.13, 0.12, CHUNK, v < 0 ? P.cyan : P.pink, { x: v * 2.12, y: FLOOR + 0.07, z: -CHUNK / 2, glow: 1.2 });
  for (let i = 0; i < 16; i++) k.box(0.16, 0.02, 1.4, P.gold, { y: FLOOR + 0.06, z: -1.5 - i * 3, glow: 0.7 });
  for (let i = 0; i < 14; i++) k.box(k.r(1, 3.6), 0.012, k.r(0.6, 1.6), P.road2, { x: k.r(-0.3, 0.3), y: FLOOR + 0.054, z: k.r(-46, -2) });
  const d = o.rows ?? 8.4; if (d) for (const v of [-1, 1]) for (let i = 0; i < 6; i++) { const w = k.r(3.6, 5); tower(k, v * (d + w / 2 + k.r(0, 0.8)), -4 - i * 8, w, k.r(7, 15)); }
}

function avenue(k: Kit) {
  base(k);
  for (const z of [-4, -20, -36]) { lamp(k, -3, z, P.cyan); lamp(k, 3, z - 8, P.pink); }
  sign(k, -7.3, -11.5, 4.6, 1.5, "V", P.pink, 0.4); sign(k, 7.3, -19, 5.4, 1.6, "A", P.cyan, -0.4); sign(k, -7.3, -31, 6, 1.8, "T", P.gold, 0.4); sign(k, 7.3, -40, 4.8, 1.5, "H", P.violet, -0.4);
  car(k, -5, -14, 5.2, 0, P.pink, 1.15); car(k, 5.4, -27, 6.4, Math.PI, P.gold, 1.15); car(k, -5.6, -39, 7.4, 0, P.cyan, 1.2); car(k, 4.6, -6, 0.5, 0, P.violet, 1.05); car(k, -4.8, -27, 0.5, Math.PI, P.red, 1.05);
  // pórtico con pantalla gigante, semáforos y paso de cebra
  for (const v of [-1, 1]) k.box(0.4, 6.6, 0.4, P.steel, { x: v * 3.4, y: 3.2, z: -24 }); k.box(7.4, 0.35, 0.5, P.steel, { y: 6.5, z: -24 }); k.box(5.6, 1.7, 0.25, P.dark, { y: 5.4, z: -23.9 }); k.box(5.8, 0.1, 0.3, P.cyan, { y: 6.25, z: -23.9, glow: 1.3 }); k.box(5.8, 0.1, 0.3, P.pink, { y: 4.55, z: -23.9, glow: 1.3 }); for (let i = 0; i < 4; i++) k.glyph("VAMT"[i], 1, NEON[i], { x: (i - 1.5) * 1.3, y: 5.4, z: -23.7, glow: 1.4 });
  for (let i = 0; i < 6; i++) k.box(0.42, 0.02, 2, P.white, { x: (i - 2.5) * 0.68, y: FLOOR + 0.07, z: -30, glow: 0.2 }); for (const v of [-1, 1]) { k.cyl(0.07, 0.09, 3, 5, P.steel, { x: v * 2.7, y: 1.4, z: -28.4 }); k.box(0.4, 1.1, 0.35, P.dark, { x: v * 2.7, y: 3.2, z: -28.4 }); [P.red, P.gold, P.green].forEach((c, i) => k.ball(0.13, 0, c, { x: v * 2.7, y: 3.55 - i * 0.34, z: -28.2, glow: i === 2 ? 1.8 : 0.25 })); }
  for (const [x, z] of [[-3.4, -8], [3.4, -17], [-3.4, -33], [3.4, -44]]) plant(k, x, z, 1.1); drone(k, 3.2, -13, 4.6); drone(k, -3, -42, 4.8);
}

function market(k: Kit) {
  base(k, { rows: 9.6 });
  stall(k, -5.2, -7, 0.55, 1.2, P.pink, "A"); stall(k, 5.4, -12, -0.55, 1.2, P.gold, "M"); stall(k, -5.4, -20, 0.55, 1.25, P.cyan, "T"); stall(k, 5.3, -26, -0.55, 1.2, P.green, "V"); stall(k, -5.3, -34, 0.55, 1.2, P.orange, "H"); stall(k, 5.4, -41, -0.55, 1.25, P.violet, "A");
  for (const z of [-3, -14, -25, -36, -46]) lanternString(k, z, 3.4, 4.6);
  vending(k, -3.6, -13, 0.6, P.red); vending(k, 3.7, -19.5, -0.6, P.cyan); vending(k, -3.7, -27, 0.6, P.violet); vending(k, 3.7, -34, -0.6, P.pink);
  // tazón de fideos gigante con vapor
  k.at(8.2, -19, -0.5, 1.5, () => { k.cyl(1.5, 0.8, 1.1, 12, P.red, { y: 5 }); k.cyl(1.55, 1.55, 0.14, 12, P.gold, { y: 5.55, glow: 0.5 }); k.cyl(1.35, 1.35, 0.1, 12, P.orange, { y: 5.6, glow: 0.4 }); for (let i = 0; i < 7; i++) k.add(new THREE.TorusGeometry(0.35, 0.07, 4, 8), P.gold, { x: Math.cos(i) * 0.7, y: 5.7, z: Math.sin(i) * 0.7, rx: 1.3, glow: 0.3 }); for (const v of [0, 0.3]) k.bar([v, 5.6, 0], [v + 1.4, 7.6, 0.4], 0.07, P.pink, { glow: 0.8 }); for (let i = 0; i < 4; i++) k.ball(0.24 + i * 0.07, 0, P.white, { x: -0.5 + (i % 2) * 0.5, y: 6.3 + i * 0.6, bob: 0.2, sway: 0.03 }); k.cyl(0.14, 0.14, 4.6, 6, P.steel, { y: 2.2 }); });
  for (const [x, z, c] of [[-3.2, -17, P.gold], [3.3, -9, P.orange], [-3.3, -40, P.green], [3.2, -30, P.pink]] as const) { k.box(0.9, 0.7, 0.9, P.walk2, { x, y: 0.28, z }); for (let i = 0; i < 5; i++) k.ball(0.2, 0, c, { x: x + k.r(-0.28, 0.28), y: 0.72, z: z + k.r(-0.28, 0.28), glow: 0.3 }); }
  drone(k, 3, -22, 5.8); drone(k, -3.2, -30, 5.9); sign(k, -8, -28, 5.2, 1.6, "M", P.cyan, 0.4);
}

function bridge(k: Kit) {
  base(k, { rows: 0, walk: false });
  // agua con reflejos de la ciudad
  k.box(90, 0.02, CHUNK, P.water, { y: FLOOR + 0.005, z: -CHUNK / 2 }); for (let i = 0; i < (k.lite ? 20 : 54); i++) k.flat(1, k.pick(NEON), FLOOR + 0.024, { x: (i % 2 ? -1 : 1) * k.r(3.4, 26), z: k.r(-47, -1), sx: k.r(0.4, 1.8), sz: 0.05, glow: 0.35 }, 5);
  for (const v of [-1, 1]) { k.box(0.5, 0.35, CHUNK, P.steel, { x: v * 2.6, y: FLOOR + 0.12, z: -CHUNK / 2 }); k.box(0.1, 0.1, CHUNK, v < 0 ? P.cyan : P.pink, { x: v * 2.6, y: 1.05, z: -CHUNK / 2, glow: 0.9 }); for (let i = 0; i < 16; i++) k.box(0.1, 1.1, 0.1, P.steel, { x: v * 2.6, y: 0.5, z: -1.5 - i * 3 }); }
  // torres y cables
  for (const z of [-12, -36]) { for (const v of [-1, 1]) { k.box(0.9, 11, 0.9, P.wall2, { x: v * 3.3, y: 5.3, z }); k.box(0.12, 10.6, 0.12, v < 0 ? P.cyan : P.pink, { x: v * 2.83, y: 5.3, z: z + 0.46, glow: 1.3 }); k.ball(0.3, 0, P.red, { x: v * 3.3, y: 11.1, z, glow: 1.8 }); } for (const y of [5.2, 8.4, 10.4]) k.box(7, 0.5, 0.7, P.wall2, { y, z }); k.box(5.6, 0.12, 0.1, P.gold, { y: 5.2, z: z + 0.38, glow: 1.4 }); k.glyph(z === -12 ? "V" : "M", 1.7, P.white, { y: 6.8, z: z + 0.4, glow: 1.3 }); }
  const cy = (z: number) => 2.4 + 8 * ((Math.cos(((z + 12) / 24) * 2 * Math.PI) + 1) / 2);
  for (const v of [-1, 1]) for (let z = 0; z > -CHUNK; z -= 2) { k.bar([v * 3.3, cy(z), z], [v * 3.3, cy(z - 2), z - 2], 0.1, P.violet, { glow: 0.8 }); k.bar([v * 2.7, 0, z - 1], [v * 3.3, cy(z - 1), z - 1], 0.03, P.steel); }
  // barcos con farolillos y ciudad al fondo
  for (const [x, z, a, c] of [[-10, -14, 0.5, P.red], [11, -26, -0.6, P.gold], [-13, -40, 0.3, P.cyan]] as const) k.at(x, z, a, 1.5, () => { k.box(1.6, 0.6, 4, P.wall3, { y: 0.2 }); k.box(1.2, 0.9, 1.8, P.wall2, { y: 0.9 }); k.prism(1.9, 0.6, 2.4, c, { y: 1.35 }); for (const v of [-1, 1]) for (let i = 0; i < 4; i++) k.ball(0.15, 0, c, { x: v * 0.8, y: 0.75, z: -1.5 + i, glow: 1.4 }); k.box(1.66, 0.08, 4.06, c, { y: 0.5, glow: 0.8 }); }, 0.12);
  for (const v of [-1, 1]) for (let i = 0; i < 4; i++) tower(k, v * k.r(20, 27), -6 - i * 12, k.r(4, 6), k.r(9, 18)); car(k, -6, -22, 5.5, 0, P.gold, 1.2); car(k, 7, -40, 7, Math.PI, P.pink, 1.2); car(k, 6.5, -8, 4, 0, P.cyan, 1.1); drone(k, 0, -24, 6.4);
}

function arcade(k: Kit) {
  base(k, { rows: 10.4 });
  cabinet(k, -5.4, -8, 0.6, 1.6, P.violet); cabinet(k, 5.6, -14, -0.6, 1.7, P.pink); cabinet(k, -5.8, -24, 0.6, 1.9, P.orange); cabinet(k, 5.8, -33, -0.6, 1.8, 0x3f6bff); cabinet(k, -5.4, -41, 0.6, 1.6, P.red);
  [[3.2, -5, P.gold, 0], [-4.6, -15.5, P.cyan, 1], [3.4, -21.5, P.green, 2], [-4.4, -32, P.pink, 3], [3.6, -42, P.violet, 0]].forEach(([x, z, c, i]) => blocks(k, x, z, 0.4, 0.85, c, T4[i]));
  blocks(k, -4.2, -20, 5, 0.75, P.gold, T4[4], 0.3); blocks(k, 2.6, -27, 5.4, 0.75, P.cyan, T4[2], 0.35); blocks(k, -4.4, -37, 5, 0.75, P.green, T4[0], 0.3); blocks(k, 2.8, -10, 5.2, 0.7, P.pink, T4[1], 0.35);
  // palanca gigante y corazones de píxeles
  k.at(9, -24, 0, 1.5, () => { k.cyl(1.7, 1.9, 0.8, 10, P.dark, { y: 0.3 }); k.cyl(1.75, 1.75, 0.12, 10, P.cyan, { y: 0.72, glow: 1.2 }); k.cyl(0.2, 0.26, 3, 7, P.steel, { y: 2.1, rz: 0.15 }); k.ball(0.85, 1, P.red, { x: -0.25, y: 3.8, glow: 0.35 }); });
  for (const [x, z, y] of [[-3.3, -12, 3.9], [3.4, -18, 4], [-3.4, -28.5, 4], [3.4, -38, 4.1]]) k.at(x, z, x < 0 ? 0.3 : -0.3, 0.32, () => ["##.##", "#####", "#####", ".###.", "..#.."].forEach((row, r) => [...row].forEach((q, i) => { if (q === "#") k.box(0.98, 0.98, 0.98, r < 1 ? P.pink : P.red, { x: i - 2, y: 2 - r, glow: 0.7 }); })), 0.3, y);
  // túnel de marcos de neón
  [-15, -19, -23, -27, -31].forEach((z, i) => { const c = NEON[i]; for (const v of [-1, 1]) k.box(0.16, 6, 0.16, c, { x: v * 3, y: 2.9, z, glow: 1.2 }); k.box(6.16, 0.16, 0.16, c, { y: 5.9, z, glow: 1.2 }); });
  k.at(0, -44, 0, 1, () => { for (const v of [-1, 1]) k.box(0.6, 6, 0.6, P.wall2, { x: v * 3.3, y: 2.9 }); k.box(7.4, 2, 0.6, P.wall2, { y: 6.2 }); k.box(7.5, 0.12, 0.7, P.gold, { y: 7.2, glow: 1.4 }); k.box(7.5, 0.12, 0.7, P.gold, { y: 5.2, glow: 1.4 }); for (let i = 0; i < 5; i++) k.glyph("HAVTA"[i], 1.2, NEON[i], { x: (i - 2) * 1.35, y: 6.2, z: 0.35, glow: 1.4 }); });
}

function station(k: Kit) {
  base(k, { rows: 13 });
  // vía elevada a la izquierda con su tren, y otra que cruza por encima
  k.box(3, 0.5, CHUNK, P.steel, { x: -8, y: 5, z: -CHUNK / 2 }); for (const v of [-1, 1]) k.box(0.12, 0.2, CHUNK, P.cyan, { x: -8 + v * 1.45, y: 5.3, z: -CHUNK / 2, glow: 1 }); for (let i = 0; i < 6; i++) { k.cyl(0.4, 0.6, 5, 8, P.wall2, { x: -8, y: 2.4, z: -4 - i * 8 }); k.box(3.2, 0.4, 1, P.wall2, { x: -8, y: 4.6, z: -4 - i * 8 }); } train(k, -8, -10, 5.2, 0, P.pink, 3);
  k.box(40, 0.5, 2.8, P.steel, { x: 12, y: 7, z: -33 }); k.box(40, 0.16, 0.12, P.pink, { x: 12, y: 7.1, z: -31.5, glow: 1.3 }); for (const x of [-3.6, 4.4, 12]) k.cyl(0.4, 0.6, 7, 8, P.wall2, { x, y: 3.4, z: -33 }); train(k, 1.5, -33, 7.2, -Math.PI / 2, P.cyan, 3);
  // andén: techo, reloj, bancos, tornos y carteles
  k.box(4.6, 0.4, 26, P.walk2, { x: 5.6, y: 0.1, z: -15 }); k.box(0.12, 0.42, 26, P.gold, { x: 3.28, y: 0.11, z: -15, glow: 0.9 }); for (let i = 0; i < 4; i++) { const z = -5 - i * 7; k.cyl(0.13, 0.17, 4, 7, P.steel, { x: 6.4, y: 2.2, z }); k.box(4.6, 0.18, 0.4, P.steel, { x: 5.6, y: 4.2, z }); k.box(1.9, 0.16, 0.6, P.wall2, { x: 5.4, y: 0.85, z: z - 3 }); k.box(1.9, 0.7, 0.12, P.wall2, { x: 5.4, y: 1.25, z: z - 3.3 }); k.box(3.2, 0.1, 0.2, P.cyan, { x: 5.4, y: 4.08, z: z - 2, glow: 1.4 }); } k.box(4.8, 0.16, 27, P.wall, { x: 5.6, y: 4.4, z: -15.5 }); k.box(0.12, 0.2, 27, P.pink, { x: 3.2, y: 4.4, z: -15.5, glow: 1.3 });
  k.at(3.4, -21, 0, 1.2, () => { k.cyl(0.08, 0.1, 3.4, 6, P.steel, { y: 1.6 }); k.cyl(0.75, 0.75, 0.25, 14, P.dark, { y: 3.5, rx: Math.PI / 2 }); k.cyl(0.62, 0.62, 0.28, 14, P.white, { y: 3.5, rx: Math.PI / 2, glow: 0.7 }); k.box(0.06, 0.45, 0.04, P.dark, { y: 3.68, z: 0.16 }); k.box(0.35, 0.06, 0.04, P.dark, { x: 0.14, y: 3.5, z: 0.16 }); });
  sign(k, 4, -28.6, 3, 1.1, "A", P.gold, -0.2); sign(k, -4, -27, 3.4, 1.1, "T", P.cyan, 0.3); for (const v of [-1, 1]) k.cyl(0.08, 0.1, 3, 5, P.steel, { x: v * 4, y: 1.2, z: v > 0 ? -28.8 : -27.2 });
  vending(k, 5.4, -2, -0.4, P.pink); for (const z of [-7, -19, -42]) lamp(k, -3, z, P.pink); for (const [x, z] of [[-3.6, -13], [-3.5, -36], [3.6, -40], [3.6, -45]]) plant(k, x, z, 1.15); holoKey(k, -3.5, -3.5, 3.4, 0.85, "M", P.gold); holoKey(k, 3.5, -39, 3.8, 0.9, "V", P.green); holoKey(k, -3.5, -45, 3.6, 0.85, "H", P.pink); drone(k, 0, -15, 6);
}

const wild = (k: Kit, { spot, z0, len }: Seg) => {
  for (let i = 0; i < 8; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(4, 9), (i + 0.5) / 8, 0); k.box(k.r(3, 5), 0.02, k.r(2, 3), i % 3 ? P.walk : P.walk2, { x, y: FLOOR + 0.02 + i * 0.004, z }); }
  for (const v of [-1, 1]) for (let i = 0; i < 4; i++) { const [x, z] = spot(v, k.r(11, 13), (i + 0.5) / 4); tower(k, x, z, k.r(2.6, 3.4), k.r(4.5, 9)); } for (const v of [-1, 1]) lamp(k, ...spot(v, 2.6, v > 0 ? 0.3 : 0.75, 2.2), v > 0 ? P.pink : P.cyan);
  for (const v of [-1, 1]) for (let i = 0; i < 2; i++) k.box(5, k.r(12, 18), 5, P.wall3, { x: v * k.r(22, 28), y: 6, z: z0 - len * (0.25 + i * 0.5) });
};
const avenueMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; for (const [v, f] of [[-L, 0.2], [L, 0.45], [-L, 0.7], [L, 0.92]]) { const [x, z] = spot(v, 5.6, f, 4.2); tower(k, x, z, 2.4, k.r(3.6, 5.6)); } { const [x, z] = spot(L, 4.4, 0.15, 3.4); sign(k, x, z, 1.6, 1.1, "V", P.pink, -L * 0.3); } { const [x, z] = spot(-L, 4.2, 0.46, 3.4); sign(k, x, z, 1.6, 1.1, "A", P.cyan, L * 0.3); } car(k, ...spot(L, 3.6, 0.7, 2.8), 0.7, 0.3, P.gold, 0.85); car(k, ...spot(-L, 3.8, 0.94, 2.8), 0.7, 0.2, P.pink, 0.85); for (const f of [0.05, 0.58]) plant(k, ...spot(L, 2.8, f, 2.3)); };
const marketMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; ([[-L, 0.15, P.pink, "A"], [L, 0.35, P.gold, "M"], [-L, 0.6, P.cyan, "T"], [L, 0.85, P.green, "V"]] as const).forEach(([v, f, c, ch]) => stall(k, ...spot(v, 4.6, f, 3.4), -v * 0.5, 1, c, ch)); vending(k, ...spot(L, 3.2, 0.1, 2.6), -L * 0.4, P.red); vending(k, ...spot(-L, 3.2, 0.85, 2.6), L * 0.4, P.violet); for (let i = 0; i < 8; i++) { const [x, z] = spot(i % 2 ? 1 : -1, 2.9, (i + 0.5) / 8, 2.3); k.ball(0.24, 1, i % 4 < 2 ? P.red : P.gold, { x, y: 1.5, z, glow: 1 }); k.cyl(0.04, 0.04, 1.5, 4, P.steel, { x, y: 0.6, z }); } };
const bridgeMap = (k: Kit, { spot, z0, len, second, path }: Seg) => { const L = second ? -1 : 1, z = z0 - len * 0.667; k.box(120, 0.02, 7, P.water, { y: FLOOR + 0.07, z }); for (let i = 0; i < 26; i++) k.flat(1, k.pick(NEON), FLOOR + 0.1, { x: k.r(-20, 20), z: z + k.r(-3, 3), sx: k.r(0.4, 1.5), sz: 0.05, glow: 0.4 }, 5); const i = path.reduce((a, p, j) => (Math.abs(p.z - z) < Math.abs(path[a].z - z) ? j : a), 0), p = path[i], a = path[Math.max(0, i - 3)], b = path[Math.min(path.length - 1, i + 3)];
  k.at(p.x, z, Math.atan2(a.x - b.x, a.z - b.z), 1, () => { for (const v of [-1, 1]) { for (const e of [-1, 1]) { k.box(0.4, 2.5, 0.4, P.wall2, { x: v * 2.4, y: 1.05, z: e * 3.6 }); k.ball(0.2, 0, P.red, { x: v * 2.4, y: 2.5, z: e * 3.6, glow: 1.6 }); k.box(0.08, 2.2, 0.08, v < 0 ? P.cyan : P.pink, { x: v * 2.16, y: 1.05, z: e * 3.6 + 0.2, glow: 1.2 }); } for (let n = 0; n < 8; n++) { const h = (t: number) => 0.6 + 1.6 * (2 * t - 1) ** 2; k.bar([v * 2.4, h(n / 8), 3.6 - n * 0.9], [v * 2.4, h((n + 1) / 8), 2.7 - n * 0.9], 0.07, P.violet, { glow: 0.9 }); } } });
  tower(k, ...spot(L, 6, 0.15, 4.4), 2.6, 5); tower(k, ...spot(-L, 6, 0.3, 4.4), 2.6, 4.2); { const [x, zz] = spot(-L, 4, 0.08, 3); holoKey(k, x, zz, 1.5, 0.8, "V", P.gold); } };
const arcadeMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; cabinet(k, ...spot(-L, 4.4, 0.2, 3.4), L * 0.5, 1.15, P.violet); cabinet(k, ...spot(L, 4.6, 0.5, 3.4), -L * 0.5, 1.2, P.pink); cabinet(k, ...spot(-L, 4.6, 0.8, 3.4), L * 0.5, 1.15, P.orange); ([[L, 0.18, P.gold, 0], [-L, 0.48, P.cyan, 1], [L, 0.78, P.green, 2], [L, 0.95, P.pink, 3]] as const).forEach(([v, f, c, i]) => { const [x, z] = spot(v, 4, f, 3.3); blocks(k, x, z, 0.35, 0.75, c, T4[i]); }); };
const stationMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; const [x, z] = spot(-L, 7.4, 0.5, 6); k.box(2.6, 0.35, 21, P.steel, { x, y: 2.2, z }); for (let i = 0; i < 4; i++) k.cyl(0.3, 0.45, 2.2, 7, P.wall2, { x, y: 1, z: z + 8 - i * 5.3 }); train(k, x, z + 5, 2.3, 0, second ? P.cyan : P.pink, 2); { const [a, b] = spot(L, 5, 0.35, 3.6); k.box(3.4, 0.35, 5, P.walk2, { x: a, y: 0.1, z: b }); k.box(3.6, 0.16, 5.2, P.wall2, { x: a, y: 2.9, z: b }); k.box(3.7, 0.12, 0.16, P.pink, { x: a, y: 2.9, z: b + 2.6, glow: 1.3 }); for (const e of [-1, 1]) k.cyl(0.1, 0.12, 2.8, 6, P.steel, { x: a, y: 1.5, z: b + e * 1.8 }); vending(k, a + L, b, -L * 0.3, P.gold); } { const [a, b] = spot(L, 4.2, 0.8, 3.2); holoKey(k, a, b, 1.5, 0.85, "T", P.green); } };

const island = (k: Kit) => {
  k.cyl(4.5, 3.6, 0.9, 18, P.dark, { y: -0.6 }); k.cyl(4.55, 4.5, 0.25, 18, P.walk, { y: -0.18 }); k.cyl(4.62, 4.62, 0.1, 24, P.pink, { y: -0.3, glow: 1.2 });
  ([[-0.6, -1.4, 1.4, 7.4], [1.2, -2, 1.2, 5.6], [-2.3, -1.6, 1.2, 4.8], [2.7, -0.7, 1.1, 3.8], [-3.2, 0.2, 1, 3], [0.6, -3.2, 1.2, 6.2], [-1.6, -3, 1.1, 5.4]] as const).forEach(([x, z, w, h], i) => tower(k, x, z, w, h, [P.wall, P.wall2, P.wall3][i % 3], NEON[i % 5]));
  cabinet(k, -1.5, 1.6, 0.2, 0.55, P.violet); stall(k, 1.7, 1.5, -0.3, 0.55, P.gold, "A"); car(k, 0.1, 3, 0.5, 1.4, P.pink, 0.5); car(k, 3.6, 0.6, 4.6, 0.4, P.cyan, 0.5); holoKey(k, 0.2, 0.6, 1.6, 0.55, "V", P.green); plant(k, 3, 2.1, 0.6); plant(k, -3, 2.2, 0.6);
};

export const neon: Land = {
  names: { es: ["La avenida", "El mercado nocturno", "El puente colgante", "La sala de arcade", "La estación"], en: ["The avenue", "The night market", "The hanging bridge", "The arcade", "The station"] },
  light: [1.05, 0.85, 1.05], // noche: casi todo lo que se ve lo alumbran los carteles
  look: { shade: 0x120b2c, moss: [P.pink, P.cyan], hills: [P.wall3] },
  road: [0xff4fa3, 0x2a1c4c, 0xffc64a],
  chunks: [avenue, market, bridge, arcade, station], wild, places: [avenueMap, marketMap, bridgeMap, arcadeMap, stationMap], island,
};
