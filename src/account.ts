// Cuenta vinculada con Google: guarda el progreso en la nube y lo une entre dispositivos (servidor: api/account.ts).
import { store } from "./store";

const KEY = "vectorcitos-run:account";
export interface Info { name: string; picture: string; handle?: string; follows?: string[] }
interface Saved { session: string; info: Info }

const read = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };
let saved = read();
const keep = (s: Saved | null) => { saved = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } };

export const linked = () => !!saved;

/** Qué ofrecer en el inicio: «linked» = ya vinculado (no se pide nada); «local» = hay progreso en el dispositivo sin cuenta (ofrecer guardarlo);
 *  «empty» = no hay nada (puede ser nuevo o alguien que ya tiene cuenta: ofrecer crear jugador o iniciar sesión). */
export const startState = (isLinked: boolean, hasLocal: boolean): "linked" | "local" | "empty" => (isLinked ? "linked" : hasLocal ? "local" : "empty");
export const info = () => saved?.info ?? null;

const post = async (body: object): Promise<Response | null> => {
  try { return await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json", ...(saved ? { authorization: `Bearer ${saved.session}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) }); }
  catch { return null; }
};

/** El id de cliente de Google, o "" si todavía no está configurado en el servidor (entonces no se ofrece la cuenta). */
let clientId: Promise<string> | null = null;
export function googleId(): Promise<string> {
  return (clientId ??= fetch("/api/account", { signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : { google: "" })).then((j: { google?: string }) => j.google ?? "").catch(() => ""));
}

type GIS = { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } };
let gis: Promise<GIS> | null = null;
const loadGoogle = () => (gis ??= new Promise<GIS>((ok, fail) => {
  const w = window as unknown as { google?: GIS };
  if (w.google) return ok(w.google);
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client"; s.async = true;
  s.onload = () => (w.google ? ok(w.google) : fail(new Error("gis")));
  s.onerror = () => { gis = null; fail(new Error("gis")); };
  document.head.appendChild(s);
}));

/** Dibuja el botón oficial de Google dentro de `el` y devuelve true si pudo (false: sin configurar, bloqueado o sin conexión).
 *  El botón de Google tiene un ancho fijo en píxeles: se mide el espacio real DESPUÉS de pintar el contenedor y se redibuja si cambia
 *  (girar el teléfono, redimensionar la ventana); antes se fijaba a 320 px y en pantallas estrechas se cortaba.
 *  `done(ok)` avisa cuando termina de entrar (true) o falla (false). */
export async function mountButton(el: HTMLElement, done: (ok: boolean) => void) {
  const id = await googleId();
  if (!id) return false;
  let g: GIS;
  try { g = await loadGoogle(); } catch { return false; }
  try { g.accounts.id.initialize({ client_id: id, callback: async (res: { credential?: string }) => done(await login(res.credential ?? "")) }); } catch { return false; }
  let drawn = 0;
  const draw = () => {
    const w = Math.round(Math.min(380, el.clientWidth));
    if (w < 180 || Math.abs(w - drawn) < 6) return; // oculto o sin cambios reales
    drawn = w; el.replaceChildren();
    g.accounts.id.renderButton(el, { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "left", locale: store.lang, width: w });
  };
  requestAnimationFrame(draw);
  if (typeof ResizeObserver !== "undefined") { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(draw, 120); }).observe(el); }
  return true;
}

/** Entra con el token de Google: el servidor une el progreso de este dispositivo con el de la cuenta. */
export async function login(idToken: string) {
  if (!idToken) return false;
  const r = await post({ op: "login", idToken, snapshot: store.snapshot() });
  if (!r?.ok) return false;
  const j = await r.json();
  keep({ session: j.session, info: j.account });
  // cuenta nueva en un dispositivo sin jugador: se usa el nombre de pila de Google en vez de «Jugador»
  if (!j.snapshot.name && !store.current) j.snapshot.name = String(j.account?.name ?? "").trim().split(/\s+/)[0].slice(0, 16);
  store.applySnapshot(j.snapshot);
  return true;
}

/** Sube el progreso y recibe el unido. false si no se pudo; si la sesión caducó, se cierra. */
let rev = 0; // cambia con cada avance: si cambió mientras se sincronizaba, no se pisa lo nuevo (la siguiente vuelta lo sube)
export async function sync() {
  if (!saved) return false;
  const at = rev;
  const r = await post({ op: "sync", snapshot: store.snapshot() });
  if (!r) return false;
  if (r.status === 401) { keep(null); return false; }
  if (!r.ok) return false;
  const j = await r.json();
  if (saved && j.account) keep({ ...saved, info: j.account });
  if (rev === at) store.applySnapshot(j.snapshot);
  return true;
}

export const logout = () => keep(null);
export async function deleteAccount() { await post({ op: "delete" }); keep(null); }

// Sincronización automática poco después de cada cambio de progreso.
let timer = 0;
store.onChange(() => { rev++; if (!saved) return; clearTimeout(timer); timer = window.setTimeout(() => void sync(), 4000); });

// ---- Comunidad: nombre público, seguir jugadores y rankings (servidor: api/players.ts)
export interface Player { h: string; worn: Record<string, string>; stars: number; total: number; last: number; wk: { k: string; s: number }; score?: number }
export interface Mark { h: string; s: number; w: number; a: number }

/** Elige (o con "" retira) el nombre público. Devuelve null si salió bien, o el motivo: invalid, banned, reserved, taken, full. */
export async function setHandle(handle: string): Promise<string | null> {
  const r = await post({ op: "handle", handle });
  if (!r) return "offline";
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return (j as { error?: string }).error ?? "invalid";
  if (saved) keep({ ...saved, info: { ...saved.info, handle: (j as { handle: string }).handle } });
  void sync(); // publica enseguida tus estrellas y marcas
  return null;
}
export async function follow(h: string, on: boolean) {
  const r = await post({ op: on ? "follow" : "unfollow", handle: h });
  if (!r?.ok || !saved) return false;
  keep({ ...saved, info: { ...saved.info, follows: ((await r.json()) as { follows: string[] }).follows } });
  return true;
}
export const follows = (h: string) => !!saved?.info.follows?.includes(h.toLowerCase());

const get = async <T>(qs: string, auth = false): Promise<T | null> => {
  try {
    const r = await fetch(`/api/players?${qs}`, { headers: auth && saved ? { authorization: `Bearer ${saved.session}` } : {}, signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
};
export const board = (b: "week" | "all" | "following") => get<{ rows: Player[] }>(`board=${b}`, b === "following").then((j) => j?.rows ?? null);
/** Marcas globales de un nivel; se piden una vez por nivel y sesión (la ventana del nivel y la partida comparten la respuesta). */
const marksOf = new Map<number, Promise<Mark[]>>();
export const levelMarks = (id: number) => {
  let m = marksOf.get(id);
  if (!m) { m = get<{ marks: Mark[] }>(`level=${id}`).then((j) => { if (!j) marksOf.delete(id); return j?.marks ?? []; }); marksOf.set(id, m); } // sin conexión: no se guarda y se reintenta
  return m;
};
