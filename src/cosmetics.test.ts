import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { comboCoins, comboTier, coinsFor, giftFor, ITEMS, rarityOf, SLOTS } from "./cosmetics";

test("combo: sube cada 3 palabras limpias, tope x5", () => {
  expect([0, 2, 3, 6, 9, 12, 99].map(comboTier)).toEqual([1, 1, 2, 3, 4, 5, 5]);
  expect([2, 5, 6, 20].map(comboCoins)).toEqual([0, 0, 1, 1]); // 1 moneda por palabra desde x3
  expect(coinsFor({ kind: "level", stars: 1, wpm: 0, score: 0, isBest: false, newStars: 2 })).toBe(2 + 1 + 20);
});

test("monedas y regalo", () => {
  expect(coinsFor({ kind: "level", stars: 3, wpm: 60, score: 0, isBest: false })).toBe(2 + 3 + 3); // repetir da poco
  expect(coinsFor({ kind: "daily", stars: 1, wpm: 40, score: 0, isBest: true })).toBe(2 + 1 + 2 + 20 + 3);
  expect(coinsFor({ kind: "time", stars: 2, wpm: 50, score: 1000, isBest: false })).toBe(2 + 2 + 3 + 4);
  // primera vez con 3 estrellas: Extremo paga el doble que Fácil
  expect(coinsFor({ kind: "level", stars: 3, wpm: 60, score: 0, isBest: true, newStars: 3, diff: "extreme" })).toBe(2 + 3 + 3 + 3 + 48);
  expect(coinsFor({ kind: "level", stars: 3, wpm: 60, score: 0, isBest: true, newStars: 3, diff: "easy" })).toBe(2 + 3 + 3 + 3 + 24);
  expect(giftFor(0)).toBe(15);
  expect(giftFor(99)).toBe(45); // tope a los 10 días
});

test("catálogo: ids únicos y nombres en dos idiomas", () => {
  expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
  for (const i of ITEMS) { expect(SLOTS).toContain(i.slot); expect(i.name.es && i.name.en).toBeTruthy(); expect(i.price).toBeGreaterThan(0); }
});

test("cada color y cada estela traen su dato, y la rareza sube con el precio", () => {
  for (const i of ITEMS.filter((x) => x.slot === "skin")) expect(typeof i.hue).toBe("number");
  for (const i of ITEMS.filter((x) => x.slot === "trail")) expect(i.shape).toBeDefined();
  for (const i of ITEMS.filter((x) => x.slot === "trail")) expect(i.trail).toBeDefined();
  for (const i of ITEMS) { expect(i.blurb.es && i.blurb.en).toBeTruthy(); expect(existsSync(`public/icons/${i.icon}.webp`)).toBe(true); }
  expect([rarityOf(60), rarityOf(150), rarityOf(300), rarityOf(820)]).toEqual(["common", "rare", "epic", "legendary"]);
});

test("títulos y auras traen su dato visual", () => {
  for (const i of ITEMS.filter((x) => x.slot === "title")) expect(i.tint).toHaveLength(2);
  for (const i of ITEMS.filter((x) => x.slot === "aura")) { expect(i.aura?.n).toBeGreaterThan(0); expect(i.aura!.n).toBeLessThanOrEqual(48); }
});

test("el paquete de regalo trae lo exclusivo y toda la Navidad, y esos artículos no se venden", async () => {
  const { GIFT_PACKS, GIFT_FREE } = await import("./cosmetics");
  const pack = GIFT_PACKS["navidad-2026"];
  for (const id of pack) expect(ITEMS.find((i) => i.id === id), id).toBeDefined();
  for (const id of ["cocoamug", "santabeard", "trail-cocoa", "title-regalo"]) { expect(pack).toContain(id); expect(ITEMS.find((i) => i.id === id)!.gift).toBe(true); }
  for (const i of ITEMS.filter((x) => x.season === "navidad")) expect(pack).toContain(i.id);
  expect(GIFT_FREE.has("cocoamug")).toBe(true);
});

test("todas las auras se ven igual de bien: anillo, envoltura y partículas suficientes", () => {
  for (const i of ITEMS.filter((x) => x.slot === "aura")) { expect(i.aura?.ring, i.id).toBe(true); expect(i.aura?.shell, i.id).toBe(true); expect(i.aura!.n, i.id).toBeGreaterThanOrEqual(20); expect(i.aura!.size, i.id).toBeGreaterThanOrEqual(0.15); }
});
