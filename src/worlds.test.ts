import { expect, test } from "vitest";
import { levelOpen, UNLOCK_STARS, worldOpen } from "./worlds";

test("los mundos se abren con estrellas, sin pasar por los anteriores", () => {
  expect(worldOpen("easy", 0)).toBe(true);
  expect(worldOpen("medium", UNLOCK_STARS.medium - 1)).toBe(false);
  expect(worldOpen("medium", UNLOCK_STARS.medium)).toBe(true);
  expect(worldOpen("hard", UNLOCK_STARS.hard)).toBe(true); // aunque no se hayan pasado todos los de medio
});

test("dentro de un mundo los niveles son consecutivos", () => {
  const base = { world: "easy" as const, free: false, totalStars: 0 };
  expect(levelOpen({ ...base, index: 0, prevCleared: false })).toBe(true);
  expect(levelOpen({ ...base, index: 2, prevCleared: false })).toBe(false);
  expect(levelOpen({ ...base, index: 2, prevCleared: true })).toBe(true);
});

test("un mundo cerrado cierra todos sus niveles; la práctica es libre", () => {
  expect(levelOpen({ world: "hard", index: 0, free: false, prevCleared: true, totalStars: 3 })).toBe(false);
  expect(levelOpen({ world: "practice", index: 5, free: true, prevCleared: false, totalStars: 0 })).toBe(true);
});
