// Trofeos coleccionables: metas que se ven en Progreso y dan un premio una sola vez (monedas o un cosmético que no se vende).
// El avance se calcula con lo que ya guarda el juego; solo «cobrado» se guarda aparte (store.claimed).
import type { Diff, Lang } from "./content";
import type { Glyph } from "./glyphs";
import { activeSeason, seasonKey, type SeasonId } from "./seasons";

export type Tier = "bronze" | "silver" | "gold" | "season";
export interface TrophyCtx {
  stars: number;
  cleared: Partial<Record<Diff, number>>; sizes: Partial<Record<Diff, number>>;
  bestWpm: number; perfect: number; comboMax: number; streakMax: number;
  survival: number; survivalExtreme: number; owned: number; stat: (k: string) => number;
}
export interface Trophy {
  id: string; glyph: Glyph; tier: Tier; name: Record<Lang, string>; desc: Record<Lang, string>;
  goal: number; value: (c: TrophyCtx) => number; coins: number; item?: string;
}

const T = (id: string, glyph: Glyph, tier: Tier, es: string, en: string, des: string, den: string, goal: number, value: (c: TrophyCtx) => number, coins: number, item?: string): Trophy =>
  ({ id, glyph, tier, name: { es, en }, desc: { es: des, en: den }, goal, value, coins, item });

const MAPS: [Diff, string, string, Tier, number][] = [
  ["veryEasy", "Primeras teclas", "First keys", "bronze", 40],
  ["easy", "Lobo de mar", "Sea wolf", "bronze", 60],
  ["medium", "Cumbre nevada", "Snowy summit", "silver", 90],
  ["hard", "Reina del neón", "Neon royalty", "gold", 130],
  ["extreme", "Corazón de volcán", "Volcano heart", "gold", 220],
];

/** Los trofeos fijos. Las cifras de premio son parte de la economía (ver cosmetics.ts). */
export const TROPHIES: Trophy[] = [
  T("first", "play", "bronze", "Primer paso", "First step", "Supera tu primer nivel.", "Clear your first level.", 1, (c) => Object.values(c.cleared).reduce((a, b) => a + (b ?? 0), 0), 20),
  T("stars-30", "star", "bronze", "Puñado de estrellas", "Handful of stars", "Consigue 30 estrellas.", "Earn 30 stars.", 30, (c) => c.stars, 40),
  T("stars-150", "star", "silver", "Constelación", "Constellation", "Consigue 150 estrellas.", "Earn 150 stars.", 150, (c) => c.stars, 120),
  T("stars-all", "star", "gold", "Galaxia completa", "Full galaxy", "Consigue 450 estrellas.", "Earn 450 stars.", 450, (c) => c.stars, 400),
  ...MAPS.map(([d, es, en, tier, coins]) => T(`map-${d}`, "check", tier, es, en, "Supera todos los niveles de este mapa.", "Clear every level on this map.", 30, (c) => c.cleared[d] ?? 0, coins)),
  T("wpm-40", "bolt", "bronze", "Dedos ágiles", "Nimble fingers", "Llega a 40 palabras por minuto.", "Reach 40 words per minute.", 40, (c) => c.bestWpm, 30),
  T("wpm-60", "bolt", "silver", "Rayo", "Lightning", "Llega a 60 palabras por minuto.", "Reach 60 words per minute.", 60, (c) => c.bestWpm, 70),
  T("wpm-80", "bolt", "gold", "Supersónico", "Supersonic", "Llega a 80 palabras por minuto.", "Reach 80 words per minute.", 80, (c) => c.bestWpm, 150),
  T("perfect-1", "check", "bronze", "Impecable", "Flawless", "Termina un nivel sin ningún error.", "Finish a level with zero mistakes.", 1, (c) => c.perfect, 20),
  T("perfect-25", "check", "silver", "Perfeccionista", "Perfectionist", "Termina 25 niveles sin errores.", "Finish 25 levels with zero mistakes.", 25, (c) => c.perfect, 100),
  T("combo-5", "flame", "silver", "Imparable", "Unstoppable", "Llega al combo x5.", "Reach a x5 combo.", 5, (c) => c.comboMax, 40),
  T("daily-3", "daily", "bronze", "Constancia", "Consistency", "Juega el reto diario 3 días seguidos.", "Play the daily challenge 3 days in a row.", 3, (c) => c.streakMax, 30),
  T("daily-7", "daily", "silver", "Una semana", "One week", "Juega el reto diario 7 días seguidos.", "Play the daily challenge 7 days in a row.", 7, (c) => c.streakMax, 80),
  T("daily-30", "daily", "gold", "Hábito de hierro", "Iron habit", "Juega el reto diario 30 días seguidos.", "Play the daily challenge 30 days in a row.", 30, (c) => c.streakMax, 250),
  T("survive-1", "heart", "bronze", "Superviviente", "Survivor", "Supera un nivel en modo supervivencia.", "Clear a level in survival mode.", 1, (c) => c.survival, 30),
  T("survive-15", "heart", "silver", "Inquebrantable", "Unbreakable", "Supera 15 niveles en supervivencia.", "Clear 15 levels in survival.", 15, (c) => c.survival, 120),
  T("survive-extreme", "heart", "gold", "Leyenda del volcán", "Volcano legend", "Supera un nivel Extremo en supervivencia.", "Clear an Extreme level in survival.", 1, (c) => c.survivalExtreme, 150),
  T("owned-5", "shop", "bronze", "Estilo propio", "Own style", "Ten 5 cosméticos.", "Own 5 cosmetics.", 5, (c) => c.owned, 30),
  T("owned-20", "shop", "silver", "Coleccionista", "Collector", "Ten 20 cosméticos.", "Own 20 cosmetics.", 20, (c) => c.owned, 100),
];

/** Premio exclusivo del trofeo de cada temporada (si la temporada ya tiene uno). */
export const SEASON_REWARD: Partial<Record<SeasonId, string>> = { navidad: "trail-snow" };
/** Niveles que hay que jugar durante la temporada para su trofeo. */
export const SEASON_GOAL = 5;

/** Trofeo de la temporada en curso (uno por año: «navidad-2026»), o null fuera de temporada. */
export function seasonTrophy(d = new Date()): Trophy | null {
  const s = activeSeason(d); if (!s) return null;
  const key = seasonKey(s, d), year = key.slice(-4);
  return T(`season-${key}`, "gift", "season", `${s.name.es} ${year}`, `${s.name.en} ${year}`,
    `Juega ${SEASON_GOAL} niveles durante la temporada.`, `Play ${SEASON_GOAL} levels during the season.`, SEASON_GOAL, (c) => c.stat(`season:${key}`), 60, SEASON_REWARD[s.id]);
}

/** Todos los trofeos que se ven hoy: los fijos y, si hay, el de temporada (primero). */
export const visibleTrophies = (d = new Date()) => { const s = seasonTrophy(d); return s ? [s, ...TROPHIES] : TROPHIES; };

/** Trofeos recién conseguidos que aún no se cobraron. */
export const newlyEarned = (c: TrophyCtx, claimed: string[], d = new Date()) => visibleTrophies(d).filter((t) => !claimed.includes(t.id) && t.value(c) >= t.goal);
