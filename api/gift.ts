import { checkCode } from "./_gift.js";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Canje de un código de regalo: dice qué paquete es (el cliente se lo da al jugador). */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 400) return json({ error: "invalid" }, 413);
  let code: unknown;
  try { code = (JSON.parse(raw) as { code?: unknown }).code; } catch { return json({ error: "invalid" }, 400); }
  const r = checkCode(code);
  return r.ok ? json({ ok: true, pack: r.pack }) : json({ error: r.error }, r.error === "expired" ? 410 : 404);
}
