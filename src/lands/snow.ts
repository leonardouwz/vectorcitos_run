// «Intermedio»: la montaña nevada de noche, con aurora. Bosque nevado, lago helado, refugio, cueva de cristal y observatorio.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FLOOR, kit, type Kit, type Land, type Seg, type Spin } from "../kit";
import { FINGER_COLORS } from "../keys";

const P = {
  snow: 0xe9f3ff, snow2: 0xc6daf4, drift: 0x6f94d2, drift2: 0x7fa5de, path: 0xb9cff0, path2: 0x93b1de, trunk: 0x59423c, pine: 0x1f6b63, pine2: 0x2c8174, wood: 0x9a643c, wood2: 0x6f452c, stone: 0x6d7fa8, stone2: 0x8a9bc2, dark: 0x1c2242,
  ice: 0x8fd6f5, ice2: 0xb9ecff, deep: 0x3f8fc9, cyan: 0x4fe3ff, violet: 0xa884ff, pink: 0xff8ad6, warm: 0xffc46b, red: 0xe04f56, green: 0x35c28a, gold: 0xffd35a, orange: 0xff9242, brass: 0xd9a441,
};

const snowPine = (k: Kit, x: number, z: number, s = 1) => k.at(x, z, k.r(0, 6), s, () => { k.shade(1.3); k.cyl(0.15, 0.22, 0.9, 5, P.trunk, { y: 0.3 }); [[1.25, 1.4, 1.2], [0.98, 1.3, 2.05], [0.68, 1.15, 2.85]].forEach(([w, h, y], i) => { k.add(new THREE.ConeGeometry(w, h, 7), i % 2 ? P.pine2 : P.pine, { y, ry: i }); k.add(new THREE.ConeGeometry(w * 0.74, h * 0.62, 7), P.snow, { y: y + h * 0.24, ry: i + 0.3 }); }); });
const drift = (k: Kit, x: number, z: number, s: number) => k.ball(s, 1, k.pick([P.snow, P.snow2]), { x, y: FLOOR - s * 0.08, z, sy: 0.32, sx: k.r(1, 1.6), ry: k.r(0, 3) });
const lamp = (k: Kit, x: number, z: number) => { k.cyl(0.05, 0.09, 2.3, 5, P.dark, { x, y: 1, z }); k.box(0.32, 0.4, 0.32, P.warm, { x, y: 2.3, z, glow: 1.4 }); k.add(new THREE.ConeGeometry(0.34, 0.26, 4), P.snow, { x, y: 2.62, z, ry: Math.PI / 4 }); k.flat(1.1, P.warm, FLOOR + 0.06, { x, z, lit: 0.8, glow: 0.12 }, 9); };
const snowman = (k: Kit, x: number, z: number, ry: number, s = 1, scarf = P.red) => k.at(x, z, ry, s, () => { k.shade(0.9); k.ball(0.62, 1, P.snow, { y: 0.4 }); k.ball(0.46, 1, P.snow, { y: 1.15 }); k.ball(0.34, 1, P.snow, { y: 1.72 }); k.cyl(0.4, 0.4, 0.16, 9, scarf, { y: 1.46 }); k.box(0.16, 0.5, 0.08, scarf, { x: 0.24, y: 1.2, z: 0.42 }); k.add(new THREE.ConeGeometry(0.07, 0.4, 5), P.orange, { y: 1.72, z: 0.46, rx: Math.PI / 2 }); for (const v of [-1, 1]) { k.ball(0.05, 0, P.dark, { x: v * 0.13, y: 1.84, z: 0.3 }); k.bar([v * 0.4, 1.2, 0], [v * 1, 1.6, 0.1], 0.04, P.trunk); } k.cyl(0.4, 0.4, 0.06, 9, P.dark, { y: 2 }); k.cyl(0.25, 0.27, 0.42, 9, P.dark, { y: 2.2 }); });
/** Cabaña de troncos con nieve en el techo y luz en las ventanas. */
const cabin = (k: Kit, x: number, z: number, ry: number, s: number, wall = P.wood) => k.at(x, z, ry, s, () => {
  k.shade(3); for (let i = 0; i < 5; i++) k.box(3.4 + (i % 2) * 0.12, 0.42, 3, i % 2 ? wall : P.wood2, { y: 0.12 + i * 0.42 }); k.prism(3.3, 1.7, 2.9, wall, { y: 2 });
  for (const v of [-1, 1]) { k.box(2.75, 0.14, 3.6, P.wood2, { x: v * 0.98, y: 2.8, rz: -v * 0.8 }); k.box(2.6, 0.26, 3.75, P.snow, { x: v * 1.02, y: 2.98, rz: -v * 0.8 }); k.pane(0.8, 0.75, P.warm, { x: v * 1.77, y: 1.05, ry: (v * Math.PI) / 2, glow: 1.1 }); }
  k.box(0.85, 1.45, 0.12, P.red, { x: -0.75, y: 0.62, z: 1.52 }); k.box(1, 0.85, 0.06, P.snow, { x: 0.75, y: 1.1, z: 1.5 }); k.pane(0.8, 0.68, P.warm, { x: 0.75, y: 1.1, z: 1.55, glow: 1.2 }); k.box(0.06, 0.68, 0.05, P.wood2, { x: 0.75, y: 1.1, z: 1.57 }); k.add(new THREE.CircleGeometry(0.3, 8), P.warm, { y: 2.6, z: 1.47, glow: 1.2 });
  k.box(0.5, 1.5, 0.5, P.stone, { x: 1, y: 3.4, z: -0.7 }); k.box(0.62, 0.2, 0.62, P.snow, { x: 1, y: 4.2, z: -0.7 }); for (let i = 0; i < 3; i++) k.ball(0.25 + i * 0.1, 0, P.snow2, { x: 1 + i * 0.25, y: 4.7 + i * 0.55, z: -0.7, bob: 0.12 });
});
const crystal = (k: Kit, x: number, z: number, h: number, c: number, y = 0, glow = 0.35) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, l = h * [1, 0.62, 0.5, 0.36][i], t = i ? 0.42 : 0.06; k.at(x, z, a, 1, () => { k.add(new THREE.CylinderGeometry(h * 0.13, h * 0.1, l, 5).translate(0, l / 2, 0), c, { rz: -t, x: i ? h * 0.09 : 0, glow }); k.add(new THREE.ConeGeometry(h * 0.13, l * 0.32, 5).translate(0, l * 1.16, 0), i % 2 ? P.ice2 : c, { rz: -t, x: i ? h * 0.09 : 0, glow: glow * 1.6 }); }, 0, y + FLOOR); } };
const penguin = (k: Kit, x: number, z: number, ry: number, s = 1) => k.at(x, z, ry, s, () => { k.ball(0.36, 1, P.dark, { y: 0.42, sy: 1.35 }); k.ball(0.29, 1, P.snow, { y: 0.38, z: 0.13, sy: 1.3 }); k.ball(0.25, 1, P.dark, { y: 0.98 }); k.ball(0.17, 0, P.snow, { y: 0.96, z: 0.13 }); k.add(new THREE.ConeGeometry(0.07, 0.2, 4), P.orange, { y: 0.95, z: 0.32, rx: Math.PI / 2 }); for (const v of [-1, 1]) { k.box(0.08, 0.5, 0.22, P.dark, { x: v * 0.38, y: 0.48, rz: v * 0.4 }); k.box(0.2, 0.06, 0.28, P.orange, { x: v * 0.15, y: -0.05, z: 0.1 }); } }, 0.08, 0.08);
const igloo = (k: Kit, x: number, z: number, ry: number, s = 1) => k.at(x, z, ry, s, () => { k.shade(2.3); for (let r = 0; r < 4; r++) { const a = (r * Math.PI) / 8.5, R = Math.cos(a) * 1.8, n = 11 - r * 2; for (let i = 0; i < n; i++) k.box((R * 6.2) / n, 0.62, 0.35, (i + r) % 2 ? P.snow : P.snow2, { x: Math.cos((i / n) * 6.283 + r * 0.3) * R, y: Math.sin(a) * 1.8 + 0.2, z: Math.sin((i / n) * 6.283 + r * 0.3) * R, ry: -(i / n) * 6.283 - r * 0.3 + Math.PI / 2, rx: -a * 0.8 }); } k.cyl(0.75, 0.95, 0.4, 9, P.snow, { y: 1.8 }); k.cyl(0.85, 0.85, 1.3, 10, P.snow, { y: 0.15, z: 2, rx: Math.PI / 2 }); k.add(new THREE.CircleGeometry(0.6, 10), P.warm, { y: 0.2, z: 2.67, glow: 0.9 }); });
const lights = (k: Kit, z: number, half: number, h: number) => { for (const v of [-1, 1]) { k.cyl(0.1, 0.14, h + 0.4, 6, P.wood2, { x: v * half, y: h / 2, z }); k.ball(0.2, 0, P.snow, { x: v * half, y: h + 0.25, z }); } const y = (t: number) => h - Math.sin(t * Math.PI) * 0.9; for (let i = 0; i < 12; i++) { const t = i / 12, u = (i + 1) / 12; k.bar([(t - 0.5) * 2 * half, y(t), z], [(u - 0.5) * 2 * half, y(u), z], 0.025, P.dark); if (i) k.add(new THREE.OctahedronGeometry(0.17), Number("0x" + FINGER_COLORS[i % 8].slice(1)), { x: (t - 0.5) * 2 * half, y: y(t) - 0.18, z, sy: 1.3, glow: 1.2 }); } };
const iceKey = (k: Kit, x: number, z: number, y: number, s: number, ch: string) => k.key(x, z, x < 0 ? 0.35 : -0.35, -0.05, s, ch, P.ice, P.deep, undefined, 0.3, y);
const telescope = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => { k.shade(3.6); k.cyl(3, 3.2, 2.4, 14, P.snow2, { y: 1.1 }); k.cyl(3.15, 3.15, 0.3, 14, P.brass, { y: 2.35 }); k.add(new THREE.SphereGeometry(3, k.lite ? 10 : 16, 7, 0, 6.3, 0, 1.6), 0x3e63b5, { y: 2.4 }); k.box(1.5, 3.6, 1.6, P.dark, { y: 4, z: 1.6, rx: -0.75 }); k.at(0, 1.2, 0, 1, () => { k.cyl(0.55, 0.55, 4.2, 10, P.brass, { y: 5, z: 1.4, rx: 0.8 }); k.cyl(0.72, 0.72, 0.5, 10, P.dark, { y: 6.4, z: 2.85, rx: 0.8 }); k.add(new THREE.CircleGeometry(0.6, 10), P.cyan, { y: 6.6, z: 3.05, rx: -0.77, glow: 1.4 }); }); k.box(1, 1.6, 0.2, P.wood2, { y: 0.7, z: 3.05 }); for (const a of [-0.8, 0.8, 1.6, -1.6]) k.pane(0.6, 0.9, P.warm, { x: Math.sin(a) * 3.12, y: 1.3, z: Math.cos(a) * 3.12, ry: a, glow: 1.2 }); });
const starLamp = (k: Kit, x: number, z: number, y: number, s: number, c = P.gold) => k.at(x, z, 0.3, s, () => { for (const rz of [0, Math.PI / 4]) k.box(0.62, 0.62, 0.2, c, { rz, glow: 1.3 }); }, 0.3, y);

/** Base de los cinco tramos: senda de nieve pisada con huellas, montones a los lados y colinas. */
function base(k: Kit, o: { drifts?: number; ice?: boolean } = {}) {
  if (o.ice) { k.strip(0.012, P.snow2, 3, () => 12.6 + k.r(0, 1)); k.strip(0.022, P.ice, 2.4, () => 11.6 + k.r(0, 1)); }
  k.strip(0.035, P.path, 1.75, () => k.r(1.6, 1.95));
  for (let i = 0; i < 26; i++) for (const v of [-1, 1]) k.flat(0.17, P.path2, FLOOR + 0.05, { x: v * 0.3 + k.r(-0.05, 0.05), z: -1 - i * 1.8 - (v > 0 ? 0.9 : 0), sz: 1.5 }, 6);
  for (let i = 0; i < 26; i++) drift(k, (i % 2 ? -1 : 1) * k.r(2.15, 2.6), -1 - i * 1.78, k.r(0.25, 0.5));
  for (let i = 0; i < (o.drifts ?? 16); i++) drift(k, (i % 2 ? -1 : 1) * k.r(4, 18), k.r(-46, -2), k.r(0.6, 1.8));
  for (let i = 0; i < 16; i++) k.flat(k.r(1.5, 4), k.pick([P.drift, P.drift2]), FLOOR + 0.008, { x: (i % 2 ? -1 : 1) * k.r(4, 22), z: k.r(-44, -4), ry: k.r(0, 3), sz: k.r(0.6, 1) });
  for (let i = 0; i < (k.lite ? 14 : 36); i++) k.add(new THREE.OctahedronGeometry(0.06), P.snow, { x: k.r(-9, 9), y: k.r(1, 7), z: k.r(-47, -1), glow: 0.8, bob: 0.5, sway: 0.12 }); // copos
  for (const v of [-1, 1]) for (let i = 0; i < 2; i++) k.hill(v * k.r(32, 40), -12 - i * 24 + k.r(-4, 4), k.r(11, 15), k.r(5, 9));
}

function forest(k: Kit) {
  base(k);
  for (const v of [-1, 1]) for (let i = 0; i < 8; i++) { snowPine(k, v * k.r(4.4, 6.4), -3 - i * 5.6 + k.r(-1, 1), k.r(1.1, 1.8)); snowPine(k, v * k.r(9, 18), -4 - i * 4.8 + k.r(-1.5, 1.5), k.r(1.6, 2.5)); }
  lights(k, -9, 3.5, 4.3); lights(k, -37, 3.5, 4.3); snowman(k, -3.4, -14, 0.5, 1.15); snowman(k, 3.6, -29, -0.5, 1.3, P.green); snowman(k, 4.6, -30.4, -0.7, 0.8, P.gold);
  cabin(k, 8.2, -18, -0.7, 1.25); cabin(k, -8.6, -33, 0.7, 1.2, 0x8f5a46); for (const z of [-5, -20, -44]) { lamp(k, 2.8, z); lamp(k, -2.8, z - 4); }
  // trineo con regalos
  k.at(-4.1, -23, 0.5, 1.2, () => { for (const v of [-1, 1]) { k.box(0.1, 0.1, 2.6, P.gold, { x: v * 0.55, y: 0.02 }); k.box(0.1, 0.6, 0.1, P.gold, { x: v * 0.55, y: 0.28, z: 1.25, rx: 0.4 }); } k.box(1.3, 0.5, 2, P.red, { y: 0.45 }); k.box(1.3, 0.7, 0.15, P.red, { y: 0.9, z: -0.95 }); [[P.green, -0.25, 0.3], [P.gold, 0.3, -0.2], [P.violet, -0.2, -0.5]].forEach(([c, x, z]) => { k.box(0.5, 0.5, 0.5, c, { x, y: 0.95, z }); k.box(0.52, 0.52, 0.12, P.snow, { x, y: 0.95, z }); }); });
  // búho en un tocón
  k.at(3.7, -12, -0.4, 1.2, () => { k.cyl(0.45, 0.55, 0.8, 8, P.trunk, { y: 0.25 }); k.cyl(0.47, 0.47, 0.14, 8, P.snow, { y: 0.7 }); k.ball(0.34, 1, P.wood, { y: 1.1, sy: 1.25 }); for (const v of [-1, 1]) { k.ball(0.12, 0, P.gold, { x: v * 0.13, y: 1.25, z: 0.27, glow: 0.9 }); k.add(new THREE.ConeGeometry(0.09, 0.22, 4), P.wood2, { x: v * 0.2, y: 1.55 }); } });
}

function lake(k: Kit) {
  base(k, { drifts: 6, ice: true });
  for (let i = 0; i < 22; i++) { const x = (i % 2 ? -1 : 1) * k.r(3, 10.5), z = k.r(-44, -4); k.box(k.r(1, 3), 0.01, 0.06, P.snow, { x, y: FLOOR + 0.05, z, ry: k.r(0, 3) }); k.flat(k.r(0.6, 1.5), P.ice2, FLOOR + 0.03, { x: -x, z, sz: 0.4, ry: 0.5 }, 7); }
  for (const [x, z, a] of [[3.4, -7, -0.6], [4.4, -8.4, -1], [-3.5, -16, 0.7], [-5, -17, 1.4], [3.5, -26, -0.4], [6.4, -31, 2], [-3.6, -35, 0.6], [-4.6, -36.4, 0.2], [4, -42, -0.8]]) penguin(k, x, z, a, k.r(1.15, 1.6));
  igloo(k, -7.8, -10, 0.8, 1.35); igloo(k, 8.2, -21, -0.8, 1.45); igloo(k, -8.8, -42, 0.7, 1.2);
  // arcos de hielo
  for (const [z, c] of [[-13, P.ice], [-32, P.cyan]]) for (let i = 0; i < 11; i++) { const a = (i / 10) * Math.PI; k.add(new THREE.CylinderGeometry(0.42, 0.55, 1.75, 5), i % 2 ? c : P.ice2, { x: Math.cos(a) * 3.7, y: Math.sin(a) * 4.9 - 0.1, z: z + k.r(-0.15, 0.15), rz: a, ry: 0, glow: 0.22 }); if (i > 1 && i < 9) k.add(new THREE.ConeGeometry(0.14, k.r(0.5, 1.1), 4), P.ice2, { x: Math.cos(a) * 3.4, y: Math.sin(a) * 4.9 - 0.85, z, rx: Math.PI, glow: 0.3 }); }
  // hoyo de pesca y témpanos
  k.at(5.4, -13, -0.4, 1.2, () => { k.flat(0.8, P.deep, FLOOR + 0.06, {}, 10); k.cyl(0.35, 0.4, 0.5, 7, P.wood, { x: 1.2, y: 0.1 }); k.bar([1, 0.4, 0], [0.1, 1.8, 0], 0.04, P.wood2); k.bar([0.1, 1.8, 0], [0, 0, 0], 0.012, P.snow); k.box(0.9, 0.6, 0.05, P.red, { x: -1.4, y: 0.8, z: 0.2 }); k.cyl(0.05, 0.05, 1.2, 4, P.wood2, { x: -1.4, y: 0.4, z: 0.15 }); });
  for (const [x, z, h] of [[-5.4, -25, 2.6], [10, -36, 3.6], [-12, -29, 4], [12, -8, 3], [5, -47, 1.8]]) crystal(k, x, z, h, P.ice); for (const [x, z] of [[14.5, -16], [-14.5, -20], [15, -29], [-15, -36], [14, -43], [-14, -4]]) snowPine(k, x, z, k.r(1.6, 2.3));
  iceKey(k, -3.6, -21.5, 3.6, 0.85, "H"); iceKey(k, 3.6, -38, 3.8, 0.85, "A");
}

function refuge(k: Kit): Spin {
  base(k);
  cabin(k, -8.4, -12, 0.7, 1.7); cabin(k, 8.6, -26, -0.7, 1.75, 0x8f5a46); cabin(k, -9, -38, 0.6, 1.4, 0x7f6a52); cabin(k, 9, -7, -0.7, 1.15);
  // teleférico: cruza sobre la senda con sus cabinas
  for (const v of [-1, 1]) { k.box(0.5, 8.6, 0.5, P.stone, { x: v * 6, y: 4.2, z: -18 }); k.box(1.5, 0.3, 2.4, P.stone2, { x: v * 6, y: 8.5, z: -18 }); k.box(1.6, 0.2, 2.5, P.snow, { x: v * 6, y: 8.75, z: -18 }); }
  for (const z of [-17.1, -18.9]) k.bar([-22, 9.4, z], [22, 7.2, z], 0.04, P.dark);
  for (const [x, z, c] of [[-1.6, -17.1, P.red], [10.4, -17.1, P.gold], [-12, -18.9, P.green]]) k.at(x, z, 0, 1, () => { const y = 8.3 - x * 0.05; k.box(0.08, 1.1, 0.08, P.dark, { y: y - 0.5 }); k.add(new RoundedBoxGeometry(2.1, 1.6, 1.4, 1, 0.25), c, { y: y - 1.8, sway: 0.006 }); for (const s of [-1, 1]) k.pane(0.75, 0.65, P.warm, { x: s * 0.46, y: y - 1.7, z: 0.72, glow: 1.2, sway: 0.006 }); k.box(1.9, 0.14, 1.3, P.snow, { y: y - 0.95, sway: 0.006 }); });
  // hoguera con troncos, esquís y banderas
  k.at(4.6, -14, 0, 1.25, () => { k.shade(1.6); for (let i = 0; i < 7; i++) k.add(new THREE.DodecahedronGeometry(0.22), P.stone, { x: Math.cos(i * 0.9) * 0.8, y: 0, z: Math.sin(i * 0.9) * 0.8 }); for (const [w, h, c] of [[0.55, 1.4, P.red], [0.4, 1.1, P.orange], [0.24, 0.8, P.gold]]) k.add(new THREE.ConeGeometry(w, h, 5), c, { y: h / 2, z: (0.55 - w) * 0.6, glow: 1.2, sway: 0.08 }); for (const a of [0.6, 2.4, 4.2]) k.cyl(0.24, 0.24, 1.5, 7, P.wood2, { x: Math.cos(a) * 1.9, y: 0.1, z: Math.sin(a) * 1.9, rz: Math.PI / 2, ry: -a + Math.PI / 2 }); });
  for (const [x, z] of [[-3.5, -20], [3.5, -33]]) k.at(x, z, x < 0 ? 0.4 : -0.4, 1.2, () => { k.box(1.9, 0.12, 0.14, P.wood2, { y: 1.1 }); for (const v of [-0.9, 0.9]) k.box(0.12, 1.3, 0.12, P.wood2, { x: v, y: 0.5 }); [P.red, P.cyan, P.gold, P.pink].forEach((c, i) => k.box(0.13, 2.1, 0.06, c, { x: i * 0.42 - 0.63, y: 0.95, z: 0.1, rx: -0.1 })); });
  lights(k, -29, 3.5, 4.4); lights(k, -5, 3.5, 4.4); for (const z of [-10, -24, -36, -45]) { lamp(k, 2.8, z); lamp(k, -2.8, z + 2); } snowman(k, 3.7, -40, -0.5, 1.3, P.violet); penguin(k, -3.6, -31, 0.6, 1.3);
  for (const [x, z] of [[15, -14], [-15, -24], [16, -36], [-16, -5], [5.2, -45], [-5, -46], [13, -44]]) snowPine(k, x, z, k.r(1.4, 2.2));
  // rueda del teleférico
  const g = kit(9, false); for (let i = 0; i < 6; i++) g.box(0.12, 1.7, 0.1, P.red, { rz: (i * Math.PI) / 3 }); g.add(new THREE.TorusGeometry(0.85, 0.12, 4, 12), P.dark); g.ball(0.2, 0, P.gold, { z: 0.08 });
  return { geo: g.done(), x: -6, y: 8.6, z: -16.6, speed: 1.6 };
}

function cave(k: Kit) {
  base(k, { drifts: 8 });
  for (let i = 0; i < 22; i++) crystal(k, (i % 2 ? -1 : 1) * k.r(3.2, 6), -2 - i * 2.05, k.r(1.3, 3), k.pick([P.cyan, P.violet, P.ice, P.pink]));
  for (let i = 0; i < 9; i++) crystal(k, (i % 2 ? -1 : 1) * k.r(8, 14), -3 - i * 5, k.r(4.5, 8), k.pick([P.cyan, P.violet, P.deep]), 0, 0.25);
  // costillas de roca con cristales colgando: se corre por dentro de la cueva
  for (const z of [-10, -20, -30, -40]) for (let i = 0; i < 10; i++) { const a = (i / 9) * Math.PI; k.add(new THREE.DodecahedronGeometry(1.15), i % 2 ? P.stone : 0x4d5e92, { x: Math.cos(a) * 4.7, y: Math.sin(a) * 6 - 0.2, z: z + k.r(-0.3, 0.3), ry: i, rx: i, s: k.r(0.9, 1.2) }); if (i > 2 && i < 7) k.add(new THREE.ConeGeometry(0.22, k.r(0.9, 1.5), 5), i % 2 ? P.cyan : P.violet, { x: Math.cos(a) * 4.1, y: Math.sin(a) * 6 - 1.5, z, rx: Math.PI, glow: 0.6 }); }
  for (let i = 0; i < 26; i++) k.add(new THREE.OctahedronGeometry(k.r(0.08, 0.2)), k.pick([P.cyan, P.violet, P.pink]), { x: (i % 2 ? -1 : 1) * k.r(2.3, 5), y: k.r(0.8, 4), z: k.r(-46, -2), glow: 1.1, bob: 0.35, sy: 1.7 });
  iceKey(k, 3.5, -15, 3.2, 0.8, "V"); iceKey(k, -3.5, -35, 3.2, 0.8, "M");
}

function observatory(k: Kit) {
  base(k);
  telescope(k, -9.4, -20, 0.6, 1.35); telescope(k, 13, -39, -0.6, 1);
  // antena, piedras con constelaciones y Vectorcito de hielo
  k.at(9, -13, -0.6, 1.3, () => { k.shade(1.8); k.box(1.4, 0.5, 1.4, P.stone, { y: 0.1 }); for (const v of [-1, 1]) k.bar([v * 0.5, 0.3, 0], [0, 2.6, 0], 0.09, P.stone2); k.add(new THREE.SphereGeometry(1.9, 12, 4, 0, 6.3, 0, 0.95), P.snow, { y: 1.9, z: 1.1, rx: -2.1 }); k.bar([0, 3, 0.4], [0, 4.2, 1.6], 0.05, P.dark); k.ball(0.2, 0, P.red, { y: 4.3, z: 1.7, glow: 1.5 }); });
  for (const [x, z, a] of [[-3.6, -7, 0.5], [3.7, -21, -0.5], [-3.7, -32, 0.5], [3.7, -44, -0.5]]) k.at(x, z, a, 1.15, () => { k.shade(1); k.add(new RoundedBoxGeometry(1.5, 2.8, 0.5, 1, 0.2), P.stone, { y: 1.2 }); const p = [[-0.4, 0.5], [-0.1, 1.1], [0.35, 1.3], [0.1, 1.9], [-0.35, 2.2]]; p.forEach(([u, y], i) => { k.add(new THREE.OctahedronGeometry(0.1), P.gold, { x: u, y, z: 0.29, glow: 1.5 }); if (i) k.bar([p[i - 1][0], p[i - 1][1], 0.27], [u, y, 0.27], 0.02, P.cyan, { glow: 1 }); }); k.ball(0.8, 1, P.snow, { y: 2.6, sy: 0.22, sz: 0.45 }); });
  k.at(6.6, -30, -0.5, 1.6, () => { k.shade(1.8); k.box(2.4, 0.5, 2, P.stone, { y: 0.1 }); k.box(2.2, 0.12, 1.8, P.snow, { y: 0.4 }); k.add(new RoundedBoxGeometry(1.6, 1.5, 1.3, 1, 0.28), P.ice, { y: 1.55, glow: 0.18 }); for (const v of [-1, 1]) { k.box(0.4, 0.4, 0.45, P.ice, { x: v * 0.4, y: 0.62, glow: 0.18 }); k.box(0.24, 0.7, 0.35, P.ice, { x: v * 0.93, y: 1.5, rz: v * 0.12, glow: 0.18 }); k.add(new THREE.OctahedronGeometry(0.13), P.dark, { x: v * 0.32, y: 1.75, z: 0.66, sy: 1.5 }); } k.cyl(0.06, 0.08, 0.45, 5, P.ice2, { y: 2.5 }); k.ball(0.24, 1, P.gold, { y: 2.85, glow: 1.5 }); });
  // arcos de estrellas sobre la senda
  for (const z of [-14, -38]) { for (const v of [-1, 1]) k.cyl(0.14, 0.2, 4.4, 6, P.brass, { x: v * 3.3, y: 2, z }); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI, u = ((i + 1) / 10) * Math.PI; k.bar([Math.cos(a) * 3.3, 4.1 + Math.sin(a) * 1.7, z], [Math.cos(u) * 3.3, 4.1 + Math.sin(u) * 1.7, z], 0.12, P.brass); } starLamp(k, 0, z, 6, 1.3); for (const v of [-1, 1]) starLamp(k, v * 2, z, 4.7, 0.7, P.cyan); }
  for (let i = 0; i < 12; i++) starLamp(k, (i % 2 ? -1 : 1) * k.r(4, 12), -2 - i * 3.8, k.r(3.5, 7.5), k.r(0.5, 1), k.pick([P.gold, P.cyan, P.pink])); for (const z of [-4, -26, -47]) { lamp(k, 2.8, z); lamp(k, -2.8, z); }
  iceKey(k, 3.5, -8, 3.4, 0.85, "T"); iceKey(k, -3.5, -26, 3.6, 0.85, "A"); for (const [x, z] of [[15, -24], [-16, -9], [-15, -36], [5.4, -4], [-6, -43], [17, -8]]) snowPine(k, x, z, k.r(1.3, 2.2));
}

const wild = (k: Kit, { spot, z0, len }: Seg) => {
  for (let i = 0; i < 9; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(3, 15), k.rand(), 0); k.flat(k.r(1.6, 4), k.pick([P.drift, P.drift2]), FLOOR + 0.02 + i * 0.003, { x, z, sz: 0.7, ry: k.r(0, 3) }); }
  for (let i = 0; i < 12; i++) drift(k, ...spot(i % 2 ? 1 : -1, 2.1, (i + 0.5) / 12, 1.8), k.r(0.3, 0.55)); for (let i = 0; i < 9; i++) drift(k, ...spot(i % 2 ? 1 : -1, k.r(4, 12), k.rand(), 3), k.r(0.7, 1.6));
  for (let i = 0; i < (k.lite ? 8 : 20); i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(1, 9), k.rand(), 0); k.add(new THREE.OctahedronGeometry(0.07), P.snow, { x, y: k.r(1, 5), z, glow: 0.8, bob: 0.5, sway: 0.1 }); }
  for (const v of [-1, 1]) { k.hill(v * k.r(27, 33), z0 - len * k.r(0.2, 0.8), k.r(10, 14), k.r(5, 8)); snowPine(k, ...spot(v, 13, k.rand()), 1.9); snowPine(k, ...spot(v, 9.5, k.rand()), 1.4); }
};
const forestMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; for (const v of [-1, 1]) for (let i = 0; i < 5; i++) { const f = (i + 0.5) / 5; if (v !== -L || i !== 1) snowPine(k, ...spot(v, k.r(4.2, 5.6), f), k.r(1, 1.4)); snowPine(k, ...spot(v, k.r(8, 11), f), k.r(1.2, 1.8)); } cabin(k, ...spot(-L, 5.6, 0.3), L * 0.6, 1); snowman(k, ...spot(L, 2.9, 0.4, 2.4), -L * 0.4, 1.1); snowman(k, ...spot(-L, 3, 0.72, 2.4), L * 0.4, 0.9, P.green); for (const f of [0.15, 0.6]) lamp(k, ...spot(L, 2.6, f, 2.2)); };
const lakeMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1, [x, z] = spot(L, 8, 0.45, 5.5); k.flat(4.8, P.snow2, FLOOR + 0.06, { x, z, sz: 1.5 }, 14); k.flat(4.4, P.ice, FLOOR + 0.08, { x, z, sz: 1.5 }, 14); for (let i = 0; i < 6; i++) k.box(k.r(1, 2.4), 0.01, 0.07, P.snow, { x: x + k.r(-2.5, 2.5), y: FLOOR + 0.1, z: z + k.r(-4, 4), ry: k.r(0, 3) }); for (let i = 0; i < 4; i++) penguin(k, x - L * 2 + k.r(-1, 1.6), z - 3 + i * 1.9, -L * 0.6 + i * 0.4, 1.4); igloo(k, ...spot(-L, 5.4, 0.25), L * 0.6, 1.05); penguin(k, ...spot(-L, 3, 0.45, 2.4), L * 0.4, 1.3); for (const [v, f, h] of [[-L, 0.7, 2.2], [L, 0.95, 1.8], [-L, 0.9, 1.4]]) crystal(k, ...spot(v, 4, f), h, P.ice); };
const refugeMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; cabin(k, ...spot(-L, 6, 0.3), L * 0.6, 1.3); cabin(k, ...spot(L, 6.2, 0.65), -L * 0.6, 1.3, 0x8f5a46); cabin(k, ...spot(-L, 6, 0.9), L * 0.5, 1, 0x7f6a52); const [x, z] = spot(L, 4, 0.2, 3.2); k.add(new THREE.ConeGeometry(0.5, 1.3, 5), P.orange, { x, y: 0.5, z, glow: 1.2, sway: 0.08 }); k.add(new THREE.ConeGeometry(0.28, 0.9, 5), P.gold, { x, y: 0.4, z: z + 0.25, glow: 1.2, sway: 0.08 }); for (let i = 0; i < 6; i++) k.add(new THREE.DodecahedronGeometry(0.22), P.stone, { x: x + Math.cos(i) * 0.8, y: 0, z: z + Math.sin(i) * 0.8 }); for (const f of [0.08, 0.45, 0.8]) lamp(k, ...spot(-L, 2.6, f, 2.2)); snowman(k, ...spot(L, 3, 0.4, 2.4), -L * 0.4, 1, P.violet); };
const caveMap = (k: Kit, { spot }: Seg) => { for (let i = 0; i < 12; i++) crystal(k, ...spot(i % 2 ? 1 : -1, k.r(2.8, 4.6), (i + 0.5) / 12, 2.5), k.r(1, 2.2), k.pick([P.cyan, P.violet, P.pink, P.ice])); for (let i = 0; i < 5; i++) crystal(k, ...spot(i % 2 ? 1 : -1, k.r(7, 9), (i + 0.5) / 5), k.r(3, 4.6), k.pick([P.cyan, P.violet, P.deep]), 0, 0.25); };
const observatoryMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; telescope(k, ...spot(-L, 7, 0.4), L * 0.5, second ? 0.75 : 0.95); for (let i = 0; i < 7; i++) starLamp(k, ...spot(i % 2 ? 1 : -1, k.r(3, 6), (i + 0.5) / 7, 2.6), k.r(1.6, 3.2), k.r(0.5, 0.9), k.pick([P.gold, P.cyan, P.pink])); { const [x, z] = spot(L, 4.4, 0.3); k.key(x, z, -L * 0.4, -0.3, 1.1, "V", P.ice, P.deep); } { const [x, z] = spot(L, 4.6, 0.75); k.key(x, z, -L * 0.4, -0.3, 1.2, "T", P.stone2); } for (const f of [0.15, 0.6]) lamp(k, ...spot(L, 2.6, f, 2.2)); snowPine(k, ...spot(-L, 5, 0.85), 1.3); };

const island = (k: Kit) => {
  k.cyl(4.5, 3.6, 0.9, 18, 0x4d5e92, { y: -0.6 }); k.cyl(4.55, 4.5, 0.25, 18, P.snow2, { y: -0.18 });
  k.add(new THREE.ConeGeometry(2.4, 4.4, 6), P.stone, { x: -0.8, y: 1.9, z: -1.7 }); k.add(new THREE.ConeGeometry(1.25, 2.3, 6), P.snow, { x: -0.8, y: 3.1, z: -1.7 }); k.add(new THREE.ConeGeometry(1.5, 2.6, 6), P.stone2, { x: 1.6, y: 1.1, z: -2.4 }); k.add(new THREE.ConeGeometry(0.8, 1.4, 6), P.snow, { x: 1.6, y: 1.85, z: -2.4 });
  cabin(k, 2.4, -0.2, -0.5, 0.55); telescope(k, -2.9, 0.4, 0.4, 0.38); k.flat(1.2, P.ice, 0, { x: 0.8, z: 2, sx: 1.4 }, 12); penguin(k, 0.7, 2, 0.3, 0.8); penguin(k, 1.7, 2.3, -0.4, 0.65); crystal(k, -1.4, 2.8, 0.9, P.cyan, 0.1); crystal(k, 3.5, 1.4, 1.1, P.violet, 0.1);
  for (const [x, z, s] of [[3.6, -1.6, 0.6], [-3.6, -1.2, 0.6], [-2.4, 2.2, 0.5], [0.3, -0.1, 0.55], [2.9, 2.6, 0.45]]) snowPine(k, x, z, s); snowman(k, -0.6, 1.6, 0, 0.5);
};

export const snow: Land = {
  names: { es: ["El bosque nevado", "El lago helado", "El refugio", "La cueva de cristal", "El observatorio"], en: ["The snowy forest", "The frozen lake", "The mountain lodge", "The crystal cave", "The observatory"] },
  light: [1, 1.05, 1.15], // noche clara: la nieve refleja la aurora
  look: { shade: 0x5a80c4, moss: [P.snow, P.snow2], hills: [P.drift, P.drift2] },
  road: [0x7f9fd4, 0xc9dcf6, 0xffd35a],
  chunks: [forest, lake, refuge, cave, observatory], wild, places: [forestMap, lakeMap, refugeMap, caveMap, observatoryMap], island,
};

