import { expect, test } from "vitest";
import { LEVELS } from "./content";

test("contenido: ids únicos, dos idiomas y dificultad creciente", () => {
  expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  for (const l of LEVELS) {
    expect(l.text.es.length).toBeGreaterThan(3);
    expect(l.text.en.length).toBeGreaterThan(3);
    expect(l.text.es).not.toMatch(/\s{2,}|^\s|\s$/); // un espacio doble haría imposible el nivel
    expect(l.text.en).not.toMatch(/\s{2,}|^\s|\s$/);
  }
  const avg = (d: string) => { const a = LEVELS.filter((l) => l.diff === d); return a.reduce((n, l) => n + l.text.es.length, 0) / a.length; };
  for (const d of ["easy", "medium", "hard"]) expect(LEVELS.filter((l) => l.diff === d).length).toBeGreaterThanOrEqual(30);
  // los niveles añadidos después (del 11.º en adelante) usan ids 1001…, 2001…, 3001… para no chocar con los demás mundos
  expect(LEVELS.filter((l) => l.diff === "easy")[10].id).toBe(1001);
  expect(LEVELS.filter((l) => l.diff === "hard")[10].id).toBe(3001);
  expect(avg("easy")).toBeLessThan(avg("medium"));
  expect(avg("medium")).toBeLessThan(avg("hard"));
  // los niveles que ya existían conservan su número
  expect(LEVELS.filter((l) => l.diff === "easy").slice(0, 6).map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6]);
  // mapas de la v1.0.0: muy fácil (4001…) antes de fácil y extremo (5001…) después de difícil, cada uno con 30 niveles
  expect(LEVELS[0].id).toBe(4001);
  expect(LEVELS.filter((l) => l.diff === "veryEasy").length).toBe(30);
  expect(LEVELS.filter((l) => l.diff === "extreme").map((l) => l.id).slice(0, 2)).toEqual([5001, 5002]);
  expect(avg("veryEasy")).toBeLessThan(avg("easy"));
  expect(avg("hard")).toBeLessThan(avg("extreme"));
  // solo caracteres que se pueden escribir con un teclado normal (nada de « » ° “ ”)
  for (const l of LEVELS) expect(l.text.es + l.text.en).not.toMatch(/[«»°“”‘’…–—]/);
  expect(LEVELS.find((l) => l.diff === "medium")!.id).toBe(11);
  expect(LEVELS.find((l) => l.diff === "hard")!.id).toBe(21);
});

import { applyCustom, factoryLevels } from "./content";
test("niveles personalizados: cambiar, ocultar y añadir", () => {
  const n = LEVELS.length;
  applyCustom([{ id: 1, diff: "easy", es: "Texto nuevo.", en: "New text." }, { id: 2, diff: "easy", es: "", en: "", hidden: true }, { id: 250, diff: "easy", es: "Otro nivel.", en: "Another level." }]);
  expect(LEVELS.find((l) => l.id === 1)!.text.es).toBe("Texto nuevo.");
  expect(LEVELS.some((l) => l.id === 2)).toBe(false);
  expect(LEVELS.length).toBe(n); // uno oculto, uno añadido
  const easy = LEVELS.filter((l) => l.diff === "easy");
  expect(easy[easy.length - 1].id).toBe(250);
  expect(easy.map((l) => l.n)).toEqual(easy.map((_, i) => i + 1));
  applyCustom([]);
  expect(LEVELS.map((l) => l.id)).toEqual(factoryLevels().map((l) => l.id));
});
