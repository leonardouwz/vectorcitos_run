import { checkCode, type GiftCode } from "./_gift.js";
import { readJson, writeJson } from "./_store.js";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Cuenta un uso del código para este dispositivo: el mismo dispositivo puede volver a canjear sin gastar otro uso
 * (así «una vez por jugador»), y el código llega a `max` dispositivos distintos. ponytail: leer-y-escribir sin bloqueo; dos canjes
 * exactamente a la vez en el último cupo podrían pasarse por uno (para tarjetas impresas es aceptable).
 */
export async function claimUse(code: GiftCode, device: string): Promise<{ ok: true; left: number } | { ok: false }> {
  const path = `gifts/${code.hash.slice(0, 16)}.json`;
  const used = (await readJson<{ used: string[] }>(path))?.used ?? [];
  if (used.includes(device)) return { ok: true, left: code.max - used.length };
  if (used.length >= code.max) return { ok: false };
  await writeJson(path, { used: [...used, device] });
  return { ok: true, left: code.max - used.length - 1 };
}

/** Canje de un código de regalo: dice qué paquete es (el cliente se lo da al jugador). Cada código tiene un tope de dispositivos. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 400) return json({ error: "invalid" }, 413);
  let body: { code?: unknown; device?: unknown };
  try { body = JSON.parse(raw); } catch { return json({ error: "invalid" }, 400); }
  const r = checkCode(body.code);
  if (!r.ok) return json({ error: r.error }, r.error === "expired" ? 410 : 404);
  if (typeof body.device !== "string" || !/^[A-Za-z0-9-]{8,64}$/.test(body.device)) return json({ error: "invalid" }, 400);
  const c = await claimUse(r.code, body.device);
  return c.ok ? json({ ok: true, pack: r.pack, left: c.left }) : json({ error: "full" }, 409);
}
