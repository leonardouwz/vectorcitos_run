// Taller de los mapas: piezas de papel doblado (árboles, casas, teclas gigantes…) que se unen en una sola malla por trozo de escenario.
// Lo usan los cinco mapas de src/lands/, tanto en los tramos que se recorren al jugar como en el camino de niveles y las islas del mundo.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FINGER_COLORS } from "./keys";

export const CHUNK = 48; // largo de un tramo, en metros
export const FLOOR = -0.12;
export const C = {
  trunk: 0x7a4f2e, leaf: 0x3fae55, leaf2: 0x63c95f, leaf3: 0x2c8f4d, pine: 0x1f7a4a, pine2: 0x2f9a5a, stone: 0xa3acbd, stone2: 0x7f889c, path: 0xd9b27a, path2: 0xc39a62,
  wood: 0xa8703f, wood2: 0x8a5830, cream: 0xfff1d6, red: 0xd9483b, roof: 0xe8743b, roof2: 0x4a78c9, glass: 0xffe08a, water: 0x3aa7e0, foam: 0xbdeeff, hay: 0xf0c04f, white: 0xffffff, dark: 0x2b2438, shade: 0x1c6236, meadow: 0x359650, meadow2: 0x45aa5c, glow: 0x4dffb0, flower: 0xffc928, purple: 0x9a5fe0,
};
const FLOWERS = [0xffffff, 0xffd54a, 0xff7ab8, 0xb48cff, 0xff8f5a];

interface At { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; s?: number; /** se mece con el viento */ sway?: number; /** sube y baja flotando */ bob?: number; /** más claro o más oscuro que su color */ lit?: number; /** brilla con luz propia (neón, lava, farolillos), también de noche */ glow?: number }

interface KitLook { shade?: number; /** musgo, nieve o brasas sobre las teclas gigantes */ moss?: [number, number]; hills?: number[] }

/** Taller: junta piezas de color en una sola geometría. `lite` (calidad baja): menos pasto y flores, y copas más simples. */
export function kit(seed: number, lite: boolean, look: KitLook = {}) {
  const moss = look.moss ?? [C.leaf2, C.leaf];
  const dens = lite ? 0.4 : 1;
  const parts: THREE.BufferGeometry[] = [];
  const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = (a: number, b: number) => a + rand() * (b - a);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const m = new THREE.Matrix4(), base = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  let bobNow = 0, phase = 0; // vaivén que heredan todas las piezas puestas dentro de `at`
  /** Pone una pieza. Las caras quedan planas y con un tono apenas distinto cada una, como papel doblado. */
  const add = (g: THREE.BufferGeometry, color: number, a: At = {}) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (k !== "position") n.deleteAttribute(k);
    const s = a.s ?? 1;
    m.compose(new THREE.Vector3(a.x ?? 0, a.y ?? 0, a.z ?? 0), q.setFromEuler(e.set(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0)), new THREE.Vector3(s * (a.sx ?? 1), s * (a.sy ?? 1), s * (a.sz ?? 1)));
    n.applyMatrix4(m.premultiply(base));
    n.computeVertexNormals();
    const N = n.attributes.position.count, cs = new Float32Array(N * 3), mv = new Float32Array(N * 4), ph = a.bob ? rand() * 6.3 : phase;
    for (let i = 0; i < N * 4; i += 4) { mv[i] = a.sway ?? 0; mv[i + 1] = a.bob ?? bobNow; mv[i + 2] = ph; mv[i + 3] = a.glow ?? 0; }
    col.set(color);
    for (let i = 0; i < N * 3; i += 9) { const t = a.lit ?? r(0.92, 1.08); for (let j = 0; j < 9; j += 3) { cs[i + j] = col.r * t; cs[i + j + 1] = col.g * t; cs[i + j + 2] = col.b * t; } }
    n.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    n.setAttribute("move", new THREE.BufferAttribute(mv, 4));
    parts.push(n);
    if (n !== g) g.dispose();
  };
  /** Todo lo que se añada dentro queda en ese sitio, giro y tamaño (`bob`: flota entero; `y`: altura). */
  const at = (x: number, z: number, ry: number, s: number, f: () => void, bob = 0, y = 0) => { const old = base.clone(), ob = bobNow, op = phase; if (bob) { bobNow = bob; phase = rand() * 6.3; } base.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); f(); base.copy(old); bobNow = ob; phase = op; };

  const box = (w: number, h: number, d: number, c: number, a: At = {}) => add(new THREE.BoxGeometry(w, h, d), c, a);
  const cyl = (r1: number, r2: number, h: number, n: number, c: number, a: At = {}) => add(new THREE.CylinderGeometry(r1, r2, h, n), c, a);
  const ball = (rad: number, det: number, c: number, a: At = {}) => add(new THREE.IcosahedronGeometry(rad, lite ? Math.max(0, det - 1) : det), c, a);
  const flat = (rad: number, c: number, y: number, a: At = {}, n = 9) => add(new THREE.CircleGeometry(rad, n).rotateX(-Math.PI / 2), c, { ...a, y });
  const shade = (rad: number, a: At = {}) => flat(rad, look.shade ?? C.shade, FLOOR + 0.02, a, 10);
  const prism = (w: number, h: number, d: number, c: number, a: At = {}) => add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, a);

  const tuft = (x: number, z: number, s = 1) => { const c = pick([C.leaf, C.leaf2, C.leaf3]); for (const rz of [0, 0.45, -0.4]) add(new THREE.ConeGeometry(0.07, 0.6, 3, 1, true).translate(0, 0.3, 0).rotateZ(rz), c, { x, y: FLOOR, z, ry: r(0, 6), s: s * r(0.8, 1.5), sway: 0.05 }); };
  const flower = (x: number, z: number) => { const h = r(0.3, 0.55); add(new THREE.ConeGeometry(0.03, h, 3, 1, true).translate(0, h / 2, 0), C.leaf, { x, y: FLOOR, z }); add(new THREE.OctahedronGeometry(r(0.17, 0.26)), pick(FLOWERS), { x, y: FLOOR + h, z, sy: 0.6, ry: r(0, 3), sway: 0.05 }); };
  const rock = (x: number, z: number, s = 1) => add(new THREE.DodecahedronGeometry(0.35), pick([C.stone, C.stone2]), { x, y: FLOOR + 0.08 * s, z, s, sy: r(0.5, 0.8), ry: r(0, 6), rx: r(-0.2, 0.2) });
  const tree = (x: number, z: number, s = 1) => at(x, z, r(0, 6), s, () => {
    const c = pick([C.leaf, C.leaf2, C.leaf3]);
    shade(1.5); cyl(0.16, 0.26, 1.7, 6, C.trunk, { y: 0.7 }); cyl(0.07, 0.1, 0.8, 4, C.trunk, { x: 0.3, y: 1.3, rz: -0.8 });
    ball(1.15, 1, c, { y: 2.4, sy: 0.9, sway: 0.05 }); ball(0.75, 1, c, { x: 0.8, y: 1.95, z: 0.2, sway: 0.05 }); ball(0.7, 1, c, { x: -0.65, y: 2.9, z: -0.2, sway: 0.07 });
  });
  const apple = (x: number, z: number, s = 1) => { tree(x, z, s); for (let i = 0; i < 6; i++) { const a = r(0, 6.3); add(new THREE.OctahedronGeometry(0.13 * s), C.red, { x: x + Math.cos(a) * 1.05 * s, y: r(1.9, 2.9) * s, z: z + Math.sin(a) * 1.05 * s, sway: 0.05 }); } };
  const pine = (x: number, z: number, s = 1) => at(x, z, r(0, 6), s, () => { shade(1.2); cyl(0.14, 0.2, 0.9, 5, C.trunk, { y: 0.3 }); [[1.15, 1.5, 1.3], [0.9, 1.35, 2.15], [0.6, 1.2, 2.95]].forEach(([w, h, y], i) => add(new THREE.ConeGeometry(w, h, 7), i % 2 ? C.pine2 : C.pine, { y, ry: i, sway: 0.03 * (i + 1) })); });
  const bush = (x: number, z: number, s = 1, berries = false) => at(x, z, r(0, 6), s, () => { const c = pick([C.leaf, C.leaf3]); shade(0.9); ball(0.55, 1, c, { y: 0.2 }); ball(0.42, 1, c, { x: 0.5, y: 0.12 }); ball(0.38, 0, c, { x: -0.42, y: 0.1, z: 0.15 }); if (berries) for (let i = 0; i < 5; i++) add(new THREE.OctahedronGeometry(0.08), pick(FLOWERS), { x: r(-0.5, 0.7), y: r(0.45, 0.65), z: r(-0.2, 0.4) }); });
  const mushroom = (x: number, z: number, s = 1) => at(x, z, r(0, 6), s, () => { cyl(0.1, 0.14, 0.45, 6, C.cream, { y: 0.08 }); add(new THREE.SphereGeometry(0.36, 8, 3, 0, 6.3, 0, 1.6), C.red, { y: 0.26 }); for (const a of [0.3, 2, 3.6, 5]) add(new THREE.OctahedronGeometry(0.06), C.white, { x: Math.cos(a) * 0.24, y: 0.5, z: Math.sin(a) * 0.24 }); });
  const fence = (x: number, z0: number, z1: number) => { const n = Math.round((z0 - z1) / 2); for (let i = 0; i <= n; i++) { const z = z0 - i * 2; box(0.14, 0.95, 0.14, C.cream, { x, y: 0.35, z, rz: r(-0.05, 0.05) }); if (i < n) for (const y of [0.3, 0.62]) box(0.06, 0.12, 2, C.white, { x, y, z: z - 1, rx: r(-0.02, 0.02) }); } };
  const window_ = (x: number, y: number, z: number, ry = 0) => at(x, z, ry, 1, () => { box(0.8, 0.8, 0.08, C.white, { y }); box(0.62, 0.62, 0.1, C.glass, { y, lit: 1.3 }); box(0.06, 0.62, 0.13, C.white, { y }); box(0.62, 0.06, 0.13, C.white, { y }); });
  /** Casita: la puerta mira a +z. */
  const house = (x: number, z: number, ry: number, s: number, wall: number, roof: number) => at(x, z, ry, s, () => {
    shade(3.2); box(3.2, 2.2, 3, wall, { y: 0.98 }); box(3.35, 0.3, 3.15, C.stone, { y: 0.02 });
    prism(3.2, 1.5, 3, wall, { y: 2.08 });
    for (const k of [-1, 1]) box(2.5, 0.16, 3.6, roof, { x: k * 0.93, y: 2.83, rz: -k * 0.753 });
    box(0.45, 1.3, 0.45, C.stone2, { x: 0.95, y: 3.25, z: -0.6 }); box(0.6, 0.14, 0.6, C.stone, { x: 0.95, y: 3.9, z: -0.6 });
    box(0.85, 1.45, 0.1, C.wood2, { x: -0.7, y: 0.62, z: 1.5 }); ball(0.06, 0, C.hay, { x: -0.42, y: 0.6, z: 1.58 }); box(1.1, 0.12, 0.5, C.stone, { x: -0.7, y: -0.05, z: 1.8 });
    window_(0.75, 1.15, 1.5); window_(1.6, 1.15, 0, Math.PI / 2); window_(-1.6, 1.15, 0, Math.PI / 2);
    box(0.9, 0.18, 0.24, C.wood, { x: 0.75, y: 0.66, z: 1.62 }); for (let i = 0; i < 4; i++) add(new THREE.OctahedronGeometry(0.11), pick(FLOWERS), { x: 0.45 + i * 0.2, y: 0.82, z: 1.64 });
    add(new THREE.CircleGeometry(0.28, 8), C.glass, { y: 2.65, z: 1.52, lit: 1.3 });
  });
  const lamp = (x: number, z: number) => { cyl(0.05, 0.09, 2.3, 6, C.dark, { x, y: 1, z }); box(0.3, 0.36, 0.3, C.glass, { x, y: 2.3, z, lit: 1.7 }); add(new THREE.ConeGeometry(0.3, 0.24, 4), C.dark, { x, y: 2.6, z, ry: Math.PI / 4 }); };
  const sheep = (x: number, z: number, ry: number, s = 1) => at(x, z, ry, s, () => { ball(0.5, 1, C.white, { y: 0.48, sz: 1.25 }); ball(0.22, 1, C.dark, { y: 0.68, z: 0.68 }); ball(0.16, 0, C.white, { y: 0.88, z: 0.62 }); for (const [a, b] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]]) box(0.1, 0.35, 0.1, C.dark, { x: a, y: 0.03, z: b }); }, 0.09, 0.09);
  const log = (x: number, z: number, ry: number) => at(x, z, ry, 1, () => { shade(1); cyl(0.28, 0.3, 1.9, 8, C.trunk, { y: 0.12, rz: Math.PI / 2 }); for (const k of [-1, 1]) add(new THREE.CircleGeometry(0.22, 8), C.hay, { x: k * 0.96, y: 0.12, ry: (k * Math.PI) / 2 }); ball(0.22, 0, C.leaf2, { x: 0.3, y: 0.36, sy: 0.5 }); });
  /** Tecla gigante de piedra, medio enterrada. Las letras son simétricas: el tramo a veces entra reflejado. */
  const GLYPH: Record<string, [number, number, number, number][]> = { // x, y, largo, giro
    A: [[-0.2, 0, 0.95, -0.4], [0.2, 0, 0.95, 0.4], [0, -0.12, 0.42, Math.PI / 2]], V: [[-0.2, 0, 0.95, 0.4], [0.2, 0, 0.95, -0.4]],
    H: [[-0.28, 0, 0.9, 0], [0.28, 0, 0.9, 0], [0, 0, 0.56, Math.PI / 2]], T: [[0, 0, 0.9, 0], [0, 0.42, 0.75, Math.PI / 2]],
    M: [[-0.34, 0, 0.9, 0], [0.34, 0, 0.9, 0], [-0.17, 0.12, 0.62, 0.5], [0.17, 0.12, 0.62, -0.5]],
  };
  const key = (x: number, z: number, ry: number, tilt: number, s: number, ch: string, stone = C.stone, ink = C.dark, lit?: number, bob = 0, y = 0) => at(x, z, ry, s, () => {
    if (!bob) shade(1.3); add(new RoundedBoxGeometry(1.9, 1.9, 0.9, 1, 0.16), stone, { y: 0.72, rx: tilt }); add(new RoundedBoxGeometry(1.5, 1.5, 0.3, 1, 0.12), C.cream, { y: 0.72 + Math.sin(-tilt) * 0.42, z: Math.cos(tilt) * 0.42, rx: tilt });
    for (const [gx, gy, l, rz] of GLYPH[ch]) add(new THREE.BoxGeometry(0.15, l, 0.1).rotateZ(rz).translate(gx, gy, 0.6), ink, { y: 0.72, rx: tilt, lit });
    ball(0.35, 0, moss[0], { x: 0.75, y: 1.62, sy: 0.45 }); ball(0.3, 0, moss[1], { x: -0.85, y: 0.2, z: 0.35 });
  }, bob, y);
  /** Banderines de colores de lado a lado del camino. */
  const bunting = (z: number, half: number, h: number) => { for (const s of [-1, 1]) { cyl(0.08, 0.12, h + 0.3, 6, C.wood, { x: s * half, y: h / 2, z }); ball(0.17, 0, C.hay, { x: s * half, y: h + 0.2, z }); } const n = 13, y = (t: number) => h - Math.sin(t * Math.PI) * 0.9; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = (t - 0.5) * 2 * half, a = Math.atan2(y((i + 1) / n) - y(i / n), (2 * half) / n); box((2 * half) / n + 0.05, 0.05, 0.05, C.white, { x, y: y(t), z, rz: a }); add(new THREE.ConeGeometry(0.28, 0.62, 3, 1), Number("0x" + FINGER_COLORS[i % 8].slice(1)), { x, y: y(t) - 0.34, z, rx: Math.PI, sz: 0.15, sway: 0.03 }); } };
  /** Arcoíris: cinco franjas planas que miran al camino. */
  const rainbow = (x: number, z: number, rad: number) => [0xff6b6b, 0xffb14a, 0xffe45c, 0x6fe08a, 0x6fb4ff].forEach((c, i) => add(new THREE.RingGeometry(rad - (i + 1) * rad * 0.055, rad - i * rad * 0.055, lite ? 18 : 30, 1, 0, Math.PI), c, { x, y: FLOOR, z, lit: 1.15 }));
  const sunflower = (x: number, z: number, s = 1) => at(x, z, r(-0.4, 0.4), s, () => { add(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 4, 1, true), C.leaf3, { y: 0.7 }); cyl(0.42, 0.42, 0.08, 9, C.flower, { y: 1.6, z: 0.05, rx: 1.35, sway: 0.03 }); cyl(0.2, 0.2, 0.14, 7, C.trunk, { y: 1.6, z: 0.09, rx: 1.35, sway: 0.03 }); add(new THREE.OctahedronGeometry(0.22), C.leaf2, { x: 0.22, y: 0.6, sy: 0.3, sz: 0.5 }); });
  const balloon = (x: number, z: number, y: number, s: number, c1: number, c2: number) => at(x, z, 0.3, s, () => { [c1, c2].forEach((c, i) => { for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(2.4, 2, 7, ((k * 2 + i) * Math.PI) / 4, Math.PI / 4), c, { y: 4.1, sy: 1.15 }); }); box(0.9, 0.7, 0.9, C.wood, {}); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) cyl(0.03, 0.03, 1.8, 3, C.dark, { x: a * 0.55, y: 1.2, z: b * 0.55 }); }, 0.5, y);
  /** Aves: dos alas en V que planean. */
  const birds = (x: number, z: number, y: number, n: number) => { for (let i = 0; i < n; i++) at(x + r(-3, 3), z + r(-3, 3), r(-0.5, 0.5), r(0.7, 1.1), () => { for (const s of [-1, 1]) box(0.75, 0.05, 0.24, C.white, { x: s * 0.33, y: 0.12, rz: s * 0.4 }); ball(0.13, 0, C.white, { sz: 2 }); }, 0.35, y + r(-0.8, 0.8)); };
  const bigMushroom = (x: number, z: number, s: number, c = C.red) => at(x, z, r(0, 6), s, () => { shade(1.4); cyl(0.35, 0.55, 2.4, 8, C.cream, { y: 1.1 }); add(new THREE.SphereGeometry(1.6, lite ? 9 : 14, 5, 0, 6.3, 0, 1.55), c, { y: 2.1, sy: 0.85 }); cyl(1.5, 0.5, 0.25, lite ? 9 : 14, C.cream, { y: 2.05 }); for (let i = 0; i < 7; i++) { const a = i * 0.9, e2 = i % 2 ? 0.95 : 0.5; add(new THREE.OctahedronGeometry(0.2), C.glass, { x: Math.cos(a) * 1.55 * Math.sin(e2), y: 2.1 + 1.36 * Math.cos(e2), z: Math.sin(a) * 1.55 * Math.sin(e2), sy: 0.6, lit: 1.6 }); } });
  /** Estatua de Vectorcito en piedra, con la bolita de la antena encendida. */
  const statue = (x: number, z: number, ry: number, s: number) => at(x, z, ry, s, () => { shade(2); box(2.8, 0.5, 2.4, C.stone2, { y: 0.12 }); box(2.3, 0.35, 2, C.stone, { y: 0.5 }); for (const k of [-1, 1]) { box(0.45, 0.4, 0.5, C.stone2, { x: k * 0.45, y: 0.85 }); box(0.28, 0.8, 0.4, C.stone2, { x: k * 1.05, y: 1.75, rz: k * 0.12 }); add(new THREE.OctahedronGeometry(0.15), C.dark, { x: k * 0.36, y: 2.05, z: 0.73, sy: 1.5 }); } add(new RoundedBoxGeometry(1.8, 1.7, 1.45, 1, 0.3), C.stone, { y: 1.85 }); cyl(0.07, 0.09, 0.5, 6, C.stone2, { y: 2.9 }); ball(0.27, 1, C.glow, { y: 3.3, lit: 1.8 }); ball(0.4, 0, C.leaf2, { x: 0.7, y: 2.7, sy: 0.4 }); });
  const hill = (x: number, z: number, w: number, h: number) => ball(1, lite ? 2 : 1, pick(look.hills ?? [C.meadow, C.meadow2]), { x, y: FLOOR - h * 0.15, z, sx: w, sy: h, sz: w * 0.8 });

  /** Cinta a lo largo del tramo, con bordes irregulares. En las dos puntas mide `end`, para que los tramos empalmen en cualquier orden. */
  const strip = (y: number, color: number, end: number, w: (z: number) => number, a: At = {}) => {
    const W = (z: number) => (z === 0 || z === -CHUNK ? end : w(z)), pos: number[] = [], Y = FLOOR + y;
    let p = [end, end];
    for (let z = 0; z > -CHUNK; z -= 2) { const n = [W(z - 2), W(z - 2)]; pos.push(-p[0], Y, z, p[1], Y, z, n[1], Y, z - 2, -p[0], Y, z, n[1], Y, z - 2, -n[0], Y, z - 2); p = n; }
    add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), color, a);
  };
  /** Rectángulo que mira a +z (ventanas, pantallas, carteles): solo dos triángulos. */
  const pane = (w: number, h: number, c: number, a: At = {}) => add(new THREE.PlaneGeometry(w, h), c, a);
  /** Barra recta entre dos puntos (cables, costillas, ramas). */
  const bar = (p: [number, number, number], t: [number, number, number], w: number, c: number, a: At = {}, w2 = w) => {
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...t), d = B.clone().sub(A), len = d.length();
    add(new THREE.CylinderGeometry(w2, w, len, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), c, a);
  };
  /** Letra hecha de barras, para carteles. */
  const glyph = (ch: string, s: number, c: number, a: At = {}) => { for (const [gx, gy, l, rz] of GLYPH[ch]) add(new THREE.BoxGeometry(0.16 * s, l * s, 0.1 * s).rotateZ(rz).translate(gx * s, gy * s, 0), c, a); };
  /** Base común: camino de tierra con bordes irregulares, manchas de pasto, matas, flores, piedras y colinas al fondo. */
  const ground = (o: { grass: number; flowers: number; gap?: [number, number] }) => {
    const inGap = (z: number) => !!o.gap && z < o.gap[0] && z > o.gap[1];
    strip(0.035, C.path, 1.75, () => r(1.55, 1.95));
    for (let i = 0; i < 16; i++) { const z = r(-47, -1); if (!inGap(z)) flat(r(0.12, 0.4), C.path2, FLOOR + 0.05, { x: r(-1.4, 1.4), z, sz: 1.5 }, 6); }
    for (let i = 0; i < 26; i++) { const z = r(-47, -1), k = rand() < 0.5 ? -1 : 1; if (!inGap(z)) add(new THREE.OctahedronGeometry(r(0.1, 0.2)), pick([C.stone, C.stone2]), { x: k * r(1.8, 2.2), y: FLOOR + 0.05, z, sy: 0.7, ry: r(0, 6) }); }
    for (let i = 0; i < 16; i++) flat(r(1.5, 4), pick([C.meadow, C.meadow2]), FLOOR + 0.01, { x: (i % 2 ? -1 : 1) * r(4, 22), z: r(-44, -4), ry: r(0, 3), sz: r(0.6, 1) });
    const spot = () => { let z = 0; do z = r(-47.5, -0.5); while (inGap(z)); return [(rand() < 0.5 ? -1 : 1) * (2.3 + rand() ** 1.7 * 14), z] as const; };
    for (let i = 0; i < o.grass * dens; i++) tuft(...spot());
    for (let i = 0; i < o.flowers * dens; i++) flower(...spot());
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) hill(k * r(32, 40), -12 - i * 24 + r(-4, 4), r(11, 15), r(4, 7.5));
  };
  const done = () => { const g = mergeGeometries(parts)!; parts.forEach((p) => p.dispose()); parts.length = 0; g.computeBoundingSphere(); return g; };
  return { r, pick, add, at, box, cyl, ball, flat, shade, prism, tuft, flower, rock, tree, apple, pine, bush, mushroom, fence, house, lamp, sheep, log, key, bunting, rainbow, sunflower, balloon, birds, bigMushroom, statue, hill, ground, strip, pane, bar, glyph, done, rand, lite };
}

export type Kit = ReturnType<typeof kit>;
/** Pieza que gira aparte (aspas, engranajes). */
export interface Spin { geo: THREE.BufferGeometry; x: number; y: number; z: number; ry?: number; speed?: number }

/** Sitio a un lado del camino de niveles (`f`: de 0 a 1 dentro del trozo), apartado lo justo para no pisarlo. */
export type Spot = (side: number, off: number, f: number, clear?: number) => readonly [number, number];
export interface Seg { spot: Spot; /** cada lugar ocupa dos trozos: ¿es el segundo? */ second: boolean; place: number; path: THREE.Vector3[]; z0: number; len: number }
/** Un mapa: sus cinco lugares vistos al jugar (`chunks`) y desde el camino de niveles (`places`), y su isla en el mapa del mundo. */
export interface Land {
  names: { es: string[]; en: string[] };
  /** Luz propia del mapa: multiplica los colores de todas sus piezas. */
  light: [number, number, number];
  look?: KitLook;
  /** Camino de niveles: borde, relleno y línea de lo ya recorrido. */
  road: [number, number, number];
  chunks: ((k: Kit) => Spin | void)[];
  /** Lo que hay por todo el camino de niveles, en cualquier lugar. */
  wild: (k: Kit, s: Seg) => void;
  places: ((k: Kit, s: Seg) => void)[];
  island: (k: Kit) => void;
}

export const wind = { value: 0 };
const inject = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) => {
  s.uniforms.wind = wind;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 move; uniform float wind; varying float vGlow;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = move.w;\ntransformed.x += sin(wind * 1.7 + position.z * 0.6 + position.x * 0.3 + move.z) * move.x * clamp(position.y + 0.12, 0.0, 2.0);\ntransformed.y += sin(wind * 1.9 + move.z) * move.y;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow;");
};
/** Material de todo lo hecho con `kit`: colores por vértice, viento, flotación y luz propia en la tarjeta gráfica. */
export const propMat = ([r, g, b]: Land["light"]) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.color.setRGB(r, g, b); m.onBeforeCompile = inject; return m; };
export const setWind = (t: number) => { wind.value = t; };
