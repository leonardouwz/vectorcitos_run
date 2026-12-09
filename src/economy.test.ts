import { expect, test } from "vitest";
import { dayAdjust, daysToGoal, type Profile } from "./economy";
import { ITEMS } from "./cosmetics";

const CATALOG = ITEMS.reduce((n, i) => n + i.price, 0);
const casual: Profile = { minutesPerDay: 20, wpm: 35, streakLen: 5, clean: 0.8, farm: false };
const hardcore: Profile = { minutesPerDay: 120, wpm: 70, streakLen: 12, clean: 0.92, farm: false };
const farmer: Profile = { ...hardcore, farm: true };

test("hoy: quien farmea compra toda la tienda en pocos días (el problema)", () => {
  expect(daysToGoal(farmer, "now", CATALOG)).toBeLessThanOrEqual(3);
});

test("propuesta v1: primer cosmético en la primera sesión, tienda completa en semanas", () => {
  expect(daysToGoal({ ...casual, minutesPerDay: 10 }, "v1", 60)).toBe(1);
  expect(daysToGoal(casual, "v1", CATALOG)).toBeGreaterThanOrEqual(21);
  expect(daysToGoal(casual, "v1", CATALOG)).toBeLessThanOrEqual(90);
  expect(daysToGoal(hardcore, "v1", CATALOG)).toBeGreaterThanOrEqual(10);
  expect(daysToGoal(farmer, "v1", CATALOG)).toBeGreaterThanOrEqual(14);
});

test("tope del día: doble al principio, 25 % pasado el tope", () => {
  expect(dayAdjust(10, 0)).toBe(20);
  expect(dayAdjust(10, 300)).toBe(10);
  expect(dayAdjust(8, 700)).toBe(2);
});

test("tabla para el documento", () => {
  const rows = [["casual 20 min/día", casual], ["intenso 2 h/día", hardcore], ["farmeo 2 h/día", farmer]] as const;
  const lines = rows.map(([n, p]) => `${n}: hoy ${daysToGoal(p, "now", CATALOG)} días · v1 ${daysToGoal(p, "v1", CATALOG)} días`);
  if (process.env.ECON) console.log(`Tienda completa (${CATALOG} monedas)\n${lines.join("\n")}`);
});
