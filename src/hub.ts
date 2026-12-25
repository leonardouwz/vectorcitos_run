// Menú principal (v1): una carcasa fija con barra de estado (HUD), navegación por pestañas y un panel de contenido,
// delante del escenario 3D. Las pestañas cambian solo el panel: la carcasa y el personaje no se redibujan.
//   · Pantallas anchas: carril de navegación a la izquierda, Vectorcito en el centro y el panel a la derecha.
//   · Teléfonos y pantallas verticales: HUD arriba, Vectorcito en el escenario, panel abajo y barra de pestañas al pulgar.
import type { ShopFocus } from "./scene";
import { LEVELS, type Diff, type Level } from "./content";
import type { Anchor } from "./atlas3d";
import { placeName } from "./chunks";
import { UNLOCK_STARS, WORLD_ORDER } from "./worlds";
import { ITEMS, SLOTS, SLOT_NAMES, RARITY_NAMES, rarityOfItem, type Slot } from "./cosmetics";
import { dateKey } from "./modes";
import { gl, type Glyph } from "./glyphs";
import { ic } from "./icons";
import { isAdmin } from "./remote";
import { disablePush, enablePush, pushState, type PushState } from "./push";
import { setMusicOn, setMuted, sfx, unlockAudio, music } from "./audio";
import type { Key } from "./i18n";
import { forSale, store } from "./store";
import { activeSeason, seasonById, seasonEnd, seasonMonth } from "./seasons";
import { entries, versionText } from "./version";
import * as account from "./account";
import * as perf from "./perf";
import { openCommunity } from "./community";
import { openPendingGift, openRedeem } from "./gift";
import { QUALITIES, getQuality, setQuality, type Quality } from "./quality";
import * as ui from "./ui";
import { awardTrophies, trophyCtx } from "./awards";
import { visibleTrophies, type Trophy } from "./trophies";

export type HubTab = "play" | "daily" | "shop" | "progress" | "more";
// ui.ts y este archivo se importan entre sí: por eso se usan a través de funciones y no se desestructura al cargar
const tr = (k: Key) => ui.tr(k);
const esc = (s: string) => ui.esc(s);

const TABS: { id: HubTab; label: Key; glyph: Glyph }[] = [
  { id: "play", label: "play", glyph: "play" },
  { id: "daily", label: "navDaily", glyph: "daily" },
  { id: "shop", label: "shop", glyph: "shop" },
  { id: "progress", label: "navProgress", glyph: "progress" },
  { id: "more", label: "settings", glyph: "more" },
];

let cur: HubTab = "play";
let shopTab: Slot = "head";
let preview: string | null = null, previewOff = false; // previewOff: recién quitado, sigue elegido (para volver a ponerlo) pero no se viste
export const setWorldTab = (d: Diff) => { mapWorld = d; };


const WORLD_ACCENT: Record<Diff, number> = { veryEasy: 0x7dff8a, extreme: 0xff4a3a, easy: 0xff9f5a, medium: 0x35d3ff, hard: 0xc65bff, practice: 0xffc857 };
const worldLevels = (d: Diff) => LEVELS.filter((l) => l.diff === d);
const worldStars = (d: Diff) => ({ got: worldLevels(d).reduce((n, l) => n + (store.best(l.id)?.stars ?? 0), 0), total: worldLevels(d).length * 3 });
const firstOpen = (d: Diff) => worldLevels(d).find((l) => store.unlocked(l.id) && !store.best(l.id));

/** Dónde seguir: el siguiente nivel del mundo donde se jugó por última vez; si ese mundo está completo, el primero pendiente que haya abierto. */
function continueTarget(): { level: Level; cleared: boolean } {
  const runs = store.runs;
  let last: Level | undefined;
  for (let i = runs.length - 1; i >= 0 && !last; i--) last = LEVELS.find((l) => l.id === runs[i].id && !l.free);
  const same = last && firstOpen(last.diff);
  if (same) return { level: same, cleared: false };
  for (const d of WORLD_ORDER.filter((x) => x !== "practice")) { const f = store.worldOpen(d) ? firstOpen(d) : undefined; if (f) return { level: f, cleared: false }; }
  return { level: last ?? worldLevels(WORLD_ORDER[0])[0], cleared: true };
}

// ---------- Pestaña: Jugar = el mapa 3D (mundos y niveles)
let mapWorld: Diff | null = null; // null = mapa principal (las ciudades)
let selLevel: Level | null = null;
let mapStop: (() => void) | null = null;

const stars3 = (n: number) => `<span class="h-stars" aria-label="${n}/3">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}">${gl("star")}</i>`).join("")}</span>`;

function cityAnchors() {
  return WORLD_ORDER.map((d): Anchor => {
    const open = store.worldOpen(d), ls = worldLevels(d), done = ls.length > 0 && ls.every((l) => store.best(l.id));
    return { id: d, state: !open ? "locked" : done ? "done" : "open", city: d, accent: WORLD_ACCENT[d], stars: worldStars(d).got };
  });
}
function levelAnchors(d: Diff) {
  const nowId = d === "practice" ? -1 : firstOpen(d)?.id;
  return worldLevels(d).map((l): Anchor => {
    const b = store.best(l.id), open = store.unlocked(l.id);
    return { id: String(l.id), state: b ? "done" : !open ? "locked" : l.id === nowId ? "now" : "open", n: l.n, stars: b?.stars ?? 0, city: d, accent: WORLD_ACCENT[d] };
  });
}

function mountMap(shell: HTMLElement) {
  const stage = shell.querySelector<HTMLElement>(".h-stage")!;
  const app = document.getElementById("app")!, canvas = document.getElementById("scene") as HTMLCanvasElement;
  const w = ui.getWorld(), atlas = w.atlas;
  app.classList.add("map");
  stage.innerHTML = `
    <div class="h-crumb" id="h-crumb"></div>
    <div class="h-labels" id="h-labels"></div>
    <div class="h-win" id="h-win" role="dialog" hidden></div>
    <div class="h-maphint" id="h-maphint">${gl("swap")}<span>${tr("dragHint")}</span></div>
    <div class="h-dock" id="h-dock"></div>`;
  const q = <T extends HTMLElement>(id: string) => stage.querySelector<T>(`#${id}`)!;
  const crumb = q("h-crumb"), labels = q("h-labels"), win = q("h-win"), dock = q("h-dock"), hint = q("h-maphint");
  let levels: Level[] = [], raf = 0, cityEls: HTMLElement[] = [];

  const renderDock = () => {
    const { level: t, cleared } = continueTarget();
    dock.innerHTML = `<button class="h-continue" id="h-cont">
      <span class="h-cont-art">${ic("game")}</span>
      <span class="h-cont-text"><em>${cleared ? tr("allClear") : tr("cont")}</em><b>${ui.lvlName(t)} · ${tr(t.diff)}</b></span>
      <span class="h-cont-go">${gl("play")}</span></button>`;
    dock.querySelector("#h-cont")!.addEventListener("click", () => { sfx.click(); ui.play(t); });
  };
  const renderCrumb = () => {
    const total = store.totalStars;
    crumb.innerHTML = mapWorld
      ? `<button class="h-back" id="h-leave">${gl("back")}<span>${tr("worldsLabel")}</span></button><span class="h-crumbtitle"><b>${tr(mapWorld)}</b><small>${gl("star")} ${worldStars(mapWorld).got}/${worldStars(mapWorld).total}</small></span>`
      : `<span class="h-crumbtitle"><b>${tr("mapTitle")}</b><small>${gl("star")} ${total}</small></span>`;
    crumb.querySelector("#h-leave")?.addEventListener("click", () => { sfx.click(); showCities(); });
  };

  function closeWin() { selLevel = null; win.hidden = true; dock.classList.remove("covered"); atlas.select(-1); }
  function showCities(focus?: number) {
    closeWin(); mapWorld = null; levels = []; delete stage.dataset.land;
    w.theme("menu");
    const idx = focus ?? Math.max(0, WORLD_ORDER.indexOf(continueTarget().level.diff));
    atlas.show("cities", cityAnchors(), idx); atlas.lift(0.12);
    labels.innerHTML = cityAnchors().map((a, i) => { const d = WORLD_ORDER[i], st = worldStars(d), need = UNLOCK_STARS[d] - store.totalStars;
      return `<button class="h-label ${a.state}" data-i="${i}" aria-label="${tr(d)}"><b>${tr(d)}</b>${a.state === "locked" ? `<small>${gl("lock")} ${need} ★ ${tr("toUnlock")}</small>` : `<small>${gl("star")} ${st.got}/${st.total}</small>`}</button>`; }).join("");
    cityEls = [...labels.querySelectorAll<HTMLElement>(".h-label")];
    renderCrumb();
  }
  function enterWorld(d: Diff) {
    if (!store.worldOpen(d)) { sfx.error(); ui.toast(`${gl("lock")} ${tr("worldNeeds").replace("{n}", String(UNLOCK_STARS[d] - store.totalStars))}`); return; }
    closeWin(); mapWorld = d; stage.dataset.land = d; levels = worldLevels(d); cityEls = []; labels.innerHTML = "";
    w.theme(d);
    const an = levelAnchors(d), now = an.findIndex((x) => x.state === "now"), idx = now >= 0 ? now : Math.max(0, an.map((x) => x.state).lastIndexOf("done"));
    atlas.show("levels", an, idx); atlas.lift(0.1);
    renderCrumb(); sfx.star(1);
  }
  function selectLevel(i: number) {
    const l = levels[i]; if (!l) return;
    if (!store.unlocked(l.id)) { sfx.error(); ui.toast(tr("prevFirst")); atlas.focus(i); return; }
    sfx.click(); selLevel = l; atlas.select(i); atlas.focus(i); atlas.hero(i);
    const b = store.best(l.id);
    win.innerHTML = `<div class="h-wincard"><header><div><em>${tr(l.diff)}${placeName(l.diff, i, store.lang) ? ` · ${placeName(l.diff, i, store.lang)}` : ""}</em><h3>${ui.lvlName(l)}</h3></div><button class="h-iconbtn" id="h-winx" aria-label="${tr("closeBtn")}">${gl("close")}</button></header>
      <blockquote class="h-quote"><span>${esc(l.text[store.lang])}</span></blockquote>
      <div class="h-best"><span>${tr("best")}</span>${b ? `${stars3(b.stars)}<b>${b.wpm} ${tr("wpm")}</b>` : `<b>${tr("none")}</b>`}</div>
      <div class="h-record" id="h-rec" hidden></div>
      <div class="h-winbtns"><button class="h-cta" id="h-wingo" data-autofocus>${gl("play")} ${tr("play")}</button>
      <button class="h-btn h-surv${store.survived(l.id) ? " done" : ""}" id="h-winsurv" ${b ? "" : `aria-disabled="true"`} title="${b ? tr("survivalHint") : tr("survivalLocked")}">${ic(store.survived(l.id) ? "heart" : b ? "heart" : "heartbroken")}<span>${tr("survival")}</span>${store.survived(l.id) ? gl("check") : ""}</button></div>${b ? "" : `<p class="h-hint">${gl("lock")} ${tr("survivalLocked")}</p>`}</div>`;
    void showRecord(l); measure = true;
    dock.classList.add("covered"); // «Continuar» se oculta mientras la tarjeta está abierta (en pantallas pequeñas chocaban)
    win.hidden = false; win.classList.remove("in"); void win.offsetWidth; win.classList.add("in");
    win.querySelector("#h-winx")!.addEventListener("click", () => { sfx.click(); closeWin(); });
    win.querySelector("#h-wingo")!.addEventListener("click", () => { sfx.click(); ui.play(l); });
    win.querySelector("#h-winsurv")!.addEventListener("click", () => { if (!b) { sfx.error(); ui.toast(tr("survivalLocked")); return; } sfx.click(); ui.play(l, undefined, true); });
    win.querySelector<HTMLElement>("#h-wingo")!.focus({ preventScroll: true });
    hint.classList.add("gone");
  }
  /** Mejor marca global del nivel (de quienes tienen nombre público). */
  async function showRecord(l: Level) {
    const m = await account.levelMarks(l.id);
    const el = win.querySelector<HTMLElement>("#h-rec");
    if (!el || selLevel !== l || !m.length) return;
    el.innerHTML = `${gl("trophy")}<span>${tr("globalBest")}</span><b>@${esc(m[0].h)} · ${m[0].w} ${tr("wpmShort")} · ${m[0].a}%</b>`;
    el.hidden = false;
  }
  const levelIndexOf = (l: Level | null) => (l ? levels.indexOf(l) : -1);

  // ----- Interacción con el mapa 3D: tocar, arrastrar para recorrer el camino, rueda y teclado
  let down: { x: number; y: number; id: number; moved: boolean } | null = null, last = { x: 0, y: 0, t: 0 };
  let vel = 0, glide = 0; // vel: niveles por segundo (inercia al soltar)
  const samples: { t: number; a: number }[] = []; let accDelta = 0; // últimas muestras de desplazamiento para calcular la velocidad
  /** Cuántos niveles equivale mover el dedo (mx, my) px: agarras el camino y lo deslizas. */
  const grabDelta = (mx: number, my: number) => {
    const i0 = Math.min(Math.max(0, atlas.focusIndex), Math.max(0, atlas.count - 2)), a = atlas.project(i0), b = atlas.project(i0 + 1);
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    return d2 < 25 ? 0 : -(mx * dx + my * dy) / d2;
  };
  const stopGlide = () => { cancelAnimationFrame(glide); glide = 0; };
  const startGlide = () => {
    let t0 = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      atlas.nudge(vel * dt); vel *= Math.exp(-dt * 4);
      if (Math.abs(vel) < 0.2) { atlas.focus(atlas.focusIndex); glide = 0; return; }
      glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  };
  const onDown = (e: PointerEvent) => {
    stopGlide(); vel = 0; samples.length = 0; accDelta = 0;
    // El dedo sigue mandando aunque salga del lienzo o el navegador intente otro gesto (práctica estándar de arrastre con Pointer Events)
    try { canvas.setPointerCapture(e.pointerId); } catch { /* algunos navegadores no lo permiten */ }
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; last = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onMove = (e: PointerEvent) => {
    if (down && e.pointerId === down.id) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down.moved = true; perf.setDragging(true); }
      if (down.moved) {
        const now = performance.now(), df = grabDelta(e.clientX - last.x, e.clientY - last.y);
        atlas.nudge(df); accDelta += df; hint.classList.add("gone");
        samples.push({ t: now, a: accDelta }); while (samples.length > 5) samples.shift();
        last = { x: e.clientX, y: e.clientY, t: now };
      } else last = { x: e.clientX, y: e.clientY, t: performance.now() };
    } else if (e.pointerType === "mouse") { const i = atlas.pick(e.clientX, e.clientY); atlas.setHover(i); canvas.style.cursor = i >= 0 ? "pointer" : ""; }
  };
  /** Fin del gesto (soltar o cancelación del sistema). */
  const endDrag = (e: PointerEvent, cancelled: boolean) => {
    if (!down || e.pointerId !== down.id) return;
    const was = down; down = null; perf.setDragging(false);
    try { canvas.releasePointerCapture(e.pointerId); } catch { /* ya liberado */ }
    if (was.moved || cancelled) {
      // velocidad = desplazamiento de la ventana de las últimas 5 muestras (suaviza los saltos de un solo cuadro)
      const n = samples.length, fresh = n >= 2 && performance.now() - samples[n - 1].t < 90;
      vel = fresh && samples[n - 1].t > samples[0].t ? ((samples[n - 1].a - samples[0].a) / (samples[n - 1].t - samples[0].t)) * 1000 : 0;
      if (Math.abs(vel) > 0.6) startGlide(); else atlas.focus(atlas.focusIndex);
      return;
    }
    const i = atlas.pick(e.clientX, e.clientY);
    if (i < 0) { if (selLevel) closeWin(); return; }
    if (atlas.kind === "cities") { atlas.focus(i); enterWorld(WORLD_ORDER[i]); } else selectLevel(i);
  };
  const onUp = (e: PointerEvent) => endDrag(e, false);
  const onCancel = (e: PointerEvent) => endDrag(e, true);
  const onWheel = (e: WheelEvent) => { atlas.nudge(Math.sign(e.deltaY) * 0.7); hint.classList.add("gone"); };
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
    const fwd = e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "d" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "a" ? -1 : 0;
    if (fwd && !(e.target as HTMLElement)?.closest?.(".h-nav")) {
      e.preventDefault();
      if (atlas.kind === "cities") atlas.focus(atlas.focusIndex + fwd);
      else selectLevel(Math.max(0, Math.min(levels.length - 1, (levelIndexOf(selLevel) >= 0 ? levelIndexOf(selLevel) : atlas.focusIndex) + fwd)));
    } else if (e.key === "Enter" && !(e.target as HTMLElement)?.closest?.("button, a")) {
      if (atlas.kind === "cities") enterWorld(WORLD_ORDER[atlas.focusIndex]); else if (selLevel) ui.play(selLevel); else selectLevel(atlas.focusIndex);
    } else if (e.key === "Escape") { if (selLevel) closeWin(); else if (mapWorld) showCities(WORLD_ORDER.indexOf(mapWorld)); }
  };
  canvas.addEventListener("pointerdown", onDown); addEventListener("pointermove", onMove); addEventListener("pointerup", onUp); addEventListener("pointercancel", onCancel);
  canvas.addEventListener("wheel", onWheel, { passive: true }); addEventListener("keydown", onKey);
  labels.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>(".h-label"); if (b) { const i = +b.dataset.i!; atlas.focus(i); enterWorld(WORLD_ORDER[i]); } });

  // ----- Etiquetas y ventana pegadas a su lugar en el mapa (se recolocan cada cuadro)
  // Solo se escribe en el DOM lo que cambió (escribir lo mismo en cada cuadro obliga al navegador a recalcular estilos),
  // y el tamaño de la tarjeta se mide una vez al abrirla, no en cada cuadro (leer medidas tras escribir estilos fuerza un recálculo de diseño).
  const written = new WeakMap<HTMLElement, Record<string, string>>();
  const put = (el: HTMLElement, prop: string, v: string, custom = false) => {
    const m = written.get(el) ?? {}; if (m[prop] === v) return;
    m[prop] = v; written.set(el, m);
    if (custom) el.style.setProperty(prop, v); else (el.style as unknown as Record<string, string>)[prop] = v;
  };
  const r1 = (n: number) => Math.round(n * 2) / 2; // medio píxel basta
  let cardW = 300, cardH = 220, measure = true;
  const place = () => {
    raf = requestAnimationFrame(place);
    const t0 = performance.now();
    if (atlas.kind === "cities") cityEls.forEach((el, i) => { // las ciudades lejos del foco se ven más pequeñas y tenues
      const p = atlas.project(i, 6.4), far = Math.abs(i - atlas.focusValue), vis = p.on && far < 1.7 && p.y > 118; // por encima de la barra de estado no se muestran (taparían el perfil y las monedas)
      put(el, "opacity", vis ? String(Math.round(Math.max(0.4, 1 - far * 0.4) * 100) / 100) : "0"); put(el, "pointerEvents", vis ? "" : "none");
      put(el, "transform", `translate(${r1(p.x)}px, ${r1(p.y)}px) translate(-50%, -100%) scale(${Math.round(Math.max(0.7, 1 - far * 0.16) * 100) / 100})`);
    });
    if (!win.hidden && selLevel) {
      const i = levelIndexOf(selLevel), p = atlas.project(i, 3.3), card = win.firstElementChild as HTMLElement;
      if (measure) { cardW = card.offsetWidth || 300; cardH = card.offsetHeight || 220; measure = false; }
      const ww = cardW, hh = cardH, m = 12, topSafe = 64;
      // en pantallas anchas la tarjeta va al lado del personaje (contrario al camino) para no tapar los niveles siguientes; en teléfono, encima
      const side = innerWidth >= 700, nx = atlas.project(Math.min(i + 1, atlas.count - 1), 0).x, dir = nx >= p.x ? -1 : 1;
      win.classList.toggle("side", side);
      const cx = side ? p.x + dir * (ww / 2 + 70) : p.x, ox = side && innerWidth > innerHeight ? 120 : m; // 120 = hueco de la barra lateral (solo en horizontal)
      const x = Math.max(ww / 2 + ox, Math.min(innerWidth - ww / 2 - m, cx)), y = Math.max(hh + topSafe, Math.min(innerHeight - 130, side ? p.y + hh / 2 + 40 : p.y));
      const tilt = side ? 0 : Math.max(-1, Math.min(1, (p.x - innerWidth / 2) / (innerWidth / 2)));
      put(win, "transform", `translate(${r1(x)}px, ${r1(y)}px) translate(-50%, -100%)`);
      put(card, "transform", `translateX(-50%) perspective(900px) rotateY(${Math.round(-tilt * 14 * 10) / 10}deg) rotateX(${side ? 0 : 4}deg)`);
      put(win, "--tail", `${Math.round(Math.max(-ww / 2 + 24, Math.min(ww / 2 - 24, p.x - x)))}px`, true);
    }
    perf.mark("html", performance.now() - t0);
  };
  raf = requestAnimationFrame(place);

  w.mode("atlas");
  renderDock();
  if (mapWorld) enterWorld(mapWorld); else showCities();
  (window as unknown as { __vr: unknown }).__vr = { project: (i: number, dy?: number) => atlas.project(i, dy), kind: () => atlas.kind, focus: () => atlas.focusIndex, stats: () => ui.getWorld().stats(), now: () => ui.getWorld().now(), play: (i = 0, surv = false) => ui.play(LEVELS[i], undefined, surv), vis: () => atlas.visibleNodes, count: () => atlas.count, world: () => mapWorld, moving: () => atlas.moving || atlas.heroMoving() };

  mapStop = () => {
    cancelAnimationFrame(raf); canvas.style.cursor = "";
    stopGlide(); canvas.removeEventListener("pointerdown", onDown); removeEventListener("pointermove", onMove); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onCancel);
    canvas.removeEventListener("wheel", onWheel); removeEventListener("keydown", onKey);
    app.classList.remove("map"); atlas.hide(); stage.innerHTML = ""; mapStop = null;
    // ojo: no tocar aquí tema ni modo; al jugar un nivel esto corre DESPUÉS de que run() ponga el tema del mundo
  };
}

// ---------- Pestaña: Reto diario
const msToMidnight = () => { const n = new Date(); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - n.getTime(); };
const clockText = (ms: number) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };

function dailyView(): { html: string; mount: (r: HTMLElement) => void } {
  const done = store.daily.days[dateKey()], streak = store.dailyStreak, danger = !done && streak > 0;
  const week = Array.from({ length: 7 }, (_, i) => dateKey(new Date(Date.now() - (6 - i) * 864e5)));
  const dow = (k: string) => new Date(`${k}T12:00:00Z`).toLocaleDateString(store.lang, { weekday: "narrow", timeZone: "UTC" });
  const html = `
    <section class="h-card h-streakcard ${done ? "isdone" : danger ? "danger" : ""}">
      <div class="h-flame" aria-hidden="true">${ic("fire")}</div>
      <div class="h-streaknum"><b id="h-streaknum" data-to="${streak}">0</b><span>${tr("dayStreak")}</span></div>
      <div class="h-week" aria-label="${tr("weekTitle")}">${week.map((k, i) => `<span class="${store.daily.days[k] ? "on" : ""} ${k === dateKey() ? "today" : ""}" style="--i:${i}"><i>${store.daily.days[k] ? gl("check") : ""}</i><small>${dow(k)}</small></span>`).join("")}</div>
      <p class="h-note ${danger ? "warn" : ""}">${done ? `${tr("doneBig")} · ${done.wpm} ${tr("wpmShort")}` : danger ? tr("danger") : tr("daily1")}<br><small>${tr("timeLeft")} <b id="h-left">${clockText(msToMidnight())}</b></small></p>
      <button class="h-cta" id="h-daily" data-autofocus>${gl("play")} ${tr("play")}</button>
    </section>
    <div class="h-duo">
      ${store.giftReady ? `<button class="h-tilebtn gift" id="h-gift">${ic("gift")}<b>${tr("giftDay")}</b><small>+${store.giftAmount}</small></button>` : ""}
      <button class="h-tilebtn" id="h-time">${ic("time")}<b>${tr("timeAttack")}</b><small>${tr("bestScore")}: ${store.bestTime || "–"}</small></button>
    </div>
    <div class="h-remind" id="h-remind"></div>`;
  const mount = (r: HTMLElement) => {
    const num = r.querySelector<HTMLElement>("#h-streaknum")!;
    const to = Number(num.dataset.to), t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / 800); num.textContent = String(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1 && num.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    const left = r.querySelector<HTMLElement>("#h-left")!;
    const t = window.setInterval(() => { if (left.isConnected) left.textContent = clockText(msToMidnight()); else clearInterval(t); }, 30000);
    r.querySelector("#h-daily")!.addEventListener("click", () => { sfx.click(); ui.playDaily(); });
    r.querySelector("#h-time")!.addEventListener("click", () => { sfx.click(); ui.playTime(); });
    r.querySelector("#h-gift")?.addEventListener("click", () => { const n = store.claimGift(); sfx.fanfare(); ui.getWorld().win(); ui.toast(`${ic("gift")} ${tr("giftGot")} <b>+${n}</b> ${ic("coin")}`); render(); });
    void remindRow(r.querySelector<HTMLElement>("#h-remind")!);
  };
  return { html, mount };
}

async function remindRow(box: HTMLElement) {
  const st: PushState = await pushState();
  if (!box.isConnected) return;
  const msg: Partial<Record<PushState, string>> = { unsupported: tr("remindUnsupported"), needsInstall: tr("remindInstall"), blocked: tr("remindBlocked") };
  if (msg[st]) { box.innerHTML = `<p class="h-hint">${gl("bell")} ${msg[st]}</p>`; return; }
  box.innerHTML = `<button class="h-row" id="h-rm" role="switch" aria-checked="${st === "on"}"><span class="h-rowart">${gl("bell")}</span><span class="h-rowtext"><b>${tr("reminders")}</b><small>${tr("remindHelp")}</small></span><span class="h-switch" aria-hidden="true"></span></button>`;
  box.querySelector("#h-rm")!.addEventListener("click", async () => {
    sfx.click();
    if (st === "on") await disablePush(); else await enablePush({ lang: store.lang, last: store.daily.last, streak: store.dailyStreak });
    void remindRow(box);
  });
}

// ---------- Pestaña: Tienda
const SLOT_GLYPH: Record<Slot, Glyph> = { head: "head", face: "face", body: "body", skin: "color", trail: "trail", title: "title", aura: "aura" };
const SWATCH_BASE = 150; // el verde original, en grados de color
export function swatch(i: (typeof ITEMS)[number]) {
  const f = i.finish;
  return f === "pearl" ? `<i class="swatch pearl"></i>` : f === "metal" ? `<i class="swatch chrome"></i>` : f === "dark" ? `<i class="swatch dark"></i>` : f === "dev" ? `<i class="swatch dev"></i>` : f === "cycle" ? `<i class="swatch cycle"></i>` : `<i class="swatch" style="background:hsl(${(SWATCH_BASE + (i.hue ?? 0) + 360) % 360} ${Math.round(90 * Math.min(1, i.sat ?? 1))}% ${Math.round(Math.min(88, Math.max(12, 55 * (i.bright ?? 1))))}%)"></i>`;
}

const hex6 = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
/** La «imagen» de un artículo: icono, muestra de color, texto con degradado (título) u orbe de luz (aura). */
export function art(i: (typeof ITEMS)[number]) {
  if (i.slot === "title") return `<i class="ttl" style="--t1:${i.tint![0]};--t2:${i.tint![1]}">${esc(i.name[store.lang])}</i>`;
  if (i.slot === "aura") return `<i class="orb ${i.aura!.rainbow ? "rainbow" : ""}" style="--a1:${hex6(i.aura!.c1)};--a2:${hex6(i.aura!.c2)}"></i>`;
  return i.hue !== undefined ? swatch(i) : ic(i.icon);
}
/** El título puesto, para el nombre del jugador (vacío si no lleva ninguno). */
export function titleHtml(worn: Record<string, string | undefined>) {
  const t = ITEMS.find((i) => i.id === worn.title && i.slot === "title");
  return t ? `<i class="ttl sm" style="--t1:${t.tint![0]};--t2:${t.tint![1]}">${esc(t.name[store.lang])}</i>` : "";
}

const fmtS = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const lockText = (i: (typeof ITEMS)[number]) => (i.reward ? tr("rewardOnly") : i.season ? fmtS(tr("seasonBack"), { m: seasonMonth(seasonById(i.season), store.lang) }) : "");

function shopView(): { html: string; mount: (r: HTMLElement) => void } {
  const current = () => { const worn = store.worn; return { worn, sel: ITEMS.find((i) => i.id === preview && i.slot === shopTab) ?? ITEMS.find((i) => i.id === worn[shopTab]) ?? null }; };
  const cardsHtml = () => {
    const { worn, sel } = current();
    return ITEMS.filter((i) => i.slot === shopTab && (!i.admin || isAdmin()) && (!i.gift || store.owns(i.id))).sort((a, b) => a.price - b.price).map((i) => {
      const has = store.owns(i.id), on = worn[i.slot] === i.id, off = !has && !forSale(i);
      return `<button class="h-item ${rarityOfItem(i)} ${on ? "wearing" : ""} ${has ? "owned" : ""} ${off ? "off" : ""} ${i.season ? "seasonal" : ""} ${sel?.id === i.id ? "sel" : ""}" data-id="${i.id}" aria-pressed="${sel?.id === i.id}">
        <span class="h-itemart">${art(i)}</span>${i.slot === "title" ? "" : `<b>${i.name[store.lang]}</b>`}
        <small>${has ? (on ? `${gl("check")} ${tr("wearing")}` : gl("check")) : off ? `${gl("lock")} ${lockText(i)}` : `${gl("coin")} ${i.price}`}</small></button>`;
    }).join("");
  };
  const detailHtml = () => {
    const { worn, sel } = current();
    if (!sel) return `<div class="h-detail empty"><p>${tr("nothingWorn")}</p></div>`;
    const has = store.owns(sel.id), on = worn[sel.slot] === sel.id, miss = sel.price - store.coins;
    const act = has ? `<button class="h-btn ${on ? "ghost" : "primary"}" id="h-act">${on ? tr("unequip") : tr("equip")}</button>`
      : !forSale(sel) ? `<button class="h-btn ghost" id="h-act" disabled>${gl("lock")} ${lockText(sel)}</button>`
      : miss <= 0 ? `<button class="h-btn primary" id="h-act">${tr("buy")} · ${gl("coin")} ${sel.price}</button>`
      : `<button class="h-btn ghost" id="h-act" disabled>${gl("coin")} ${sel.price} · −${miss}</button>`;
    return `<div class="h-detail ${rarityOfItem(sel)}${on ? " worn" : ""}"><span class="h-itemart big">${art(sel)}</span>
      <div class="h-detailtext"><em>${RARITY_NAMES[rarityOfItem(sel)][store.lang]}</em><b>${sel.name[store.lang]}</b><small>${sel.blurb[store.lang]}</small></div>${act}</div>`;
  };
  const season = activeSeason();
  const html = `
    ${season ? `<p class="h-season">${ic("gift")} ${fmtS(tr("seasonNow"), { s: season.name[store.lang], d: seasonEnd(season, store.lang) })}</p>` : ""}
    <div class="h-tabs" role="tablist" aria-label="${tr("itemsLabel")}">${SLOTS.map((sl) => `<button role="tab" class="h-seg" data-s="${sl}" aria-selected="${sl === shopTab}">${gl(SLOT_GLYPH[sl])}<span>${SLOT_NAMES[sl][store.lang]}</span></button>`).join("")}</div>
    <div class="h-items" id="h-items"></div>
    <div id="h-sdetail"></div>`;
  const mount = (r: HTMLElement) => {
    const q = <T extends HTMLElement>(s: string) => r.querySelector<T>(s)!;
    const paint = (cards = true) => {
      const { worn, sel } = current();
      q("#h-sdetail").innerHTML = detailHtml();
      if (cards) q("#h-items").innerHTML = cardsHtml();
      else r.querySelectorAll<HTMLElement>(".h-item").forEach((c) => { const on = c.dataset.id === sel?.id; c.classList.toggle("sel", on); c.setAttribute("aria-pressed", String(on)); });
      r.querySelectorAll<HTMLElement>("[data-s]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.s === shopTab)));
      updateHud();
      paintWorn();
      shopFocus = shopTab === "head" ? "head" : shopTab === "face" ? "face" : shopTab === "body" && sel ? (BODY_BACK.has(sel.id) ? "back" : BODY_FRONT.has(sel.id) ? "front" : "spin") : "spin";
      frame();
      ui.getWorld().dress(sel && !previewOff ? { ...worn, [sel.slot]: sel.id } : worn); // probárselo al tocarlo (comprado o no): antes con otro puesto no se veía hasta pulsar «Poner»
    };
    paint();
    // onclick (y no addEventListener): #h-view es el mismo elemento en cada visita; con addEventListener cada visita sumaba otro manejador
    // y al tocar «Poner» o «Comprar» se ejecutaban varios (compraba y a la vez se quitaba), por eso parecía que no funcionaba.
    r.onclick = (e) => {
      const t = e.target as HTMLElement;
      const tab = t.closest<HTMLElement>("[data-s]"), card = t.closest<HTMLElement>(".h-item"), act = t.closest<HTMLElement>("#h-act");
      if (tab) { sfx.click(); shopTab = tab.dataset.s as Slot; preview = null; paint(); swap(q("#h-items")); q("#h-items").scrollTop = 0; }
      else if (card) { sfx.click(); preview = card.dataset.id!; previewOff = false; paint(false); }
      else if (act && !(act as HTMLButtonElement).disabled) {
        const { worn, sel } = current();
        if (!sel) return;
        if (store.owns(sel.id)) { sfx.click(); const off = worn[sel.slot] === sel.id; store.wear(sel.slot, off ? null : sel.id); preview = sel.id; previewOff = off; }
        else if (store.buy(sel.id)) {
          const rar = rarityOfItem(sel), w = ui.getWorld();
          if (rar === "legendary") { sfx.fanfare(); w.win(); } else if (rar === "epic") { sfx.fanfare(); w.word(); } else { sfx.star(rar === "rare" ? 2 : 1); w.word(); }
          store.wear(sel.slot, sel.id);
          ui.toast(`${ic("coin")} ${tr("bought")} <b>${sel.name[store.lang]}</b>`);
          const got = awardTrophies();
          if (got.length) setTimeout(() => ui.toast(`${ic(`trophy-${got[0].tier}`)} ${tr("trophyGot")}: <b>${got.map((t) => t.name[store.lang]).join(", ")}</b>`), 1800);
        } else { sfx.error(); ui.toast(tr("notEnough")); return; }
        paint();
      }
    };
  };
  return { html, mount };
}

// ---------- Pestaña: Progreso
function progressView(): { html: string; mount: (r: HTMLElement) => void } {
  const runs = store.runs, recent = runs.slice(-20);
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
  const totalStars = LEVELS.reduce((n, l) => n + (store.best(l.id)?.stars ?? 0), 0);
  const miss: Record<string, number> = {};
  runs.slice(-50).forEach((r) => Object.entries(r.miss).forEach(([k, v]) => { miss[k] = (miss[k] ?? 0) + v; }));
  const hardest = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const tile = (label: string, value: string, glyph: Glyph) => `<div class="h-tile">${gl(glyph)}<b>${value}</b><span>${label}</span></div>`;
  const spark = () => {
    const vals = recent.map((r) => r.wpm), max = Math.max(10, ...vals), W = 300, H = 80, pad = 6;
    const x = (i: number) => pad + (vals.length < 2 ? (W - 2 * pad) / 2 : (i * (W - 2 * pad)) / (vals.length - 1)), y = (v: number) => H - pad - (v / max) * (H - 2 * pad);
    const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    return `<svg class="h-spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("wpmChart")}: ${vals.join(", ")}"><polyline points="${pts} ${x(vals.length - 1)},${H - pad} ${x(0)},${H - pad}" class="area"/><polyline points="${pts}" class="line"/>${vals.length ? `<circle cx="${x(vals.length - 1)}" cy="${y(vals[vals.length - 1])}" r="4"/>` : ""}</svg>`;
  };
  const fresh = awardTrophies(); // trofeos ya ganados con el progreso de antes (p. ej. al llegar a la v1)
  const ctx = trophyCtx(), claimed = store.claimed, list = visibleTrophies();
  const trophy = (t: Trophy) => {
    const v = Math.min(t.goal, t.value(ctx)), done = claimed.includes(t.id), item = t.item ? ITEMS.find((i) => i.id === t.item) : undefined;
    return `<li class="h-trophy ${t.tier}${done ? " done" : ""}">${ic(`trophy-${t.tier}`)}<span class="h-trtext"><b>${esc(t.name[store.lang])}</b><small>${esc(t.desc[store.lang])}</small>
      ${done ? `<em>${gl("check")} ${tr("trophyDone")}</em>` : `<span class="h-trbar" role="progressbar" aria-valuemin="0" aria-valuemax="${t.goal}" aria-valuenow="${v}"><i style="width:${(100 * v) / t.goal}%"></i></span><em>${v}/${t.goal}</em>`}</span>
      <span class="h-trprize">${t.coins ? `${ic("coin")}<b>${t.coins}</b>` : ""}${item ? ic(item.icon) : ""}</span></li>`;
  };
  const got = list.filter((t) => claimed.includes(t.id)).length;
  const html = `
    ${runs.length === 0 ? `<p class="h-empty">${tr("noRuns")}</p>` : `
    <div class="h-tiles">${tile(tr("avgWpm"), String(avg(recent.map((r) => r.wpm))), "bolt")}${tile(tr("bestWpm"), String(Math.max(...runs.map((r) => r.wpm))), "trophy")}${tile(tr("avgAcc"), `${avg(recent.map((r) => r.acc))}%`, "check")}${tile(tr("totalStars"), `${totalStars}/${LEVELS.length * 3}`, "star")}</div>
    <section class="h-card"><h3>${tr("wpmChart")}</h3>${spark()}</section>
    ${hardest.length ? `<section class="h-card"><h3>${tr("hardKeys")}</h3><div class="h-chips">${hardest.map(([k, n]) => `<span class="h-chip">${esc(k === " " ? "␣" : k)}<small>×${n}</small></span>`).join("")}</div></section>` : ""}`}
    <button class="h-row" id="h-comm" hidden><span class="h-rowart">${gl("user")}</span><span class="h-rowtext"><b>${tr("community")}</b><small>${tr("communityHint")}</small></span><span class="h-rowgo">${gl("chevron")}</span></button>
    <button class="h-row" id="h-rank"><span class="h-rowart">${gl("trophy")}</span><span class="h-rowtext"><b>${tr("ranking")}</b><small>${store.online.on ? `${tr("scopeRoom")}: ${store.online.room || "–"}` : tr("scopeWorld")}</small></span><span class="h-rowgo">${gl("chevron")}</span></button>
    <section class="h-card h-trophies"><h3>${tr("trophies")} <small>${got}/${list.length}</small></h3><ul>${list.map(trophy).join("")}</ul></section>`;
  const mount = (r: HTMLElement) => {
    if (fresh.length) { sfx.star(3); ui.toast(`${ic(`trophy-${fresh[0].tier}`)} ${tr("trophyGot")}: ${fresh.map((t) => t.name[store.lang]).join(", ")}`); }
    r.querySelector("#h-rank")!.addEventListener("click", () => { sfx.click(); ui.ranking("daily", "world"); });
    const comm = r.querySelector<HTMLElement>("#h-comm")!;
    comm.addEventListener("click", () => { sfx.click(); openCommunity(); });
    void account.googleId().then((id) => { if (id || account.linked()) comm.hidden = false; }); // solo si el servidor ya tiene Google configurado
  };
  return { html, mount };
}

// ---------- Cuenta con Google (se muestra solo si el servidor ya tiene el id de Google configurado)
/** Tarjeta de cuenta: arriba de Ajustes, con el estado a simple vista («Vinculado con Google» / «No vinculado»). */
async function mountAccount(box: HTMLElement) {
  if (!account.linked() && !(await account.googleId())) return; // sin Google configurado: no se ofrece
  box.hidden = false;
  const draw = () => {
    const i = account.info();
    if (i) {
      box.innerHTML = `<div class="h-acct ok"><span class="h-acctav" aria-hidden="true">${esc((i.name || store.current || "?")[0].toUpperCase())}</span>
          <div class="h-accttext"><span class="h-badge ok">${gl("check")} ${tr("acctLinkedShort")}</span><b>${esc(i.name || tr("account"))}</b><small>${tr("acctLinkedText")}</small></div></div>
        <button class="h-row" id="h-sync"><span class="h-rowart">${gl("swap")}</span><span class="h-rowtext"><b>${tr("accountSync")}</b></span><span class="h-rowgo">${gl("chevron")}</span></button>
        <button class="h-row" id="h-out"><span class="h-rowart">${gl("back")}</span><span class="h-rowtext"><b>${tr("accountOut")}</b></span><span class="h-rowgo">${gl("chevron")}</span></button>
        <button class="h-row danger" id="h-del"><span class="h-rowart">${gl("close")}</span><span class="h-rowtext"><b>${tr("accountDelete")}</b></span></button>`;
      box.querySelector("#h-sync")!.addEventListener("click", async () => { sfx.click(); ui.toast((await account.sync()) ? tr("accountSynced") : tr("accountBack")); draw(); updateHud(); });
      box.querySelector("#h-out")!.addEventListener("click", () => { sfx.click(); account.logout(); draw(); updateHud(); });
      box.querySelector("#h-del")!.addEventListener("click", async () => { if (!confirm(tr("accountDeleteAsk"))) return; sfx.click(); await account.deleteAccount(); draw(); updateHud(); });
      return;
    }
    box.innerHTML = `<div class="h-acct warn"><div class="h-accttext"><span class="h-badge warn">${gl("lock")} ${tr("acctNotLinked")}</span><b>${tr("googleSave")}</b><small>${tr("acctNotLinkedText")} ${tr("googleSaveText")}</small></div>
      ${ui.googleCard({ id: "gset" })}</div>`;
    ui.wireGoogle(box, "gset", (ok) => { if (ok) { ui.toast(tr("accountDone")); rebuild(); } });
  };
  draw();
}

// ---------- Pestaña: Ajustes
function moreView(): { html: string; mount: (r: HTMLElement) => void } {
  const sw = (id: string, glyph: Glyph, title: string, on: boolean, sub = "") => `<button class="h-row" id="${id}" role="switch" aria-checked="${on}"><span class="h-rowart">${gl(glyph)}</span><span class="h-rowtext"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="h-switch" aria-hidden="true"></span></button>`;
  const link = (id: string, glyph: Glyph, title: string, sub = "") => `<button class="h-row" id="${id}"><span class="h-rowart">${gl(glyph)}</span><span class="h-rowtext"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="h-rowgo">${gl("chevron")}</span></button>`;
  const html = `
    <section class="h-group" id="h-acct" hidden></section>
    <section class="h-group">
      <div class="h-row static"><span class="h-rowart">${gl("globe")}</span><span class="h-rowtext"><b>${tr("otherLang")}</b></span>
        <span class="h-seggroup" role="radiogroup"><button role="radio" aria-checked="${store.lang === "es"}" data-l="es">ES</button><button role="radio" aria-checked="${store.lang === "en"}" data-l="en">EN</button></span></div>
      <div class="h-row static"><span class="h-rowart">${gl("bolt")}</span><span class="h-rowtext"><b>${tr("quality")}</b><small>${tr("qualityHint")}</small></span>
        <select id="h-quality" class="h-select" aria-label="${tr("quality")}">${QUALITIES.map((q) => `<option value="${q}"${q === getQuality() ? " selected" : ""}>${tr(("q_" + q) as Key)}</option>`).join("")}</select></div>
      ${sw("h-music", "music", tr("music"), store.music)}
      ${sw("h-sound", "volume", tr("sound"), !store.muted)}
      ${sw("h-help", "keyboard", tr("kbdHelp"), store.help)}
    </section>
    <section class="h-group">
      ${link("h-who2", "user", tr("player"), esc(store.current))}
      ${link("h-guide", "hands", tr("guide"))}
      ${link("h-redeem", "gift", tr("giftTitle"), tr("giftRowHint"))}
      ${link("h-box", "mail", tr("box"))}
      <div id="h-install"></div>
    </section>
    <section class="h-group"><h3 class="h-grouptitle">${tr("advanced")}</h3>${link("h-perf", "bolt", tr("perfTitle"), tr("perfHint"))}</section>
    ${isAdmin() ? `<section class="h-group">${link("h-admin", "more", "Modo desarrollador")}</section>` : ""}
    <p class="h-version">${tr("gameVersion")} ${versionText}</p>`;
  const mount = (r: HTMLElement) => {
    const toggle = (id: string, fn: () => boolean) => r.querySelector(`#${id}`)!.addEventListener("click", (e) => { sfx.click(); (e.currentTarget as HTMLElement).setAttribute("aria-checked", String(fn())); });
    toggle("h-music", () => { store.music = !store.music; setMusicOn(store.music); unlockAudio(); music.start(); return store.music; });
    toggle("h-sound", () => { store.muted = !store.muted; setMuted(store.muted); unlockAudio(); music.start(); return !store.muted; });
    r.querySelector<HTMLSelectElement>("#h-quality")!.addEventListener("change", (e) => { setQuality((e.target as HTMLSelectElement).value as Quality); location.reload(); });
    r.querySelector("#h-perf")!.addEventListener("click", () => { sfx.click(); perf.showOverlay(); ui.toast(tr("perfOn")); });
    toggle("h-help", () => { store.help = !store.help; return store.help; });
    r.querySelector(".h-seggroup")!.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-l]");
      if (!b || b.dataset.l === store.lang) return;
      sfx.click(); store.lang = b.dataset.l as typeof store.lang; document.documentElement.lang = store.lang; rebuild();
    });
    r.querySelector("#h-who2")!.addEventListener("click", () => { sfx.click(); ui.profile(() => openHub("more")); });
    r.querySelector("#h-guide")!.addEventListener("click", () => { sfx.click(); ui.guide(() => openHub("more")); });
    r.querySelector("#h-redeem")!.addEventListener("click", () => { sfx.click(); openRedeem(); });
    r.querySelector("#h-box")!.addEventListener("click", () => { sfx.click(); ui.suggest(() => openHub("more")); });
    r.querySelector("#h-admin")?.addEventListener("click", () => { sfx.click(); ui.adminPanel(); });
    mountAccount(r.querySelector<HTMLElement>("#h-acct")!);
    const slot = r.querySelector<HTMLElement>("#h-install")!;
    if (ui.canInstall()) {
      slot.innerHTML = `<button class="h-row" id="h-inst"><span class="h-rowart">${gl("download")}</span><span class="h-rowtext"><b>${tr("install")}</b><small id="h-insthint" hidden>${tr("installIos")}</small></span><span class="h-rowgo">${gl("chevron")}</span></button>`;
      slot.querySelector("#h-inst")!.addEventListener("click", async () => { sfx.click(); if (!(await ui.install())) slot.querySelector<HTMLElement>("#h-insthint")!.hidden = false; });
    }
  };
  return { html, mount };
}

// ---------- Carcasa
const VIEWS: Record<HubTab, () => { html: string; mount: (r: HTMLElement) => void }> = { play: () => ({ html: "", mount: () => {} }), daily: dailyView, shop: shopView, progress: progressView, more: moreView };
const TITLES: Record<HubTab, Key> = { play: "pick", daily: "daily", shop: "shop", progress: "progress", more: "settings" };

/** El resaltado de la pestaña activa se desliza de una a otra (en vez de aparecer y desaparecer). */
function moveInd() {
  const nav = document.querySelector<HTMLElement>(".h-nav"), t = nav?.querySelector<HTMLElement>('.h-tab[aria-current="page"]'), ind = nav?.querySelector<HTMLElement>(".h-ind");
  if (!nav || !t || !ind) return;
  ind.style.cssText = `width:${t.offsetWidth}px;height:${t.offsetHeight}px;transform:translate(${t.offsetLeft}px,${t.offsetTop}px)`;
}
/** Los números del HUD suben o bajan contando, con un pequeño rebote. */
function tween(el: HTMLElement | null, to: string) {
  if (!el) return;
  const from = Number(el.textContent), end = Number(to);
  if (!Number.isFinite(from) || !Number.isFinite(end) || from === end || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 520;
  el.parentElement?.classList.remove("bump"); void el.parentElement?.offsetWidth; el.parentElement?.classList.add("bump");
  const step = (now: number) => { const k = Math.min(1, (now - t0) / dur); el.textContent = String(Math.round(from + (end - from) * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = to; };
  requestAnimationFrame(step);
}

function swap(el: HTMLElement) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }

export function updateHud() {
  const c = document.getElementById("h-coins"), s = document.getElementById("h-streak"), n = document.getElementById("h-name"), a = document.getElementById("h-av");
  if (c) { if (Number.isFinite(Number(store.coinsText))) tween(c, store.coinsText); else c.textContent = store.coinsText; }
  if (s) tween(s, String(store.dailyStreak));
  if (n) n.textContent = store.current;
  const tt = document.getElementById("h-title"); if (tt) tt.innerHTML = titleHtml(store.worn);
  if (a) a.textContent = (store.current[0] ?? "?").toUpperCase();
  const who = document.getElementById("h-who");
  if (who) { who.dataset.acct = account.linked() ? "on" : googleOn ? "off" : ""; who.title = account.linked() ? tr("acctLinkedShort") : googleOn ? tr("acctNotLinked") : ""; }
  if (!googleChecked) { googleChecked = true; void account.googleId().then((g) => { googleOn = !!g; if (g) updateHud(); }); }
}
let googleOn = false, googleChecked = false;

/** Dónde queda el escenario libre: la cámara deja a Vectorcito en su centro, sin que el panel lo tape. */
/** Vuelve a centrar a Vectorcito en el escenario libre (tras una ventana que lo movió). */
export function hubFrame() { frame(); }
function frame() {
  const stage = document.querySelector<HTMLElement>(".h-stage");
  if (!stage) return;
  const r = stage.getBoundingClientRect();
  ui.getWorld().hub(cur === "shop", (r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, cur === "shop" ? shopFocus : "spin", r.height / innerHeight);
}
/** Lo que se lleva en la espalda se mira por detrás; lo del pecho, por delante. */
const BODY_BACK = new Set(["wings", "batwings", "jetpack", "backpack", "cape", "parachute", "guitar", "foxtail", "balloons"]);
const BODY_FRONT = new Set(["medal", "tie", "bow", "devbadge", "tuxedo", "labcoat", "vest", "champbelt", "armor"]);
let shopFocus: ShopFocus = "spin";

function render(animate = false) {
  const shell = document.querySelector<HTMLElement>(".shell");
  const view = document.getElementById("h-view");
  if (!shell || !view) return;
  const prev = TABS.findIndex((t) => t.id === (shell.dataset.tab as HubTab)), now = TABS.findIndex((t) => t.id === cur);
  view.style.setProperty("--dir", now >= prev ? "1" : "-1");
  shell.dataset.tab = cur;
  shell.querySelectorAll<HTMLElement>(".h-tab").forEach((b) => { const on = b.dataset.t === cur; b.toggleAttribute("aria-current", on); if (on) b.setAttribute("aria-current", "page"); });
  if (cur !== "play" && mapStop) { mapStop(); ui.getWorld().theme("menu"); ui.getWorld().mode("hub"); }
  const title = document.getElementById("h-title");
  if (title) title.textContent = tr(TITLES[cur]);
  if (cur === "play") { view.innerHTML = ""; if (!mapStop) mountMap(shell); }
  else {
    const { html, mount } = VIEWS[cur]();
    view.innerHTML = html;
    if (animate) swap(view);
    mount(view);
  }
  updateHud();
  moveInd();
  if (cur !== "shop") ui.getWorld().dress(store.worn);
  paintWorn();
  frame();
}

/** Lo que lleva puesto: un circulito por cosmético (a la izquierda, bajo el menú; en el teléfono, tras un botón).
 *  Tocarlo lleva a su sección de la tienda; la X lo quita. */
function paintWorn() {
  const box = document.getElementById("h-worn");
  if (!box) return;
  const worn = store.worn, items = SLOTS.map((sl) => ITEMS.find((i) => i.id === worn[sl] && i.slot === sl)).filter((i): i is (typeof ITEMS)[number] => !!i);
  box.hidden = cur === "play" || !items.length;
  const open = box.classList.contains("open");
  box.innerHTML = `<button class="h-wornbtn" aria-expanded="${open}" aria-controls="h-wornlist" aria-label="${tr("wornTitle")}">${gl("shop")}<b>${items.length}</b></button>
    <ul class="h-wornlist" id="h-wornlist">${items.map((i) => `<li class="h-wornit ${rarityOfItem(i)}"><button class="h-wornart" data-go="${i.slot}" title="${esc(i.name[store.lang])}" aria-label="${esc(fmtS(tr("wornGo"), { n: i.name[store.lang] }))}">${i.slot === "title" ? gl("title") : art(i)}</button><button class="h-wornx" data-off="${i.slot}" aria-label="${esc(fmtS(tr("wornRemove"), { n: i.name[store.lang] }))}">${gl("close")}</button></li>`).join("")}</ul>`;
  box.onclick = (e) => {
    const t = e.target as HTMLElement, goB = t.closest<HTMLElement>("[data-go]"), off = t.closest<HTMLElement>("[data-off]");
    if (t.closest(".h-wornbtn")) { sfx.click(); box.classList.toggle("open"); box.querySelector(".h-wornbtn")!.setAttribute("aria-expanded", String(box.classList.contains("open"))); return; }
    if (off) { sfx.click(); store.wear(off.dataset.off as Slot, null); preview = null; if (cur === "shop") render(); else { ui.getWorld().dress(store.worn); paintWorn(); } return; }
    if (goB) { sfx.click(); shopTab = goB.dataset.go as Slot; preview = null; box.classList.remove("open"); if (cur === "shop") render(true); else go("shop"); }
  };
}

/** Redibuja la carcasa entera (cambio de idioma). */
function rebuild() { document.querySelector(".shell")?.remove(); openHub(cur, false); }

function shellHtml(nav = true) {
  return `<div class="shell${nav ? "" : " nonav"}" data-tab="${nav ? cur : "screen"}">
    <header class="h-hud">
      <button class="h-who" id="h-who" aria-label="${tr("settings")}"><span class="h-av" id="h-av"></span><span class="h-whotxt"><span class="h-name" id="h-name"></span><span class="h-title" id="h-title"></span></span></button>
      <div class="h-pills">
        <span class="h-pill flame" title="${tr("streak")}">${gl("flame")}<b id="h-streak">0</b></span>
        <span class="h-pill coin" title="${tr("coins")}">${gl("coin")}<b id="h-coins">0</b></span>
      </div>
    </header>
    ${nav ? `<nav class="h-nav" aria-label="Menú"><span class="h-ind" aria-hidden="true"></span>${TABS.map((t) => `<button class="h-tab" data-t="${t.id}">${gl(t.glyph)}<span>${tr(t.label)}</span></button>`).join("")}</nav>` : ""}
    <div class="h-stage" aria-hidden="true"></div>
    <aside class="h-worn" id="h-worn" aria-label="${tr("wornTitle")}"></aside>
    <section class="h-panel" id="h-panel"><header class="h-paneltitle"><h2 id="h-title"></h2><button class="h-collapse" id="h-collapse" aria-label="${tr("collapse")}">${gl("chevron")}</button></header><div class="h-view" id="h-view"></div></section>
  </div>`;
}

let wired = false;
export function openHub(tab?: HubTab, push = true) {
  if (tab) cur = tab;
  const w = ui.getWorld();
  w.theme("menu"); w.mode("hub"); ui.setMood("menu");
  if (!document.querySelector(".shell:not(.nonav)")) {
    ui.show(shellHtml(), (root) => {
      const nav = root.querySelector<HTMLElement>(".h-nav")!;
      nav.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>(".h-tab"); if (b) go(b.dataset.t as HubTab); });
      nav.addEventListener("keydown", (e) => { // flechas para moverse entre pestañas
        const keys = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"]; if (!keys.includes(e.key)) return;
        e.preventDefault();
        const i = TABS.findIndex((t) => t.id === cur), d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
        const next = TABS[(i + d + TABS.length) % TABS.length].id; go(next);
        nav.querySelector<HTMLElement>(`[data-t="${next}"]`)?.focus();
      });
      root.querySelector("#h-who")!.addEventListener("click", () => { sfx.click(); go("more"); });
      root.querySelector("#h-collapse")!.addEventListener("click", () => { sfx.click(); root.querySelector<HTMLElement>(".shell")!.dataset.collapsed = String(root.querySelector<HTMLElement>(".shell")!.dataset.collapsed !== "true"); });
      addEventListener("resize", moveInd);
      const ro = new ResizeObserver(() => frame()); ro.observe(root.querySelector("#h-panel")!); ro.observe(root.querySelector(".h-stage")!);
      ui.onLeave(() => { ro.disconnect(); mapStop?.(); });
      render(false);
      if (!openPendingGift()) showNews();
    }, true);
  } else render(false);
  if (push && history.state?.hub !== cur) history.pushState({ hub: cur }, "");
  if (!wired) {
    wired = true;
    addEventListener("popstate", (e) => { const t = (e.state as { hub?: HubTab } | null)?.hub; if (t && document.querySelector(".shell")) { cur = t; render(true); } });
  }
}

// ---------- Novedades de la versión: una vez por versión con `news`, solo a quien ya jugaba (al nuevo no le es «nuevo»)
const NEWS = "vectorcitos-run:news";
function showNews() {
  const last = entries.filter((e) => e.news).pop();
  let seen: string | null = null;
  try { seen = localStorage.getItem(NEWS); localStorage.setItem(NEWS, last?.version ?? ""); } catch { return; }
  if (!last || seen === last.version || (seen === null && !store.runs.length)) return;
  const d = document.createElement("dialog");
  d.className = "h-news"; d.setAttribute("aria-labelledby", "h-newst");
  d.innerHTML = `<div class="h-wincard"><header><div><em>v${esc(last.version)}</em><h3 id="h-newst">${tr("newsTitle")}</h3></div><button class="h-iconbtn" id="h-newsx" aria-label="${tr("closeBtn")}">${gl("close")}</button></header>
    <ul>${last.news![store.lang].map((t) => `<li>${gl("star")}<span>${esc(t)}</span></li>`).join("")}</ul>
    <button class="h-cta" id="h-newsok" autofocus>${gl("play")} ${tr("newsOk")}</button></div>`;
  document.body.appendChild(d); // fuera de #app: en el mapa #app no recibe toques salvo sus controles
  const close = () => { sfx.click(); d.close(); };
  d.querySelector("#h-newsx")!.addEventListener("click", close); d.querySelector("#h-newsok")!.addEventListener("click", close);
  d.addEventListener("click", (e) => { if (e.target === d) close(); }); // tocar fuera cierra
  d.addEventListener("close", () => d.remove());
  d.showModal();
}

function go(tab: HubTab) {
  if (tab === cur) return;
  sfx.click(); cur = tab; render(true);
  history.pushState({ hub: cur }, "");
}

/** Pantallas con la misma carcasa que el menú pero sin navegación (resultados): HUD arriba, Vectorcito en el escenario y el contenido en el panel. */
export function openPanelScreen(o: { title: string; html: string; mount: (panel: HTMLElement) => void; coinsFrom?: number }) {
  const w = ui.getWorld();
  w.mode("hub"); w.hub(false, 0.35, 0.3);
  ui.show(shellHtml(false), (root) => {
    root.querySelector("#h-title")!.textContent = o.title;
    const view = root.querySelector<HTMLElement>("#h-view")!;
    view.innerHTML = o.html;
    // el contador de monedas del HUD arranca en lo que había y sube cuando llega la recompensa
    const coins = root.querySelector<HTMLElement>("#h-coins");
    updateHud();
    if (o.coinsFrom !== undefined && coins && Number.isFinite(Number(store.coinsText)) && o.coinsFrom !== Number(store.coinsText)) { coins.textContent = String(o.coinsFrom); setTimeout(updateHud, 1300); }
    root.querySelector("#h-who")?.addEventListener("click", () => { /* aquí no se navega: se vuelve con los botones */ });
    const ro = new ResizeObserver(() => { const st = root.querySelector(".h-stage"); if (!st) return; const r = st.getBoundingClientRect(); ui.getWorld().hub(false, (r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight); });
    ro.observe(root.querySelector("#h-panel")!); ro.observe(root.querySelector(".h-stage")!);
    ui.onLeave(() => ro.disconnect());
    o.mount(view);
  }, true);
}
