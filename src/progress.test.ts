// Que nadie pierda progreso: migración de la v0.9 a la v1 y cuenta de Google (varios dispositivos, cuenta nueva, cerrar sesión).
// Cada «dispositivo» tiene su propio almacenamiento local y sus propios módulos; el servidor es el real (api/account.ts) con Blob simulado.
import { beforeEach, expect, test, vi } from "vitest";

const files = new Map<string, string>();
vi.mock("@vercel/blob", () => ({
  put: async (n: string, b: string) => { files.set(n, b); return {}; },
  get: async (n: string) => (files.has(n) ? { statusCode: 200, stream: new Response(files.get(n)).body } : null),
  del: async (n: string) => { files.delete(n); },
}));
import { GET, POST } from "../api/account";
import { LEVELS } from "./content";
import { ITEMS } from "./cosmetics";

const KEY = "vectorcitos-run:v2";
const mkStorage = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
};
type Storage = ReturnType<typeof mkStorage>;
interface Device { ls: Storage; store: typeof import("./store").store; account: typeof import("./account"); awards: typeof import("./awards") }
/** Enciende un dispositivo (con lo que ya tuviera guardado) cargando los módulos desde cero, como al abrir el juego. */
async function boot(saved?: object | string, ls = mkStorage(saved === undefined ? {} : { [KEY]: typeof saved === "string" ? saved : JSON.stringify(saved) })): Promise<Device> {
  vi.resetModules();
  vi.stubGlobal("localStorage", ls);
  const d = { ls, store: (await import("./store")).store, account: await import("./account"), awards: await import("./awards") } as Device;
  return d;
}
/** Cambia de dispositivo: lo que cada uno guarda va a su propio almacenamiento. */
const use = (d: Device) => { vi.stubGlobal("localStorage", d.ls); return d; };

beforeEach(() => {
  files.clear(); process.env.SESSION_SECRET = "s3cret"; process.env.GOOGLE_CLIENT_ID = "cid";
  vi.stubGlobal("window", { setTimeout: () => 0 }); // la sincronización automática (4 s) no se dispara sola en las pruebas
  vi.stubGlobal("fetch", async (url: unknown, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith("https://oauth2.googleapis.com")) return new Response(JSON.stringify({ aud: "cid", iss: "accounts.google.com", sub: new URL(u).searchParams.get("id_token"), exp: String(Date.now() / 1000 + 600), name: "Ana" }));
    if (u.startsWith("/api/account")) return init?.method === "POST" ? POST(new Request("https://x" + u, init as RequestInit)) : GET();
    return new Response("{}", { status: 404 });
  });
});

const HEAD = ITEMS.filter((i) => i.slot === "head" && !i.reward && !i.season && !i.admin && i.price > 0).sort((a, b) => a.price - b.price);
const cheap = HEAD[0], mid = HEAD[1];
const stars = (n: number) => ({ stars: n, wpm: 30 + n * 10, acc: 95 });
/** Lo que se compara entre dispositivos (sin ajustes de la aplicación). */
const core = (s: ReturnType<Device["store"]["snapshot"]>) => ({ profile: s.profile, coins: s.coins, owned: [...s.owned].sort(), trophies: [...(s.trophies ?? [])].sort(), time: s.time, daily: s.daily, stats: s.stats });

// ---------------- Migración de la v0.9 (y anteriores) ----------------
// Niveles de la v0.9 tomados de producción: la misma dificultad y numeración que hoy, o el progreso guardado apuntaría a otro nivel.
const V09 = { easy: [...Array(10)].map((_, i) => 1 + i).concat([...Array(20)].map((_, i) => 1001 + i)), medium: [...Array(10)].map((_, i) => 11 + i).concat([...Array(20)].map((_, i) => 2001 + i)), hard: [...Array(10)].map((_, i) => 21 + i).concat([...Array(20)].map((_, i) => 3001 + i)) };

test("los niveles de la v0.9 siguen existiendo con el mismo id y la misma dificultad", () => {
  for (const [diff, ids] of Object.entries(V09)) for (const id of ids) expect(LEVELS.find((l) => l.id === id)?.diff, `nivel ${id}`).toBe(diff);
  for (let id = 101; id <= 110; id++) expect(LEVELS.find((l) => l.id === id)?.diff).toBe("practice");
});

/** Guardado tal como lo escribía la v0.9: sin trofeos, supervivencia ni contadores. Un jugador veterano. */
const legacy = () => ({
  lang: "es", muted: false, music: true, current: "Ana", help: true,
  profiles: { Ana: Object.fromEntries([...V09.easy, ...V09.medium].map((id, i) => [id, { stars: i % 3 === 0 ? 3 : 2, wpm: 25 + (i % 40), acc: 94 }])), Luis: { 1: { stars: 1, wpm: 20, acc: 90 } } },
  history: { Ana: [...Array(25)].map((_, i) => ({ id: 1 + (i % 10), ts: 1700000000000 + i * 1000, stars: 2, wpm: 40 + i, acc: 96, errors: i % 3, secs: 30, miss: { a: i } })) },
  time: { Ana: 123 }, daily: { Ana: { streak: 5, last: "2026-11-27", days: { "2026-11-27": { stars: 3, wpm: 50, acc: 97 } } } },
  online: { Ana: { pid: "abc", on: false, room: "" } }, guideSeen: { Ana: true },
  coins: { Ana: 210 }, owned: { Ana: [cheap.id, mid.id] }, worn: { Ana: { head: mid.id } }, gift: { Ana: "2026-11-27" },
});

test("migración v0.9 → v1: todo lo guardado se conserva y los trofeos se cobran una sola vez", async () => {
  const old = legacy();
  const d = await boot(old);
  const before = d.store.snapshot();
  expect(before).toMatchObject({ name: "Ana", coins: 210, owned: [cheap.id, mid.id], worn: { head: mid.id }, time: 123, gift: "2026-11-27", trophies: [], survival: [], stats: {} });
  expect(before.profile).toEqual(old.profiles.Ana);
  expect(before.history).toEqual(old.history.Ana);
  expect(before.daily).toEqual(old.daily.Ana);
  expect(d.store.names.sort()).toEqual(["Ana", "Luis"]); // el otro jugador del dispositivo tampoco se pierde
  expect(d.store.guideSeen).toBe(true);

  const got = d.awards.awardTrophies();
  expect(got.length).toBeGreaterThan(5); // un veterano recibe varios trofeos de golpe
  const prize = got.reduce((n, t) => n + t.coins, 0);
  const after = d.store.snapshot();
  expect(after.coins).toBe(210 + prize); // las monedas del premio se suman UNA vez, sin pisar las que ya tenía
  expect([...(after.trophies ?? [])].sort()).toEqual(got.map((t) => t.id).sort());
  expect(after.profile).toEqual(before.profile); expect(after.history).toEqual(before.history); expect(after.worn).toEqual(before.worn);
  const rewards = got.flatMap((t) => (t.item ? [t.item] : []));
  expect([...after.owned].sort()).toEqual([...before.owned, ...rewards].sort()); // solo se añaden premios, nunca se quita un cosmético

  // volver a cobrar no da nada más, ni siquiera tras cerrar y abrir el juego
  expect(d.awards.awardTrophies()).toEqual([]);
  expect(d.store.snapshot().coins).toBe(210 + prize);
  const reopened = await boot(undefined, d.ls);
  expect(reopened.awards.awardTrophies()).toEqual([]);
  expect(reopened.store.snapshot()).toEqual(after);
  console.log(`veterano de ejemplo: ${got.length} trofeos y ${prize} monedas de golpe`);
});

test("guardados muy antiguos, vacíos o estropeados no rompen el juego ni pierden lo que se pueda leer", async () => {
  const tiny = await boot({ current: "Eva", profiles: { Eva: { 1: { stars: 3, wpm: 50, acc: 99 } } } }); // solo lo básico (sin monedas, historial, etc.)
  expect(tiny.store.snapshot()).toMatchObject({ name: "Eva", coins: 0, owned: [], trophies: [] });
  expect(tiny.store.best(1)).toEqual({ stars: 3, wpm: 50, acc: 99 });
  expect(tiny.awards.awardTrophies().map((t) => t.id)).toContain("first");
  const broken = await boot("{esto no es json");
  expect(broken.store.snapshot().coins).toBe(0);
  broken.store.login("Nuevo"); broken.store.addCoins(5);
  expect(broken.store.coins).toBe(5);
});

// ---------------- Cuenta de Google ----------------
async function veteran(name = "Ana") {
  const d = await boot(); d.store.login(name);
  d.store.record(1, stars(3)); d.store.record(2, stars(2)); d.store.addCoins(600);
  d.store.buy(mid.id); d.awards.awardTrophies();
  d.store.addRun({ id: 1, ts: 1700000000000, ...stars(3), errors: 0, secs: 20, miss: {} });
  return d;
}

test("sin cuenta y luego inicia sesión: se sube todo y lo local queda igual", async () => {
  const a = await veteran();
  const before = a.store.snapshot();
  expect(a.account.linked()).toBe(false);
  expect(await a.account.login("g1")).toBe(true);
  expect(a.account.linked()).toBe(true);
  expect(a.store.snapshot()).toEqual(before); // ni más ni menos monedas, trofeos, cosméticos ni récords
  const server = JSON.parse([...files.values()][0]).snapshot;
  expect(core(server)).toEqual(core(before));
  expect(server.worn).toEqual(before.worn);
});

test("mismo usuario en 2 dispositivos con progreso distinto: los dos acaban con la unión, sin duplicar monedas", async () => {
  const a = await veteran(); await a.account.login("g1");
  const b = await boot(); b.store.login("Ana");
  b.store.record(3, stars(3)); b.store.record(2, stars(3)); b.store.addCoins(300); b.store.buy(cheap.id); b.awards.awardTrophies();
  const aEarned = 600, aPaid = mid.price, bEarned = 300, bPaid = cheap.price;
  const aTrophyCoins = a.store.snapshot().coins - (aEarned - aPaid), bTrophyCoins = b.store.snapshot().coins - (bEarned - bPaid);
  use(b); await b.account.login("g1");
  const unionCoins = Math.max(aEarned + aTrophyCoins, bEarned + bTrophyCoins) - aPaid - bPaid; // lo ganado (el mayor) − lo gastado en todo lo comprado
  expect(b.store.snapshot().coins).toBe(unionCoins);
  expect(Object.keys(b.store.snapshot().profile).sort()).toEqual(["1", "2", "3"]);
  expect(b.store.best(2)?.stars).toBe(3); // el mejor de cada nivel
  expect([...b.store.snapshot().owned].sort()).toEqual([cheap.id, mid.id].sort());
  use(a); expect(await a.account.sync()).toBe(true);
  expect(core(a.store.snapshot())).toEqual(core(b.store.snapshot())); // el primer dispositivo recibe lo del segundo
  use(b); expect(await b.account.sync()).toBe(true);
  expect(core(b.store.snapshot())).toEqual(core(a.store.snapshot())); // y sincronizar otra vez no cambia nada
  expect(b.store.snapshot().coins).toBe(unionCoins);
});

test("dispositivo nuevo y vacío: descarga el mismo progreso, y sincronizar en blanco no pisa la cuenta", async () => {
  const a = await veteran(); await a.account.login("g1");
  const want = core(a.store.snapshot());
  const c = await boot(); // sin jugador ni nada
  expect(await c.account.login("g1")).toBe(true);
  expect(core(c.store.snapshot())).toEqual(want);
  expect(c.store.snapshot().name).toBe("Ana");
  expect(c.store.best(1)?.stars).toBe(3);
  expect(await c.account.sync()).toBe(true);
  use(a); expect(await a.account.sync()).toBe(true);
  expect(core(a.store.snapshot())).toEqual(want); // la cuenta sigue entera
  expect(core(JSON.parse([...files.values()][0]).snapshot)).toEqual(want);
});

test("gastar monedas estando con la cuenta no se «devuelve» al sincronizar", async () => {
  const a = await veteran(); await a.account.login("g1");
  const afterBuy = (() => { a.store.addCoins(0); a.store.buy(cheap.id); return a.store.coins; })();
  expect(afterBuy).toBeLessThan(600);
  expect(await a.account.sync()).toBe(true);
  expect(a.store.coins).toBe(afterBuy);
  expect(await a.account.sync()).toBe(true);
  expect(a.store.coins).toBe(afterBuy);
  expect(a.store.owns(cheap.id)).toBe(true);
});

test("cerrar sesión: lo local se queda, se sigue jugando, y volver a entrar no duplica nada", async () => {
  const a = await veteran(); await a.account.login("g1");
  const before = a.store.snapshot();
  a.account.logout();
  expect(a.account.linked()).toBe(false);
  expect(await a.account.sync()).toBe(false); // sin sesión no sube nada, pero tampoco falla
  expect(a.store.snapshot()).toEqual(before);
  a.store.record(4, stars(2)); a.store.addCoins(50); // sigue jugando sin cuenta
  expect(await a.account.login("g1")).toBe(true); // vuelve a entrar con la misma cuenta
  expect(a.store.best(4)?.stars).toBe(2); // lo jugado sin cuenta se une
  expect(a.store.snapshot().coins).toBe(before.coins + 50); // ni se pierden ni se duplican monedas
  expect(a.store.snapshot().trophies).toEqual(before.trophies);
  expect(files.size).toBe(1);
});

test("veteranos de la v0.9 en dos dispositivos: los trofeos y sus monedas no se cobran dos veces", async () => {
  const a = await boot(legacy()), b = await boot(legacy());
  use(a); const got = a.awards.awardTrophies(); const prize = got.reduce((n, t) => n + t.coins, 0);
  await a.account.login("g1");
  use(b); await b.account.login("g1"); // el segundo todavía no había cobrado: recibe los trofeos ya cobrados
  expect(b.awards.awardTrophies()).toEqual([]);
  expect(b.store.snapshot().coins).toBe(210 + prize);
  // ahora cada uno cobra por su lado antes de entrar (sin sincronizar): tampoco se suma dos veces
  files.clear();
  const c = await boot(legacy()), e = await boot(legacy());
  use(c); c.awards.awardTrophies(); await c.account.login("g2");
  use(e); e.awards.awardTrophies(); await e.account.login("g2");
  expect(e.store.snapshot().coins).toBe(210 + prize);
  use(c); await c.account.sync();
  expect(core(c.store.snapshot())).toEqual(core(e.store.snapshot()));
  expect(c.store.snapshot().coins).toBe(210 + prize);
});

test("un veterano de la v0.9 no queda bloqueado en el mapa nuevo: sigue desde donde estaba", async () => {
  const d = await boot(legacy()); // pasó los 60 niveles de Fácil e Intermedio
  for (const id of [...V09.easy, ...V09.medium]) expect(d.store.unlocked(id), `nivel ${id}`).toBe(true);
  expect(d.store.unlocked(21)).toBe(true); // el primero de Difícil
  expect(d.store.worldOpen("hard")).toBe(true);
  expect(d.store.unlocked(4001)).toBe(true); // y el mapa nuevo «Muy fácil» está abierto desde el principio
});

test("si el nombre del jugador en la cuenta es otro, el progreso local se une a la cuenta y no se borra", async () => {
  const web = await boot(); web.store.login("Luis"); web.store.record(2, stars(3)); web.store.addCoins(100);
  await web.account.login("g1");
  const eva = await boot(); eva.store.login("Eva"); eva.store.record(1, stars(2)); eva.store.addCoins(40);
  expect(await eva.account.login("g1")).toBe(true);
  expect(eva.store.current).toBe("Luis"); // pasa a usar el nombre de la cuenta…
  expect(Object.keys(eva.store.snapshot().profile).sort()).toEqual(["1", "2"]); // …con todo lo de los dos
  expect(eva.store.snapshot().coins).toBe(100);
  expect(eva.store.names).toContain("Eva"); // y el jugador local «Eva» sigue ahí
  expect(eva.store.best(1)?.stars).toBe(2);
});

// ---------------- Pantalla de inicio: qué se le ofrece a cada persona ----------------
test("inicio: sin nada en el dispositivo, con progreso sin cuenta, y ya vinculado", async () => {
  const st = (d: Device) => d.account.startState(d.account.linked(), d.store.names.length > 0);
  const nuevo = await boot();
  expect(st(nuevo)).toBe("empty"); // puede ser nuevo o alguien con cuenta: se ofrece crear jugador o iniciar sesión
  const veterano = await boot(legacy());
  expect(st(veterano)).toBe("local"); // ya juega aquí sin Google: se le ofrece guardar su progreso, no se le dice «eres nuevo»
  await veterano.account.login("g1");
  expect(st(veterano)).toBe("linked"); // ya vinculado: no se le pide nada
  veterano.account.logout();
  expect(st(veterano)).toBe("local"); // al cerrar sesión el progreso sigue aquí y se le vuelve a ofrecer guardarlo
});

test("«¿Ya tienes una cuenta?» en un dispositivo vacío recupera el progreso sin crear un jugador nuevo", async () => {
  const a = await veteran(); await a.account.login("g1");
  const c = await boot();
  expect(c.store.names).toEqual([]);
  expect(await c.account.login("g1")).toBe(true);
  expect(c.store.names).toEqual(["Ana"]); // un solo jugador: el de la cuenta
  expect(c.store.current).toBe("Ana");
  expect(c.store.guideSeen).toBe(true); // y no se le repite la guía
  expect(core(c.store.snapshot())).toEqual(core(a.store.snapshot()));
});

test("cuenta de Google nueva en un dispositivo vacío: el jugador se llama como en Google, no «Jugador»", async () => {
  const c = await boot();
  expect(await c.account.login("g-nueva")).toBe(true);
  expect(c.store.current).toBe("Ana"); // el nombre de Google de la prueba
  expect(c.store.snapshot().coins).toBe(0);
});

test("regalo de Navidad: se canjea una sola vez, no cambia las monedas, no cuenta como gastado y llega a los otros dispositivos", async () => {
  const { GIFT_PACKS } = await import("./cosmetics");
  const a = await veteran(); await a.account.login("g1");
  const coins = a.store.coins;
  const got = a.store.redeemPack("navidad-2026");
  expect(got.length).toBeGreaterThan(10);
  expect(a.store.redeemPack("navidad-2026")).toEqual([]); // segunda vez: nada nuevo
  expect(a.store.redeemPack("no-existe")).toEqual([]);
  for (const id of GIFT_PACKS["navidad-2026"]) { expect(a.store.owns(id)).toBe(true); expect(Object.keys(a.store.snapshot().paid ?? {})).not.toContain(id); }
  expect(a.store.coins).toBe(coins);
  expect(await a.account.sync()).toBe(true);
  expect(a.store.coins).toBe(coins);
  const b = await boot(); await b.account.login("g1"); await b.account.sync();
  for (const id of GIFT_PACKS["navidad-2026"]) expect(b.store.owns(id)).toBe(true);
});

test("comprar cosméticos de cualquier tipo: siguen siendo tuyos y puestos tras recargar y tras sincronizar (con cuenta y sin ella)", async () => {
  const { SLOTS } = await import("./cosmetics");
  for (const linked of [false, true]) {
    const a = await veteran(); if (linked) await a.account.login("g-" + linked);
    a.store.addCoins(20000);
    const bought: [string, string][] = [];
    for (const slot of SLOTS) {
      const it = ITEMS.find((i) => i.slot === slot && !i.reward && !i.season && !i.admin && !a.store.owns(i.id))!;
      expect(a.store.buy(it.id), `${slot}:${it.id}`).toBe(true); bought.push([slot, it.id]);
    }
    const coins = a.store.coins;
    const check = (d: Device, when: string) => { use(d); for (const [slot, id] of bought) { expect(d.store.owns(id), `${when} owns ${id}`).toBe(true); expect(d.store.worn[slot as keyof typeof d.store.worn], `${when} worn ${slot}`).toBe(id); } expect(d.store.coins, `${when} coins`).toBe(coins); };
    check(a, "tras comprar");
    if (linked) { expect(await a.account.sync()).toBe(true); check(a, "tras sincronizar"); expect(await a.account.sync()).toBe(true); check(a, "tras sincronizar 2"); }
    const reloaded = await boot(undefined, a.ls);
    check(reloaded, "tras recargar");
    if (linked) { await reloaded.account.sync(); check(reloaded, "recargado y sincronizado"); const b = await boot(); await b.account.login("g-" + linked); await b.account.sync(); check(b, "otro dispositivo"); }
  }
});
