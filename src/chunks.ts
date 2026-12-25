// Los mapas detallados (src/lands/) puestos en escena.
//   · Al jugar: tramos de 48 m, cada uno en una sola malla. Solo hay cuatro a la vez delante de la cámara: al quedar atrás uno, entra al fondo
//     (dentro de la niebla) el que estaba en espera.
//   · En el mapa: el decorado del camino de niveles, por trozos de tres niveles, y la isla de cada mapa.
import * as THREE from "three";
import type { Diff } from "./content";
import { CHUNK, kit, propMat, wind, type Land, type Spot } from "./kit";
import { meadow } from "./lands/meadow";
import { coast } from "./lands/coast";
import { snow } from "./lands/snow";
import { neon } from "./lands/neon";
import { volcano } from "./lands/volcano";

export const ACTIVE = 4, BEHIND = 10; // tramos a la vista y metros que se dejan pasar detrás de Vectorcito
export const LANDS: Partial<Record<string, Land>> = { veryEasy: meadow, easy: coast, medium: snow, hard: neon, extreme: volcano } satisfies Partial<Record<Diff, Land>>;
const mats = new Map<Land, THREE.Material>();
const lockedMat = propMat([0.42, 0.46, 0.85]);
const matOf = (l: Land) => { let m = mats.get(l); if (!m) mats.set(l, (m = propMat(l.light))); return m; };

/** Lugares en el orden del mapa: los niveles 1-6 están en el primero, 7-12 en el segundo, y así. */
export const PLACES = 5, PER_PLACE = 6;
export const placeOf = (index: number) => Math.floor(index / PER_PLACE) % PLACES;
/** Nombre del lugar donde está un nivel (vacío si su mapa no tiene lugares). */
export const placeName = (d: Diff, index: number, lang: "es" | "en") => LANDS[d]?.names[lang][placeOf(index)] ?? "";

/** Dónde queda cada tramo tras avanzar `run`. `order[i]` = tramo que ocupa el puesto i (los que pasan de ACTIVE esperan). Devuelve los que acaban de entrar. */
export function advance(s: { z: number; order: number[] }, run: number): number[] {
  const entered: number[] = [];
  s.z += run;
  while (s.z - CHUNK > BEHIND) { s.z -= CHUNK; s.order.push(s.order.shift()!); entered.push(s.order[ACTIVE - 1]); }
  return entered;
}

export function createChunks(parent: THREE.Object3D, lite: boolean) {
  const group = new THREE.Group();
  group.visible = false;
  parent.add(group);
  let land: Land = meadow, built: (THREE.Group | undefined)[] = [], spins: { m: THREE.Mesh; speed: number }[] = [];
  const state = { z: 0, order: [] as number[] };
  /** Al empezar un nivel: `first` es el lugar donde está ese nivel en el mapa. Al cambiar de mapa se sueltan los tramos del anterior. */
  const reset = (first = 0, to: Land = land) => {
    if (to !== land) { group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); group.clear(); built = []; spins = []; land = to; }
    state.z = BEHIND + 2; state.order = land.chunks.map((_, i) => (i + first) % land.chunks.length); built.forEach((g) => g?.scale.setX(1));
  };
  reset();
  const build = (i: number) => {
    const k = kit(101 + i * 37, lite, land.look), g = new THREE.Group(), spin = land.chunks[i](k);
    g.add(new THREE.Mesh(k.done(), matOf(land)));
    if (spin) { const m = new THREE.Mesh(spin.geo, matOf(land)); m.position.set(spin.x, spin.y, spin.z); m.rotation.y = spin.ry ?? 0; g.add(m); spins.push({ m, speed: spin.speed ?? 0.7 }); }
    built[i] = g; group.add(g);
  };
  return {
    group,
    reset,
    /** `far`: donde la niebla ya lo tapa todo; el tramo que empieza más allá no se dibuja. */
    update(run: number, far = Infinity) {
      // Se arma como mucho un tramo por cuadro, el más cercano primero: así no hay tirón al empezar
      const next = state.order.find((i) => !built[i]);
      if (next !== undefined) build(next);
      for (const i of advance(state, run)) built[i]?.scale.setX(Math.random() < 0.5 ? -1 : 1); // a veces entra reflejado: menos repetición sin gastar más
      state.order.forEach((i, p) => { const g = built[i]; if (g) { g.position.z = state.z - p * CHUNK; g.visible = p < ACTIVE && -g.position.z < far; } });
      for (const s of spins) s.m.rotation.z = wind.value * s.speed;
    },
  };
}

export const SEG = 3; // niveles por trozo de decorado

/** Decorado del camino de niveles, del nivel `s*SEG` al `s*SEG+2`. `path`: puntos del camino; nada se pone encima de él. */
export function landSegment(land: Land, s: number, step: number, path: THREE.Vector3[], lite: boolean): THREE.Mesh {
  const k = kit(500 + s * 53, lite, land.look), z0 = (0.5 - s * SEG) * step, len = SEG * step, place = placeOf(s * SEG);
  const near = (z: number) => path.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a));
  const dist = (x: number, z: number) => Math.min(...path.map((p) => Math.hypot(p.x - x, p.z - z)));
  const spot: Spot = (side, off, f, clear = off * 0.9) => { const z = z0 - f * len; let x = near(z).x + side * off; while (dist(x, z) < clear) x += side * 0.4; return [x, z]; };
  const seg = { spot, second: s % 2 === 1, place, path, z0, len };
  land.wild(k, seg); land.places[place](k, seg);
  const m = new THREE.Mesh(k.done(), matOf(land));
  m.geometry.userData.shared = true; // se conserva entre visitas al mapa
  return m;
}

/** El mapa visto desde el mundo: una isla con un poco de cada lugar. Cerrada, se ve apagada. */
export function landIsland(land: Land, lite: boolean, locked: boolean): THREE.Mesh {
  const k = kit(77, lite, land.look);
  k.at(0, 0, 0, 1, () => land.island(k), 0, 0.62);
  return new THREE.Mesh(k.done(), locked ? lockedMat : matOf(land));
}
