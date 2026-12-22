import { createHmac, timingSafeEqual } from "node:crypto";

/** Progreso de un jugador: lo que se guarda en la cuenta y se fusiona entre dispositivos. */
export interface Best { stars: number; wpm: number; acc: number }
export interface Run extends Best { id: number; ts: number; errors: number; secs: number; miss: Record<string, number> }
export interface DayResult { stars: number; wpm: number; acc: number }
export interface Snapshot {
  name: string;
  profile: Record<string, Best>;
  history: Run[];
  time: number;
  daily: { streak: number; last: string; days: Record<string, DayResult> };
  coins: number;
  owned: string[];
  worn: Record<string, string>;
  gift: string;
  /** Lo que costó cada cosmético comprado (los premios de trofeo no cuentan). Con esto las monedas se fusionan como «ganadas − gastadas». */
  paid?: Record<string, number>;
  /** v1.0.0: trofeos cobrados, niveles superados en supervivencia y contadores. */
  trophies?: string[];
  survival?: number[];
  stats?: Record<string, number>;
}
export const emptySnapshot = (name = ""): Snapshot => ({ name, profile: {}, history: [], time: 0, daily: { streak: 0, last: "", days: {} }, coins: 0, owned: [], worn: {}, gift: "" });

const better = (a: Best, b: Best) => (a.stars !== b.stars ? a.stars > b.stars : a.wpm !== b.wpm ? a.wpm > b.wpm : a.acc >= b.acc);

/**
 * Une dos progresos sin perder nada: lo mejor de cada nivel, monedas máximas, cosméticos de ambos,
 * y de lo puesto manda `local` (el dispositivo en uso). El nombre es el de la cuenta (`remote`) si ya tenía progreso.
 */
export function mergeSnapshots(remote: Snapshot, local: Snapshot): Snapshot {
  const profile: Record<string, Best> = { ...remote.profile };
  for (const [id, b] of Object.entries(local.profile)) if (!profile[id] || !better(profile[id], b)) profile[id] = b;
  const seen = new Set<number>(), history: Run[] = [];
  for (const r of [...remote.history, ...local.history].sort((x, y) => x.ts - y.ts)) if (!seen.has(r.ts)) { seen.add(r.ts); history.push(r); }
  const days: Record<string, DayResult> = { ...remote.daily.days };
  for (const [d, r] of Object.entries(local.daily.days)) { const o = days[d]; if (!o || r.stars > o.stars || (r.stars === o.stars && r.wpm > o.wpm)) days[d] = r; }
  const dailyWin = local.daily.last > remote.daily.last ? local.daily : remote.daily;
  const owned = [...new Set([...remote.owned, ...local.owned])];
  // Monedas: «máximo» deshacía las compras (480 → 600 en la siguiente sincronización). Se une lo GANADO (saldo + gastado, el mayor de los dos)
  // y se descuenta lo gastado en todo lo comprado en cualquiera de los dos: gastar es permanente y nunca se duplica.
  const sum = (p?: Record<string, number>) => Object.values(p ?? {}).reduce((a, b) => a + b, 0);
  const paid: Record<string, number> = { ...remote.paid };
  for (const [id, n] of Object.entries(local.paid ?? {})) paid[id] = Math.max(paid[id] ?? 0, n);
  const earned = Math.max(remote.coins + sum(remote.paid), local.coins + sum(local.paid));
  // "" = hueco vaciado a propósito: gana sobre lo que tenga la nube (antes al quitarse algo, la nube lo volvía a poner)
  const worn = Object.fromEntries(Object.entries({ ...remote.worn, ...local.worn }).filter(([, id]) => id === "" || owned.includes(id)));
  return {
    name: remote.name || local.name, profile, history: history.slice(-200), time: Math.max(remote.time, local.time),
    daily: { streak: dailyWin.streak, last: dailyWin.last, days }, coins: Math.max(0, earned - sum(paid)), paid, owned, worn,
    gift: remote.gift > local.gift ? remote.gift : local.gift,
    trophies: [...new Set([...(remote.trophies ?? []), ...(local.trophies ?? [])])],
    survival: [...new Set([...(remote.survival ?? []), ...(local.survival ?? [])])],
    stats: Object.fromEntries([...new Set([...Object.keys(remote.stats ?? {}), ...Object.keys(local.stats ?? {})])].map((k) => [k, Math.max(remote.stats?.[k] ?? 0, local.stats?.[k] ?? 0)])),
  };
}

/** Comprueba la forma de lo que manda el cliente (nunca se fía de él) y lo recorta a límites razonables. */
export function cleanSnapshot(x: unknown): Snapshot | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>, num = (v: unknown, max = 1e9) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
  const str = (v: unknown, n = 40) => (typeof v === "string" ? v.slice(0, n) : "");
  const best = (v: unknown): Best | null => { const b = v as Record<string, unknown> | null; return b && typeof b === "object" ? { stars: Math.min(3, Math.round(num(b.stars, 3))), wpm: num(b.wpm, 400), acc: num(b.acc, 100) } : null; };
  const profile: Record<string, Best> = {};
  for (const [id, v] of Object.entries((o.profile as object) ?? {}).slice(0, 5000)) { const b = best(v); if (b && /^\d{1,5}$/.test(id)) profile[id] = b; }
  const history: Run[] = (Array.isArray(o.history) ? o.history : []).slice(-200).flatMap((r: Record<string, unknown>) => {
    const b = best(r); if (!b || !r) return [];
    const miss: Record<string, number> = {};
    for (const [k, n] of Object.entries((r.miss as object) ?? {}).slice(0, 60)) miss[str(k, 4)] = num(n, 1e5);
    return [{ ...b, id: num(r.id, 1e6), ts: num(r.ts, 1e14), errors: num(r.errors, 1e5), secs: num(r.secs, 1e6), miss }];
  });
  const d = (o.daily ?? {}) as Record<string, unknown>, days: Record<string, DayResult> = {};
  for (const [k, v] of Object.entries((d.days as object) ?? {}).slice(0, 60)) { const b = best(v); if (b && /^\d{4}-\d{2}-\d{2}$/.test(k)) days[k] = b; }
  const owned = (Array.isArray(o.owned) ? o.owned : []).filter((v): v is string => typeof v === "string" && /^[\w-]{1,40}$/.test(v)).slice(0, 400);
  const worn: Record<string, string> = {};
  for (const [k, v] of Object.entries((o.worn as object) ?? {}).slice(0, 10)) if (typeof v === "string" && /^[\w-]{0,40}$/.test(v)) worn[str(k, 10)] = v;
  const paid: Record<string, number> = {};
  for (const [k, v] of Object.entries((o.paid as object) ?? {}).slice(0, 400)) if (/^[\w-]{1,40}$/.test(k)) paid[k] = num(v, 1e6);
  const trophies = (Array.isArray(o.trophies) ? o.trophies : []).filter((v): v is string => typeof v === "string" && /^[\w-]{1,40}$/.test(v)).slice(0, 300);
  const survival = (Array.isArray(o.survival) ? o.survival : []).filter((v): v is number => Number.isInteger(v) && v > 0 && v < 1e5).slice(0, 2000);
  const stats: Record<string, number> = {};
  for (const [k, v] of Object.entries((o.stats as object) ?? {}).slice(0, 100)) if (/^[\w:-]{1,40}$/.test(k)) stats[k] = num(v, 1e7);
  return { name: str(o.name, 20).trim(), profile, history, time: num(o.time), daily: { streak: num(d.streak, 1e5), last: str(d.last, 10), days }, coins: num(o.coins), paid, owned, worn, gift: str(o.gift, 10), trophies, survival, stats };
}

// ---- Sesión: «<datos>.<firma>» con HMAC (clave SESSION_SECRET). Dura 30 días.
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("base64url");
export function signSession(sub: string, secret: string, now = Date.now()) {
  const data = b64(JSON.stringify({ sub, exp: now + 30 * 864e5 }));
  return `${data}.${sign(data, secret)}`;
}
export function verifySession(token: string | null, secret: string | undefined, now = Date.now()): string | null {
  if (!token || !secret) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(data, secret));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { const p = JSON.parse(Buffer.from(data, "base64url").toString()); return typeof p.sub === "string" && p.exp > now ? p.sub : null; } catch { return null; }
}

/** Verifica con Google un token de «Iniciar sesión con Google» y devuelve quién es (o null). */
export async function verifyGoogle(idToken: string, clientId: string, fetcher: typeof fetch = fetch, now = Date.now()) {
  if (!idToken || idToken.length > 4000) return null;
  try {
    const r = await fetcher(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!r.ok) return null;
    const t = (await r.json()) as Record<string, string>;
    const okIss = t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com";
    if (t.aud !== clientId || !okIss || !t.sub || Number(t.exp) * 1000 < now) return null;
    return { sub: String(t.sub), name: String(t.name ?? "").slice(0, 60), picture: String(t.picture ?? "").slice(0, 300) };
  } catch { return null; }
}
