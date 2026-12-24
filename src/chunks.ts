// Tramos del mapa: trozos de escenario de 48 m armados a mano, cada uno unido en una sola malla (una llamada de dibujo).
// Solo hay cuatro a la vez delante de la cámara: al quedar atrás uno, entra al fondo (dentro de la niebla) el que estaba en espera.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FINGER_COLORS } from "./keys";

export const CHUNK = 48, ACTIVE = 4, BEHIND = 10; // largo del tramo, tramos a la vista y metros que se dejan pasar detrás de Vectorcito
export const FLOOR = -0.12;
export const C = {
  trunk: 0x7a4f2e, leaf: 0x3fae55, leaf2: 0x63c95f, leaf3: 0x2c8f4d, pine: 0x1f7a4a, pine2: 0x2f9a5a, stone: 0xa3acbd, stone2: 0x7f889c, path: 0xd9b27a, path2: 0xc39a62,
  wood: 0xa8703f, wood2: 0x8a5830, cream: 0xfff1d6, red: 0xd9483b, roof: 0xe8743b, roof2: 0x4a78c9, glass: 0xffe08a, water: 0x3aa7e0, foam: 0xbdeeff, hay: 0xf0c04f, white: 0xffffff, dark: 0x2b2438, shade: 0x1c6236, meadow: 0x359650, meadow2: 0x45aa5c, glow: 0x4dffb0, flower: 0xffc928, purple: 0x9a5fe0,
};
const FLOWERS = [0xffffff, 0xffd54a, 0xff7ab8, 0xb48cff, 0xff8f5a];

interface At { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; s?: number; /** se mece con el viento */ sway?: number; /** sube y baja flotando */ bob?: number; /** se ve encendido */ lit?: number }

/** Taller: junta piezas de color en una sola geometría. `lite` (calidad baja): menos pasto y flores, y copas más simples. */
export function kit(seed: number, lite: boolean) {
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
    const N = n.attributes.position.count, cs = new Float32Array(N * 3), mv = new Float32Array(N * 3), ph = a.bob ? rand() * 6.3 : phase;
    for (let i = 0; i < N * 3; i += 3) { mv[i] = a.sway ?? 0; mv[i + 1] = a.bob ?? bobNow; mv[i + 2] = ph; }
    col.set(color);
    for (let i = 0; i < N * 3; i += 9) { const t = a.lit ?? r(0.92, 1.08); for (let j = 0; j < 9; j += 3) { cs[i + j] = col.r * t; cs[i + j + 1] = col.g * t; cs[i + j + 2] = col.b * t; } }
    n.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    n.setAttribute("move", new THREE.BufferAttribute(mv, 3));
    parts.push(n);
    if (n !== g) g.dispose();
  };
  /** Todo lo que se añada dentro queda en ese sitio, giro y tamaño (`bob`: flota entero; `y`: altura). */
  const at = (x: number, z: number, ry: number, s: number, f: () => void, bob = 0, y = 0) => { const old = base.clone(), ob = bobNow, op = phase; if (bob) { bobNow = bob; phase = rand() * 6.3; } base.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); f(); base.copy(old); bobNow = ob; phase = op; };

  const box = (w: number, h: number, d: number, c: number, a: At = {}) => add(new THREE.BoxGeometry(w, h, d), c, a);
  const cyl = (r1: number, r2: number, h: number, n: number, c: number, a: At = {}) => add(new THREE.CylinderGeometry(r1, r2, h, n), c, a);
  const ball = (rad: number, det: number, c: number, a: At = {}) => add(new THREE.IcosahedronGeometry(rad, lite ? Math.max(0, det - 1) : det), c, a);
  const flat = (rad: number, c: number, y: number, a: At = {}, n = 9) => add(new THREE.CircleGeometry(rad, n).rotateX(-Math.PI / 2), c, { ...a, y });
  const shade = (rad: number, a: At = {}) => flat(rad, C.shade, FLOOR + 0.02, a, 10);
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
    ball(0.35, 0, C.leaf2, { x: 0.75, y: 1.62, sy: 0.45 }); ball(0.3, 0, C.leaf, { x: -0.85, y: 0.2, z: 0.35 });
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
  const hill = (x: number, z: number, w: number, h: number) => ball(1, lite ? 2 : 1, pick([C.meadow, C.meadow2]), { x, y: FLOOR - h * 0.15, z, sx: w, sy: h, sz: w * 0.8 });

  /** Base común: camino de tierra con bordes irregulares, manchas de pasto, matas, flores, piedras y colinas al fondo. */
  const ground = (o: { grass: number; flowers: number; gap?: [number, number] }) => {
    const inGap = (z: number) => !!o.gap && z < o.gap[0] && z > o.gap[1];
    const W = (z: number) => (z === 0 || z === -CHUNK ? 1.75 : r(1.55, 1.95)), pos: number[] = [];
    let a = [1.75, 1.75];
    for (let z = 0; z > -CHUNK; z -= 2) { const b = [W(z - 2), W(z - 2)], y = FLOOR + 0.035; pos.push(-a[0], y, z, a[1], y, z, b[1], y, z - 2, -a[0], y, z, b[1], y, z - 2, -b[0], y, z - 2); a = b; }
    add(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), C.path);
    for (let i = 0; i < 16; i++) { const z = r(-47, -1); if (!inGap(z)) flat(r(0.12, 0.4), C.path2, FLOOR + 0.05, { x: r(-1.4, 1.4), z, sz: 1.5 }, 6); }
    for (let i = 0; i < 26; i++) { const z = r(-47, -1), k = rand() < 0.5 ? -1 : 1; if (!inGap(z)) add(new THREE.OctahedronGeometry(r(0.1, 0.2)), pick([C.stone, C.stone2]), { x: k * r(1.8, 2.2), y: FLOOR + 0.05, z, sy: 0.7, ry: r(0, 6) }); }
    for (let i = 0; i < 16; i++) flat(r(1.5, 4), pick([C.meadow, C.meadow2]), FLOOR + 0.01, { x: (i % 2 ? -1 : 1) * r(4, 22), z: r(-44, -4), ry: r(0, 3), sz: r(0.6, 1) });
    const spot = () => { let z = 0; do z = r(-47.5, -0.5); while (inGap(z)); return [(rand() < 0.5 ? -1 : 1) * (2.3 + rand() ** 1.7 * 14), z] as const; };
    for (let i = 0; i < o.grass * dens; i++) tuft(...spot());
    for (let i = 0; i < o.flowers * dens; i++) flower(...spot());
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) hill(k * r(32, 40), -12 - i * 24 + r(-4, 4), r(11, 15), r(4, 7.5));
  };
  const done = () => { const g = mergeGeometries(parts)!; parts.forEach((p) => p.dispose()); parts.length = 0; g.computeBoundingSphere(); return g; };
  return { r, pick, add, at, box, cyl, ball, flat, shade, prism, tuft, flower, rock, tree, apple, pine, bush, mushroom, fence, house, lamp, sheep, log, key, bunting, rainbow, sunflower, balloon, birds, bigMushroom, statue, hill, ground, done, rand, lite };
}

export type Kit = ReturnType<typeof kit>;
interface Spin { geo: THREE.BufferGeometry; x: number; y: number; z: number }

// ---- Los cinco tramos de «Muy fácil»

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

/** Lugares en el orden del mapa: los niveles 1-6 están en el pueblo, 7-12 en el río, y así. */
export const PLACES = 5, PER_PLACE = 6;
export const placeOf = (index: number) => Math.floor(index / PER_PLACE) % PLACES;
const BUILD: ((k: Kit) => Spin | void)[] = [village, river, farm, ruins, forest];

/** Dónde queda cada tramo tras avanzar `run`. `order[i]` = tramo que ocupa el puesto i (los que pasan de ACTIVE esperan). Devuelve los que acaban de entrar. */
export function advance(s: { z: number; order: number[] }, run: number): number[] {
  const entered: number[] = [];
  s.z += run;
  while (s.z - CHUNK > BEHIND) { s.z -= CHUNK; s.order.push(s.order.shift()!); entered.push(s.order[ACTIVE - 1]); }
  return entered;
}

const wind = { value: 0 };
/** Material de todo lo hecho con `kit`: colores por vértice, viento y flotación en la tarjeta gráfica. */
export const propMat = new THREE.MeshLambertMaterial({ vertexColors: true });
propMat.color.setRGB(1.4, 1.25, 1.05); // luz de mañana: compensa el tono azulado de las luces del juego
propMat.onBeforeCompile = (s) => {
  s.uniforms.wind = wind;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 move; uniform float wind;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.x += sin(wind * 1.7 + position.z * 0.6 + position.x * 0.3 + move.z) * move.x * clamp(position.y + 0.12, 0.0, 2.0);\ntransformed.y += sin(wind * 1.9 + move.z) * move.y;");
};
export const setWind = (t: number) => { wind.value = t; };

export function createChunks(parent: THREE.Object3D, lite: boolean) {
  const group = new THREE.Group();
  group.visible = false;
  parent.add(group);
  const built: (THREE.Group | undefined)[] = [], spins: THREE.Mesh[] = [];
  const state = { z: 0, order: [] as number[] };
  const reset = (first = 0) => { state.z = BEHIND + 2; state.order = BUILD.map((_, i) => (i + first) % BUILD.length); built.forEach((g) => g?.scale.setX(1)); };
  reset();
  const build = (i: number) => {
    const k = kit(101 + i * 37, lite), g = new THREE.Group(), spin = BUILD[i](k);
    g.add(new THREE.Mesh(k.done(), propMat));
    if (spin) { const m = new THREE.Mesh(spin.geo, propMat); m.position.set(spin.x, spin.y, spin.z); g.add(m); spins.push(m); }
    built[i] = g; group.add(g);
  };
  return {
    group,
    /** Al empezar un nivel: `first` es el lugar donde está ese nivel en el mapa. */
    reset,
    update(run: number) {
      // Se arma como mucho un tramo por cuadro, el más cercano primero: así no hay tirón al empezar
      const next = state.order.find((i) => !built[i]);
      if (next !== undefined) build(next);
      for (const i of advance(state, run)) built[i]?.scale.setX(Math.random() < 0.5 ? -1 : 1); // a veces entra reflejado: menos repetición sin gastar más
      state.order.forEach((i, p) => { const g = built[i]; if (g) { g.visible = p < ACTIVE; g.position.z = state.z - p * CHUNK; } });
      for (const m of spins) m.rotation.z = wind.value * 0.7;
    },
  };
}
