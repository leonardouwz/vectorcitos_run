import type { Entry } from "../version";

/** Conceptos (rama `claude/conceptos`): ideas para probar. Cuenta aparte; parte de la versión de producción. */
export const CONCEPT: Entry[] = [
  { version: "0.10.0", date: "2026-11-27", es: "Concepto Esquiva: las letras de la frase vienen corriendo hacia Vectorcito.", en: "Dodge concept: the letters of the phrase run toward Vectorcito." },
  { version: "0.10.1", date: "2026-11-27", es: "Esquiva: letras más grandes y dispersas por carriles; se cortan en dos al acertar.", en: "Dodge: bigger letters spread across lanes; they are sliced in two when typed." },
  { version: "0.10.2", date: "2026-11-28", es: "Esquiva: Vectorcito se lanza hacia la siguiente letra, no se alejan al escribir rápido.", en: "Dodge: Vectorcito lunges at the next letter so they never drift away when typing fast." },
  { version: "0.10.3", date: "2026-12-09", es: "Concepto Supervivencia: 5 vidas por nivel; cada fallo quita una y 8 palabras limpias seguidas devuelven una.", en: "Survival concept: 5 lives per level; each mistake costs one and 8 clean words in a row give one back." },
  { version: "0.10.4", date: "2026-12-09", es: "Concepto «Entrena tus fallos»: una frase con palabras que tienen las letras que más fallas.", en: "\"Train your mistakes\" concept: a phrase built from words with the letters you miss most." },
];
