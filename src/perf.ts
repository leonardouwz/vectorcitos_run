// Diagnóstico de rendimiento en el propio dispositivo: FPS en vivo, grabación de 10 s (también «mientras deslizas el mapa»)
// e informe para copiar y pegar. Se activa en Ajustes → «Diagnóstico de rendimiento» o abriendo la página con #perf.
// También decide si se usa el cristal translúcido (backdrop-filter), que sobre un canvas animado es caro en móviles y tablets.
import { device } from "./device";
import { getQuality, profile } from "./quality";
import { versionText } from "./version";

import { summarize, type Summary } from "./stats";

// ---- Cristal translúcido: automático = sí en PC, no en táctiles (hasta medirlo en el aparato)
export type Glass = "auto" | "on" | "off";
const GLASS = "vectorcitos-run:glass";
export const getGlass = (): Glass => { try { const v = localStorage.getItem(GLASS); if (v === "on" || v === "off") return v; } catch { /* sin almacenamiento */ } return "auto"; };
export const glassIsOn = () => { const g = getGlass(); return g === "auto" ? !device.touch : g === "on"; };
export function applyGlass() { document.documentElement.dataset.glass = glassIsOn() ? "on" : "off"; }
export function setGlass(g: Glass) { try { g === "auto" ? localStorage.removeItem(GLASS) : localStorage.setItem(GLASS, g); } catch { /* sin almacenamiento */ } applyGlass(); }
applyGlass();

// ---- Muestreo de cuadros (lo llama la escena en cada cuadro)
interface Probe { gpu: string; draw: () => { pr: number; calls: number; tris: number; geos: number; tex: number }; bloom: () => boolean }
let probe: Probe | null = null;
export const bind = (p: Probe) => { probe = p; };
/** Experimentos para medir en el aparato: resolución fija (null = automática) y tope de FPS (0 = sin tope). */
export const exp = { res: null as number | null, cap: 0, noUi: false, noRender: false };
/** Tiempo medio por cuadro de cada parte (ms) durante la grabación: actualizar, dibujar (enviar), etiquetas HTML y GPU. */
const marks: Record<string, { sum: number; n: number }> = {};
export const recording = () => !!rec;
let bis: number[] | null = null; // cuadros de la medición automática en curso
export function mark(name: string, ms: number) { if (!rec) return; const m = (marks[name] ??= { sum: 0, n: 0 }); m.sum += ms; m.n++; }
const avg = (name: string) => (marks[name] && marks[name].n ? `${(marks[name].sum / marks[name].n).toFixed(1)} ms` : "n/d");

const live: number[] = [];           // últimos 120 cuadros
let rec: { all: number[]; drag: number[]; until: number; done: (r: string) => void } | null = null;
let dragging = false, liveSum: Summary = summarize([]);
export const setDragging = (v: boolean) => { dragging = v; };

/** Cierra la grabación si ya pasaron los 10 s (también la llama un reloj aparte: con cuadros de más de un segundo no habría quién la cerrara). */
function finishIfDue() {
  if (rec && performance.now() >= rec.until) { const r = rec; rec = null; r.done(report(r.all, r.drag)); }
}
export function frame(ms: number) {
  if (ms > 3000) return; // pestaña en segundo plano (un equipo lento sigue contando: justo esos cuadros son lo que interesa medir)
  live.push(ms); if (live.length > 120) live.shift();
  if (bis) bis.push(ms);
  if (rec) { rec.all.push(ms); if (dragging) rec.drag.push(ms); finishIfDue(); }
}
const fmt = (s: Summary) => `${s.n} cuadros · ${s.fps} FPS · mediana ${s.p50} ms · p95 ${s.p95} ms · p99 ${s.p99} ms · lentos (>33 ms) ${s.slow33} · muy lentos (>50 ms) ${s.slow50}`;

export function report(all: number[], drag: number[]) {
  const d = probe?.draw(), n = navigator as Navigator & { deviceMemory?: number };
  const prof = profile();
  return [
    `Informe de rendimiento · Vectorcitos Run ${versionText}`,
    `Equipo: ${device.kind}/${device.os}${device.standalone ? "/app" : ""} · pantalla ${screen.width}×${screen.height} · densidad ${devicePixelRatio} · ventana ${innerWidth}×${innerHeight}`,
    `Navegador: ${navigator.userAgent}`,
    `GPU: ${probe?.gpu || "(no disponible)"} · núcleos ${navigator.hardwareConcurrency ?? "?"} · memoria ${n.deviceMemory ?? "?"} GB`,
    `Calidad elegida: ${getQuality()} → suavizado ${prof.aa ? "sí" : "no"} · resolución tope ${prof.maxPR} · menos objetos ${prof.lite ? "sí" : "no"} · brillo ${probe?.bloom() ? "ENCENDIDO" : "apagado"} · cristal ${glassIsOn() ? "sí" : "no"}`,
    `Experimento: resolución ${exp.res ?? "automática"} · tope de FPS ${exp.cap || "sin tope"} · HTML ${exp.noUi ? "OCULTO" : "visible"} · dibujo 3D ${exp.noRender ? "DETENIDO" : "activo"}`,
    `Tiempo medio por cuadro → actualizar escena ${avg("update")} · enviar dibujo (3D) ${avg("render")} · etiquetas HTML ${avg("html")} · GPU ${avg("gpu")}`,
    d ? `Resolución actual ${d.pr} · llamadas de dibujo ${d.calls} · triángulos ${d.tris} · geometrías ${d.geos} · texturas ${d.tex}` : "",
    `Grabación completa: ${fmt(summarize(all))}`,
    `Mientras deslizabas el mapa: ${drag.length ? fmt(summarize(drag)) : "(no deslizaste el mapa durante la grabación)"}`,
  ].filter(Boolean).join("\n");
}

// ---- Panel flotante (se queda encima de todo para poder grabar mientras se desliza el mapa)
let box: HTMLElement | null = null, timer = 0;
const KEY = "vectorcitos-run:perf";
const html = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

export const overlayOn = () => !!box;
export function showOverlay() {
  if (box) return;
  try { sessionStorage.setItem(KEY, "1"); } catch { /* sin almacenamiento */ }
  box = document.createElement("div");
  box.className = "perf-box";
  box.innerHTML = `<div class="perf-line" id="perf-line">…</div><div class="perf-row"><button id="perf-rec" type="button">● Grabar 10 s</button><button id="perf-glass" type="button"></button><button id="perf-res" type="button"></button><button id="perf-cap" type="button"></button><button id="perf-ui" type="button"></button><button id="perf-3d" type="button"></button><button id="perf-auto" type="button">⚙ Medir todo (55 s)</button><button id="perf-x" type="button" aria-label="Cerrar">✕</button></div><pre class="perf-out" id="perf-out" hidden></pre><button id="perf-copy" type="button" hidden>Copiar informe</button>`;
  document.body.appendChild(box);
  const $ = <T extends HTMLElement>(id: string) => box!.querySelector<T>(`#${id}`)!;
  const glassLabel = () => { $("perf-glass").textContent = `Cristal: ${glassIsOn() ? "sí" : "no"}`; };
  glassLabel();
  $("perf-glass").addEventListener("click", () => { setGlass(glassIsOn() ? "off" : "on"); glassLabel(); });
  const RES = [null, 0.75, 1] as const;
  const expLabels = () => {
    $("perf-res").textContent = `Res: ${exp.res ?? "auto"}`; $("perf-cap").textContent = `Tope 30: ${exp.cap ? "sí" : "no"}`;
    $("perf-ui").textContent = `HTML: ${exp.noUi ? "oculto" : "sí"}`; $("perf-3d").textContent = `3D: ${exp.noRender ? "parado" : "sí"}`;
    document.documentElement.dataset.noui = exp.noUi ? "1" : "";
  };
  expLabels();
  $("perf-res").addEventListener("click", () => { exp.res = RES[(RES.indexOf(exp.res as never) + 1) % RES.length]; expLabels(); });
  $("perf-cap").addEventListener("click", () => { exp.cap = exp.cap ? 0 : 30; expLabels(); });
  $("perf-ui").addEventListener("click", () => { exp.noUi = !exp.noUi; expLabels(); });
  $("perf-3d").addEventListener("click", () => { exp.noRender = !exp.noRender; expLabels(); });
  $("perf-auto").addEventListener("click", async () => {
    const btn = $<HTMLButtonElement>("perf-auto");
    if (btn.disabled || rec) return;
    btn.disabled = true; $("perf-out").hidden = false; $<HTMLButtonElement>("perf-copy").hidden = true;
    try { lastReport = await autoBisect((txt) => { $("perf-out").textContent = txt; btn.textContent = "⚙ Midiendo… (no toques nada)"; }); }
    finally { btn.disabled = false; btn.textContent = "⚙ Medir todo (55 s)"; expLabels(); glassLabel(); }
    $("perf-out").textContent = lastReport; $<HTMLButtonElement>("perf-copy").hidden = false; $<HTMLButtonElement>("perf-copy").textContent = "Copiar informe";
  });
  $("perf-x").addEventListener("click", hideOverlay);
  $("perf-rec").addEventListener("click", () => {
    if (rec) return;
    for (const k of Object.keys(marks)) delete marks[k];
    $("perf-out").hidden = true; $<HTMLButtonElement>("perf-copy").hidden = true;
    const btn = $("perf-rec");
    rec = { all: [], drag: [], until: performance.now() + 10000, done: (r) => {
      btn.textContent = "● Grabar 10 s"; $("perf-out").textContent = r; $("perf-out").hidden = false; $<HTMLButtonElement>("perf-copy").hidden = false; lastReport = r;
    } };
    const tick = () => { if (!rec) return; btn.textContent = `Grabando… ${Math.max(0, Math.ceil((rec.until - performance.now()) / 1000))} s (desliza el mapa)`; setTimeout(tick, 250); };
    tick();
  });
  $("perf-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(lastReport); $("perf-copy").textContent = "Copiado ✓"; }
    catch { const out = $<HTMLElement>("perf-out"); const r = document.createRange(); r.selectNodeContents(out); getSelection()?.removeAllRanges(); getSelection()?.addRange(r); $("perf-copy").textContent = "Selecciónalo y cópialo"; }
  });
  timer = window.setInterval(() => {
    finishIfDue();
    liveSum = summarize(live);
    const el = box?.querySelector("#perf-line"); if (!el) return;
    const d = probe?.draw();
    el.innerHTML = html(`${liveSum.fps} FPS · p95 ${liveSum.p95} ms${d ? ` · ${d.pr}× · ${d.calls} llam.` : ""}`);
  }, 500);
}
let lastReport = "";

/**
 * Medición por eliminación: en la misma pantalla apaga una parte cada vez (interfaz, barra, etiquetas, sombras, animaciones…)
 * y mide los FPS de cada caso. La diferencia con «base» dice qué parte cuesta. Se deja el aparato quieto: solo cuenta lo que se dibuja.
 */
async function autoBisect(progress: (txt: string) => void): Promise<string> {
  const html = document.documentElement, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const glass0 = getGlass();
  const cases: { name: string; px: string; render?: boolean; glass?: Glass }[] = [
    { name: "base", px: "" }, { name: "HTML oculto", px: "noui" }, { name: "sin HUD (arriba)", px: "hud" }, { name: "sin barra de navegación", px: "nav" },
    { name: "sin etiquetas del mapa", px: "labels" }, { name: "sin recuadro Continuar", px: "dock" }, { name: "sin ruta ni ayuda", px: "crumb" },
    { name: "sin sombras ni filtros", px: "shadow" }, { name: "sin animaciones", px: "anim" }, { name: "sin contenedor con scroll", px: "scroll" }, { name: "interfaz mínima (todo oculto salvo el contenedor)", px: "bare" }, { name: glassIsOn() ? "sin cristal" : "con cristal", px: "", glass: glassIsOn() ? "off" : "on" },
    { name: "3D parado (solo HTML)", px: "", render: false }, { name: "base (otra vez)", px: "" },
  ];
  const rows: { name: string; s: Summary }[] = [];
  const done = () => rows.map((r) => `${r.name}: ${r.s.fps} FPS · p95 ${r.s.p95} ms · lentos ${r.s.slow33}/${r.s.n}`).join("\n");
  try {
    for (const c of cases) {
      html.dataset.px = c.px; exp.noRender = c.render === false;
      if (c.glass) setGlass(c.glass);
      progress(`Midiendo: ${c.name}…\n${done()}`);
      await sleep(900); bis = [];
      await sleep(3200);
      rows.push({ name: c.name, s: summarize(bis)}); bis = null;
      if (c.glass) setGlass(glass0);
    }
  } finally { html.dataset.px = ""; exp.noRender = false; bis = null; setGlass(glass0); }
  const base = rows[0].s.fps;
  return [
    `Medición por eliminación · Vectorcitos Run ${versionText} · ${device.kind}/${device.os} · ${screen.width}×${screen.height} · GPU ${probe?.gpu || "?"}`,
    `Calidad ${getQuality()} · resolución ${probe?.draw().pr ?? "?"} · brillo ${probe?.bloom() ? "encendido" : "apagado"} · cristal ${glassIsOn() ? "sí" : "no"}`,
    ...rows.map((r) => `${r.name.padEnd(28)} ${String(r.s.fps).padStart(5)} FPS (${r.s.fps >= base ? "+" : ""}${(r.s.fps - base).toFixed(1)}) · p95 ${r.s.p95} ms · lentos ${r.s.slow33}/${r.s.n}`),
  ].join("\n");
}
export function hideOverlay() {
  try { sessionStorage.removeItem(KEY); } catch { /* sin almacenamiento */ }
  clearInterval(timer); box?.remove(); box = null; rec = null; exp.res = null; exp.cap = 0; exp.noUi = false; exp.noRender = false; document.documentElement.dataset.noui = "";
}
// Se abre solo con #perf en la dirección o si ya estaba abierto en esta pestaña.
try { if (location.hash.includes("perf") || sessionStorage.getItem(KEY)) addEventListener("DOMContentLoaded", showOverlay); } catch { /* sin almacenamiento */ }
