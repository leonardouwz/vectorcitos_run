// Regalo de Navidad: canje de un código (QR de la tarjeta o escrito a mano en Ajustes) y apertura sorpresa de lo que trae.
import { GIFT_PACKS, ITEMS, rarityOfItem } from "./cosmetics";
import { gl } from "./glyphs";
import { sfx } from "./audio";
import { store } from "./store";
import * as account from "./account";
import * as ui from "./ui";
import { art, openHub } from "./hub";

const PENDING = "vectorcitos-run:gift-pending";
const tr = (k: Parameters<typeof ui.tr>[0]) => ui.tr(k), esc = (s: string) => ui.esc(s); // por función: hay un ciclo de imports con ui.ts
const read = () => { try { return localStorage.getItem(PENDING); } catch { return null; } };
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
export async function redeem(code: string): Promise<{ ids: string[] } | { error: "invalid" | "expired" | "offline" }> {
  try {
    const res = await fetch("/api/gift", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), signal: AbortSignal.timeout(8000) });
    const j = (await res.json().catch(() => ({}))) as { pack?: string; error?: string };
    if (!res.ok || !j.pack || !GIFT_PACKS[j.pack]) return { error: j.error === "expired" ? "expired" : "invalid" };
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
    if ("error" in r) { sfx.error(); msg.textContent = tr(r.error === "expired" ? "giftExpired" : r.error === "offline" ? "giftOffline" : "giftBad"); input.focus(); return; }
    clear(); d.close();
    if (r.ids.length) reveal(r.ids); else ui.toast(`${gl("gift")} ${tr("giftHave")}`);
  };
  go.addEventListener("click", run);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") void run(); });
  input.focus();
  return d;
}

/** Apertura del regalo: cajas cerradas que se van abriendo una a una (sorpresa). */
function reveal(ids: string[]) {
  const items = ids.map((id) => ITEMS.find((i) => i.id === id)!).filter(Boolean);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const linked = account.linked();
  const d = dialog(`<header><div><em>${gl("gift")}</em><h3 id="g-title">${tr("giftOpenTitle")}</h3></div></header>
    <ul class="gift-grid">${items.map((i, n) => `<li class="gift-card ${rarityOfItem(i)}" data-n="${n}"><span class="gift-box" aria-hidden="true">${gl("gift")}</span><span class="gift-face"><span class="h-itemart">${art(i)}</span><b>${i.slot === "title" ? "" : esc(i.name[store.lang])}</b></span></li>`).join("")}</ul>
    <p class="gift-hint">${linked ? "" : tr("giftSave")}</p>
    <div class="gift-actions"><button class="h-cta" id="g-shop" disabled>${gl("shop")} ${tr("giftSeeShop")}</button>${linked ? "" : `<button class="h-btn ghost" id="g-save" disabled>${tr("giftSaveBtn")}</button>`}</div>`);
  const cards = [...d.querySelectorAll<HTMLElement>(".gift-card")];
  const finish = () => d.querySelectorAll<HTMLButtonElement>(".gift-actions button").forEach((b) => { b.disabled = false; });
  cards.forEach((c, n) => setTimeout(() => {
    c.classList.add("open"); sfx.star(Math.min(3, 1 + (n % 3)));
    if (rarityOfItem(items[n]) === "epic" || rarityOfItem(items[n]) === "legendary") ui.getWorld().word();
    c.scrollIntoView({ block: "nearest" });
    if (n === cards.length - 1) { sfx.fanfare(); ui.getWorld().win(); finish(); }
  }, reduce ? 0 : 500 + n * 380));
  d.querySelector("#g-shop")!.addEventListener("click", () => { sfx.click(); d.close(); openHub("shop"); });
  d.querySelector("#g-save")?.addEventListener("click", () => { sfx.click(); d.close(); ui.saveProgress(() => openHub("shop")); });
}

/** Al llegar al menú: si había un código esperando, se abre su ventana (ya escrito). Devuelve true si tomó la pantalla. */
export function openPendingGift(): boolean {
  const code = read();
  if (!code) return false;
  clear();
  openRedeem(code);
  return true;
}
