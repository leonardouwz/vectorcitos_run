import { createHash } from "node:crypto";

/** Códigos de regalo (tarjetas impresas). Solo se guarda el hash: el código no está en el repositorio. */
export interface GiftCode { hash: string; pack: string; /** Cuántos dispositivos distintos pueden canjearlo en total. */ max: number; /** Último día en que se puede canjear (AAAA-MM-DD, UTC). */ until: string }
export const GIFT_CODES: GiftCode[] = [
  { hash: "5d52f4062c44c5edd98deab8b11431e9223984adceea3fc614ef22689749a187", pack: "navidad-2026", max: 10, until: "2027-01-31" },
];

/** Deja el código en su forma estándar: mayúsculas, sin espacios y con guiones normales. */
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[‐-―−]/g, "-").replace(/[^A-Z0-9-]/g, "").slice(0, 32);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type GiftResult = { ok: true; pack: string; code: GiftCode } | { ok: false; error: "invalid" | "expired" };
export function checkCode(raw: unknown, now = new Date()): GiftResult {
  if (typeof raw !== "string") return { ok: false, error: "invalid" };
  const hash = sha(normalizeCode(raw)), hit = GIFT_CODES.find((c) => c.hash === hash);
  if (!hit) return { ok: false, error: "invalid" };
  if (now.toISOString().slice(0, 10) > hit.until) return { ok: false, error: "expired" };
  return { ok: true, pack: hit.pack, code: hit };
}
