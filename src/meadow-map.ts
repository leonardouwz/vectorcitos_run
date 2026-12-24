// El mapa de «Muy fácil» visto desde arriba: el mismo mundo que se recorre al jugar (src/chunks.ts), a los lados del camino de niveles.
// Cada seis niveles cambia el lugar (pueblo, río, granja, ruinas, bosque) y el nivel empieza justo en ese lugar.
import * as THREE from "three";
import { C, FLOOR, kit, placeOf, propMat, type Kit } from "./chunks";
import { FINGER_COLORS } from "./keys";

export const SEG = 3; // niveles por trozo de decorado
const RIVER = 0.667; // dónde cruza el río dentro de su trozo
const finger = (i: number) => Number("0x" + FINGER_COLORS[i % 8].slice(1));

/** Decorado de los niveles `s*SEG` a `s*SEG+2`. `path`: puntos del camino; nada se pone encima de él. */
export function meadowSegment(s: number, step: number, path: THREE.Vector3[], lite: boolean): THREE.Mesh {
  const k = kit(500 + s * 53, lite), z0 = (0.5 - s * SEG) * step, len = SEG * step;
  const near = (z: number) => path.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a));
  const dist = (x: number, z: number) => Math.min(...path.map((p) => Math.hypot(p.x - x, p.z - z)));
  /** Sitio a un lado del camino (`f`: de 0 a 1 dentro del trozo), apartado lo justo para no pisarlo. */
  const spot = (side: number, off: number, f: number, clear = off * 0.9) => { const z = z0 - f * len; let x = near(z).x + side * off; while (dist(x, z) < clear) x += side * 0.4; return [x, z] as const; };
  const side = () => (k.rand() < 0.5 ? -1 : 1), wet = placeOf(s * SEG) === 1 && s % 2 === 0;
  /** Altura del trozo al azar, sin caer dentro del río. */
  const rf = () => { let f = k.rand(); while (wet && Math.abs(f - RIVER) * len < 3) f = k.rand(); return f; };

  for (let i = 0; i < 9; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(3, 15), k.rand(), 0); k.flat(k.r(1.6, 4), k.pick([C.meadow, C.meadow2]), FLOOR + 0.02 + i * 0.003, { x, z, sz: 0.7, ry: k.r(0, 3) }); }
  for (let i = 0; i < (lite ? 14 : 36); i++) k.tuft(...spot(side(), 2 + k.rand() * 11, rf(), 1.7), 1.2);
  for (let i = 0; i < (lite ? 12 : 34); i++) k.flower(...spot(side(), 2 + k.rand() ** 1.5 * 9, rf(), 1.7));
  for (let i = 0; i < 10; i++) k.rock(...spot(side(), 1.7, rf(), 1.5), k.r(0.4, 0.9));
  for (const d of [-1, 1]) k.hill(d * k.r(27, 33), z0 - len * k.r(0.2, 0.8), k.r(10, 14), k.r(5, 8));

  const second = s % 2 === 1; // cada lugar ocupa dos trozos
  ([village, river, farm, ruins, forest])[placeOf(s * SEG)](k, spot, second, path, z0, len);
  const m = new THREE.Mesh(k.done(), propMat);
  m.geometry.userData.shared = true; // se conserva entre visitas al mapa
  return m;
}

type Spot = (side: number, off: number, f: number, clear?: number) => readonly [number, number];
type Place = (k: Kit, spot: Spot, second: boolean, path: THREE.Vector3[], z0: number, len: number) => void;

const village: Place = (k, spot, second) => {
  const L = second ? -1 : 1;
  k.house(...spot(-L, 5.4, 0.2), L * 0.6, 1, C.cream, C.roof); k.house(...spot(L, 5.6, 0.45), -L * 0.6, 1.05, 0xffd9c2, C.roof2); k.house(...spot(-L, 5.6, 0.75), L * 0.5, 1, 0xd8ecff, C.red); k.house(...spot(L, 11, 0.8), -L * 0.6, 1.1, 0xffe6a8, C.roof); k.house(...spot(-L, 12, 0.45), L * 0.6, 1.1, C.cream, C.roof2);
  for (const f of [0.08, 0.42, 0.78]) k.lamp(...spot(L, 2.5, f, 2.2));
  k.apple(...spot(L, 6, 0.12)); k.tree(...spot(-L, 9, 0.02), 1.2); k.tree(...spot(L, 9, 0.62), 1.2); k.bush(...spot(-L, 3.4, 0.5), 0.9, true); k.bush(...spot(L, 3.6, 0.88), 0.9, true);
};

const river: Place = (k, spot, second, path, z0, len) => {
  if (!second) { // el río cruza entre dos niveles y el puente sigue la dirección del camino
    const z = z0 - len * RIVER, i = path.reduce((a, p, j) => (Math.abs(p.z - z) < Math.abs(path[a].z - z) ? j : a), 0), a = path[Math.max(0, i - 3)], b = path[Math.min(path.length - 1, i + 3)], p = path[i];
    k.box(120, 0.02, 5, 0xe6d29a, { y: FLOOR + 0.05, z }); k.box(120, 0.02, 4, C.water, { y: FLOOR + 0.09, z });
    for (let n = 0; n < 26; n++) k.flat(1, C.foam, FLOOR + 0.13, { x: k.r(-22, 22), z: z + k.r(-1.7, 1.7), sx: k.r(0.4, 1.2), sz: 0.06 }, 6);
    k.at(p.x, z, Math.atan2(a.x - b.x, a.z - b.z), 1, () => {
      k.box(3.1, 0.12, 5.8, C.dark, { y: 0.1 });
      for (let n = 0; n < 5; n++) for (let j = 0; j < 3; j++) { const x = (j - 1) * 1.02, zz = (n - 2) * 1.12; k.box(0.94, 0.16, 1.03, finger(n + j * 2), { x, y: 0.2, z: zz }); k.box(0.74, 0.06, 0.76, C.cream, { x, y: 0.3, z: zz - 0.05 }); }
      for (const s of [-1, 1]) { for (const n of [-1, 0, 1]) { k.box(0.2, 1.1, 0.2, C.wood2, { x: s * 1.7, y: 0.5, z: n * 2.7 }); k.ball(0.17, 0, C.hay, { x: s * 1.7, y: 1.12, z: n * 2.7 }); } k.box(0.12, 0.14, 5.6, C.wood, { x: s * 1.7, y: 0.85 }); }
    });
    for (const [x, ry] of [[p.x + 5, 1], [p.x + 6.4, 1.3], [p.x - 5.5, -1.2]]) k.at(x, z + k.r(-0.8, 0.8), ry, 1.5, () => { k.ball(0.34, 1, C.white, { y: 0.1, sy: 0.7, sz: 1.35 }); k.ball(0.19, 1, C.white, { y: 0.5, z: 0.36 }); k.add(new THREE.ConeGeometry(0.08, 0.22, 4), 0xff9a3d, { y: 0.48, z: 0.6, rx: Math.PI / 2 }); }, 0.06);
    for (let n = 0; n < 8; n++) k.flat(0.45, C.leaf2, FLOOR + 0.14, { x: p.x + (n % 2 ? -1 : 1) * k.r(3.5, 12), z: z + k.r(-1.3, 1.3) }, 7);
  } else { k.house(...spot(1, 6, 0.3), -0.6, 1, 0xd8ecff, C.roof); k.rainbow(0, z0 - len * 0.95, 12); k.log(...spot(-1, 4, 0.55), 0.5); }
  const T = second ? [0.08, 0.35, 0.62, 0.9] : [0.05, 0.3, 0.42, 0.95];
  T.forEach((f, i) => { const s = i % 2 ? 1 : -1; k.tree(...spot(s, 5, f), 1.1); k.pine(...spot(-s, 9, f), 1.3); }); k.bush(...spot(1, 3.5, 0.15), 0.9, true);
};

const farm: Place = (k, spot, second) => {
  if (!second) {
    const [bx, bz] = spot(-1, 7.5, 0.35);
    k.at(bx, bz, 0.6, 1, () => { k.shade(4); k.box(4.2, 2.6, 4.6, C.red, { y: 1.18 }); k.prism(4.2, 1.7, 4.6, C.red, { y: 2.48 }); for (const s of [-1, 1]) k.box(2.95, 0.18, 5.2, C.dark, { x: s * 1.15, y: 3.42, rz: -s * 0.68 }); k.box(1.7, 1.9, 0.1, C.white, { y: 0.85, z: 2.32 }); k.box(1.45, 1.7, 0.12, 0xa8322a, { y: 0.8, z: 2.33 }); });
    const [sx, sz] = spot(1, 4.6, 0.15, 3); for (let i = 0; i < 12; i++) k.sunflower(sx + (i % 4) * 0.95, sz - Math.floor(i / 4) * 1.2, 1.1);
    for (const f of [0.6, 0.72, 0.86]) k.sheep(...spot(1, 4 + f * 3, f), f * 9, 1.3);
  } else {
    const [x, z] = spot(1, 5.5, 0.3, 4);
    for (let i = 0; i < 4; i++) { k.box(0.8, 0.16, 6, 0x8a5a35, { x: x + i * 1.3, y: -0.06, z }); for (let j = 0; j < 5; j++) k.ball(0.32, 0, i % 2 ? 0xff9a3d : C.leaf2, { x: x + i * 1.3, y: 0.15, z: z + 2.4 - j * 1.2, ry: j }); }
    k.balloon(...spot(-1, 7, 0.55), 2.4, 0.85, C.red, C.cream); for (const f of [0.1, 0.25]) k.sheep(...spot(-1, 4.5, f), f * 20, 1.3);
    for (const [a, y] of [[0, 0], [1.15, 0], [0.55, 0.95]]) { const [hx, hz] = spot(1, 4.4, 0.8); k.cyl(0.55, 0.55, 1.1, 10, C.hay, { x: hx + a, y: 0.42 + y, z: hz, rx: Math.PI / 2 }); }
  }
  k.apple(...spot(-1, 5, 0.9), 1.1); k.apple(...spot(1, 9, 0.5), 1.1); k.tree(...spot(-1, 10, 0.75), 1.2); k.tree(...spot(1, 8, 0.97), 1.1); k.bush(...spot(-1, 3.4, 0.03), 0.9, true);
};

const ruins: Place = (k, spot, second) => {
  const L = second ? -1 : 1, t = (s: number, off: number, f: number, size: number, ch: string, g = false) => { const [x, z] = spot(s, off, f); k.key(x, z, -s * 0.45, -0.35, size, ch, g ? C.stone : C.stone2, g ? C.glow : C.dark, g ? 1.5 : undefined, g ? 0.3 : 0, g ? 1.4 : 0); };
  t(-L, 4.4, 0.15, 1.2, "A"); t(L, 5.2, 0.35, 1.5, "T"); t(-L, 7.5, 0.5, 1.9, "M"); t(L, 4.2, 0.72, 1.1, "H"); t(-L, 3.9, 0.85, 0.8, "V", true); t(L, 4, 0.05, 0.8, "A", true);
  if (second) { const [x, z] = spot(1, 5.8, 0.52); k.statue(x, z, -0.4, 1.25); }
  for (const [s, f, h] of [[1, 0.2, 1.6], [-1, 0.68, 2.2], [1, 0.9, 1.1]]) { const [x, z] = spot(s, 3.4, f); k.shade(0.8, { x, z }); k.cyl(0.42, 0.46, h, 8, C.cream, { x, y: h / 2 - 0.1, z }); k.cyl(0.62, 0.62, 0.2, 8, C.stone, { x, y: 0, z }); }
  k.tree(...spot(1, 10, 0.6), 1.2); k.tree(...spot(-1, 10, 0.2), 1.2); k.pine(...spot(-1, 12, 0.8), 1.5); k.bush(...spot(1, 6.5, 0.95), 1, true);
};

const forest: Place = (k, spot, second) => {
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6; (i % 3 === 1 ? k.tree : k.pine)(...spot(s, k.r(4.4, 6), f), k.r(1, 1.4)); k.pine(...spot(s, k.r(8.5, 13), f), k.r(1.3, 1.9)); }
  k.bigMushroom(...spot(second ? 1 : -1, 3.8, 0.32), 0.95, C.purple); k.bigMushroom(...spot(second ? -1 : 1, 3.8, 0.66), 0.9);
  for (let i = 0; i < 7; i++) k.mushroom(...spot(i % 2 ? 1 : -1, 2.6, k.rand(), 2), k.r(0.8, 1.4));
  for (let i = 0; i < 14; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(2.2, 6), k.rand(), 0); k.add(new THREE.OctahedronGeometry(0.11), 0xfff08a, { x, y: k.r(0.8, 2.6), z, lit: 2, sway: 0.3, bob: 0.3 }); }
};

/** «Muy fácil» en el mapa del mundo: una isla con un poco de cada lugar. */
export function meadowIsland(lite: boolean): THREE.Mesh {
  const k = kit(77, lite), y = 0.62;
  k.at(0, 0, 0, 1, () => {
    k.cyl(4.5, 3.6, 0.9, 18, C.wood2, { y: -0.6 }); k.cyl(4.55, 4.5, 0.25, 18, C.meadow2, { y: -0.18 });
    k.flat(1.25, C.water, -0.03, { x: 2.3, z: 1.6, sx: 1.2 }, 12);
    k.house(-2.1, -0.6, 0.55, 0.62, C.cream, C.roof); k.house(1.5, -1.9, -0.5, 0.62, 0xffd9c2, C.roof2); k.house(-0.5, -2.9, 0.1, 0.55, 0xd8ecff, C.red);
    k.key(0.1, 0.5, 0, -0.3, 0.85, "V", C.stone, C.glow, 1.5, 0.12, 0.25);
    k.apple(-3.2, 1.2, 0.7); k.tree(3.4, -0.3, 0.75); k.pine(-3.1, -2, 0.7); k.pine(3, -2.4, 0.75); k.tree(0.2, -1.3, 0.8);
    k.lamp(-1.1, 1.4); k.sheep(-1.8, 2.5, 0.8, 0.8); k.bigMushroom(3.5, 1, 0.42); k.balloon(2.2, -0.6, 3.6, 0.4, C.red, C.cream);
    for (let i = 0; i < 26; i++) { const a = k.r(0, 6.3), d = k.r(2.6, 4.1); k.flower(Math.cos(a) * d, Math.sin(a) * d); }
  }, 0, y);
  return new THREE.Mesh(k.done(), propMat);
}
