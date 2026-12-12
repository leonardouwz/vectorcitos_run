// Puente entre el progreso guardado y los trofeos: arma el contexto y cobra los premios nuevos.
import { LEVELS, type Diff } from "./content";
import { ITEMS } from "./cosmetics";
import { store } from "./store";
import { newlyEarned, type Trophy, type TrophyCtx } from "./trophies";

export function trophyCtx(): TrophyCtx {
  const cleared: Partial<Record<Diff, number>> = {}, sizes: Partial<Record<Diff, number>> = {};
  for (const l of LEVELS) { sizes[l.diff] = (sizes[l.diff] ?? 0) + 1; if (store.best(l.id)) cleared[l.diff] = (cleared[l.diff] ?? 0) + 1; }
  const extreme = new Set(LEVELS.filter((l) => l.diff === "extreme").map((l) => l.id));
  const bestWpm = Math.max(0, ...LEVELS.map((l) => store.best(l.id)?.wpm ?? 0), ...store.runs.map((r) => r.wpm));
  return {
    stars: store.totalStars, cleared, sizes, bestWpm,
    perfect: store.stat("perfect"), comboMax: store.stat("comboMax"), streakMax: Math.max(store.stat("streakMax"), store.dailyStreak),
    survival: store.survivalCount, survivalExtreme: LEVELS.filter((l) => extreme.has(l.id) && store.survived(l.id)).length,
    owned: ITEMS.filter((i) => !i.admin && store.owns(i.id)).length, stat: (k) => store.stat(k),
  };
}

/** Cobra los trofeos recién conseguidos (monedas y cosméticos) y los devuelve para mostrarlos. */
export function awardTrophies(): Trophy[] {
  const got = newlyEarned(trophyCtx(), store.claimed);
  for (const t of got) { if (!store.claim(t.id)) continue; store.addCoins(t.coins); if (t.item) store.grant(t.item); }
  return got;
}
