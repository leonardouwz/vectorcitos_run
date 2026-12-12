// Temporadas: fechas especiales del año con cosméticos que solo se compran mientras duran (los ya comprados se quedan)
// y un trofeo propio por año. Fechas en hora local del jugador, «MM-DD» inclusive; si `to` < `from`, cruza el año.
import type { Lang } from "./content";

export type SeasonId = "navidad" | "sanvalentin" | "patrias" | "halloween" | "aniversario";
export interface Season { id: SeasonId; from: string; to: string; name: Record<Lang, string>; color: number }

export const SEASONS: Season[] = [
  { id: "navidad", from: "12-01", to: "01-06", name: { es: "Navidad", en: "Christmas" }, color: 0xff4d5e },
  { id: "sanvalentin", from: "02-01", to: "02-15", name: { es: "San Valentín", en: "Valentine's" }, color: 0xff6fb5 },
  { id: "patrias", from: "07-20", to: "07-31", name: { es: "Fiestas Patrias", en: "National Holidays" }, color: 0xe5303a },
  { id: "halloween", from: "10-15", to: "11-02", name: { es: "Halloween", en: "Halloween" }, color: 0xff8a1a },
  { id: "aniversario", from: "11-03", to: "11-30", name: { es: "Aniversario", en: "Anniversary" }, color: 0x17ff93 },
];

const md = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const inside = (s: Season, k: string) => (s.from <= s.to ? k >= s.from && k <= s.to : k >= s.from || k <= s.to);

/** La temporada de hoy (o null). */
export const activeSeason = (d = new Date()) => SEASONS.find((s) => inside(s, md(d))) ?? null;
export const seasonById = (id: SeasonId) => SEASONS.find((s) => s.id === id)!;
/** Año de la edición: la Navidad que llega a enero cuenta como la del año anterior. */
export const seasonYear = (s: Season, d = new Date()) => (s.from > s.to && md(d) <= s.to ? d.getFullYear() - 1 : d.getFullYear());
/** Clave de la edición en curso, p. ej. «navidad-2026» (para trofeos y contadores). */
export const seasonKey = (s: Season, d = new Date()) => `${s.id}-${seasonYear(s, d)}`;
/** Mes en que vuelve, para «Vuelve en diciembre». */
export const seasonMonth = (s: Season, lang: Lang) =>
  new Date(2026, +s.from.slice(0, 2) - 1, 1).toLocaleDateString(lang === "es" ? "es" : "en", { month: "long" });
/** Último día, para «hasta el 6 de enero». */
export const seasonEnd = (s: Season, lang: Lang) =>
  new Date(2026, +s.to.slice(0, 2) - 1, +s.to.slice(3)).toLocaleDateString(lang === "es" ? "es" : "en", { day: "numeric", month: "long" });
