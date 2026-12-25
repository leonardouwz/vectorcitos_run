// «Muy fácil»: la pradera. Pueblo, río con puente de teclas, granja, ruinas y bosque.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C, FLOOR, kit, type Kit, type Land, type Seg, type Spin } from "../kit";
import { FINGER_COLORS } from "../keys";

// ---- Los cinco tramos que se recorren al jugar

function village(k: Kit) {
  k.ground({ grass: 70, flowers: 34 });
  k.house(-7.2, -10, 0.75, 1.15, C.cream, C.roof); k.house(7.6, -19, -0.7, 1.1, 0xffd9c2, C.roof2); k.house(-8, -32, 0.6, 1.2, 0xd8ecff, C.red); k.house(15.5, -34, -0.6, 1.25, C.cream, C.roof); k.house(-17, -21, 0.7, 1.2, 0xffe6a8, C.roof2);
  for (const [x, z] of [[-2.7, -5], [2.7, -14], [-2.7, -24], [2.7, -36]]) k.lamp(x, z);
  k.fence(4.4, -4, -12); k.fence(-4.6, -36, -44);
  // banderines de fiesta, campanario y aves
  k.bunting(-9, 3.6, 4.3); k.bunting(-31, 3.6, 4.3); k.birds(6, -30, 8.5, 5);
  k.at(-14, -30, 0.5, 1.2, () => { k.shade(2); k.box(2.2, 6.5, 2.2, C.cream, { y: 3.1 }); k.box(2.5, 0.3, 2.5, C.stone, { y: 6.4 }); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) k.box(0.3, 1.5, 0.3, C.cream, { x: a * 0.85, y: 7.2, z: b * 0.85 }); k.add(new THREE.ConeGeometry(2, 2.4, 4), C.red, { y: 9.1, ry: Math.PI / 4 }); k.cyl(0.25, 0.5, 0.7, 8, C.flower, { y: 7.2, sway: 0.03 }); k.add(new THREE.CircleGeometry(0.7, 12), C.white, { y: 4.8, z: 1.12, lit: 1.2 }); k.box(0.08, 0.5, 0.05, C.dark, { y: 5, z: 1.16 }); k.box(0.4, 0.08, 0.05, C.dark, { x: 0.17, y: 4.8, z: 1.16 }); });
  // pozo
  k.at(5.2, -29, 0.4, 1, () => { k.shade(1.3); k.cyl(0.8, 0.85, 0.8, 10, C.stone, { y: 0.28 }); k.flat(0.65, C.water, 0.7); for (const s of [-1, 1]) k.box(0.12, 1.7, 0.12, C.wood, { x: s * 0.72, y: 1.3 }); k.prism(2, 0.7, 1.5, C.roof, { y: 2.05 }); k.cyl(0.07, 0.07, 1.4, 6, C.wood2, { y: 1.7, rz: Math.PI / 2 }); k.cyl(0.18, 0.14, 0.3, 7, C.wood2, { y: 1.05 }); });
  // carreta con calabazas
  k.at(-4.9, -18, 0.9, 1, () => { k.shade(1.4); k.box(1.9, 0.12, 1.1, C.wood, { y: 0.55 }); for (const s of [-1, 1]) { k.box(1.9, 0.35, 0.08, C.wood2, { y: 0.75, z: s * 0.55 }); k.cyl(0.42, 0.42, 0.1, 9, C.wood2, { y: 0.32, z: s * 0.68, rx: Math.PI / 2 }); k.cyl(0.12, 0.12, 0.14, 6, C.hay, { y: 0.32, z: s * 0.7, rx: Math.PI / 2 }); } for (let i = 0; i < 4; i++) k.ball(0.28, 1, 0xff9a3d, { x: -0.6 + i * 0.4, y: 0.82, z: k.r(-0.2, 0.2), sy: 0.8 }); });
  k.apple(-4.4, -44, 0.95); k.tree(11.5, -9, 1.3); k.tree(12, -26, 1.1); k.tree(-13, -40, 1.4); k.tree(5.3, -43, 0.9); k.tree(-14, -5, 1.2); k.pine(20, -20, 1.5); k.pine(-22, -32, 1.6);
  k.bush(4.7, -22.5, 0.8, true); k.bush(-4.2, -13.5, 0.8, true); k.bush(-10, -27, 1, true); k.bush(9, -40, 1.1);
}

function farm(k: Kit): Spin {
  k.ground({ grass: 60, flowers: 26 });
  // granero
  k.at(-9.5, -15, 0.65, 1.25, () => { k.shade(4); k.box(4.2, 2.6, 4.6, C.red, { y: 1.18 }); k.prism(4.2, 1.7, 4.6, C.red, { y: 2.48 }); for (const s of [-1, 1]) k.box(2.95, 0.18, 5.2, C.dark, { x: s * 1.15, y: 3.42, rz: -s * 0.68 }); k.box(1.7, 1.9, 0.1, C.white, { y: 0.85, z: 2.32 }); k.box(1.45, 1.7, 0.12, 0xa8322a, { y: 0.8, z: 2.33 }); for (const s of [-1, 1]) k.box(0.12, 2.1, 0.14, C.white, { y: 0.8, z: 2.34, rz: s * 0.7 }); k.box(0.8, 0.8, 0.1, C.white, { y: 3, z: 2.32 }); k.box(0.58, 0.58, 0.12, C.dark, { y: 3, z: 2.33 }); });
  // silo y molino (las aspas giran aparte)
  k.at(-14.5, -20, 0, 1, () => { k.shade(1.8); k.cyl(1.3, 1.3, 5.4, 12, 0xc9d3e6, { y: 2.6 }); k.add(new THREE.SphereGeometry(1.32, 12, 4, 0, 6.3, 0, 1.6), C.roof2, { y: 5.3 }); for (const y of [1.2, 2.8, 4.4]) k.cyl(1.34, 1.34, 0.12, 12, C.stone2, { y }); });
  k.at(9.5, -31, 0, 1, () => { k.shade(2.4); k.cyl(1.05, 1.75, 6, 8, C.cream, { y: 2.9 }); k.cyl(1.8, 1.9, 0.5, 8, C.stone, { y: 0.1 }); k.add(new THREE.ConeGeometry(1.4, 1.5, 8), C.roof, { y: 6.6 }); k.box(0.8, 1.4, 0.3, C.wood2, { y: 0.7, z: 1.55 }); k.box(0.55, 0.6, 0.2, C.glass, { y: 3.4, z: 1.28, lit: 1.4 }); k.cyl(0.13, 0.13, 0.9, 6, C.dark, { y: 5.5, z: 1.3, rx: Math.PI / 2 }); });
  // huerto: surcos con repollos y zanahorias
  for (let i = 0; i < 4; i++) { const x = 4.2 + i * 1.5; k.box(0.8, 0.16, 11, 0x8a5a35, { x, y: -0.06, z: -13 }); for (let j = 0; j < 8; j++) { const z = -8.2 - j * 1.35; if (i % 2) k.add(new THREE.ConeGeometry(0.14, 0.42, 4), C.leaf2, { x, y: 0.2, z, sway: 0.03 }); else k.ball(0.27, 0, C.leaf2, { x, y: 0.13, z, ry: j }); } }
  k.fence(3.2, -6, -20); k.fence(-3.2, -24, -40);
  for (const [x, z, ry] of [[-5.2, -28, 0.6], [-7.6, -33, 2.4], [-4.9, -37, 1.6], [-10, -29, 4]]) k.sheep(x, z, ry);
  // pacas de heno
  for (const [x, z, y] of [[4.6, -25, 0], [5.8, -25.3, 0], [5.2, -25.1, 0.95], [-4.6, -8, 0]]) k.cyl(0.52, 0.52, 1.1, 10, C.hay, { x, y: 0.4 + y, z, rx: Math.PI / 2, ry: 0.3 });
  k.apple(-5, -45, 1); k.apple(5, -40, 1); k.apple(14, -14, 1.2); k.apple(17, -22, 1.3); k.apple(15.5, -42, 1.2); k.tree(-19, -34, 1.5); k.tree(-15, -44, 1.3); k.bush(-4.4, -20.5, 0.8, true); k.bush(6.6, -45, 1, true); k.pine(-20, -8, 1.6); k.pine(23, -33, 1.6);
  // girasoles junto al camino y tres globos
  for (let i = 0; i < (k.lite ? 8 : 18); i++) k.sunflower(-2.8 - (i % 3) * 0.95, -39.5 - Math.floor(i / 3) * 1.15, k.r(0.95, 1.25));
  k.balloon(12, -24, 7.2, 1.1, C.red, C.cream); k.balloon(-13, -42, 10, 0.9, C.flower, 0xff8f5a); k.balloon(24, -46, 12, 0.9, C.roof2, C.white);
  const s = kit(9, false);
  for (let i = 0; i < 4; i++) { const rz = (i * Math.PI) / 2; s.add(new THREE.BoxGeometry(0.14, 3.6, 0.1).translate(0, 1.8, 0), C.wood2, { rz }); s.add(new THREE.BoxGeometry(0.75, 2.7, 0.05).translate(0.45, 2.1, 0), C.white, { rz }); }
  s.ball(0.28, 1, C.red);
  return { geo: s.done(), x: 9.5, y: 5.5, z: -29.2 };
}

function river(k: Kit) {
  k.ground({ grass: 60, flowers: 24, gap: [-19, -31] });
  // río con orillas claras y reflejos
  k.box(110, 0.02, 11.6, 0xe6d29a, { y: FLOOR + 0.04, z: -25 }); k.box(110, 0.02, 9.6, C.water, { y: FLOOR + 0.07, z: -25 });
  for (let i = 0; i < 34; i++) k.flat(1, C.foam, FLOOR + 0.1, { x: k.r(-30, 30), z: k.r(-29, -21), sx: k.r(0.4, 1.3), sz: 0.07 }, 6);
  // puente hecho de teclas, con los colores de cada dedo
  k.box(4.4, 0.1, 12, C.dark, { y: FLOOR + 0.12, z: -25 });
  for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { const x = (j - 1.5) * 1.06, z = -19.55 - i * 1.09, c = Number("0x" + FINGER_COLORS[(i + j * 2) % 8].slice(1)); k.box(0.98, 0.16, 1, c, { x, y: FLOOR + 0.2, z }); k.box(0.78, 0.06, 0.74, C.cream, { x, y: FLOOR + 0.3, z: z - 0.05 }); }
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { k.box(0.2, 1.3, 0.2, C.wood2, { x: s * 2.2, y: 0.5, z: -19.2 - i * 1.93 }); k.ball(0.14, 0, C.hay, { x: s * 2.2, y: 1.22, z: -19.2 - i * 1.93 }); } k.box(0.12, 0.14, 11.8, C.wood, { x: s * 2.2, y: 1, z: -25 }); k.box(0.1, 0.1, 11.8, C.wood, { x: s * 2.2, y: 0.55, z: -25 }); }
  k.rainbow(0, -47, 15); k.birds(-7, -36, 6.5, 5);
  // nenúfares, juncos, patos y bote
  for (let i = 0; i < 14; i++) { const x = (i % 2 ? -1 : 1) * k.r(3.4, 15), z = k.r(-28.5, -21.5); k.flat(k.r(0.3, 0.5), C.leaf2, FLOOR + 0.11, { x, z }, 7); if (i % 3 === 0) k.add(new THREE.OctahedronGeometry(0.17), 0xff9ad0, { x, y: 0.08, z }); }
  for (let i = 0; i < 30; i++) { const x = (i % 2 ? -1 : 1) * k.r(2.9, 14), z = i % 4 < 2 ? k.r(-20.6, -19.6) : k.r(-30.6, -29.6), h = k.r(0.9, 1.5); k.add(new THREE.ConeGeometry(0.05, h, 3, 1, true).translate(0, h / 2, 0), C.leaf3, { x, y: FLOOR, z, rz: k.r(-0.15, 0.15), sway: 0.05 }); k.cyl(0.07, 0.07, 0.3, 5, C.trunk, { x, y: h - 0.05, z, sway: 0.05 }); }
  for (const [x, z, ry] of [[4.6, -24, 1], [5.8, -25.4, 1.3], [-5.2, -26.5, -1.2]]) k.at(x, z, ry, 1.35, () => { k.ball(0.34, 1, C.white, { y: 0.1, sy: 0.7, sz: 1.35 }); k.ball(0.19, 1, C.white, { y: 0.5, z: 0.36 }); k.add(new THREE.ConeGeometry(0.08, 0.22, 4), 0xff9a3d, { y: 0.48, z: 0.6, rx: Math.PI / 2 }); }, 0.05);
  k.at(-9, -23.5, 0.8, 1, () => { k.box(1.1, 0.15, 2.4, C.wood2, { y: 0.02 }); for (const s of [-1, 1]) k.box(0.12, 0.45, 2.6, C.red, { x: s * 0.6, y: 0.2, rz: -s * 0.25 }); for (const s of [-1, 1]) k.box(1.15, 0.45, 0.12, C.red, { y: 0.2, z: s * 1.27 }); k.box(1.1, 0.08, 0.35, C.wood, { y: 0.3 }); k.box(0.07, 0.07, 2.4, C.hay, { x: 0.5, y: 0.48, z: 0.3, ry: 0.5 }); }, 0.06);
  k.at(9.5, -13.5, -0.9, 1.05, () => k.house(0, 0, 0, 1, 0xd8ecff, C.roof));
  k.tree(-5, -12, 1.1); k.tree(5, -6, 0.9); k.apple(-5.4, -38, 1.1); k.tree(5.6, -36.5, 1.2); k.tree(12, -40, 1.4); k.tree(-13, -8, 1.4); k.tree(-14, -36, 1.4); k.pine(18, -8, 1.6); k.pine(-20, -16, 1.6); k.pine(21, -36, 1.7);
  k.bush(4.4, -16.5, 0.8, true); k.bush(-4.5, -34, 0.8, true); k.bush(-7, -5, 1, true); k.log(5, -43, 0.5); for (const [x, z] of [[-3.6, -18.4], [4, -32], [-6, -31.6], [8, -18.2]]) k.rock(x, z, 1.8);
}

function forest(k: Kit) {
  k.ground({ grass: 80, flowers: 18 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * k.r(4.6, 7), z = -3 - i * 5 + k.r(-1, 1); if (i % 3 === 1) k.tree(x, z, k.r(1.2, 1.6)); else k.pine(x, z, k.r(1.2, 2)); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.pine(s * k.r(10, 20), -4 - i * 4.8 + k.r(-1.5, 1.5), k.r(1.7, 2.7));
  for (let i = 0; i < 16; i++) k.mushroom((i % 2 ? -1 : 1) * k.r(2.6, 4.2), k.r(-46, -2), k.r(0.6, 1.4));
  k.log(-3.5, -14, 0.4); k.log(3.7, -33, -0.5); k.bush(3.6, -9, 0.8, true); k.bush(-3.7, -28, 0.9, true); k.bush(3.9, -42, 0.8);
  // arco de ramas sobre el camino
  k.at(0, -24, 0, 1, () => { for (const s of [-1, 1]) { k.cyl(0.2, 0.32, 3.8, 6, C.trunk, { x: s * 3, y: 1.7, rz: s * 0.12 }); k.cyl(0.13, 0.2, 2.2, 6, C.trunk, { x: s * 2, y: 4.05, rz: s * 1.05 }); } for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; k.ball(k.r(0.55, 0.85), 1, k.pick([C.leaf, C.leaf2, C.leaf3]), { x: Math.cos(a) * 3, y: 3.1 + Math.sin(a) * 1.8, z: k.r(-0.3, 0.3), sway: 0.04 }); } });
  // setas gigantes con puntos de luz y luciérnagas
  k.bigMushroom(-4.6, -9, 1.15); k.bigMushroom(4.9, -17, 1.4, C.purple); k.bigMushroom(-5.2, -33, 1.5, C.purple); k.bigMushroom(4.7, -40, 1.1); k.bigMushroom(8.5, -28, 1.9);
  for (let i = 0; i < 34; i++) k.add(new THREE.OctahedronGeometry(0.1), 0xfff08a, { x: (i % 2 ? -1 : 1) * k.r(2.4, 7), y: k.r(0.5, 2.8), z: k.r(-46, -2), lit: 2, sway: 0.35, bob: 0.35 });
}

function ruins(k: Kit) {
  k.ground({ grass: 80, flowers: 40 });
  // teclas gigantes que nadie sabe quién dejó ahí
  k.key(-4.8, -8, 0.5, -0.25, 1.15, "A"); k.key(5, -13, -0.45, -0.35, 1.3, "T"); k.key(-6.8, -19, 0.7, -0.15, 1.6, "H", C.stone2); k.key(9.8, -20, -0.7, -0.3, 1.9, "M"); k.key(5.4, -37, -0.5, -0.2, 1.2, "A", C.stone2); k.key(-4.6, -45, 0.5, -0.4, 1.1, "T"); k.key(-15, -26, 0.8, -0.1, 2.6, "M", C.stone2);
  // portal de piedra con una V encendida
  for (const s of [-1, 1]) { k.shade(1.2, { x: s * 3.4, z: -28 }); k.box(1.1, 4.4, 1.1, C.stone, { x: s * 3.4, y: 2, z: -28, ry: s * 0.06 }); k.box(1.45, 0.4, 1.45, C.stone2, { x: s * 3.4, y: 0.05, z: -28 }); k.box(1.4, 0.35, 1.4, C.stone2, { x: s * 3.4, y: 4.25, z: -28 }); for (const y of [1.2, 2.1, 3]) k.box(0.45, 0.12, 0.05, C.glow, { x: s * 3.4, y, z: -27.42, lit: 1.6 }); k.ball(0.5, 0, C.leaf2, { x: s * 3.7, y: 4.5, z: -27.7, sy: 0.5 }); k.ball(0.45, 0, C.leaf, { x: s * 3, y: 0.3, z: -27.4 }); }
  k.box(9, 0.9, 1.25, C.stone, { y: 4.9, z: -28 }); k.at(0, -28, 0, 1, () => k.add(new RoundedBoxGeometry(1.9, 1.9, 1.1, 1, 0.2), C.stone2, { y: 5.7, z: 0.1 }));
  for (const s of [-1, 1]) k.box(0.2, 1.15, 0.12, C.glow, { x: s * 0.24, y: 5.7, z: -27.32, rz: -s * 0.4, lit: 1.8 });
  // teclas que flotan sobre el camino y la estatua de un corredor muy conocido
  k.key(-3.4, -4, 0.35, -0.1, 0.8, "V", C.stone, C.glow, 1.5, 0.3, 3.6); k.key(3.6, -15, -0.3, 0.1, 0.9, "A", C.stone, C.glow, 1.5, 0.35, 4.2); k.key(-3.3, -21, 0.3, -0.1, 0.75, "H", C.stone, C.glow, 1.5, 0.3, 4.4); k.key(3.4, -36, -0.3, 0.1, 0.85, "T", C.stone, C.glow, 1.5, 0.3, 3.8); k.key(-3.4, -43, 0.3, 0, 0.9, "M", C.stone, C.glow, 1.5, 0.35, 4.1);
  k.statue(-8.2, -35, 0.6, 1.7);
  // columnas rotas y losas sueltas
  for (const [x, z, h] of [[-3.6, -14, 1.3], [3.7, -20, 2], [-4, -34, 1.7], [3.8, -44, 0.9], [8, -29, 2.6], [-9, -11, 2.4]]) { k.shade(0.8, { x, z }); k.cyl(0.42, 0.46, h, 8, C.cream, { x, y: h / 2 - 0.1, z }); k.cyl(0.6, 0.6, 0.2, 8, C.stone, { x, y: 0, z }); k.add(new THREE.DodecahedronGeometry(0.38), C.stone, { x: x + 0.9, y: 0.02, z: z + 0.5, sy: 0.6 }); }
  for (let i = 0; i < 12; i++) k.box(k.r(0.6, 1), 0.08, k.r(0.5, 0.9), C.stone, { x: k.r(-1.2, 1.2), y: FLOOR + 0.05, z: -23 - i * 0.9, ry: k.r(-0.4, 0.4) });
  k.tree(12, -8, 1.4); k.tree(-11, -44, 1.5); k.tree(13, -38, 1.5); k.pine(-19, -10, 1.8); k.pine(20, -28, 1.9); k.pine(-21, -40, 1.7); k.tree(-10.5, -24, 1); k.bush(3.8, -5, 0.8, true); k.bush(-3.9, -46, 0.8, true); k.bush(7, -32, 1, true);
}

// ---- Los mismos lugares, vistos desde el camino de niveles

const RIVER = 0.667; // dónde cruza el río dentro de su trozo
const finger = (i: number) => Number("0x" + FINGER_COLORS[i % 8].slice(1));

const wild = (k: Kit, { spot, second, place, z0, len }: Seg) => {
  const side = () => (k.rand() < 0.5 ? -1 : 1), wet = place === 1 && !second;
  /** Altura del trozo al azar, sin caer dentro del río. */
  const rf = () => { let f = k.rand(); while (wet && Math.abs(f - RIVER) * len < 3) f = k.rand(); return f; };
  for (let i = 0; i < 9; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(3, 15), k.rand(), 0); k.flat(k.r(1.6, 4), k.pick([C.meadow, C.meadow2]), FLOOR + 0.02 + i * 0.003, { x, z, sz: 0.7, ry: k.r(0, 3) }); }
  for (let i = 0; i < (k.lite ? 14 : 36); i++) k.tuft(...spot(side(), 2 + k.rand() * 11, rf(), 1.7), 1.2);
  for (let i = 0; i < (k.lite ? 12 : 34); i++) k.flower(...spot(side(), 2 + k.rand() ** 1.5 * 9, rf(), 1.7));
  for (let i = 0; i < 10; i++) k.rock(...spot(side(), 1.7, rf(), 1.5), k.r(0.4, 0.9));
  for (const d of [-1, 1]) k.hill(d * k.r(27, 33), z0 - len * k.r(0.2, 0.8), k.r(10, 14), k.r(5, 8));
};

const villageMap = (k: Kit, { spot, second }: Seg) => {
  const L = second ? -1 : 1;
  k.house(...spot(-L, 5.4, 0.2), L * 0.6, 1, C.cream, C.roof); k.house(...spot(L, 5.6, 0.45), -L * 0.6, 1.05, 0xffd9c2, C.roof2); k.house(...spot(-L, 5.6, 0.75), L * 0.5, 1, 0xd8ecff, C.red); k.house(...spot(L, 11, 0.8), -L * 0.6, 1.1, 0xffe6a8, C.roof); k.house(...spot(-L, 12, 0.45), L * 0.6, 1.1, C.cream, C.roof2);
  for (const f of [0.08, 0.42, 0.78]) k.lamp(...spot(L, 2.5, f, 2.2));
  k.apple(...spot(L, 6, 0.12)); k.tree(...spot(-L, 9, 0.02), 1.2); k.tree(...spot(L, 9, 0.62), 1.2); k.bush(...spot(-L, 3.4, 0.5), 0.9, true); k.bush(...spot(L, 3.6, 0.88), 0.9, true);
};

const riverMap = (k: Kit, { spot, second, path, z0, len }: Seg) => {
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

const farmMap = (k: Kit, { spot, second }: Seg) => {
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

const ruinsMap = (k: Kit, { spot, second }: Seg) => {
  const L = second ? -1 : 1, t = (s: number, off: number, f: number, size: number, ch: string, g = false) => { const [x, z] = spot(s, off, f); k.key(x, z, -s * 0.45, -0.35, size, ch, g ? C.stone : C.stone2, g ? C.glow : C.dark, g ? 1.5 : undefined, g ? 0.3 : 0, g ? 1.4 : 0); };
  t(-L, 4.4, 0.15, 1.2, "A"); t(L, 5.2, 0.35, 1.5, "T"); t(-L, 7.5, 0.5, 1.9, "M"); t(L, 4.2, 0.72, 1.1, "H"); t(-L, 3.9, 0.85, 0.8, "V", true); t(L, 4, 0.05, 0.8, "A", true);
  if (second) { const [x, z] = spot(1, 5.8, 0.52); k.statue(x, z, -0.4, 1.25); }
  for (const [s, f, h] of [[1, 0.2, 1.6], [-1, 0.68, 2.2], [1, 0.9, 1.1]]) { const [x, z] = spot(s, 3.4, f); k.shade(0.8, { x, z }); k.cyl(0.42, 0.46, h, 8, C.cream, { x, y: h / 2 - 0.1, z }); k.cyl(0.62, 0.62, 0.2, 8, C.stone, { x, y: 0, z }); }
  k.tree(...spot(1, 10, 0.6), 1.2); k.tree(...spot(-1, 10, 0.2), 1.2); k.pine(...spot(-1, 12, 0.8), 1.5); k.bush(...spot(1, 6.5, 0.95), 1, true);
};

const forestMap = (k: Kit, { spot, second }: Seg) => {
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6; (i % 3 === 1 ? k.tree : k.pine)(...spot(s, k.r(4.4, 6), f), k.r(1, 1.4)); k.pine(...spot(s, k.r(8.5, 13), f), k.r(1.3, 1.9)); }
  k.bigMushroom(...spot(second ? 1 : -1, 3.8, 0.32), 0.95, C.purple); k.bigMushroom(...spot(second ? -1 : 1, 3.8, 0.66), 0.9);
  for (let i = 0; i < 7; i++) k.mushroom(...spot(i % 2 ? 1 : -1, 2.6, k.rand(), 2), k.r(0.8, 1.4));
  for (let i = 0; i < 14; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(2.2, 6), k.rand(), 0); k.add(new THREE.OctahedronGeometry(0.11), 0xfff08a, { x, y: k.r(0.8, 2.6), z, lit: 2, sway: 0.3, bob: 0.3 }); }
};

const island = (k: Kit) => {
  k.cyl(4.5, 3.6, 0.9, 18, C.wood2, { y: -0.6 }); k.cyl(4.55, 4.5, 0.25, 18, C.meadow2, { y: -0.18 });
  k.flat(1.25, C.water, -0.03, { x: 2.3, z: 1.6, sx: 1.2 }, 12);
  k.house(-2.1, -0.6, 0.55, 0.62, C.cream, C.roof); k.house(1.5, -1.9, -0.5, 0.62, 0xffd9c2, C.roof2); k.house(-0.5, -2.9, 0.1, 0.55, 0xd8ecff, C.red);
  k.key(0.1, 0.5, 0, -0.3, 0.85, "V", C.stone, C.glow, 1.5, 0.12, 0.25);
  k.apple(-3.2, 1.2, 0.7); k.tree(3.4, -0.3, 0.75); k.pine(-3.1, -2, 0.7); k.pine(3, -2.4, 0.75); k.tree(0.2, -1.3, 0.8);
  k.lamp(-1.1, 1.4); k.sheep(-1.8, 2.5, 0.8, 0.8); k.bigMushroom(3.5, 1, 0.42); k.balloon(2.2, -0.6, 3.6, 0.4, C.red, C.cream);
  for (let i = 0; i < 26; i++) { const a = k.r(0, 6.3), d = k.r(2.6, 4.1); k.flower(Math.cos(a) * d, Math.sin(a) * d); }
};

export const meadow: Land = {
  names: { es: ["El pueblo", "El río", "La granja", "Las ruinas", "El bosque"], en: ["The village", "The river", "The farm", "The ruins", "The forest"] },
  light: [1.4, 1.25, 1.05], // luz de mañana: compensa el tono azulado de las luces del juego
  road: [0xa87f4c, 0xcfa26a, 0xffe07a],
  chunks: [village, river, farm, ruins, forest], wild, places: [villageMap, riverMap, farmMap, ruinsMap, forestMap], island,
};
