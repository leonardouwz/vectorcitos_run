import { publicEntry, rank, type Board, type Entry, type Mark } from "./_community.js";
import { readJson } from "./_store.js";
import { verifySession } from "./_account.js";

const json = (data: unknown, status = 200, cache = "no-store") => Response.json(data, { status, headers: { "Cache-Control": cache } });
interface Index { players: Record<string, Entry> }

/**
 * GET ?board=week|all        → mejores jugadores (público, con caché corta)
 * GET ?board=following       → los que sigues (con sesión)
 * GET ?level=ID              → mejores marcas del nivel
 * GET ?h=nombre              → perfil público
 */
export async function GET(request: Request) {
  const url = new URL(request.url), board = url.searchParams.get("board"), level = url.searchParams.get("level"), h = url.searchParams.get("h");
  const idx = (await readJson<Index>("public/index.json")) ?? { players: {} };
  const cache = "public, s-maxage=30, stale-while-revalidate=120";
  if (level && /^\d{1,5}$/.test(level)) return json({ marks: (await readJson<Mark[]>(`public/level-${level}.json`)) ?? [] }, 200, cache);
  if (h) { const e = idx.players[h.toLowerCase().slice(0, 16)]; return e ? json({ player: publicEntry(e) }, 200, cache) : json({ error: "not_found" }, 404); }
  if (board === "week" || board === "all") return json({ board, rows: rank(Object.values(idx.players), board as Board).slice(0, 50).map((r) => ({ ...publicEntry(r.e), score: r.score })) }, 200, cache);
  if (board === "following") {
    const sub = verifySession((request.headers.get("authorization") ?? "").replace(/^Bearer /, "") || null, process.env.SESSION_SECRET);
    if (!sub) return json({ error: "unauthorized" }, 401);
    const acct = await readJson<{ follows?: string[] }>(`accounts/${sub.replace(/[^\w-]/g, "")}.json`);
    const rows = (acct?.follows ?? []).map((f) => idx.players[f]).filter((e): e is Entry => !!e).sort((a, b) => b.stars - a.stars);
    return json({ board, rows: rows.map((e) => ({ ...publicEntry(e), score: e.stars })) });
  }
  return json({ error: "invalid" }, 400);
}
