import { del, get, put } from "@vercel/blob";
import { cleanSnapshot, emptySnapshot, mergeSnapshots, signSession, verifyGoogle, verifySession, type Snapshot } from "./_account.js";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const path = (sub: string) => `accounts/${sub.replace(/[^\w-]/g, "")}.json`;

interface Stored { snapshot: Snapshot; name: string; picture: string; created: string; updated: string }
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
    await save(who.sub, { snapshot, name: who.name, picture: who.picture, created: old?.created ?? now, updated: now });
    return json({ session: signSession(who.sub, secret), account: { name: who.name, picture: who.picture }, snapshot });
  }

  const sub = verifySession(bearer(request), secret);
  if (!sub) return json({ error: "unauthorized" }, 401);
  const old = await load(sub);
  if (!old) return json({ error: "unauthorized" }, 401);
  if (body.op === "delete") { await del(path(sub)); return json({ ok: true }); }
  if (body.op === "sync") {
    const snapshot = mergeSnapshots(old.snapshot, local);
    await save(sub, { ...old, snapshot, updated: new Date().toISOString() });
    return json({ snapshot, account: { name: old.name, picture: old.picture } });
  }
  return json({ error: "invalid" }, 400);
}
