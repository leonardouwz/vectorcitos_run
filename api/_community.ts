import { createHash } from "node:crypto";
import type { Snapshot } from "./_account.js";

// ---- Moderación del nombre público: forma válida, palabras prohibidas (es/en) y nombres reservados.
const BANNED = [
  "puta", "puto", "mierda", "pendej", "cabron", "verga", "chingad", "culero", "marica", "maricon", "zorra", "gilipollas", "hijueputa", "malparid", "violador", "nazi", "hitler", "sexo", "porno",
  "fuck", "shit", "bitch", "cunt", "nigg", "fagg", "rapist", "whore", "slut", "dick", "cock", "pussy", "porn", "retard",
];
const RESERVED = ["admin", "administrador", "moderador", "vectorcito", "vectorcitos", "claude", "anthropic", "soporte", "support"];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };
/** Quita tildes, pasa números parecidos a letras (p4t0 → pato) y deja solo letras, para detectar trampas simples. */
export const squash = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[0134578@$!]/g, (c) => LEET[c]).replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
export const hasBanned = (s: string) => { const q = squash(s); return BANNED.some((w) => q.includes(squash(w))); };

export type HandleCheck = { ok: true; handle: string } | { ok: false; error: "invalid" | "banned" | "reserved" };
export function checkHandle(raw: unknown): HandleCheck {
  const h = typeof raw === "string" ? raw.trim() : "";
  if (!/^[A-Za-z0-9_]{3,16}$/.test(h)) return { ok: false, error: "invalid" };
  if (RESERVED.includes(h.toLowerCase())) return { ok: false, error: "reserved" };
  if (hasBanned(h)) return { ok: false, error: "banned" };
  return { ok: true, handle: h };
}

// ---- Semana (ISO, UTC): «2026-W48»
export function weekKey(ts: number) {
  const d = new Date(ts); d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const y = d.getUTCFullYear(), w = Math.ceil(((d.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

/** Lo que otros jugadores ven de ti. */
export interface Entry { h: string; o: string; worn: Record<string, string>; stars: number; total: number; last: number; wk: { k: string; s: number }; t: number }
export const ownerId = (sub: string) => createHash("sha256").update(sub).digest("hex").slice(0, 16);
export const levelScore = (b: { wpm: number; acc: number }) => Math.round((b.wpm * b.acc) / 100);

export function makeEntry(handle: string, sub: string, s: Snapshot, now = Date.now()): Entry {
  const bests = Object.values(s.profile);
  const k = weekKey(now), perLevel: Record<number, number> = {};
  let last = 0, lastTs = 0;
  for (const r of s.history) {
    if (r.ts > lastTs) { lastTs = r.ts; last = r.id; }
    if (weekKey(r.ts) === k) perLevel[r.id] = Math.max(perLevel[r.id] ?? 0, levelScore(r));
  }
  return {
    h: handle, o: ownerId(sub), worn: s.worn, stars: bests.reduce((n, b) => n + b.stars, 0), total: bests.reduce((n, b) => n + levelScore(b), 0), last,
    wk: { k, s: Object.values(perLevel).reduce((a, b) => a + b, 0) }, t: now,
  };
}

export type Board = "week" | "all";
/** Orden: la semana por puntos de la semana (solo la semana en curso); siempre por estrellas y, a igualdad, por puntos totales. */
export function rank(players: Entry[], board: Board, now = Date.now()): { e: Entry; score: number }[] {
  const k = weekKey(now);
  const rows = players.map((e) => ({ e, score: board === "week" ? (e.wk.k === k ? e.wk.s : 0) : e.stars }));
  return rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || b.e.total - a.e.total || a.e.t - b.e.t);
}

export interface Mark { h: string; s: number; w: number; a: number }
/** Mejores marcas de un nivel: una por jugador, las 25 mejores. */
export function addMark(list: Mark[], m: Mark): Mark[] {
  const rest = list.filter((x) => x.h.toLowerCase() !== m.h.toLowerCase());
  const old = list.find((x) => x.h.toLowerCase() === m.h.toLowerCase());
  return [...rest, old && old.s >= m.s ? old : m].sort((a, b) => b.s - a.s).slice(0, 25);
}

/** Lo que se muestra a los demás: sin el identificador interno del dueño. */
export const publicEntry = ({ o: _o, ...e }: Entry) => e;
