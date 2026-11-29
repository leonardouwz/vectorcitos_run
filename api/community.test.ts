import { beforeEach, expect, test, vi } from "vitest";

const files = new Map<string, string>();
vi.mock("@vercel/blob", () => ({
  put: async (n: string, b: string) => { files.set(n, b); return {}; },
  get: async (n: string) => (files.has(n) ? { statusCode: 200, stream: new Response(files.get(n)).body } : null),
  del: async (n: string) => { files.delete(n); },
}));
import { addMark, checkHandle, hasBanned, makeEntry, rank, weekKey } from "./_community";
import { emptySnapshot } from "./_account";
import { POST } from "./account";
import { GET } from "./players";

beforeEach(() => { files.clear(); process.env.SESSION_SECRET = "s3cret"; process.env.GOOGLE_CLIENT_ID = "cid"; vi.restoreAllMocks(); });

test("nombre público: forma, palabras prohibidas con trampas simples y reservados", () => {
  expect(checkHandle("Ana_22")).toEqual({ ok: true, handle: "Ana_22" });
  expect(checkHandle("ab")).toMatchObject({ ok: false, error: "invalid" });
  expect(checkHandle("con espacio")).toMatchObject({ ok: false, error: "invalid" });
  expect(checkHandle("admin")).toMatchObject({ ok: false, error: "reserved" });
  expect(checkHandle("Pvta".replace("v", "u"))).toMatchObject({ ok: false, error: "banned" });
  expect(checkHandle("m13rd4")).toMatchObject({ ok: false, error: "banned" });
  expect(checkHandle("F_u_c_k")).toMatchObject({ ok: false, error: "banned" }); // los guiones bajos no esconden la palabra
  expect(hasBanned("f_u_c_k")).toBe(true);
  expect(hasBanned("Mariposa")).toBe(false);
});

test("semana ISO y perfil público: estrellas, puntos de la semana y último nivel", () => {
  expect(weekKey(Date.UTC(2026, 10, 30))).toBe("2026-W49");
  expect(weekKey(Date.UTC(2026, 0, 1))).toBe("2026-W01");
  const now = Date.UTC(2026, 10, 30, 12);
  const s = { ...emptySnapshot("Ana"), worn: { head: "hat" }, profile: { 1: { stars: 3, wpm: 40, acc: 100 }, 2: { stars: 1, wpm: 20, acc: 90 } },
    history: [{ id: 1, ts: now - 1000, stars: 3, wpm: 40, acc: 100, errors: 0, secs: 10, miss: {} }, { id: 2, ts: now - 864e5 * 20, stars: 1, wpm: 99, acc: 100, errors: 0, secs: 10, miss: {} }] };
  const e = makeEntry("Ana", "g1", s, now);
  expect(e).toMatchObject({ h: "Ana", stars: 4, total: 58, last: 1, wk: { k: "2026-W49", s: 40 } });
});

test("rankings: semana solo cuenta la actual; marcas de nivel sin repetir jugador", () => {
  const now = Date.UTC(2026, 10, 30), k = weekKey(now);
  const mk = (h: string, stars: number, wk: number, kk = k) => ({ h, o: h, worn: {}, stars, total: stars, last: 1, wk: { k: kk, s: wk }, t: 1 });
  const all = [mk("a", 10, 5), mk("b", 30, 0), mk("c", 20, 9, "2026-W01")];
  expect(rank(all, "all", now).map((r) => r.e.h)).toEqual(["b", "c", "a"]);
  expect(rank(all, "week", now).map((r) => r.e.h)).toEqual(["a"]);
  let m = addMark([], { h: "Ana", s: 50, w: 50, a: 100 });
  m = addMark(m, { h: "ana", s: 40, w: 40, a: 100 });
  m = addMark(m, { h: "Beto", s: 60, w: 60, a: 100 });
  expect(m.map((x) => x.h)).toEqual(["Beto", "Ana"]);
});

test("flujo completo: entrar, elegir nombre, publicar, ver rankings, seguir y borrar", async () => {
  const user = (sub: string) => vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ aud: "cid", iss: "accounts.google.com", sub, exp: String(Date.now() / 1000 + 600), name: "X" })));
  const call = (body: object, token?: string) => POST(new Request("https://x/api/account", { method: "POST", headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }));
  const get = (qs: string, token?: string) => GET(new Request(`https://x/api/players?${qs}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }));
  const snap = { ...emptySnapshot("Ana"), profile: { 1: { stars: 3, wpm: 40, acc: 100 } }, worn: {} };
  user("g1");
  const a = await (await call({ op: "login", idToken: "t", snapshot: snap })).json();
  expect((await call({ op: "handle", handle: "mierda" }, a.session)).status).toBe(400);
  expect((await call({ op: "handle", handle: "AnaRun" }, a.session)).status).toBe(200);
  const sy = await (await call({ op: "sync", snapshot: snap }, a.session)).json();
  expect(sy.account.handle).toBe("AnaRun");
  // otro jugador no puede usar el mismo nombre
  user("g2");
  const b = await (await call({ op: "login", idToken: "t", snapshot: { ...snap, name: "Beto", profile: { 1: { stars: 2, wpm: 50, acc: 90 } } } })).json();
  expect((await call({ op: "handle", handle: "anarun" }, b.session)).status).toBe(409);
  expect((await call({ op: "handle", handle: "Beto_1" }, b.session)).status).toBe(200);
  const all = await (await get("board=all")).json();
  expect(all.rows.map((r: { h: string }) => r.h)).toEqual(["AnaRun", "Beto_1"]);
  expect(all.rows[0]).not.toHaveProperty("o");
  const lv = await (await get("level=1")).json();
  expect(lv.marks.map((m: { h: string; s: number }) => `${m.h}:${m.s}`)).toEqual(["AnaRun:40", "Beto_1:45"].sort((x, y) => Number(y.split(":")[1]) - Number(x.split(":")[1])));
  expect((await (await get("h=anarun")).json()).player.stars).toBe(3);
  expect((await get("h=nadie")).status).toBe(404);
  // seguir
  await call({ op: "follow", handle: "AnaRun" }, b.session);
  const f = await (await get("board=following", b.session)).json();
  expect(f.rows.map((r: { h: string }) => r.h)).toEqual(["AnaRun"]);
  expect((await get("board=following")).status).toBe(401);
  // borrar cuenta: sale del ranking
  await call({ op: "delete" }, b.session);
  expect((await (await get("board=all")).json()).rows.map((r: { h: string }) => r.h)).toEqual(["AnaRun"]);
});
