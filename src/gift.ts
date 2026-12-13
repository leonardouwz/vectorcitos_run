// Regalo de Navidad: canje de un código (QR de la tarjeta o escrito a mano en Ajustes) y apertura sorpresa de lo que trae.
import { GIFT_PACKS, ITEMS, rarityOfItem } from "./cosmetics";
import { gl } from "./glyphs";
import { sfx } from "./audio";
import { store } from "./store";
import * as account from "./account";
import * as ui from "./ui";
import { art, hubFrame, openHub } from "./hub";

const PENDING = "vectorcitos-run:gift-pending";
const tr = (k: Parameters<typeof ui.tr>[0]) => ui.tr(k), esc = (s: string) => ui.esc(s); // por función: hay un ciclo de imports con ui.ts
const read = () => { try { return localStorage.getItem(PENDING); } catch { return null; } };
/** Identificador de este dispositivo (para que el servidor cuente los usos del código sin gastar otro si vuelve a canjear). */
function deviceId() {
  try { const k = "vectorcitos-run:gift-dev"; let v = localStorage.getItem(k); if (!v) { v = crypto.randomUUID(); localStorage.setItem(k, v); } return v; } catch { return "sin-almacenamiento-" + Math.random().toString(36).slice(2, 12); }
}
const clear = () => { try { localStorage.removeItem(PENDING); } catch { /* sin almacenamiento */ } };

/** Al abrir el juego: si el enlace trae `?regalo=CODIGO` se guarda para canjearlo en cuanto haya jugador, y se limpia la dirección. */
export function captureGift() {
  const u = new URL(location.href), code = u.searchParams.get("regalo");
  if (!code) return;
  try { localStorage.setItem(PENDING, code.slice(0, 40)); } catch { /* sin almacenamiento */ }
  u.searchParams.delete("regalo");
  history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash);
}

/** Canjea el código: pide al servidor qué paquete es y se lo da al jugador. Devuelve los cosméticos nuevos, o el motivo del fallo. */
export async function redeem(code: string): Promise<{ ids: string[] } | { error: "invalid" | "expired" | "full" | "offline" }> {
  try {
    const res = await fetch("/api/gift", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, device: deviceId() }), signal: AbortSignal.timeout(8000) });
    const j = (await res.json().catch(() => ({}))) as { pack?: string; error?: string };
    if (!res.ok || !j.pack || !GIFT_PACKS[j.pack]) return { error: j.error === "expired" ? "expired" : j.error === "full" ? "full" : "invalid" };
    const ids = store.redeemPack(j.pack);
    // lo exclusivo se estrena puesto: taza, barba, estela y título
    for (const id of ["cocoamug", "santabeard", "trail-cocoa", "title-regalo"]) if (ids.includes(id)) store.wear(ITEMS.find((i) => i.id === id)!.slot, id);
    ui.getWorld().dress(store.worn);
    void account.sync();
    return { ids };
  } catch { return { error: "offline" }; }
}

function dialog(html: string) {
  const d = document.createElement("dialog");
  d.className = "h-news gift-dlg"; d.setAttribute("aria-labelledby", "g-title");
  d.innerHTML = `<div class="h-wincard">${html}</div>`;
  document.body.appendChild(d); // fuera de #app, como las novedades
  d.addEventListener("close", () => d.remove());
  d.addEventListener("cancel", () => sfx.click());
  d.showModal();
  return d;
}

/** Ventana para escribir el código a mano (Ajustes) o confirmar el que llegó por QR. */
export function openRedeem(prefill = "") {
  const d = dialog(`<header><div><em>${gl("gift")}</em><h3 id="g-title">${tr("giftTitle")}</h3></div><button class="h-iconbtn" id="g-x" aria-label="${tr("closeBtn")}">${gl("close")}</button></header>
    <p class="gift-hint">${tr("giftHint")}</p>
    <input id="g-code" class="gift-input" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="NAV-XXXX-XXXX" aria-label="${tr("giftCode")}" value="${esc(prefill)}" />
    <p class="gift-msg" id="g-msg" role="status" aria-live="polite"></p>
    <button class="h-cta" id="g-go">${gl("gift")} ${tr("giftApply")}</button>`);
  const input = d.querySelector<HTMLInputElement>("#g-code")!, msg = d.querySelector<HTMLElement>("#g-msg")!, go = d.querySelector<HTMLButtonElement>("#g-go")!;
  const close = () => { sfx.click(); d.close(); };
  d.querySelector("#g-x")!.addEventListener("click", close);
  const run = async () => {
    const code = input.value.trim(); if (!code) { input.focus(); return; }
    go.disabled = true; msg.textContent = tr("giftWorking");
    const r = await redeem(code);
    go.disabled = false;
    if ("error" in r) { sfx.error(); msg.textContent = tr(r.error === "expired" ? "giftExpired" : r.error === "full" ? "giftFull" : r.error === "offline" ? "giftOffline" : "giftBad"); input.focus(); return; }
    clear(); d.close();
    if (r.ids.length) reveal(r.ids); else ui.toast(`${gl("gift")} ${tr("giftHave")}`);
  };
  go.addEventListener("click", run);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") void run(); });
  input.focus();
  return d;
}

/** Caja de regalo en 3D con CSS (sin otro contexto WebGL: así va fluido en el teléfono). */
const boxHtml = () => `<div class="gb-shake"><span class="gb-rays"></span><div class="gb"><div class="gb-body"><i class="b-f"></i><i class="b-k"></i><i class="b-r"></i><i class="b-l"></i><i class="b-in"></i><i class="b-d"></i></div>
  <div class="gb-lid"><i class="l-f"></i><i class="l-k"></i><i class="l-r"></i><i class="l-l"></i><i class="l-t"></i><i class="bow bow1"></i><i class="bow bow2"></i><i class="bow knot"></i></div></div></div>`;

/** Confeti navideño en un canvas 2D (unas 70 piezas, 1,8 s): barato incluso en un teléfono. */
function confetti(cv: HTMLCanvasElement) {
  const g = cv.getContext("2d"); if (!g) return;
  const w = (cv.width = cv.clientWidth), h = (cv.height = cv.clientHeight), cols = ["#ff5a5a", "#ffd86b", "#6bffb0", "#ffffff", "#7ab8ff"];
  const ps = Array.from({ length: 70 }, () => ({ x: w / 2, y: h * 0.55, vx: (Math.random() - 0.5) * 520, vy: -180 - Math.random() * 420, r: 3 + Math.random() * 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, c: cols[(Math.random() * cols.length) | 0] }));
  let last = performance.now(), t = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    g.clearRect(0, 0, w, h);
    for (const p of ps) { p.vy += 760 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.globalAlpha = Math.max(0, 1 - t / 1.8); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); g.restore(); }
    if (t < 1.8 && cv.isConnected) requestAnimationFrame(tick); else g.clearRect(0, 0, w, h);
  };
  requestAnimationFrame(tick);
}

/** Apertura del regalo: una caja 3D que se agita y revienta con confeti; luego las cosas van saliendo una a una
 * (cada una se ve puesta en Vectorcito, que gira en 3D detrás) y se puede saltar la animación. */
function reveal(ids: string[]) {
  const items = ids.map((id) => ITEMS.find((i) => i.id === id)!).filter(Boolean);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, linked = account.linked(), w = ui.getWorld(), wide = innerWidth >= 700;
  openHub("shop", false); // debajo se ve la tienda: Vectorcito gira en 3D a la vista mientras se abre el regalo
  const d = dialog(`<header><div><em>${gl("gift")}</em><h3 id="g-title">${tr("giftOpenTitle")}</h3></div></header>
    <div class="gb-scene" id="g-scene"><button class="gb-btn" id="g-box" aria-label="${tr("giftTapOpen")}">${boxHtml()}</button><canvas class="gb-confetti" aria-hidden="true"></canvas></div>
    <p class="gift-hint" id="g-tap">${tr("giftTapOpen")}</p>
    <ul class="gift-grid" hidden>${items.map((i, n) => `<li class="gift-card ${rarityOfItem(i)}" data-n="${n}"><span class="gift-box" aria-hidden="true">${gl("gift")}</span><span class="gift-face"><span class="h-itemart">${art(i)}</span><b>${i.slot === "title" ? "" : esc(i.name[store.lang])}</b></span></li>`).join("")}</ul>
    <p class="gift-hint" id="g-save" hidden>${linked ? "" : tr("giftSave")}</p>
    <div class="gift-actions"><button class="h-btn ghost" id="g-skip" hidden>${tr("giftSkip")}</button><button class="h-cta" id="g-shop" disabled hidden>${gl("shop")} ${tr("giftSeeShop")}</button>${linked ? "" : `<button class="h-btn ghost" id="g-save-btn" disabled hidden>${tr("giftSaveBtn")}</button>`}</div>`);
  d.classList.add("reveal"); d.dataset.wide = String(wide);
  const q = <T extends HTMLElement>(s: string) => d.querySelector<T>(s)!;
  const cards = [...d.querySelectorAll<HTMLElement>(".gift-card")], timers: number[] = [];
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
  d.addEventListener("close", () => { timers.forEach(clearTimeout); w.dress(store.worn); hubFrame(); });
  const finish = () => { q("#g-skip").hidden = true; q("#g-shop").hidden = false; q<HTMLButtonElement>("#g-shop").disabled = false; q("#g-save").hidden = !!linked; d.querySelectorAll<HTMLButtonElement>("#g-save-btn").forEach((b) => { b.hidden = false; b.disabled = false; }); w.dress(store.worn); };
  const openCard = (n: number, last: boolean, loud = true) => {
    const c = cards[n]; if (!c || c.classList.contains("open")) return;
    const it = items[n], rar = rarityOfItem(it);
    c.classList.add("open"); c.scrollIntoView({ block: "nearest" });
    if (loud) { sfx.star(Math.min(3, 1 + (n % 3))); w.dress({ ...store.worn, [it.slot]: it.id }); if (rar === "epic" || rar === "legendary") w.word(); } // se ve puesto en el Vectorcito 3D
    if (last) finish();
  };
  const run = () => { // las cajitas se abren una a una
    q("#g-scene").classList.add("done"); q("#g-tap").hidden = true; q<HTMLUListElement>(".gift-grid").hidden = false; q("#g-skip").hidden = false;
    cards.forEach((_, n) => later(() => openCard(n, n === cards.length - 1), reduce ? 0 : 450 + n * 420));
  };
  q("#g-skip").addEventListener("click", () => { sfx.click(); timers.forEach(clearTimeout); cards.forEach((_, n) => openCard(n, false, false)); finish(); });
  q("#g-shop").addEventListener("click", () => { sfx.click(); d.close(); openHub("shop"); });
  d.querySelector("#g-save-btn")?.addEventListener("click", () => { sfx.click(); d.close(); ui.saveProgress(() => openHub("shop")); });
  const box = q<HTMLButtonElement>("#g-box"), scene = q("#g-scene");
  let started = false;
  const open = () => {
    if (started) return; started = true; box.disabled = true; sfx.click();
    if (reduce) { scene.classList.add("done"); run(); return; }
    scene.classList.add("shake");
    later(() => { scene.classList.remove("shake"); scene.classList.add("open"); sfx.fanfare(); w.win(); confetti(q<HTMLCanvasElement>(".gb-confetti")); }, 650);
    later(run, 1500);
  };
  box.addEventListener("click", open);
  later(open, 9000); // si nadie toca la caja, se abre sola (así el regalo nunca queda sin abrir)
  box.focus();
}

/** Al llegar al menú: si había un código esperando, se abre su ventana (ya escrito). Devuelve true si tomó la pantalla. */
export function openPendingGift(): boolean {
  const code = read();
  if (!code) return false;
  clear();
  openRedeem(code);
  return true;
}
