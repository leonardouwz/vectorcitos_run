// Comunidad: rankings (semana, siempre, siguiendo), perfiles públicos y nombre público. Servidor: api/players.ts y api/account.ts.
import * as account from "./account";
import { ITEMS } from "./cosmetics";
import { LEVELS } from "./content";
import { gl } from "./glyphs";
import { ic } from "./icons";
import { openPanelScreen, swatch } from "./hub";
import { sfx } from "./audio";
import { store } from "./store";
import { tr, esc, lvlName, toast } from "./ui";
import type { Key } from "./i18n";

type Tab = "week" | "all" | "following";
let tab: Tab = "week";

/** Los accesorios de un jugador como fichas pequeñas (el «muñequito»): un icono por pieza puesta. */
const chips = (worn: Record<string, string>) => {
  const items = Object.values(worn).map((id) => ITEMS.find((i) => i.id === id)).filter((i): i is (typeof ITEMS)[number] => !!i && !i.admin);
  return items.length ? items.map((i) => `<span class="c-chip" title="${esc(i.name[store.lang])}">${i.hue !== undefined ? swatch(i) : ic(i.icon)}</span>`).join("") : `<span class="c-none">${tr("cNothingWorn")}</span>`;
};
const lastLevel = (id: number) => { const l = LEVELS.find((x) => x.id === id); return l ? `${lvlName(l)} · ${tr(l.diff)}` : "—"; };
const nameError = (e: string): Key => (e === "banned" ? "cNameBanned" : e === "reserved" ? "cNameReserved" : e === "taken" ? "cNameTaken" : e === "full" ? "cNameFull" : e === "offline" ? "cOffline" : "cNameInvalid");

export function openCommunity() {
  openPanelScreen({
    title: tr("community"),
    html: `<div class="c-wrap" id="c-wrap"></div>`,
    mount: (root) => {
      const wrap = root.querySelector<HTMLElement>("#c-wrap")!;
      const draw = async () => {
        const info = account.info();
        if (!info) { wrap.innerHTML = `<p class="h-empty">${tr("cNeedAccount")}</p>`; return; }
        const mine = info.handle ?? "";
        const namer = mine
          ? ""
          : `<section class="h-card"><h3>${tr("cPickName")}</h3><form id="c-form" class="c-form"><input id="c-name" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${tr("cNameHint")}" /><button class="h-btn primary" type="submit">${tr("cSave")}</button></form><small id="c-err" class="c-err"></small></section>`;
        wrap.innerHTML = `${namer}
          <div class="h-seggroup c-tabs" role="tablist">${(["week", "all", "following"] as Tab[]).map((t) => `<button role="tab" aria-selected="${tab === t}" data-t="${t}">${tr(t === "week" ? "cWeek" : t === "all" ? "cAll" : "cFollowing")}</button>`).join("")}</div>
          <div id="c-list" class="c-list"><p class="h-empty">${tr("cLoading")}</p></div>
          ${mine ? `<button class="h-row c-leave" id="c-leave"><span class="h-rowart">${gl("close")}</span><span class="h-rowtext"><b>${tr("cLeave")}</b><small>@${esc(mine)}</small></span></button>` : ""}`;
        wrap.querySelector("#c-form")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const err = await account.setHandle((wrap.querySelector<HTMLInputElement>("#c-name")!).value.trim());
          if (err) { sfx.error(); wrap.querySelector("#c-err")!.textContent = tr(nameError(err)); return; }
          sfx.click(); toast(tr("cSaved")); void draw();
        });
        wrap.querySelector(".c-tabs")!.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-t]"); if (b) { sfx.click(); tab = b.dataset.t as Tab; void draw(); } });
        wrap.querySelector("#c-leave")?.addEventListener("click", async () => { sfx.click(); await account.setHandle(""); void draw(); });
        const rows = await account.board(tab);
        const list = wrap.querySelector<HTMLElement>("#c-list");
        if (!list) return;
        if (!rows) { list.innerHTML = `<p class="h-empty">${tr("cOffline")}</p>`; return; }
        if (!rows.length) { list.innerHTML = `<p class="h-empty">${tr(tab === "following" ? "cEmptyFollow" : "cEmpty")}</p>`; return; }
        list.innerHTML = rows.map((p, i) => `<button class="c-row ${p.h.toLowerCase() === mine.toLowerCase() ? "me" : ""}" data-h="${esc(p.h)}">
          <span class="c-rank">${i + 1}</span><span class="c-chips">${chips(p.worn)}</span>
          <span class="c-who"><b>${esc(p.h)}</b><small>${gl("star")} ${p.stars}</small></span>
          <span class="c-score">${p.score ?? p.stars}${tab === "week" ? ` <small>${tr("cPoints")}</small>` : ""}</span></button>`).join("");
        list.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-h]"); const p = b && rows.find((r) => r.h === b.dataset.h); if (p) { sfx.click(); profile(p, wrap, draw); } });
      };
      void draw();
    },
  });
}

/** Perfil público: sus accesorios, estrellas, puntos y último nivel; se puede seguir o dejar de seguir. */
function profile(p: account.Player, wrap: HTMLElement, back: () => void) {
  const mine = account.info()?.handle?.toLowerCase() === p.h.toLowerCase();
  const draw = () => {
    wrap.innerHTML = `<button class="h-row c-back" id="c-back"><span class="h-rowart">${gl("back")}</span><span class="h-rowtext"><b>${tr("back")}</b></span></button>
      <section class="h-card c-profile"><h2>@${esc(p.h)}</h2><div class="c-chips big">${chips(p.worn)}</div>
        <div class="h-tiles"><div class="h-tile">${gl("star")}<b>${p.stars}</b><span>${tr("totalStars")}</span></div><div class="h-tile">${gl("bolt")}<b>${p.total}</b><span>${tr("cPoints")}</span></div></div>
        <p class="c-last">${tr("cLast")}: <b>${esc(lastLevel(p.last))}</b></p>
        ${mine ? "" : `<button class="h-btn primary" id="c-follow">${tr(account.follows(p.h) ? "cUnfollow" : "cFollow")}</button>`}</section>`;
    wrap.querySelector("#c-back")!.addEventListener("click", () => { sfx.click(); back(); });
    wrap.querySelector("#c-follow")?.addEventListener("click", async () => { sfx.click(); await account.follow(p.h, !account.follows(p.h)); draw(); });
  };
  draw();
}

