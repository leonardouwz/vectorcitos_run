// Partículas: estelas del jugador (una distinta por cada una) y chispas al acertar o fallar.
import * as THREE from "three";

export type Shape = "dot" | "heart" | "star" | "flame" | "flake" | "note" | "bolt" | "bubble" | "petal" | "leaf" | "gem" | "pixel" | "candy" | "coin" | "paper" | "sparkle";
interface Style {
  shape: Shape;
  rate: number;                       // partículas por segundo
  life: [number, number];
  size: [number, number];             // píxeles
  spawn: (p: THREE.Vector3, v: THREE.Vector3, t: number) => void; // posición (relativa al jugador) y velocidad iniciales
  grav: number;                       // + cae, - sube
  spin: number;                       // giro (rad/s)
  color: (k: number, seed: number, t: number, out: THREE.Color) => void; // k: 0 recién nacida → 1 a punto de desaparecer
  alpha?: (k: number, seed: number, t: number) => number;
  scale?: (k: number) => number;      // multiplicador del tamaño durante la vida
  sway?: number;                      // vaivén lateral
}

const r = (a: number, b: number) => a + Math.random() * (b - a);
const hsl = (h: number, s: number, l: number, o: THREE.Color) => o.setHSL(((h % 1) + 1) % 1, s, l);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Entra rápido, se mantiene y sale suave. */
const bell = (k: number) => Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.2);

export const STYLES: Record<string, Style> = {
  // Orbes de neón que dejan un rastro luminoso a los pies
  "trail-neon": {
    shape: "dot", rate: 90, life: [0.7, 1.1], size: [34, 64],
    spawn: (p, v) => { p.set(r(-0.4, 0.4), r(0.15, 0.6), r(0.3, 0.7)); v.set(r(-0.4, 0.4), r(0.3, 1.2), r(0.17, 0.52)); },
    grav: 0, spin: 0, color: (k, s, t, o) => hsl(mix(0.4, 0.5, s), 1, mix(0.62, 0.5, k), o), alpha: (k) => bell(k) * 0.95, scale: (k) => mix(1.1, 0.3, k),
  },
  // Estrellitas doradas que parpadean y flotan alrededor
  "trail-gold": {
    shape: "star", rate: 50, life: [0.9, 1.5], size: [30, 58],
    spawn: (p, v) => { const s = Math.random() < 0.5 ? -1 : 1; p.set(s * r(0.4, 1.1), r(0.2, 1.8), r(0.2, 0.9)); v.set(s * r(0.1, 0.5), r(0.3, 1.0), r(0.17, 0.49)); },
    grav: -0.3, spin: 3, color: (k, s, t, o) => hsl(mix(0.11, 0.15, s), 1, mix(0.62, 0.72, s), o),
    alpha: (k, s, t) => bell(k) * (0.65 + 0.35 * Math.sin(t * 22 + s * 40)), scale: (k) => mix(0.7, 1.2, Math.min(1, k * 3)) * mix(1, 0.4, k),
  },
  // Corazones que suben ondeando
  "trail-hearts": {
    shape: "heart", rate: 26, life: [1.3, 1.9], size: [46, 84],
    spawn: (p, v) => { const s = Math.random() < 0.5 ? -1 : 1; p.set(s * r(0.5, 1.0), r(0.1, 0.7), r(0.2, 0.8)); v.set(0, r(1.4, 2.4), r(0.14, 0.42)); },
    grav: 0, spin: 0, sway: 0.9,
    color: (k, s, t, o) => hsl(mix(0.93, 1.0, s), mix(0.9, 0.7, k), mix(0.62, 0.78, s), o), alpha: (k) => bell(k), scale: (k) => mix(0.3, 1.1, Math.min(1, k * 3.5)),
  },
  // Lluvia de estrellas de colores que cae desde arriba
  "trail-stars": {
    shape: "star", rate: 70, life: [1.0, 1.6], size: [32, 62],
    spawn: (p, v) => { p.set(r(-1.6, 1.6), r(2.4, 3.6), r(-0.5, 0.9)); v.set(r(-0.3, 0.3), r(-1.2, -0.2), r(0.10, 0.35)); },
    grav: 2.2, spin: 6, color: (k, s, t, o) => hsl(s + t * 0.4, 0.95, 0.6, o), alpha: (k) => bell(k), scale: (k) => mix(1.2, 0.5, k),
  },
  // Llamas que suben desde el suelo: amarillo → naranja → rojo
  "trail-fire": {
    shape: "flame", rate: 110, life: [0.6, 1.0], size: [56, 100],
    spawn: (p, v) => { p.set(r(-0.55, 0.55), r(0.0, 0.3), r(0.2, 0.8)); v.set(r(-0.3, 0.3), r(1.6, 3.2), r(0.14, 0.49)); },
    grav: -1.5, spin: 0, sway: 0.25,
    color: (k, s, t, o) => hsl(mix(0.14, 0.0, Math.min(1, k * 1.2)), 1, mix(0.62, 0.45, k), o), alpha: (k) => Math.min(1, k * 8) * (1 - k * k) * 0.95, scale: (k) => mix(1, 0.2, k),
  },
  // Cinta arcoíris ondulante
  "trail-rainbow": {
    shape: "dot", rate: 150, life: [1.0, 1.3], size: [40, 62],
    spawn: (p, v, t) => { p.set(Math.sin(t * 7) * 0.55, 0.35 + Math.cos(t * 7) * 0.12, 0.35); v.set(0, 0, 0.3); },
    grav: 0, spin: 0, color: (k, s, t, o) => hsl(t * 0.7 - k * 0.5, 1, 0.58, o), alpha: (k) => bell(k) * 0.95, scale: (k) => mix(1, 0.5, k),
  },
  // Copos de cristal que bajan lentos y brillan
  "trail-ice": {
    shape: "flake", rate: 48, life: [1.2, 1.9], size: [40, 76],
    spawn: (p, v) => { p.set(r(-1.3, 1.3), r(0.6, 2.6), r(0.1, 0.9)); v.set(r(-0.3, 0.3), r(-0.2, 0.3), r(0.10, 0.35)); },
    grav: 0.35, spin: 1.5, sway: 0.5,
    color: (k, s, t, o) => hsl(mix(0.52, 0.58, s), mix(0.7, 0.3, s), mix(0.72, 0.9, s), o), alpha: (k, s, t) => bell(k) * (0.75 + 0.25 * Math.sin(t * 14 + s * 30)), scale: (k) => mix(0.6, 1, Math.min(1, k * 4)),
  },
  // Nevada (premio del trofeo de Navidad): copos redondos y suaves, blancos y muchos, que caen despacio meciéndose alrededor del jugador.
  // Antes no tenía estilo (no soltaba ninguna partícula). Se distingue de «Cristales de hielo» por la forma (bolitas, no cristales), el color (blanco, no celeste),
  // la cantidad (más del doble) y el movimiento (caída lenta con vaivén grande, sin giro).
  "trail-snow": {
    shape: "dot", rate: 60, life: [1.9, 3.0], size: [14, 40],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.5, 2.3), r(1.0, 3.6), r(-0.9, 0.3)); v.set(r(-0.12, 0.12), r(-0.55, -0.1), r(0.04, 0.2)); },
    grav: 0.1, spin: 0, sway: 1.3,
    color: (k, s, t, o) => hsl(0.6, mix(0.25, 0.05, s), mix(0.93, 1, s), o),
    alpha: (k, s) => Math.min(1, k * 7) * Math.min(1, (1 - k) * 3) * mix(0.55, 0.9, s), scale: (k) => mix(0.7, 1.15, Math.min(1, k * 3)),
  },
  // Vapor de cocoa (regalo de Navidad): nubecitas cremas, suaves y translúcidas que suben despacio y se esparcen.
  "trail-cocoa": {
    shape: "dot", rate: 34, life: [1.3, 2.1], size: [30, 70],
    spawn: (p, v) => { p.set(r(-0.9, 0.9), r(0.2, 1.7), r(0.0, 0.8)); v.set(r(-0.15, 0.15), r(0.5, 1.0), r(0.1, 0.4)); },
    grav: -0.05, spin: 0, sway: 0.7,
    color: (k, s, t, o) => hsl(mix(0.07, 0.1, s), mix(0.4, 0.15, k), mix(0.68, 0.9, k), o),
    alpha: (k, s) => Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.2) * mix(0.2, 0.42, s), scale: (k) => mix(0.6, 1.5, k),
  },
  // Burbujas de jabón que suben bamboleándose y se pierden
  "trail-bubbles": {
    shape: "bubble", rate: 30, life: [1.6, 2.4], size: [44, 96],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.3, 1.2), r(0.1, 0.8), r(0.1, 0.8)); v.set(0, r(0.6, 1.4), r(0.1, 0.3)); },
    grav: -0.15, spin: 0, sway: 0.7,
    color: (k, s, t, o) => hsl(0.5 + s * 0.35, 0.55, 0.78, o), alpha: (k) => Math.min(1, k * 6) * (k > 0.88 ? (1 - k) / 0.12 : 0.85), scale: (k) => mix(0.5, 1.1, Math.min(1, k * 3)),
  },
  // ---- v1.0.7: doce estelas nuevas
  // Pétalos de cerezo: caen despacio balanceándose
  "trail-sakura": {
    shape: "petal", rate: 38, life: [1.6, 2.5], size: [34, 62],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.4, 1.8), r(1.2, 3.2), r(-0.6, 0.5)); v.set(r(-0.2, 0.2), r(-0.5, -0.1), r(0.06, 0.25)); },
    grav: 0.15, spin: 2.2, sway: 1.1,
    color: (k, s, t, o) => hsl(mix(0.92, 0.97, s), mix(0.65, 0.5, s), mix(0.82, 0.9, s), o), alpha: (k) => bell(k) * 0.95, scale: (k) => mix(0.7, 1.1, Math.min(1, k * 3)),
  },
  // Hojas de otoño: giran al caer, entre rojo, naranja y amarillo
  "trail-leaves": {
    shape: "leaf", rate: 34, life: [1.5, 2.3], size: [36, 66],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.5, 1.9), r(1.4, 3.2), r(-0.5, 0.5)); v.set(r(-0.25, 0.25), r(-0.7, -0.2), r(0.06, 0.25)); },
    grav: 0.35, spin: 3.2, sway: 0.9,
    color: (k, s, t, o) => hsl(mix(0.0, 0.13, s), 0.85, mix(0.5, 0.58, s), o), alpha: (k) => bell(k), scale: (k) => mix(0.7, 1.05, Math.min(1, k * 3)),
  },
  // Gemas: diamantes que brillan al caer, de cian a rosa
  "trail-gems": {
    shape: "gem", rate: 30, life: [1.2, 1.9], size: [38, 66],
    spawn: (p, v) => { p.set(r(-1.5, 1.5), r(1.6, 3.2), r(-0.4, 0.7)); v.set(r(-0.15, 0.15), r(-0.6, -0.1), r(0.08, 0.3)); },
    grav: 0.8, spin: 2.4, color: (k, s, t, o) => hsl(mix(0.48, 0.9, s), 0.85, mix(0.7, 0.82, 0.5 + 0.5 * Math.sin(t * 9 + s * 30)), o),
    alpha: (k, s, t) => bell(k) * (0.7 + 0.3 * Math.sin(t * 16 + s * 50)), scale: (k) => mix(1.1, 0.6, k),
  },
  // Píxeles verdes que caen como la lluvia de código
  "trail-pixels": {
    shape: "pixel", rate: 80, life: [0.9, 1.5], size: [16, 34],
    spawn: (p, v) => { p.set(r(-1.6, 1.6), r(1.8, 3.6), r(-0.5, 0.8)); v.set(0, r(-1.4, -0.6), r(0.08, 0.3)); },
    grav: 1.2, spin: 0, color: (k, s, t, o) => hsl(0.38, 1, mix(0.78, 0.4, k) * mix(0.8, 1, s), o), alpha: (k, s, t) => bell(k) * (0.6 + 0.4 * Math.sin(t * 20 + s * 60)), scale: () => 1,
  },
  // Humo suave que sube y se disuelve
  "trail-smoke": {
    shape: "dot", rate: 40, life: [1.4, 2.2], size: [60, 120],
    spawn: (p, v) => { p.set(r(-0.5, 0.5), r(0.1, 0.5), r(0.3, 0.8)); v.set(r(-0.15, 0.15), r(0.5, 1.1), r(0.1, 0.3)); },
    grav: -0.2, spin: 0, sway: 0.5, color: (k, s, t, o) => hsl(0.62, 0.08, mix(0.78, 0.45, k), o), alpha: (k) => Math.min(1, k * 5) * (1 - k) * 0.55, scale: (k) => mix(0.5, 1.5, k),
  },
  // Cometa: estela larga de brasas que se queda atrás
  "trail-comet": {
    shape: "dot", rate: 140, life: [0.5, 0.9], size: [30, 62],
    spawn: (p, v) => { p.set(r(-0.15, 0.15), r(0.5, 0.9) + r(-0.1, 0.1), r(0.2, 0.5)); v.set(r(-0.15, 0.15), r(-0.1, 0.25), r(1.4, 2.6)); },
    grav: 0, spin: 0, color: (k, s, t, o) => hsl(mix(0.12, 0.03, k), 1, mix(0.9, 0.55, k), o), alpha: (k) => Math.min(1, k * 10) * (1 - k) * 0.95, scale: (k) => mix(1.2, 0.2, k),
  },
  // Galaxia: estrellitas violetas, azules y rosas que centellean flotando
  "trail-galaxy": {
    shape: "star", rate: 64, life: [1.2, 2.0], size: [22, 54],
    spawn: (p, v) => { const a = r(0, 6.28), d = r(0.4, 1.9); p.set(Math.cos(a) * d, r(0.2, 2.2), r(-0.4, 0.8) + Math.sin(a) * 0.4); v.set(-Math.sin(a) * 0.35, r(-0.1, 0.3), r(0.1, 0.3)); },
    grav: -0.05, spin: 1.4, color: (k, s, t, o) => hsl(mix(0.68, 0.9, s) + Math.sin(t) * 0.02, 0.9, mix(0.62, 0.8, s), o),
    alpha: (k, s, t) => bell(k) * (0.5 + 0.5 * Math.sin(t * 12 + s * 70)), scale: (k) => mix(0.5, 1.1, Math.min(1, k * 3)),
  },
  // Caramelos de colores pastel que rebotan hacia arriba
  "trail-candy": {
    shape: "candy", rate: 30, life: [1.2, 1.8], size: [40, 70],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.4, 1.3), r(0.1, 0.8), r(0.1, 0.7)); v.set(sd * r(0.1, 0.5), r(1.2, 2.4), r(0.1, 0.3)); },
    grav: 2.6, spin: 4, color: (k, s, t, o) => hsl(s, 0.8, 0.7, o), alpha: (k) => bell(k), scale: (k) => mix(0.6, 1, Math.min(1, k * 4)),
  },
  // Lluvia de monedas doradas
  "trail-coins": {
    shape: "coin", rate: 36, life: [1.0, 1.6], size: [38, 66],
    spawn: (p, v) => { p.set(r(-1.5, 1.5), r(2.0, 3.6), r(-0.4, 0.8)); v.set(r(-0.2, 0.2), r(-0.8, -0.2), r(0.08, 0.3)); },
    grav: 2.4, spin: 7, color: (k, s, t, o) => hsl(mix(0.11, 0.14, s), 1, mix(0.55, 0.7, 0.5 + 0.5 * Math.sin(t * 14 + s * 40)), o), alpha: (k) => bell(k), scale: (k) => mix(1.1, 0.8, k),
  },
  // Confeti de fiesta que sale disparado hacia arriba
  "trail-confetti": {
    shape: "paper", rate: 70, life: [0.9, 1.5], size: [18, 38],
    spawn: (p, v) => { p.set(r(-0.7, 0.7), r(0.2, 0.9), r(0.2, 0.8)); v.set(r(-0.9, 0.9), r(1.6, 3.4), r(0.1, 0.4)); },
    grav: 3.2, spin: 8, color: (k, s, t, o) => hsl(s, 0.95, 0.6, o), alpha: (k) => bell(k), scale: (k) => mix(1.1, 0.7, k),
  },
  // Destellos de diamante: cuatro puntas, blancos y rápidos
  "trail-sparkle": {
    shape: "sparkle", rate: 60, life: [0.6, 1.1], size: [22, 58],
    spawn: (p, v) => { p.set(r(-1.2, 1.2), r(0.2, 2.0), r(0.1, 0.9)); v.set(r(-0.3, 0.3), r(0.2, 0.9), r(0.1, 0.4)); },
    grav: 0, spin: 0.8, color: (k, s, t, o) => hsl(mix(0.12, 0.55, s > 0.6 ? 1 : 0), mix(0.5, 0.15, s), 0.9, o),
    alpha: (k, s, t) => bell(k) * (0.3 + 0.7 * Math.abs(Math.sin(t * 18 + s * 90))), scale: (k) => mix(0.3, 1.2, Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5)) * mix(1, 0.5, k),
  },
  // Brasas: chispas naranjas pequeñas que suben rápido y parpadean
  "trail-ember": {
    shape: "dot", rate: 100, life: [0.7, 1.2], size: [12, 30],
    spawn: (p, v) => { p.set(r(-0.8, 0.8), r(0.0, 0.5), r(0.2, 0.9)); v.set(r(-0.4, 0.4), r(1.0, 2.4), r(0.1, 0.4)); },
    grav: -0.4, spin: 0, sway: 0.6, color: (k, s, t, o) => hsl(mix(0.1, 0.02, k), 1, mix(0.7, 0.5, k), o), alpha: (k, s, t) => bell(k) * (0.55 + 0.45 * Math.sin(t * 26 + s * 60)), scale: (k) => mix(1, 0.3, k),
  },
  // Notas musicales de colores que flotan ondeando
  "trail-notes": {
    shape: "note", rate: 24, life: [1.4, 2.0], size: [44, 78],
    spawn: (p, v) => { const sd = Math.random() < 0.5 ? -1 : 1; p.set(sd * r(0.4, 1.1), r(0.2, 1.0), r(0.1, 0.8)); v.set(sd * r(0.1, 0.4), r(1.0, 2.0), r(0.1, 0.3)); },
    grav: -0.2, spin: 1.2, sway: 0.8,
    color: (k, s, t, o) => hsl(s * 0.9 + t * 0.1, 0.95, 0.62, o), alpha: (k) => bell(k), scale: (k) => mix(0.5, 1.1, Math.min(1, k * 4)),
  },
  // Rayos: chispas eléctricas que saltan en todas direcciones
  "trail-bolts": {
    shape: "bolt", rate: 55, life: [0.35, 0.65], size: [46, 92],
    spawn: (p, v) => { const a = Math.random() * 6.28; p.set(Math.cos(a) * r(0.2, 0.9), r(0.1, 1.5), r(0.1, 0.8) + Math.sin(a) * 0.3); v.set(Math.cos(a) * r(0.5, 1.6), r(-0.2, 0.8), r(0.1, 0.4)); },
    grav: 0, spin: 3, color: (k, s, t, o) => hsl(mix(0.15, 0.55, s > 0.7 ? 1 : 0), 1, mix(0.65, 0.78, s), o),
    alpha: (k, s, t) => bell(k) * (0.55 + 0.45 * Math.sin(t * 60 + s * 80)), scale: (k) => mix(1.2, 0.5, k),
  },
};

/** Dibuja la forma una sola vez en un lienzo: blanca con borde gris, para que el color la tiña y se vea sobre cualquier fondo. */
export function shapeTexture(shape: Shape) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 96;
  const g = cv.getContext("2d")!; g.translate(48, 48); g.lineJoin = "round";
  const path = () => {
    g.beginPath();
    if (shape === "heart") { g.moveTo(0, 34); g.bezierCurveTo(-52, -4, -30, -40, 0, -16); g.bezierCurveTo(30, -40, 52, -4, 0, 34); }
    else if (shape === "star") { for (let k = 0; k < 10; k++) { const rad = k % 2 ? 17 : 42, a = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); }
    else if (shape === "flame") { g.moveTo(0, -46); g.bezierCurveTo(10, -26, 38, -8, 32, 20); g.bezierCurveTo(28, 40, 8, 46, 0, 46); g.bezierCurveTo(-8, 46, -28, 40, -32, 20); g.bezierCurveTo(-36, 0, -14, -14, 0, -46); }
  };
  if (shape === "dot") {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 46);
    gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, "#fff"); gr.addColorStop(0.7, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(-48, -48, 96, 96);
  } else if (shape === "note") {
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7; g.lineJoin = "round";
    g.beginPath(); g.ellipse(-12, 26, 17, 12, -0.4, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(2, 22); g.lineTo(2, -34); g.stroke();
    g.beginPath(); g.moveTo(1, -34); g.quadraticCurveTo(30, -26, 26, 2); g.lineTo(24, 2); g.quadraticCurveTo(24, -18, 1, -22); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(-12, 26, 17, 12, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(-1, -34, 6, 58);
  } else if (shape === "bolt") {
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7; g.lineJoin = "round";
    g.beginPath(); g.moveTo(10, -44); g.lineTo(-22, 6); g.lineTo(-2, 6); g.lineTo(-12, 44); g.lineTo(24, -10); g.lineTo(4, -10); g.closePath(); g.stroke(); g.fill();
  } else if (shape === "bubble") {
    const gr = g.createRadialGradient(-10, -12, 4, 0, 0, 40);
    gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(0.7, "rgba(255,255,255,.12)"); gr.addColorStop(1, "rgba(255,255,255,.45)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(90,90,120,.75)"; g.lineWidth = 4; g.stroke();
    g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc(0, 0, 29, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  } else if (shape === "petal") { // pétalo: gota con punta y una muesca
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7; g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(34, -30, 34, 22, 0, 42); g.bezierCurveTo(-34, 22, -34, -30, 0, -42); g.closePath(); g.stroke(); g.fill();
    g.strokeStyle = "rgba(120,120,140,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(4, 0, 0, 30); g.stroke();
  } else if (shape === "leaf") { // hoja con nervadura
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7; g.lineJoin = "round";
    g.beginPath(); g.moveTo(-34, 30); g.bezierCurveTo(-40, -20, 0, -46, 36, -36); g.bezierCurveTo(40, 4, 10, 40, -34, 30); g.closePath(); g.stroke(); g.fill();
    g.strokeStyle = "rgba(110,110,130,.7)"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-34, 30); g.lineTo(22, -22); g.moveTo(-8, 8); g.lineTo(-8, -10); g.moveTo(6, -4); g.lineTo(8, 14); g.stroke();
  } else if (shape === "gem") { // diamante tallado
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7; g.lineJoin = "round";
    g.beginPath(); g.moveTo(-28, -10); g.lineTo(-14, -34); g.lineTo(14, -34); g.lineTo(28, -10); g.lineTo(0, 40); g.closePath(); g.stroke(); g.fill();
    g.strokeStyle = "rgba(120,120,140,.65)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-28, -10); g.lineTo(28, -10); g.moveTo(-14, -34); g.lineTo(-6, -10); g.lineTo(0, 40); g.moveTo(14, -34); g.lineTo(6, -10); g.lineTo(0, 40); g.stroke();
  } else if (shape === "pixel") { // píxel cuadrado con borde
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 8; g.lineJoin = "miter";
    g.beginPath(); g.rect(-28, -28, 56, 56); g.stroke(); g.fill();
  } else if (shape === "candy") { // caramelo redondo con espiral
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7;
    g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.stroke(); g.fill();
    g.strokeStyle = "rgba(110,110,130,.75)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); for (let t = 0; t < 14; t += 0.2) { const rad = 3 + t * 2.1; g.lineTo(Math.cos(t) * rad, Math.sin(t) * rad); } g.stroke();
  } else if (shape === "coin") { // moneda con canto y relieve
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 7;
    g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.stroke(); g.fill();
    g.strokeStyle = "rgba(120,120,140,.75)"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(120,120,140,.75)"; g.beginPath(); g.moveTo(0, -14); g.lineTo(4, -4); g.lineTo(15, -3); g.lineTo(7, 5); g.lineTo(9, 16); g.lineTo(0, 10); g.lineTo(-9, 16); g.lineTo(-7, 5); g.lineTo(-15, -3); g.lineTo(-4, -4); g.closePath(); g.fill();
  } else if (shape === "paper") { // confeti: tira rectangular
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 6; g.lineJoin = "round";
    g.beginPath(); g.rect(-14, -34, 28, 68); g.stroke(); g.fill();
  } else if (shape === "sparkle") { // destello de cuatro puntas
    g.fillStyle = "#fff"; g.strokeStyle = "#555"; g.lineWidth = 6; g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, -44); g.quadraticCurveTo(5, -5, 44, 0); g.quadraticCurveTo(5, 5, 0, 44); g.quadraticCurveTo(-5, 5, -44, 0); g.quadraticCurveTo(-5, -5, 0, -44); g.closePath(); g.stroke(); g.fill();
  } else if (shape === "flake") {
    g.strokeStyle = "#555"; g.lineWidth = 12; g.lineCap = "round";
    const arms = () => { for (let k = 0; k < 6; k++) { g.save(); g.rotate((k * Math.PI) / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.moveTo(0, -24); g.lineTo(-12, -34); g.moveTo(0, -24); g.lineTo(12, -34); g.stroke(); g.restore(); } };
    arms(); g.strokeStyle = "#fff"; g.lineWidth = 6; arms();
  } else {
    path(); g.strokeStyle = "#555"; g.lineWidth = 8; g.stroke(); g.fillStyle = "#fff"; g.fill();
    g.save(); g.clip(); g.fillStyle = "rgba(255,255,255,.0)"; g.restore();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const VERT = `attribute float aSize; attribute float aAlpha; attribute float aRot; attribute vec3 aColor;
uniform float uPR; varying vec3 vC; varying float vA; varying float vR;
void main(){ vC = aColor; vA = aAlpha; vR = aRot; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * 0.6 * uPR * clamp(8.0 / max(0.5, -mv.z), 0.7, 1.25); }`;
const FRAG = `uniform sampler2D uMap; varying vec3 vC; varying float vA; varying float vR;
void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = vec2(c*p.x - s*p.y, s*p.x + c*p.y) + 0.5; vec4 t = texture2D(uMap, p); if (t.a * vA < 0.02) discard; gl_FragColor = vec4(t.rgb * vC, t.a * vA); }`;

export function createParticles(scene: THREE.Scene, renderer: THREE.WebGLRenderer, low: boolean, lite = false) {
  const N = lite ? 140 : low ? 260 : 520;
  const pos = new Float32Array(N * 3).fill(999), vel = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const size = new Float32Array(N), alpha = new Float32Array(N), rot = new Float32Array(N);
  const bst = new Uint8Array(N), age = new Float32Array(N), max = new Float32Array(N).fill(0), seed = new Float32Array(N), base = new Float32Array(N), sp = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute("aRot", new THREE.BufferAttribute(rot, 1));
  const tex: Partial<Record<Shape, THREE.Texture>> = {};
  const uniforms = { uMap: { value: null as THREE.Texture | null }, uPR: { value: renderer.getPixelRatio() } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);

  let style: Style | null = null, styleId = "";
  let next = 0, acc = 0;
  const setShape = (s: Shape) => { uniforms.uMap.value = tex[s] ??= shapeTexture(s); };
  setShape("dot");
  const c = new THREE.Color(), P = new THREE.Vector3(), V = new THREE.Vector3();

  const put = (i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, px: number, s: number, color: THREE.Color) => {
    pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); col.set([color.r, color.g, color.b], i * 3);
    age[i] = 0; bst[i] = 0; max[i] = life; seed[i] = Math.random(); base[i] = px; size[i] = px; rot[i] = Math.random() * 6.28; sp[i] = s;
  };

  return {
    /** Elige la estela (por el id del artículo) o ninguna. */
    set(id: string | null, shp: Shape) {
      styleId = id ?? ""; style = id ? STYLES[id] ?? null : null;
      setShape(style?.shape ?? shp);
    },
    /** Estallido de chispas (palabra, error, victoria). Usa la forma y el color de la estela puesta. */
    burst(x: number, y: number, hex: number, n: number, power: number) {
      for (let k = 0; k < n; k++) {
        const i = next++ % N;
        if (style && styleId) style.color(Math.random() * 0.3, Math.random(), performance.now() / 1000, c); else c.set(hex);
        const a = Math.random() * 6.28, up = Math.random() * power * 0.9 + 1;
        put(i, x, y, 0, Math.cos(a) * power * 0.6, up, Math.sin(a) * power * 0.6, r(0.7, 1.3), r(26, 52), r(-4, 4), c);
        bst[i] = 1; // es un estallido: cae con gravedad normal
      }
    },
    /** Cada cuadro: mueve las partículas y suelta las nuevas de la estela. `x`,`y`: dónde está el jugador. */
    update(dt: number, t: number, worldSpeed: number, x: number, y: number, emitting: boolean) {
      uniforms.uPR.value = renderer.getPixelRatio(); // la resolución puede cambiar sola
      if (style && emitting) {
        acc += dt * style.rate;
        while (acc >= 1) {
          acc -= 1;
          const i = next++ % N;
          style.spawn(P, V, t);
          style.color(0, Math.random(), t, c);
          put(i, x + P.x, y + P.y, P.z, V.x, V.y, V.z, r(style.life[0], style.life[1]), r(style.size[0], style.size[1]), r(-1, 1) * style.spin, c);
        }
      }
      for (let i = 0; i < N; i++) {
        if (max[i] <= 0) continue;
        const burst = bst[i] === 1;
        age[i] += dt;
        const k = age[i] / max[i];
        if (k >= 1) { max[i] = 0; pos[i * 3 + 1] = 999; alpha[i] = 0; continue; }
        const g = burst ? 9 : style?.grav ?? 0;
        vel[i * 3 + 1] -= g * dt;
        pos[i * 3] += vel[i * 3] * dt + (!burst && style?.sway ? Math.cos(t * 5 + seed[i] * 20) * style.sway * dt : 0);
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt + worldSpeed * dt * 0.25; // el mundo avanza: las partículas se quedan atrás
        rot[i] += sp[i] * dt;
        if (burst || !style) { alpha[i] = Math.min(1, (1 - k) * 2); size[i] = base[i] * (1 - k * 0.5); }
        else {
          style.color(k, seed[i], t, c);
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
          alpha[i] = style.alpha ? style.alpha(k, seed[i], t) : 1 - k;
          size[i] = base[i] * (style.scale ? style.scale(k) : 1);
        }
      }
      for (const n of ["position", "aColor", "aSize", "aAlpha", "aRot"]) (geo.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
    },
    get active() { return !!style; },
  };
}
