// CONCEPTO: balance de monedas para la v1. Funciones puras + un simulador de jugadores
// para comparar la economía actual con la propuesta (ver docs/MECANICAS-Y-BALANCE.md).
import { comboTier } from "./cosmetics";

export interface RunResult {
  first: boolean; // primera vez que se completa el nivel
  stars: number; newStars: number; wpm: number; isBest: boolean;
  cleanWords: number; streakLen: number; // palabras limpias y largo típico de cada racha
}

/** Monedas del combo actual: cada palabra limpia vale su nivel de combo (sin tope). */
export function comboNow(cleanWords: number, streakLen: number) {
  let n = 0;
  for (let left = cleanWords; left > 0; left -= streakLen)
    for (let w = 1; w <= Math.min(streakLen, left); w++) n += comboTier(w);
  return n;
}

/** Economía de hoy (producción v0.9.0), solo partidas de nivel. */
export const coinsNow = (r: RunResult) =>
  r.stars * 8 + Math.round(r.wpm / 8) + (r.isBest ? 8 : 0) + r.newStars * 10 + comboNow(r.cleanWords, r.streakLen);

/** Propuesta v1: casi todo sale de avanzar (finito); repetir da poco; el combo tiene tope. */
export const BAL = {
  newStar: 15, // por estrella nueva (150 niveles × 3 = 6 750 en total)
  firstClear: 10, // por nivel superado por primera vez
  perRun: 1, // por partida, más 1 por estrella
  comboPerTier: 1, // monedas por nivel de combo máximo alcanzado (tope x5 → 5)
  record: 4, // por mejorar la marca personal
  daily: 30, // reto diario (una vez al día)
  restedCap: 150, // las primeras 150 monedas de cada día valen doble («energía fresca»)
  softCap: 600, // pasadas 600 al día, se gana el 25 % («Vectorcito descansa»)
  afterCap: 0.25,
};

export const coinsV1 = (r: RunResult) =>
  r.newStars * BAL.newStar + (r.first ? BAL.firstClear : 0) + BAL.perRun + r.stars +
  Math.min(5, comboTier(r.streakLen)) * BAL.comboPerTier + (r.isBest && !r.first ? BAL.record : 0);

/** Aplica el doble inicial y el tope suave del día a lo que ya se ganó hoy. */
export function dayAdjust(raw: number, earnedToday: number) {
  let out = 0;
  for (let i = 0; i < raw; i++) {
    const t = earnedToday + out;
    out += t < BAL.restedCap ? 2 : t < BAL.softCap ? 1 : BAL.afterCap;
  }
  return Math.floor(out);
}

// --- Simulador ---------------------------------------------------------------
export interface Profile { minutesPerDay: number; wpm: number; streakLen: number; clean: number; farm: boolean }
const LEVELS = 150;
/** Largo (caracteres) del nivel i de 150: de ~70 (muy fácil) a ~400 (extremo). */
const charsOf = (i: number) => Math.round(70 + (330 * i) / (LEVELS - 1));
const wordsOf = (i: number) => Math.round(charsOf(i) / 6);
/** Segundos por partida: escribir + cuenta atrás y resultados (~20 s). */
const secsOf = (i: number, wpm: number) => (charsOf(i) / 5 / wpm) * 60 + 20;

/** Días hasta juntar `goal` monedas (o null si no llega en `maxDays`). */
export function daysToGoal(p: Profile, model: "now" | "v1", goal: number, maxDays = 365) {
  let coins = 0, next = 0, stars = new Array(LEVELS).fill(0), bestWpm = new Array(LEVELS).fill(0);
  for (let day = 1; day <= maxDays; day++) {
    let t = p.minutesPerDay * 60, today = 0;
    if (model === "v1") { const d = dayAdjust(BAL.daily, 0); today += d; coins += d; }
    while (t > 0) {
      // jugador que avanza: nivel nuevo (2★ a la primera, 3★ al repetir); si ya acabó o farmea, repite el más rentable
      const replay = p.farm || next >= LEVELS;
      const i = replay ? LEVELS - 1 : next; // ponytail: el que farmea repite el nivel más largo (el que más paga hoy)
      const st = replay ? 3 : stars[i] === 0 ? 2 : 3;
      const r: RunResult = {
        first: stars[i] === 0, stars: st, newStars: Math.max(0, st - stars[i]), wpm: p.wpm,
        isBest: p.wpm > bestWpm[i], cleanWords: Math.round(wordsOf(i) * p.clean), streakLen: p.streakLen,
      };
      const raw = model === "now" ? coinsNow(r) : coinsV1(r);
      const got = model === "now" ? raw : dayAdjust(raw, today);
      coins += got; today += got;
      stars[i] = Math.max(stars[i], st); bestWpm[i] = Math.max(bestWpm[i], p.wpm);
      if (!replay && stars[i] === 3) next++;
      t -= secsOf(i, p.wpm);
      if (coins >= goal) return day;
    }
  }
  return null;
}
