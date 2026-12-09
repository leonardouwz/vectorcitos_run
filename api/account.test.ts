import { beforeEach, expect, test, vi } from "vitest";

const files = new Map<string, string>();
vi.mock("@vercel/blob", () => ({
  put: async (n: string, b: string) => { files.set(n, b); return {}; },
  get: async (n: string) => (files.has(n) ? { statusCode: 200, stream: new Response(files.get(n)).body } : null),
  del: async (n: string) => { files.delete(n); },
}));
import { cleanSnapshot, emptySnapshot, mergeSnapshots, signSession, verifyGoogle, verifySession } from "./_account";
import { POST } from "./account";

const snap = (over: object) => ({ ...emptySnapshot("Ana"), ...over });
beforeEach(() => { files.clear(); process.env.SESSION_SECRET = "s3cret"; process.env.GOOGLE_CLIENT_ID = "cid"; vi.restoreAllMocks(); });

test("fusionar no pierde nada: lo mejor de cada nivel, monedas máximas, cosméticos de los dos", () => {
  const a = snap({ profile: { 1: { stars: 3, wpm: 40, acc: 98 }, 2: { stars: 1, wpm: 20, acc: 90 } }, coins: 500, owned: ["hat"], time: 100, gift: "2026-11-28" });
  const b = snap({ name: "Otra", profile: { 2: { stars: 2, wpm: 25, acc: 91 }, 3: { stars: 1, wpm: 30, acc: 95 } }, coins: 120, owned: ["cape"], worn: { head: "cape" }, time: 90, gift: "2026-11-29" });
  const m = mergeSnapshots(a, b);
  expect(m.name).toBe("Ana");
  expect(Object.keys(m.profile).sort()).toEqual(["1", "2", "3"]);
  expect(m.profile[1].stars).toBe(3);
  expect(m.profile[2].stars).toBe(2);
  expect(m.coins).toBe(500);
  expect(m.owned.sort()).toEqual(["cape", "hat"]);
  expect(m.worn).toEqual({ head: "cape" });
  expect(m.time).toBe(100);
  expect(m.gift).toBe("2026-11-29");
});

test("fusionar también une trofeos, supervivencia y contadores (máximo de cada uno)", () => {
  const m = mergeSnapshots(snap({ trophies: ["a"], survival: [1, 2], stats: { perfect: 3, comboMax: 5 } }), snap({ trophies: ["b", "a"], survival: [2, 9], stats: { perfect: 7 } }));
  expect(m.trophies!.sort()).toEqual(["a", "b"]);
  expect(m.survival!.sort()).toEqual([1, 2, 9]);
  expect(m.stats).toEqual({ perfect: 7, comboMax: 5 });
  const c = cleanSnapshot({ trophies: ["ok", "<mal>"], survival: [3, -1, "x"], stats: { perfect: 4, "a b": 1 } })!;
  expect([c.trophies, c.survival, c.stats]).toEqual([["ok"], [3], { perfect: 4 }]);
});

test("la sesión se firma, caduca y rechaza manipulaciones", () => {
  const t = signSession("g1", "s3cret", 1000);
  expect(verifySession(t, "s3cret", 2000)).toBe("g1");
  expect(verifySession(t, "otra", 2000)).toBeNull();
  expect(verifySession(t, "s3cret", 1000 + 31 * 864e5)).toBeNull();
  expect(verifySession(t.replace(/.$/, "x"), "s3cret", 2000)).toBeNull();
  expect(verifySession(null, "s3cret")).toBeNull();
});

test("limpia lo que manda el cliente: estrellas máximo 3, nada raro", () => {
  const c = cleanSnapshot({ name: "x".repeat(50), profile: { 1: { stars: 99, wpm: -5, acc: 500 }, "<b>": { stars: 1 } }, coins: "mucho", owned: ["ok", "no válido!"] })!;
  expect(c.name).toHaveLength(20);
  expect(c.profile).toEqual({ 1: { stars: 3, wpm: 0, acc: 100 } });
  expect(c.coins).toBe(0);
  expect(c.owned).toEqual(["ok"]);
  expect(cleanSnapshot(null)).toBeNull();
});

test("Google: solo vale un token de este cliente, de Google y sin caducar", async () => {
  const f = (t: object) => (async () => new Response(JSON.stringify(t))) as unknown as typeof fetch;
  const ok = { aud: "cid", iss: "https://accounts.google.com", sub: "123", exp: String(Date.now() / 1000 + 600), name: "Ana" };
  expect(await verifyGoogle("tok", "cid", f(ok))).toMatchObject({ sub: "123" });
  expect(await verifyGoogle("tok", "cid", f({ ...ok, aud: "otro" }))).toBeNull();
  expect(await verifyGoogle("tok", "cid", f({ ...ok, iss: "evil.com" }))).toBeNull();
  expect(await verifyGoogle("tok", "cid", f({ ...ok, exp: "1" }))).toBeNull();
});

test("entrar, volver a sincronizar desde otro dispositivo y borrar la cuenta", async () => {
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ aud: "cid", iss: "accounts.google.com", sub: "g1", exp: String(Date.now() / 1000 + 600), name: "Ana" })));
  const call = (body: object, token?: string) => POST(new Request("https://x/api/account", { method: "POST", headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }));
  const r1 = await (await call({ op: "login", idToken: "t", snapshot: snap({ coins: 300, profile: { 1: { stars: 2, wpm: 30, acc: 95 } } }) })).json();
  expect(r1.snapshot.coins).toBe(300);
  // otro dispositivo, con progreso distinto
  const r2 = await (await call({ op: "login", idToken: "t", snapshot: snap({ name: "Movil", coins: 50, profile: { 2: { stars: 1, wpm: 20, acc: 90 } } }) })).json();
  expect(Object.keys(r2.snapshot.profile).sort()).toEqual(["1", "2"]);
  expect(r2.snapshot.coins).toBe(300);
  const r3 = await (await call({ op: "sync", snapshot: snap({ coins: 400 }) }, r2.session)).json();
  expect(r3.snapshot.coins).toBe(400);
  expect((await call({ op: "sync", snapshot: {} })).status).toBe(401);
  expect((await call({ op: "delete" }, r2.session)).status).toBe(200);
  expect(files.size).toBe(0);
  expect((await call({ op: "sync", snapshot: {} }, r2.session)).status).toBe(401);
});
