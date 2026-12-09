// Mundos = dificultades. Cada mundo tiene su propio mapa 3D y se abre con estrellas, sin obligar a pasar los otros.
// Dentro de un mundo los niveles son consecutivos: no se juega el 3 sin haber pasado el 2.
import type { Diff } from "./content";

export const WORLD_ORDER: Diff[] = ["veryEasy", "easy", "medium", "hard", "extreme", "practice"];

/** Estrellas totales (de todos los mundos) para entrar a cada mundo. Se ajustan aquí cuando haya más niveles. */
// Muy fácil y Fácil abiertos desde el principio: quien ya jugaba la v0.9 sigue donde estaba.
export const UNLOCK_STARS: Record<Diff, number> = { veryEasy: 0, easy: 0, medium: 6, hard: 20, extreme: 60, practice: 0 };

export const worldOpen = (d: Diff, totalStars: number) => totalStars >= UNLOCK_STARS[d];

/** ¿Se puede jugar el nivel que ocupa la posición `index` (desde 0) de su mundo? */
export function levelOpen(o: { world: Diff; index: number; free: boolean; prevCleared: boolean; totalStars: number }) {
  if (!worldOpen(o.world, o.totalStars)) return false;
  return o.free || o.index === 0 || o.prevCleared;
}
