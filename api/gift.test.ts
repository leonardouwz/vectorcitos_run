import { beforeEach, expect, test, vi } from "vitest";

const files = new Map<string, string>();
vi.mock("@vercel/blob", () => ({
  put: async (n: string, b: string) => { files.set(n, b); return {}; },
  get: async (n: string) => (files.has(n) ? { statusCode: 200, stream: new Response(files.get(n)).body } : null),
}));
import { checkCode, normalizeCode } from "./_gift.js";
import { POST } from "./gift";

beforeEach(() => files.clear());
const redeem = (code: string, device: string) => POST(new Request("https://x/api/gift", { method: "POST", body: JSON.stringify({ code, device }) })).then(async (r) => ({ status: r.status, ...(await r.json()) as object }));

test("el código de la tarjeta canjea el paquete de Navidad, sin importar mayúsculas ni espacios", () => {
  for (const c of ["NAV-WV9A-MLBG", "nav-wv9a-mlbg", " NAV-WV9A-MLBG ", "nav–wv9a–mlbg"]) expect(checkCode(c, new Date("2026-12-14"))).toMatchObject({ ok: true, pack: "navidad-2026" });
});
test("un código malo o vencido no canjea", () => {
  expect(checkCode("NAV-AAAA-BBBB")).toEqual({ ok: false, error: "invalid" });
  expect(checkCode(42)).toEqual({ ok: false, error: "invalid" });
  expect(checkCode("NAV-WV9A-MLBG", new Date("2027-02-01"))).toEqual({ ok: false, error: "expired" });
  expect(normalizeCode("a b-c")).toBe("AB-C");
});

test("el código se puede canjear en 10 dispositivos; el mismo dispositivo repite sin gastar otro uso; el undécimo no entra", async () => {
  for (let i = 0; i < 10; i++) expect(await redeem("NAV-WV9A-MLBG", `dispositivo-${i}`)).toMatchObject({ status: 200, ok: true, pack: "navidad-2026", left: 9 - i });
  expect(await redeem("NAV-WV9A-MLBG", "dispositivo-3")).toMatchObject({ status: 200, ok: true, left: 0 }); // ya lo tenía: entra otra vez
  expect(await redeem("NAV-WV9A-MLBG", "dispositivo-11")).toMatchObject({ status: 409, error: "full" });
  expect(await redeem("NAV-AAAA-BBBB", "dispositivo-12")).toMatchObject({ status: 404, error: "invalid" });
  expect(await redeem("NAV-WV9A-MLBG", "x")).toMatchObject({ status: 400 }); // sin identificador de dispositivo válido
});
