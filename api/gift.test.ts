import { expect, test } from "vitest";
import { checkCode, normalizeCode } from "./_gift.js";

test("el código de la tarjeta canjea el paquete de Navidad, sin importar mayúsculas ni espacios", () => {
  for (const c of ["NAV-WV9A-MLBG", "nav-wv9a-mlbg", " NAV-WV9A-MLBG ", "nav–wv9a–mlbg"]) expect(checkCode(c, new Date("2026-12-14"))).toEqual({ ok: true, pack: "navidad-2026" });
});
test("un código malo o vencido no canjea", () => {
  expect(checkCode("NAV-AAAA-BBBB")).toEqual({ ok: false, error: "invalid" });
  expect(checkCode(42)).toEqual({ ok: false, error: "invalid" });
  expect(checkCode("NAV-WV9A-MLBG", new Date("2027-02-01"))).toEqual({ ok: false, error: "expired" });
  expect(normalizeCode("a b-c")).toBe("AB-C");
});
