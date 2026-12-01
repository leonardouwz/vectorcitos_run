/** Calidad gráfica: automática según el equipo, o elegida en Ajustes (se aplica al recargar). */
import { device } from "./device";

export type Quality = "auto" | "low" | "medium" | "high" | "ultra";
export const QUALITIES: Quality[] = ["auto", "low", "medium", "high", "ultra"];
const KEY = "vectorcitos-run:quality";

export function getQuality(): Quality {
  try { const v = localStorage.getItem(KEY) as Quality | null; if (v && QUALITIES.includes(v)) return v; } catch { /* sin almacenamiento */ }
  return "auto";
}
export function setQuality(q: Quality) { try { localStorage.setItem(KEY, q); } catch { /* sin almacenamiento */ } }

/** aa: suavizado de bordes · maxPR: tope de resolución · neon: brillo (bloom) y detalle completo. */
export interface Profile { aa: boolean; maxPR: number; minPR: number; neon: boolean; lite: boolean; auto: boolean }
/** lite: menos objetos y partículas · auto: puede apagar el brillo solo si el equipo no da la talla. */
const PROFILES: Record<Exclude<Quality, "auto">, Profile> = {
  low: { aa: false, maxPR: 1, minPR: 0.6, neon: false, lite: true, auto: false },
  medium: { aa: false, maxPR: 1.5, minPR: 0.75, neon: false, lite: false, auto: false },
  high: { aa: true, maxPR: 2, minPR: 1, neon: true, lite: false, auto: false },
  ultra: { aa: true, maxPR: 3, minPR: 1, neon: true, lite: false, auto: false },
};
export function profile(q: Quality = getQuality()): Profile {
  if (q !== "auto") return PROFILES[q];
  // Automática: el teléfono y la tablet empiezan sin brillo (la tablet además con menos resolución); el PC con brillo, que se apaga solo si va lento.
  if (device.kind === "phone") return PROFILES.medium;
  if (device.kind === "tablet") return { ...PROFILES.medium, maxPR: 1.25 };
  return { ...PROFILES.high, auto: true };
}
