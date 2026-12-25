// «Fácil»: la costa al atardecer. Playa, puerto, faro, arrecife y barco pirata. El camino es una pasarela de tablas sobre el mar.
import * as THREE from "three";
import { CHUNK, FLOOR, type Kit, type Land, type Seg } from "../kit";
import { FINGER_COLORS } from "../keys";

const P = {
  sand: 0xf3cf8e, sand2: 0xe3b472, plank: 0xb9824c, plank2: 0x9c683a, post: 0x6d452a, palm: 0x2fa566, palm2: 0x58c276, coco: 0x5b3a22, shallow: 0x35b3c4, foam: 0xe6fbff, white: 0xfff4e2, red: 0xe5533d, blue: 0x2f7fc4, teal: 0x1fa79a, yellow: 0xffc94a,
  rock: 0x7d6f86, rock2: 0x9a8aa0, grass: 0x5fb562, lamp: 0xffd98a, coral: 0xff6f7d, coral2: 0xff9a5c, coral3: 0xb66bff, pearl: 0xfff0ff, gold: 0xffce3d, dark: 0x33243c, rope: 0xe0bd85, tent: 0x8c4fd0,
};
const SAILS = [P.red, P.yellow, P.blue, P.coral2];

// ---- Piezas
const isle = (k: Kit, x: number, z: number, w: number, green = false) => { k.flat(w * 1.28, P.shallow, FLOOR + 0.012, { x, z, sz: 0.8 }, 12); k.flat(w * 1.1, P.foam, FLOOR + 0.024, { x, z, sz: 0.8 }, 12); k.ball(w, 1, P.sand, { x, y: FLOOR - 0.05, z, sy: 0.13, sz: 0.78 }); if (green) k.ball(w * 0.62, 1, P.grass, { x, y: FLOOR + w * 0.06, z, sy: 0.16, sz: 0.75 }); };
const palm = (k: Kit, x: number, z: number, s = 1) => k.at(x, z, k.r(0, 6), s, () => {
  let px = 0; for (let i = 0; i < 5; i++) { k.cyl(0.15 - i * 0.012, 0.21 - i * 0.012, 0.82, 6, i % 2 ? P.plank : P.plank2, { x: px, y: 0.25 + i * 0.75, rz: -0.06 * i }); px += 0.05 * (i + 1); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; for (const [d, y, t, l] of [[0.55, 4.1, 0.25, 1.2], [1.45, 3.85, -0.5, 1]] as const) k.box(l, 0.07, 0.42 - d * 0.1, i % 2 ? P.palm : P.palm2, { x: px + Math.cos(a) * d, y, z: Math.sin(a) * d, ry: -a, rz: t, sway: 0.05 }); }
  for (const a of [0.5, 2.6, 4.6]) k.ball(0.16, 0, P.coco, { x: px + Math.cos(a) * 0.22, y: 3.75, z: Math.sin(a) * 0.22 });
});
const parasol = (k: Kit, x: number, z: number, c: number, s = 1) => k.at(x, z, k.r(-0.4, 0.4), s, () => {
  k.cyl(0.05, 0.05, 2.3, 5, P.white, { y: 1, rz: 0.1 }); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.35, 0.6, 1, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? c : P.white, { x: -0.1, y: 2.2, rz: 0.1 });
  k.box(0.8, 0.05, 1.7, c, { x: 1.2, y: FLOOR + 0.12, z: 0.2, ry: 0.2 }); k.box(0.8, 0.06, 0.3, P.white, { x: 1.12, y: FLOOR + 0.13, z: 0.55, ry: 0.2 });
});
const ballToy = (k: Kit, x: number, z: number, s = 1) => k.at(x, z, 0, s, () => { for (let i = 0; i < 6; i++) k.add(new THREE.SphereGeometry(0.42, 2, 6, (i * Math.PI) / 3, Math.PI / 3), [P.red, P.white, P.blue][i % 3], { y: 0.3, rz: 0.5 }); }, 0.12, 0.12);
const star = (k: Kit, x: number, z: number, c: number) => { for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.1, 0.3, 3), c, { x: x + Math.cos(i * 1.257) * 0.13, y: FLOOR + 0.13, z: z + Math.sin(i * 1.257) * 0.13, rz: -Math.PI / 2, ry: -i * 1.257, sy: 1 }); };
const castle = (k: Kit, x: number, z: number, s: number) => k.at(x, z, 0.4, s, () => {
  k.ball(2.3, 1, P.sand2, { y: FLOOR, sy: 0.14 }); k.box(2, 1.1, 2, P.sand, { y: 0.6 });
  for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { k.cyl(0.42, 0.5, 1.9, 8, P.sand, { x: a, y: 0.9, z: b }); k.add(new THREE.ConeGeometry(0.55, 0.7, 8), P.sand2, { x: a, y: 2.15, z: b }); }
  k.cyl(0.5, 0.6, 2.4, 8, P.sand, { y: 1.8 }); k.add(new THREE.ConeGeometry(0.7, 0.9, 8), P.sand2, { y: 3.4 }); k.cyl(0.03, 0.03, 0.9, 4, P.white, { y: 4.1 }); k.box(0.6, 0.35, 0.03, P.red, { x: 0.32, y: 4.35, sway: 0.03 }); k.box(0.6, 0.8, 0.1, P.dark, { y: 0.45, z: 1 });
});
/** Velero: se mece en el agua. */
const boat = (k: Kit, x: number, z: number, ry: number, s: number, c: number) => k.at(x, z, ry, s, () => {
  k.box(1.5, 0.6, 3, P.plank2, { y: 0.1 }); k.add(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 3), P.plank2, { y: 0.1, z: 1.7, sz: 1.3, ry: 0 }); k.box(1.65, 0.16, 3.1, c, { y: 0.42 }); k.box(1.2, 0.05, 2.7, P.plank, { y: 0.5 });
  k.cyl(0.06, 0.08, 4.2, 6, P.post, { y: 2.4 }); k.add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, -2, 0, 3.2, 0, 0, 0, 0, 0, 3.2, 0, 0, 0, -2, 0, 0.2, 0.2, 0, 2.8, 0.2, 0, 0.2, 1.5, 0, 0.2, 0.2, 0, 0.2, 1.5, 0, 2.8, 0.2], 3)), c, { y: 1, sway: 0.03 });
}, 0.1);
const crate = (k: Kit, x: number, z: number, s = 1, y = 0, c = P.plank) => k.at(x, z, k.r(-0.3, 0.3), s, () => { k.box(1, 1, 1, c, { y: 0.4 }); for (const v of [0, 0.8]) k.box(1.08, 0.14, 1.08, P.post, { y: v }); }, 0, y);
const barrel = (k: Kit, x: number, z: number, s = 1) => k.at(x, z, 0, s, () => { k.cyl(0.42, 0.36, 0.5, 9, P.plank, { y: 0.7 }); k.cyl(0.36, 0.42, 0.5, 9, P.plank, { y: 0.2 }); k.cyl(0.44, 0.44, 0.1, 9, P.dark, { y: 0.45 }); k.cyl(0.38, 0.38, 0.08, 9, P.dark, { y: 0.92 }); });
const buoy = (k: Kit, x: number, z: number, c = P.red) => k.at(x, z, 0, 1, () => { k.cyl(0.35, 0.6, 0.5, 9, c, { y: 0.1 }); k.cyl(0.2, 0.35, 0.7, 9, P.white, { y: 0.7 }); k.ball(0.18, 0, P.lamp, { y: 1.2, glow: 1.2 }); }, 0.14);
const cottage = (k: Kit, x: number, z: number, ry: number, s: number, c: number) => k.at(x, z, ry, s, () => {
  k.box(2.8, 2, 2.4, c, { y: 0.9 }); k.prism(2.8, 1.2, 2.4, c, { y: 1.9 }); for (const v of [-1, 1]) k.box(2.1, 0.16, 2.9, P.red, { x: v * 0.78, y: 2.52, rz: -v * 0.71 });
  k.box(0.75, 1.3, 0.1, P.blue, { x: -0.6, y: 0.6, z: 1.21 }); k.pane(0.7, 0.7, P.lamp, { x: 0.65, y: 1.1, z: 1.24, glow: 0.8 }); k.box(0.86, 0.1, 0.16, P.white, { x: 0.65, y: 0.7, z: 1.25 }); for (const v of [-1, 1]) k.pane(0.7, 0.7, P.lamp, { x: v * 1.42, y: 1.1, ry: (v * Math.PI) / 2, glow: 0.8 });
});
const lighthouse = (k: Kit, x: number, z: number, s: number) => k.at(x, z, 0, s, () => {
  k.cyl(2.2, 2.6, 0.8, 10, P.rock2, { y: 0.3 }); for (let i = 0; i < 6; i++) k.cyl(1.55 - i * 0.14, 1.69 - i * 0.14, 1.5, 12, i % 2 ? P.red : P.white, { y: 1.4 + i * 1.5 });
  k.cyl(1.35, 1.1, 0.35, 12, P.dark, { y: 9.85 }); k.cyl(0.62, 0.62, 1.2, 10, P.lamp, { y: 10.6, glow: 1.6 }); for (let i = 0; i < 6; i++) k.cyl(0.05, 0.05, 1.2, 4, P.dark, { x: Math.cos(i * 1.047) * 0.85, y: 10.6, z: Math.sin(i * 1.047) * 0.85 });
  k.add(new THREE.ConeGeometry(1.15, 1.2, 12), P.red, { y: 11.8 }); k.ball(0.18, 0, P.gold, { y: 12.5 }); k.box(0.8, 1.4, 0.2, P.blue, { y: 1.2, z: 1.66 }); for (const y of [4, 7]) k.pane(0.45, 0.7, P.lamp, { y, z: 1.55 - y * 0.055, glow: 1 });
});
const seaRock = (k: Kit, x: number, z: number, s: number) => { k.flat(s * 1.25, P.foam, FLOOR + 0.03, { x, z }, 9); k.add(new THREE.DodecahedronGeometry(1), k.pick([P.rock, P.rock2]), { x, y: FLOOR + s * 0.2, z, s, sy: k.r(0.7, 1.3), ry: k.r(0, 6) }); };
/** Coral con ramas. `h`: altura. */
const coral = (k: Kit, x: number, z: number, h: number, c: number) => k.at(x, z, k.r(0, 6), h, () => { k.cyl(0.1, 0.16, 0.5, 5, c, { y: 0.1 }); for (let i = 0; i < 4; i++) { const a = i * 1.571, l = 0.32; k.bar([0, 0.25, 0], [Math.cos(a) * l, 0.72, Math.sin(a) * l], 0.09, c, {}, 0.06); k.bar([Math.cos(a) * l, 0.7, Math.sin(a) * l], [Math.cos(a + 0.5) * l * 1.5, 1.05, Math.sin(a + 0.5) * l * 1.5], 0.06, c, {}, 0.04); k.ball(0.07, 0, P.pearl, { x: Math.cos(a + 0.5) * l * 1.5, y: 1.07, z: Math.sin(a + 0.5) * l * 1.5, glow: 0.7 }); } });
const jelly = (k: Kit, x: number, z: number, y: number, s: number, c: number) => k.at(x, z, 0, s, () => { k.add(new THREE.SphereGeometry(0.6, 10, 4, 0, 6.3, 0, 1.6), c, { glow: 0.75 }); k.cyl(0.62, 0.5, 0.12, 10, P.pearl, { y: -0.02, glow: 0.5 }); for (let i = 0; i < 6; i++) k.cyl(0.03, 0.015, 1.2, 3, P.pearl, { x: Math.cos(i * 1.047) * 0.38, y: -0.65, z: Math.sin(i * 1.047) * 0.38, glow: 0.4, sway: 0.03 }); }, 0.4, y);
const shell = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => { for (const [t, y] of [[0, 0.1], [-1.05, 0.55]]) for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.2, 1.5, 4), i % 2 ? P.coral : P.white, { x: (i - 3) * 0.2, y, z: t ? -0.55 : 0.05, rx: -Math.PI / 2 + t, rz: 0, sy: 1 - Math.abs(i - 3) * 0.1 }); k.ball(0.36, 1, P.pearl, { y: 0.45, z: 0.1, glow: 0.8 }); });
const tentacle = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => { let px = 0, py = -0.3, a = 1.5; k.flat(0.9, P.foam, FLOOR + 0.04, {}, 9); for (let i = 0; i < 11; i++) { const l = 0.62 - i * 0.02, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; k.bar([px, py, 0], [nx, ny, 0], 0.42 - i * 0.034, P.tent, { sway: 0.02 }, 0.39 - i * 0.034); if (i > 0 && i < 9) k.ball(0.13, 0, P.coral, { x: (px + nx) / 2 + Math.sin(a) * (0.36 - i * 0.03), y: (py + ny) / 2 - Math.cos(a) * (0.36 - i * 0.03) }); px = nx; py = ny; a -= i < 4 ? 0.05 : 0.5; } });
const galleon = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => {
  k.flat(5, P.foam, FLOOR + 0.03, { sx: 0.55, sz: 1.3 }, 14); k.box(3.4, 1.8, 8, P.plank2, { y: 0.8 }); k.box(3.8, 0.3, 8.4, P.plank, { y: 1.75 }); k.box(3.9, 0.2, 8.5, P.gold, { y: 1.35 }); k.box(3.6, 1.7, 2.2, P.plank2, { y: 2.6, z: -3.1 }); k.box(3.9, 0.25, 2.5, P.plank, { y: 3.5, z: -3.1 }); k.add(new THREE.ConeGeometry(1.9, 2.8, 4), P.plank2, { y: 0.9, z: 5, rx: Math.PI / 2, ry: 0, sy: 1 }); k.bar([0, 1.9, 4], [0, 3.4, 7.2], 0.13, P.post);
  for (const [mz, h] of [[2, 8], [-1.6, 9.4]]) { k.cyl(0.13, 0.2, h, 7, P.post, { y: 1.8 + h / 2, z: mz }); for (const [y, w, hh] of [[h * 0.42, 5, 2.6], [h * 0.76, 3.7, 1.8]]) { k.box(w + 0.4, 0.14, 0.14, P.post, { y: 1.8 + y + hh / 2, z: mz + 0.15 }); for (let i = 0; i < 4; i++) k.box(w / 4, hh, 0.07, i % 2 ? P.red : P.white, { x: (i - 1.5) * (w / 4), y: 1.8 + y, z: mz + 0.3 + (i === 1 || i === 2 ? 0.14 : 0), sway: 0.012 }); } }
  k.box(1.7, 1.05, 0.05, P.dark, { x: 0.9, y: 11.6, z: -1.6, sway: 0.02 }); k.glyph("V", 0.7, P.white, { x: 0.9, y: 11.6, z: -1.55, sway: 0.02 });
  for (const v of [-1, 1]) for (let i = 0; i < 3; i++) { k.box(0.1, 0.55, 0.6, P.dark, { x: v * 1.72, y: 0.9, z: 1.6 - i * 1.8 }); k.cyl(0.15, 0.18, 0.7, 7, P.dark, { x: v * 1.95, y: 0.9, z: 1.6 - i * 1.8, rz: Math.PI / 2 }); } for (const v of [-1, 0, 1]) k.pane(0.6, 0.6, P.lamp, { x: v, y: 2.6, z: -4.22, ry: Math.PI, glow: 1 });
}, 0.12);
const chest = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => { k.ball(1.5, 1, P.sand2, { y: FLOOR, sy: 0.16 }); k.box(1.5, 0.8, 1, P.plank2, { y: 0.4 }); k.cyl(0.5, 0.5, 1.5, 8, P.plank, { y: 1.15, z: -0.55, rz: Math.PI / 2, rx: 0 }); for (const v of [-0.55, 0.55]) k.box(0.16, 0.86, 1.06, P.gold, { x: v, y: 0.4 }); for (let i = 0; i < 16; i++) k.cyl(0.14, 0.14, 0.05, 7, P.gold, { x: k.r(-0.6, 0.6), y: k.r(0.8, 1.05), z: k.r(-0.3, 0.4), rx: k.r(-0.7, 0.7), rz: k.r(-0.6, 0.6), glow: 0.5 }); for (const [a, c] of [[-0.3, P.red], [0.35, P.teal]]) k.add(new THREE.OctahedronGeometry(0.18), c, { x: a, y: 1.15, glow: 0.7 }); });
const whale = (k: Kit, x: number, z: number, ry: number, s: number) => k.at(x, z, ry, s, () => { k.ball(1.7, 1, 0x3b6ea8, { sz: 1.7, sy: 0.85 }); k.ball(1.5, 1, 0xbfe0f2, { y: -0.4, z: 0.3, sz: 1.6, sy: 0.6 }); for (const v of [-1, 1]) { k.ball(0.14, 0, P.dark, { x: v * 1.25, y: 0.35, z: 1.6 }); k.box(1.3, 0.14, 0.7, 0x3b6ea8, { x: v * 0.7, y: 1.1, z: -3.6, ry: v * 0.5, rz: v * 0.35 }); } k.bar([0, 0.2, -2.2], [0, 1, -3.5], 0.5, 0x3b6ea8, {}, 0.25); for (let i = 0; i < 6; i++) k.ball(0.2, 0, P.foam, { x: Math.cos(i) * 0.35 * (i % 3), y: 2 + (i % 3) * 0.45, z: 0.4 + Math.sin(i) * 0.3, glow: 0.2 }); k.cyl(0.08, 0.12, 1.2, 5, P.foam, { y: 1.8, z: 0.4 }); }, 0.3, 0.1);
/** Tecla flotante de vidrio de mar, con luz. */
const seaKey = (k: Kit, x: number, z: number, y: number, s: number, ch: string) => k.key(x, z, x < 0 ? 0.35 : -0.35, 0, s, ch, P.teal, P.red, undefined, 0.3, y);
const lantern = (k: Kit, x: number, z: number) => { k.cyl(0.07, 0.09, 2.2, 5, P.post, { x, y: 0.95, z }); k.box(0.34, 0.4, 0.34, P.lamp, { x, y: 2.2, z, glow: 1.3 }); k.add(new THREE.ConeGeometry(0.32, 0.22, 4), P.post, { x, y: 2.5, z, ry: Math.PI / 4 }); };
const garland = (k: Kit, z: number, half: number, h: number) => { for (const v of [-1, 1]) k.cyl(0.09, 0.13, h + 0.4, 6, P.post, { x: v * half, y: h / 2, z }); const y = (t: number) => h - Math.sin(t * Math.PI) * 0.8; for (let i = 0; i < 11; i++) { const t = i / 11, u = (i + 1) / 11; k.bar([(t - 0.5) * 2 * half, y(t), z], [(u - 0.5) * 2 * half, y(u), z], 0.025, P.rope); if (i) k.ball(0.15, 0, Number("0x" + FINGER_COLORS[i % 8].slice(1)), { x: (t - 0.5) * 2 * half, y: y(t) - 0.15, z, glow: 1.1 }); } };

/** Base de los cinco tramos: pasarela de tablas, orilla (`shore`: cuánta arena a cada lado) y espuma en el mar. */
function base(k: Kit, shore: number) {
  if (shore) { k.strip(0.012, P.shallow, 3.4, () => shore + k.r(0.9, 1.6)); k.strip(0.022, P.foam, 2.9, () => shore + k.r(0.3, 0.8)); k.strip(0.032, P.sand, 2.5, () => shore + k.r(-0.4, 0.3)); }
  k.box(3.7, 0.05, CHUNK, P.post, { y: FLOOR + 0.04, z: -CHUNK / 2 });
  for (let i = 0; i < 48; i++) k.box(3.5 + k.r(-0.1, 0.12), 0.07, 0.9, i % 3 ? P.plank : P.plank2, { x: k.r(-0.05, 0.05), y: FLOOR + 0.07, z: -0.5 - i });
  for (let i = 0; i < 12; i++) for (const v of [-1, 1]) { k.cyl(0.13, 0.15, 0.85, 6, P.post, { x: v * 1.92, y: 0.15, z: -2 - i * 4 }); k.ball(0.15, 0, P.rope, { x: v * 1.92, y: 0.6, z: -2 - i * 4 }); }
  for (let i = 0; i < (k.lite ? 16 : 40); i++) k.flat(1, P.foam, FLOOR + 0.014, { x: (i % 2 ? -1 : 1) * k.r(shore + 3, 32), z: k.r(-47, -1), sx: k.r(0.5, 1.9), sz: 0.05 }, 6);
}

function beach(k: Kit) {
  base(k, 9);
  garland(k, -8, 3.4, 4.3); garland(k, -34, 3.4, 4.3); castle(k, -6.6, -22, 1.25);
  parasol(k, 4.6, -7, P.red, 1.15); parasol(k, 6.2, -17, P.blue, 1.2); parasol(k, -5.2, -11, P.yellow, 1.15); parasol(k, 4.8, -39, P.teal, 1.2); parasol(k, -6.4, -41, P.red, 1.15);
  ballToy(k, 3.2, -13, 1.1); ballToy(k, -3.4, -30, 1.2); for (const [x, z] of [[-3.8, -3], [8.4, -10], [-8.6, -7], [4.6, -24], [8.5, -31], [-8.2, -34], [-4.2, -46], [8, -45]]) palm(k, x, z, k.r(1.05, 1.4));
  // torre de socorrista, tablas de surf y chiringuito
  k.at(7.4, -25, -0.6, 1.15, () => { for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) k.bar([a * 1.2, -0.1, b * 1.2], [a * 0.9, 2.2, b * 0.9], 0.1, P.white); k.box(2.6, 0.16, 2.6, P.plank, { y: 2.2 }); k.box(2, 1.4, 1.8, P.red, { y: 3 }); k.box(1.2, 0.8, 0.1, P.white, { y: 3.1, z: 0.92 }); k.prism(2.8, 0.8, 2.6, P.white, { y: 3.7 }); for (let i = 0; i < 5; i++) k.box(0.7, 0.08, 0.16, P.plank2, { x: 0, y: 0.3 + i * 0.42, z: 1.85 - i * 0.14 }); });
  [P.coral, P.yellow, P.teal].forEach((c, i) => k.ball(0.42, 1, c, { x: 3.4 + i * 0.75, y: 1.05, z: -29.5 - i * 0.3, sy: 3, sz: 0.22, rz: 0.08 * (i - 1) }));
  k.at(-7.4, -16 - 13, 0.7, 1.1, () => { k.box(3.2, 1.1, 1.6, P.plank, { y: 0.45 }); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) k.cyl(0.08, 0.1, 2.8, 5, P.post, { x: a * 1.5, y: 1.3, z: b * 0.8 }); for (const [y, w] of [[2.7, 2.9], [3.15, 2.1], [3.6, 1.2]]) k.add(new THREE.ConeGeometry(w, 0.8, 9), y === 3.15 ? P.rope : P.yellow, { y, sz: 0.75, sway: 0.01 }); for (let i = 0; i < 3; i++) { k.cyl(0.14, 0.1, 0.35, 7, [P.coral, P.teal, P.yellow][i], { x: i * 0.7 - 0.7, y: 1.2, z: 0.4, glow: 0.3 }); } });
  for (let i = 0; i < 12; i++) star(k, (i % 2 ? -1 : 1) * k.r(2.6, 7), k.r(-46, -2), k.pick([P.coral, P.coral2, P.yellow]));
  boat(k, 17, -30, 0.7, 1.7, P.yellow); boat(k, -19, -16, -0.9, 1.6, P.coral2); isle(k, 27, -12, 5, true); palm(k, 26, -12, 1.8); palm(k, 28.5, -13, 1.5);
}

function harbor(k: Kit) {
  base(k, 0);
  // muelles a los lados con veleros amarrados
  for (const [v, z] of [[-1, -10], [1, -17], [-1, -28], [1, -36]]) { k.box(9, 0.12, 2, P.plank, { x: v * 6.4, y: FLOOR + 0.12, z }); for (let i = 0; i < 4; i++) for (const w of [-1, 1]) k.cyl(0.12, 0.14, 1.1, 6, P.post, { x: v * (3 + i * 2.4), y: 0.1, z: z + w }); lantern(k, v * 10.4, z); }
  [[-7, -14, 1.4], [-10, -6.4, 1.7], [7.6, -21.5, -1.4], [9, -13, -1.8], [-7.4, -32.4, 1.5], [8, -40.5, -1.5], [16, -29, -0.6], [-17, -40, 0.7]].forEach(([x, z, a], i) => boat(k, x, z, a, 1.45, SAILS[i % 4]));
  crate(k, -3.4, -10.2, 1); crate(k, -4.6, -9.8, 0.9); crate(k, -4, -10, 0.85, 1, P.coral2); barrel(k, 3.6, -16.4, 1.1); barrel(k, 4.6, -17.3, 1.1); crate(k, 5.8, -16.8, 1, 0, P.teal); barrel(k, -4.4, -28.2, 1.1); crate(k, 4, -36, 1.05); crate(k, 5.3, -35.8, 0.9, 0, P.yellow);
  // grúa que cruza sobre la pasarela, con una tecla colgada
  k.at(-4, -22, 0, 1, () => { for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) k.bar([a, -0.2, b], [a * 0.35, 6, b * 0.35], 0.14, P.red); for (const y of [1.8, 3.6]) k.box(1.7 - y * 0.2, 0.12, 1.7 - y * 0.2, P.white, { y }); k.box(1.3, 1.1, 1.3, P.yellow, { y: 6.4 }); k.pane(0.9, 0.5, P.lamp, { y: 6.5, z: 0.67, glow: 1 }); k.bar([-2.4, 6.6, 0], [7.4, 7.7, 0], 0.2, P.red); k.box(1.2, 1, 1, P.rock, { x: -2.6, y: 6.4 }); k.bar([7, 7.6, 0], [7, 5.6, 0], 0.04, P.dark); k.box(1.25, 1.25, 0.8, P.teal, { x: 7, y: 5, sway: 0.03 }); k.glyph("A", 0.9, P.white, { x: 7, y: 5, z: 0.44, sway: 0.03 }); });
  // casas sobre pilotes
  for (const [x, z, a, c] of [[-13, -19, 0.8, P.white], [13.5, -8, -0.8, 0xbfe3ea], [14, -44, -0.7, P.white], [-13, -44, 0.7, 0xffd7a8]]) { k.at(x, z, a, 1.3, () => { k.box(3.8, 0.16, 3.6, P.plank, { y: 0 }); for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) k.cyl(0.12, 0.12, 1, 5, P.post, { x: p * 1.6, y: -0.3, z: q * 1.5 }); }); cottage(k, x, z, a, 1.25, c); }
  for (const [x, z] of [[5, -5], [-6, -20], [12, -26], [-12, -34], [4.5, -46]]) buoy(k, x, z); k.birds(4, -12, 6.5, 5); k.birds(-6, -38, 7, 4); garland(k, -42, 3.2, 4.4);
}

function lighthouseBay(k: Kit) {
  base(k, 5.5);
  k.ball(6, 1, P.rock2, { x: -10, y: FLOOR, z: -26, sy: 0.22 }); k.ball(4.6, 1, P.grass, { x: -10, y: 0.75, z: -26, sy: 0.16 }); k.at(-10, -26, 0, 1, () => lighthouse(k, 0, 0, 1.15), 0, 1.1);
  cottage(k, 5.6, -13, -0.7, 1.1, P.white); cottage(k, 6.6, -31, -0.6, 1.15, 0xffd7a8); cottage(k, -5.6, -42, 0.7, 1, 0xbfe3ea);
  for (const [x, z, s] of [[-3.6, -17, 0.7], [-5.4, -14.5, 1.3], [4, -22, 0.6], [9.5, -23, 1.6], [-14, -13, 2], [11, -40, 2.2], [-4, -34, 0.8], [15, -8, 1.6], [-17, -36, 2.4], [8, -4, 0.9]]) seaRock(k, x, z, s);
  whale(k, 14, -26, 2.4, 1.5); boat(k, 20, -40, 0.4, 1.7, P.red); boat(k, -19, -6, -0.6, 1.5, P.yellow); palm(k, 3.8, -8, 1.1); palm(k, -4, -6, 1.2); palm(k, 4, -44, 1.2); palm(k, 8.6, -17, 1.3);
  // arco de roca sobre la pasarela
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; k.add(new THREE.DodecahedronGeometry(1.05), i % 2 ? P.rock : P.rock2, { x: Math.cos(a) * 3.7, y: Math.sin(a) * 4.9 + 0.2, z: -37 + k.r(-0.2, 0.2), ry: i, rz: i * 0.7, s: k.r(0.9, 1.15) }); } k.ball(0.6, 0, P.grass, { x: 0.6, y: 5.9, z: -36.7, sy: 0.4 }); k.ball(0.5, 0, P.grass, { x: -2.6, y: 4.6, z: -36.6, sy: 0.5 });
  for (const z of [-4, -14, -24, -46]) { lantern(k, 2.7, z); lantern(k, -2.7, z + 1); } k.birds(-8, -20, 9.5, 6); seaKey(k, 3.5, -18, 3.6, 0.8, "V"); seaKey(k, -3.4, -29, 3.9, 0.75, "H"); for (const [x, z] of [[8, -36], [-8, -8]]) buoy(k, x, z);
}

function reef(k: Kit) {
  base(k, 0);
  // arcos de coral sobre la pasarela
  for (const [z, c, d] of [[-12, P.coral, P.coral2], [-33, P.coral3, P.coral]]) for (let i = 0; i < 12; i++) { const a = (i / 11) * Math.PI, u = ((i + 1) / 11) * Math.PI; if (i < 11) k.bar([Math.cos(a) * 3.6, Math.sin(a) * 5 - 0.2, z], [Math.cos(u) * 3.6, Math.sin(u) * 5 - 0.2, z], 0.36, i % 2 ? c : d, {}, 0.34); k.bar([Math.cos(a) * 3.6, Math.sin(a) * 5 - 0.2, z], [Math.cos(a) * 4.7, Math.sin(a) * 6.1 - 0.1, z + k.r(-0.5, 0.5)], 0.16, c, {}, 0.07); k.ball(0.17, 0, P.pearl, { x: Math.cos(a) * 4.7, y: Math.sin(a) * 6.1, z, glow: 0.9 }); }
  for (let i = 0; i < (k.lite ? 12 : 20); i++) { const x = (i % 2 ? -1 : 1) * k.r(3, 11), z = -2 - i * 2.3; k.flat(k.r(0.9, 1.5), P.shallow, FLOOR + 0.016, { x, z }, 9); coral(k, x, z, k.r(1.2, 2.5), k.pick([P.coral, P.coral2, P.coral3, P.yellow])); }
  jelly(k, -3.9, -6, 3.4, 1.1, P.coral3); jelly(k, 4.2, -18, 4.2, 1.3, P.coral); jelly(k, -4.6, -22, 5, 1.5, P.teal); jelly(k, 5.6, -27, 3.2, 1, P.coral3); jelly(k, -6.6, -38, 4.4, 1.7, P.coral); jelly(k, 3.8, -43, 4, 1.1, P.teal);
  shell(k, -4.4, -16.5, 0.6, 1.3); shell(k, 4.6, -23, -0.5, 1.4); shell(k, -4.8, -43, 0.5, 1.2); shell(k, 8.8, -38, -0.7, 2);
  // peces que saltan
  for (const [x, z, c] of [[3.4, -8, P.yellow], [-3.4, -27, P.coral2], [6, -34, P.yellow], [-7, -10, P.coral]]) k.at(x, z, k.r(0, 3), 1.2, () => { k.ball(0.35, 1, c, { sz: 1.6, sx: 0.55, rx: -0.4 }); k.add(new THREE.ConeGeometry(0.3, 0.4, 3), c, { y: -0.28, z: -0.7, rx: 1.2, sx: 0.4 }); for (const v of [-1, 1]) k.ball(0.06, 0, P.dark, { x: v * 0.17, y: 0.16, z: 0.36 }); }, 0.5, 1);
  k.at(10, -14, -0.4, 1.8, () => { k.cyl(0.12, 0.12, 3, 6, P.dark, { y: 1.2, rz: 0.4 }); k.add(new THREE.TorusGeometry(1.1, 0.13, 4, 9, Math.PI), P.dark, { x: 0.58, y: 0.1, rz: Math.PI + 0.4 }); k.add(new THREE.TorusGeometry(0.3, 0.09, 4, 8), P.dark, { x: -0.62, y: 2.8 }); k.box(1.4, 0.16, 0.16, P.dark, { x: -0.42, y: 2.2, rz: 0.4 }); });
  whale(k, -15, -28, 0.9, 1.4); for (const [x, z, s] of [[13, -30, 1.8], [-12, -20, 1.5], [15, -44, 2]]) seaRock(k, x, z, s);
}

function pirates(k: Kit) {
  base(k, 5);
  galleon(k, 10.5, -23, -2.5, 1.25); tentacle(k, 5.4, -11, 2.7, 1.5); tentacle(k, 8.4, -7, 3.3, 1.2); tentacle(k, -7.6, -31, 0.4, 1.6); tentacle(k, 6, -40, 3.4, 1.3); tentacle(k, -8.6, -37, -0.3, 1.2);
  chest(k, -4.3, -13, 0.6, 1.25); chest(k, 3.9, -33, -0.6, 1); for (const [x, z] of [[-4, -5], [-7.6, -17], [-6.4, -25], [4.4, -45], [-4.2, -44], [4.2, -3]]) palm(k, x, z, k.r(1.1, 1.45));
  // portal de mástiles con cuerdas, y la equis del tesoro
  for (const v of [-1, 1]) { k.cyl(0.2, 0.28, 6, 7, P.post, { x: v * 3.1, y: 2.8, z: -20 }); k.ball(0.3, 0, P.gold, { x: v * 3.1, y: 5.9, z: -20 }); k.box(0.36, 0.44, 0.36, P.lamp, { x: v * 2.6, y: 4.3, z: -20, glow: 1.4 }); } k.bar([-3.4, 5.4, -20], [3.4, 5.4, -20], 0.13, P.post); k.box(3.4, 1.3, 0.12, P.dark, { y: 4.6, z: -20, sway: 0.01 }); for (const v of [-1, 0, 1]) k.glyph(v ? "A" : "V", 0.75, P.white, { x: v, y: 4.6, z: -19.9, sway: 0.01 });
  for (const v of [-1, 1]) k.box(0.3, 0.02, 2, P.red, { y: FLOOR + 0.13, z: -28, ry: v * 0.8 });
  for (const [x, z] of [[-3.3, -9.4], [3.3, -28.6], [-3.4, -39]]) { barrel(k, x, z, 1.1); crate(k, x * 1.35, z - 0.6, 0.95); }
  for (const [x, z, a] of [[3.4, -17, -1.3], [-3.5, -22, 1.3]]) k.at(x, z, a, 1.1, () => { k.box(0.7, 0.35, 1.2, P.plank2, { y: 0.15 }); k.cyl(0.2, 0.28, 1.7, 8, P.dark, { y: 0.55, z: 0.2, rx: Math.PI / 2 }); for (const v of [-1, 1]) k.cyl(0.26, 0.26, 0.12, 8, P.post, { x: v * 0.42, y: 0.12, z: -0.2, rz: Math.PI / 2 }); });
  isle(k, -20, -14, 5, true); palm(k, -20, -14, 1.9); boat(k, -17, -44, 0.5, 1.6, P.dark); k.birds(-5, -33, 7.5, 5); seaKey(k, -3.5, -34.5, 4, 0.8, "T");
}

// ---- En el camino de niveles
const wild = (k: Kit, { spot, place, z0, len }: Seg) => {
  for (let i = 0; i < 8; i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(2.2, 4), (i + 0.5) / 8, 0); k.flat(k.r(2.6, 3.8), P.shallow, FLOOR + 0.02 + i * 0.002, { x, z, sz: 0.9 }, 10); if (place !== 1) k.flat(k.r(1.7, 2.5), P.sand, FLOOR + 0.05 + i * 0.002, { x: x * 0.96, z, sz: 0.9 }, 10); }
  for (let i = 0; i < (k.lite ? 14 : 34); i++) { const [x, z] = spot(i % 2 ? 1 : -1, k.r(5, 22), k.rand(), 4); k.flat(1, P.foam, FLOOR + 0.018, { x, z, sx: k.r(0.5, 1.6), sz: 0.06 }, 6); }
  for (const v of [-1, 1]) { const x = v * k.r(24, 30), z = z0 - len * k.r(0.2, 0.8); isle(k, x, z, k.r(4, 6), true); palm(k, x, z, 1.6); }
};
const beachMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; const [x, z] = spot(-L, 6, 0.4, 4); isle(k, x, z, 3.4); castle(k, x, z, 0.95); parasol(k, ...spot(L, 4, 0.2, 3), P.red); parasol(k, ...spot(L, 5.2, 0.55, 3.4), P.blue); parasol(k, ...spot(-L, 4, 0.85, 3), P.yellow); ballToy(k, ...spot(L, 3, 0.38, 2.4), 1.2); for (const [v, f] of [[-L, 0.08], [L, 0.4], [L, 0.78], [-L, 0.68]]) palm(k, ...spot(v, 4.4, f), 1.1); for (let i = 0; i < 6; i++) star(k, ...spot(i % 2 ? 1 : -1, 2.6, k.rand(), 2), P.coral); boat(k, ...spot(L, 11, 0.6), 0.7, 1.2, P.yellow); };
const harborMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; for (const [v, f] of [[-L, 0.2], [L, 0.6]]) { const [x, z] = spot(v, 5, f, 3.2); k.box(6, 0.12, 1.6, P.plank, { x: x + v * 1.4, y: FLOOR + 0.14, z }); boat(k, x + v * 1.4, z - 2.4, v * 1.5, 1, k.pick(SAILS)); boat(k, x + v * 2.4, z + 2.3, v * 1.6, 1, k.pick(SAILS)); crate(k, x, z, 0.8); barrel(k, x + v * 1.2, z, 0.9); lantern(k, x + v * 3.8, z); } const [x, z] = spot(L, 6.4, 0.25, 4.5); isle(k, x, z, 2.8); cottage(k, x, z, -L * 0.5, 1, P.white); for (const f of [0.45, 0.8]) buoy(k, ...spot(-L, 5, f)); crate(k, ...spot(-L, 2.6, 0.9, 2.2), 0.9, 0, P.teal); };
const lighthouseMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1, [x, z] = spot(-L, 7.5, 0.4); isle(k, x, z, 4, true); if (!second) lighthouse(k, x, z, 0.72); else { cottage(k, x, z, 0.5, 1.1, P.white); palm(k, x - 2, z + 0.6, 1); whale(k, ...spot(L, 9, 0.55), 2.2, 0.9); } cottage(k, ...spot(L, 5, 0.2, 3.6), -L * 0.6, 0.9, 0xffd7a8); for (const [v, f, s] of [[L, 0.45, 0.8], [-L, 0.75, 1.1], [L, 0.85, 1.4], [-L, 0.08, 0.8]]) seaRock(k, ...spot(v, 4.6 + s, f), s); for (const f of [0.3, 0.7]) lantern(k, ...spot(L, 2.5, f, 2.2)); };
const reefMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; for (let i = 0; i < 14; i++) coral(k, ...spot(i % 2 ? 1 : -1, k.r(2.8, 7), (i + 0.5) / 14, 2.4), k.r(1, 1.8), k.pick([P.coral, P.coral2, P.coral3, P.yellow])); jelly(k, ...spot(L, 4, 0.25), 2.2, 0.9, P.coral3); jelly(k, ...spot(-L, 4.4, 0.6), 2.6, 1.1, P.teal); shell(k, ...spot(-L, 4.4, 0.35, 3.2), L * 0.4, 1.2); shell(k, ...spot(L, 5, 0.8, 3.4), -L * 0.4, 1.3); };
const piratesMap = (k: Kit, { spot, second }: Seg) => { const L = second ? -1 : 1; if (!second) galleon(k, ...spot(1, 8.5, 0.45), -2.6, 0.72); else { const [x, z] = spot(1, 6.5, 0.5); isle(k, x, z, 3.2); chest(k, x, z, -0.5, 1.2); palm(k, x + 1.8, z - 0.8, 1.1); } tentacle(k, ...spot(-L, 4.6, 0.3, 3.4), L > 0 ? 0.4 : 2.7, 0.95); tentacle(k, ...spot(-L, 6.4, 0.62), L > 0 ? -0.2 : 3.3, 1.1); for (const f of [0.1, 0.8]) palm(k, ...spot(-L, 4.2, f), 1.05); barrel(k, ...spot(L, 2.8, 0.12, 2.3)); crate(k, ...spot(L, 3, 0.86, 2.4)); };

const island = (k: Kit) => {
  k.cyl(4.7, 4.9, 0.3, 20, P.shallow, { y: -0.55 }); k.cyl(4.2, 4.6, 0.5, 20, P.sand, { y: -0.3 }); k.cyl(2.4, 3, 0.3, 12, P.grass, { x: -1, y: 0, z: -1 });
  lighthouse(k, -1.2, -1.2, 0.5); cottage(k, 1.8, -1.8, -0.4, 0.62, P.white); cottage(k, -3, 0.6, 0.6, 0.5, 0xffd7a8); palm(k, 3, 0.2, 0.6); palm(k, -2.6, -2.6, 0.55); palm(k, 0.4, -3.2, 0.6); parasol(k, 1.4, 1.2, P.red, 0.62); parasol(k, -0.9, 2.2, P.blue, 0.58); castle(k, 2.9, 2, 0.34); ballToy(k, 0.3, 2.9, 0.6); boat(k, 4.9, -0.9, 0.3, 0.6, P.yellow); boat(k, -5, 1.8, -0.4, 0.55, P.coral2);
};

export const coast: Land = {
  names: { es: ["La playa", "El puerto", "El faro", "El arrecife", "El barco pirata"], en: ["The beach", "The harbor", "The lighthouse", "The reef", "The pirate ship"] },
  light: [1.55, 1.15, 0.95], // luz dorada de atardecer
  look: { shade: 0xd9a565, moss: [P.palm2, P.palm], hills: [P.sand] },
  road: [0x7a5030, 0xc48c56, 0xffe07a],
  chunks: [beach, harbor, lighthouseBay, reef, pirates], wild, places: [beachMap, harborMap, lighthouseMap, reefMap, piratesMap], island,
};
