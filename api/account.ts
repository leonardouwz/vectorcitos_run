import { del, get, put } from "@vercel/blob";
import { checkHandle, levelScore, makeEntry, ownerId, addMark, type Entry, type Mark } from "./_community.js";
import { readJson, writeJson } from "./_store.js";
import { redeem } from "./_gifts.js";
import { cleanSnapshot, emptySnapshot, mergeSnapshots, signSession, verifyGoogle, verifySession, type Snapshot } from "./_account.js";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const path = (sub: string) => `accounts/${sub.replace(/[^\w-]/g, "")}.json`;

interface Stored { snapshot: Snapshot; name: string; picture: string; created: string; updated: string; handle?: string; pub?: Record<string, number>; follows?: string[] }

const INDEX = "public/index.json", INDEX_CAP = 5000;
interface Index { players: Record<string, Entry> }
const levelPath = (id: string | number) => `public/level-${String(id).replace(/\D/g, "")}.json`;

/** Publica tu perfil y tus mejores marcas (solo si ya elegiste un nombre público). */
async function publish(sub: string, st: Stored) {
  if (!st.handle) return;
  const idx = (await readJson<Index>(INDEX)) ?? { players: {} };
  idx.players[st.handle.toLowerCase()] = makeEntry(st.handle, sub, st.snapshot);
  await writeJson(INDEX, idx);
  const pub = (st.pub ??= {});
  let writes = 0;
  for (const [id, b] of Object.entries(st.snapshot.profile)) {
    const sc = levelScore(b);
    if (sc <= (pub[id] ?? 0) || writes >= 10) continue; // hasta 10 niveles por sincronización; el resto va en la siguiente
    const list = (await readJson<Mark[]>(levelPath(id))) ?? [];
    await writeJson(levelPath(id), addMark(list, { h: st.handle, s: sc, w: Math.round(b.wpm), a: Math.round(b.acc) }));
    pub[id] = sc; writes++;
  }
}
async function load(sub: string): Promise<Stored | null> {
  try { const r = await get(path(sub), { access: "private" }); if (r && r.statusCode === 200) return JSON.parse(await new Response(r.stream).text()); } catch { /* aún no existe */ }
  return null;
}
const save = (sub: string, s: Stored) => put(path(sub), JSON.stringify(s), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
const bearer = (r: Request) => (r.headers.get("authorization") ?? "").replace(/^Bearer /, "") || null;

/** GET: configuración pública (el id de cliente de Google); sin él, el juego no muestra el botón. */
export async function GET() {
  return json({ google: process.env.GOOGLE_CLIENT_ID ?? "" });
}

/**
 * POST { op: "login", idToken, snapshot } → entra con Google, fusiona el progreso local con el de la cuenta y devuelve la sesión.
 * POST { op: "sync", snapshot } (con la sesión) → fusiona y guarda.  POST { op: "delete" } → borra la cuenta.
 */
export async function POST(request: Request) {
  const secret = process.env.SESSION_SECRET, clientId = process.env.GOOGLE_CLIENT_ID;
  if (!secret || !clientId) return json({ error: "not_configured" }, 503);
  const raw = await request.text();
  if (raw.length > 300_000) return json({ error: "too_long" }, 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return json({ error: "invalid" }, 400); }
  const local = cleanSnapshot(body.snapshot) ?? emptySnapshot();

  if (body.op === "login") {
    const who = await verifyGoogle(String(body.idToken ?? ""), clientId);
    if (!who) return json({ error: "bad_token" }, 401);
    const old = await load(who.sub), now = new Date().toISOString();
    const snapshot = old ? mergeSnapshots(old.snapshot, local) : local;
    const st: Stored = { ...old, snapshot, name: who.name, picture: who.picture, created: old?.created ?? now, updated: now };
    await publish(who.sub, st);
    await save(who.sub, st);
    return json({ session: signSession(who.sub, secret), account: { name: who.name, picture: who.picture, handle: st.handle ?? "", follows: st.follows ?? [] }, snapshot });
  }

  const sub = verifySession(bearer(request), secret);
  // Canje de un código de regalo (QR): con cuenta queda ligado a la cuenta; sin ella, a un identificador aleatorio del dispositivo.
  if (body.op === "redeem") {
    const device = String(body.device ?? "");
    if (!sub && !/^[\w-]{12,40}$/.test(device)) return json({ error: "invalid" }, 400);
    const r = await redeem(body.code, sub ? `g:${sub}` : `d:${device}`);
    return "error" in r ? json(r, r.error === "invalid" ? 404 : 410) : json(r);
  }
  if (!sub) return json({ error: "unauthorized" }, 401);
  const old = await load(sub);
  if (!old) return json({ error: "unauthorized" }, 401);
  if (body.op === "delete") {
    if (old.handle) { const idx = await readJson<Index>(INDEX); if (idx) { delete idx.players[old.handle.toLowerCase()]; await writeJson(INDEX, idx); } }
    await del(path(sub));
    return json({ ok: true });
  }
  if (body.op === "sync") {
    const snapshot = mergeSnapshots(old.snapshot, local);
    const st = { ...old, snapshot, updated: new Date().toISOString() };
    await publish(sub, st);
    await save(sub, st);
    return json({ snapshot, account: { name: old.name, picture: old.picture, handle: st.handle ?? "", follows: st.follows ?? [] } });
  }
  // Nombre público (único y moderado) para aparecer en los rankings; con "" se retira del ranking.
  if (body.op === "handle") {
    const idx = (await readJson<Index>(INDEX)) ?? { players: {} };
    const mine = ownerId(sub);
    if (body.handle === "") {
      if (old.handle) { delete idx.players[old.handle.toLowerCase()]; await writeJson(INDEX, idx); }
      await save(sub, { ...old, handle: undefined });
      return json({ handle: "" });
    }
    const c = checkHandle(body.handle);
    if (!c.ok) return json({ error: c.error }, 400);
    const taken = idx.players[c.handle.toLowerCase()];
    if (taken && taken.o !== mine) return json({ error: "taken" }, 409);
    if (!taken && Object.keys(idx.players).length >= INDEX_CAP) return json({ error: "full" }, 409);
    if (old.handle && old.handle.toLowerCase() !== c.handle.toLowerCase()) delete idx.players[old.handle.toLowerCase()];
    const st: Stored = { ...old, handle: c.handle, pub: old.handle?.toLowerCase() === c.handle.toLowerCase() ? old.pub : {} };
    idx.players[c.handle.toLowerCase()] = makeEntry(c.handle, sub, st.snapshot);
    await writeJson(INDEX, idx);
    await publish(sub, st);
    await save(sub, st);
    return json({ handle: c.handle });
  }
  if (body.op === "follow" || body.op === "unfollow") {
    const h = String(body.handle ?? "").toLowerCase().slice(0, 16);
    const set = new Set(old.follows ?? []);
    if (body.op === "follow") { if (!/^[a-z0-9_]{3,16}$/.test(h) || set.size >= 100) return json({ error: "invalid" }, 400); set.add(h); } else set.delete(h);
    await save(sub, { ...old, follows: [...set] });
    return json({ follows: [...set] });
  }
  return json({ error: "invalid" }, 400);
}
