// CONCEPTO «Entrena tus fallos» (estilo keybr): arma una frase con palabras reales que
// contienen las letras que más fallas, para practicar justo eso.

/** Las `k` letras más falladas (sin espacio). */
export const weakest = (miss: Record<string, number>, k = 3) =>
  Object.entries(miss).filter(([c]) => c.trim()).sort((a, b) => b[1] - a[1]).slice(0, k).map(([c]) => c);

/** Hasta `n` palabras del texto de origen, primero las que más letras débiles tienen. */
export function drillText(miss: Record<string, number>, pool: string[], n = 12): string {
  const weak = weakest(miss);
  if (!weak.length) return "";
  const words = [...new Set(pool.join(" ").toLowerCase().replace(/[.,;:!?¡¿"()]/g, "").split(/\s+/))].filter((w) => w.length >= 3);
  const score = (w: string) => [...w].filter((c) => weak.includes(c)).length;
  // ponytail: orden fijo por puntaje y largo; barajar si se repite demasiado
  return words.filter((w) => score(w) > 0).sort((a, b) => score(b) - score(a) || a.length - b.length).slice(0, n).join(" ");
}
