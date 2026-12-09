import { expect, test } from "vitest";
import { activeSeason, seasonKey, SEASONS } from "./seasons";
import { newlyEarned, seasonTrophy, TROPHIES, visibleTrophies, type TrophyCtx } from "./trophies";
import { ITEMS } from "./cosmetics";
import { forSale } from "./store";

const ctx = (o: Partial<TrophyCtx> = {}): TrophyCtx => ({ stars: 0, cleared: {}, sizes: {}, bestWpm: 0, perfect: 0, comboMax: 1, streakMax: 0, survival: 0, survivalExtreme: 0, owned: 0, stat: () => 0, ...o });

test("temporadas: fechas, cruce de año y clave por edición", () => {
  expect(activeSeason(new Date(2026, 11, 12))?.id).toBe("navidad");
  expect(activeSeason(new Date(2027, 0, 6))?.id).toBe("navidad");
  expect(activeSeason(new Date(2027, 0, 7))).toBeNull();
  expect(seasonKey(SEASONS[0], new Date(2027, 0, 3))).toBe("navidad-2026"); // la de enero es la del año anterior
  expect(activeSeason(new Date(2026, 1, 14))?.id).toBe("sanvalentin");
  expect(activeSeason(new Date(2026, 10, 15))?.id).toBe("aniversario");
});

test("trofeos: ids únicos, se ganan al llegar a la meta y no se repiten", () => {
  expect(new Set(TROPHIES.map((t) => t.id)).size).toBe(TROPHIES.length);
  const d = new Date(2026, 2, 1); // sin temporada
  expect(newlyEarned(ctx(), [], d)).toEqual([]);
  const got = newlyEarned(ctx({ stars: 30, cleared: { easy: 1 } }), [], d).map((t) => t.id);
  expect(got).toEqual(expect.arrayContaining(["first", "stars-30"]));
  expect(newlyEarned(ctx({ stars: 30, cleared: { easy: 1 } }), ["first", "stars-30"], d)).toEqual([]);
});

test("trofeo de Navidad: solo en temporada y su premio existe y no se vende", () => {
  expect(seasonTrophy(new Date(2026, 5, 1))).toBeNull();
  const t = seasonTrophy(new Date(2026, 11, 12))!;
  expect(t.id).toBe("season-navidad-2026");
  expect(visibleTrophies(new Date(2026, 11, 12))[0].id).toBe(t.id);
  const item = ITEMS.find((i) => i.id === t.item)!;
  expect(item.reward).toBe(true);
  expect(forSale(item)).toBe(false);
  expect(t.value(ctx({ stat: (k) => (k === "season:navidad-2026" ? 5 : 0) }))).toBe(5);
});
