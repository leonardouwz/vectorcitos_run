import { scryptSync } from "node:crypto";
import { readJson, writeJson } from "./_store.js";

/**
 * Códigos de regalo (QR). En el repositorio solo va el hash del código (scrypt), nunca el texto.
 * Para añadir uno: `node -e "console.log(require('crypto').scryptSync('CODIGOSINGUIONES','vectorcitos-regalo',32).toString('hex'))"`
 * y una entrada aquí con los cosméticos (`exclusive: true` en src/cosmetics.ts) y cuántas personas pueden canjearlo.
 */
export interface Gift { hash: string; items: string[]; max: number; until?: string }
export const GIFTS: Gift[] = [
  // Navidad 2026: tarjeta del intercambio de tazas (10 usos)
  { hash: "3606644c7ca010b96f682e12cbf872c791f93e6da43324b8cf4315b70720d9ef", items: ["cocoamug", "trail-cocoa", "title-fan"], max: 10 },
];

/** Mayúsculas y sin guiones ni espacios: «nav-wv9a mlbg» = «NAVWV9AMLBG». */
export const normCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
export const giftHash = (code: string) => scryptSync(normCode(code), "vectorcitos-regalo", 32).toString("hex");

/**
 * Canjea `code` para `who` (cuenta «g:<sub>» o dispositivo «d:<id>»). Volver a canjearlo quien ya lo tiene no gasta otro uso.
 * ponytail: leer-modificar-escribir en un archivo del Blob; dos canjes en el mismo instante podrían pisarse (aceptable con 10 usos; base de datos si crece).
 */
export async function redeem(code: unknown, who: string, gifts = GIFTS, now = new Date()): Promise<{ items: string[] } | { error: "invalid" | "used_up" | "expired" }> {
  const n = normCode(code);
  if (n.length < 6) return { error: "invalid" };
  const h = giftHash(n), g = gifts.find((x) => x.hash === h);
  if (!g) return { error: "invalid" };
  if (g.until && now.toISOString().slice(0, 10) > g.until) return { error: "expired" };
  const path = `gifts/${h.slice(0, 24)}.json`, used = (await readJson<string[]>(path)) ?? [];
  if (!used.includes(who)) {
    if (used.length >= g.max) return { error: "used_up" };
    used.push(who);
    await writeJson(path, used);
  }
  return { items: g.items };
}
