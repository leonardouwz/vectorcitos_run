import { expect, test } from "vitest";
import { drillText, weakest } from "./drill";

test("elige las letras más falladas y palabras que las contienen", () => {
  expect(weakest({ " ": 9, s: 4, r: 2, a: 1, z: 3 })).toEqual(["s", "z", "r"]);
  const t = drillText({ ñ: 3 }, ["El niño sueña con la montaña.", "Nada más."]);
  expect(t.split(" ").sort()).toEqual(["montaña", "niño", "sueña"]);
  expect(drillText({}, ["hola"])).toBe("");
});
