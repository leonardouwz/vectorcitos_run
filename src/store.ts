import { activeSeason } from "./seasons";
import { LEVELS, type Diff, type Lang } from "./content";
import { levelOpen, worldOpen } from "./worlds";
import { detectLang } from "./i18n";
import { dateKey, nextStreak, prevKey } from "./modes";
import { ITEMS, giftFor, GIFT_PACKS, GIFT_FREE, type Slot } from "./cosmetics";
import { isAdmin } from "./remote";

export interface Best { stars: number; wpm: number; acc: number }
export interface Run extends Best { id: number; ts: number; errors: number; secs: number; miss: Record<string, number> }
const MAX_RUNS = 200;
const TOUCH = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
export interface Online { pid: string; on: boolean; room: string }
export interface DayResult { stars: number; wpm: number; acc: number }
export interface Daily { streak: number; last: string; days: Record<string, DayResult> }
interface Data {
  lang: Lang;
  muted: boolean;
  music: boolean;
  current: string;
  profiles: Record<string, Record<number, Best>>;
  history: Record<string, Run[]>;
  time: Record<string, number>;
  daily: Record<string, Daily>;
  online: Record<string, Online>;
  help: boolean;
  /** En pantalla táctil el teclado de colores empieza oculto; se guarda aparte de la preferencia del computador. */
  helpTouch?: boolean;
  guideSeen: Record<string, boolean>;
  coins: Record<string, number>;
  owned: Record<string, string[]>;
  worn: Record<string, Partial<Record<Slot, string>>>;
  gift: Record<string, string>;
  /** v1.0.0: trofeos ya cobrados, niveles superados en supervivencia y contadores (perfectas, combo máximo, racha máxima, temporadas). */
  trophies: Record<string, string[]>;
  survival: Record<string, number[]>;
  stats: Record<string, Record<string, number>>;
}

const KEY = "vectorcitos-run:v2";
let data: Data = { lang: detectLang(), muted: false, music: true, current: "", profiles: {}, history: {}, time: {}, daily: {}, online: {}, help: true, guideSeen: {}, coins: {}, owned: {}, worn: {}, gift: {}, trophies: {}, survival: {}, stats: {} };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) data = { ...data, ...JSON.parse(raw) };
} catch { /* sin almacenamiento: se juega igual, sin guardar */ }

/** Progreso de un jugador (lo que se guarda en la cuenta y se une entre dispositivos). Misma forma que api/_account.ts. */
export interface Snapshot {
  name: string; profile: Record<string, Best>; history: Run[]; time: number;
  daily: Daily; coins: number; owned: string[]; worn: Record<string, string>; gift: string;
  trophies?: string[]; survival?: number[]; stats?: Record<string, number>;
  /** Lo que costó cada cosmético comprado (para fusionar las monedas como «ganadas − gastadas»; ver api/_account.ts). */
  paid?: Record<string, number>;
}

const listeners: (() => void)[] = [];
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* nada */ } };
const save = () => { write(); listeners.forEach((f) => f()); };

export const store = {
  get lang() { return data.lang; },
  set lang(v: Lang) { data.lang = v; save(); },
  get music() { return data.music; },
  set music(v: boolean) { data.music = v; save(); },
  get muted() { return data.muted; },
  set muted(v: boolean) { data.muted = v; save(); },
  /** Avisa cuando cambia el progreso (para sincronizar la cuenta). */
  onChange(fn: () => void) { listeners.push(fn); },
  get current() { return data.current; },
  /** El progreso del jugador actual, listo para la cuenta. */
  snapshot(): Snapshot {
    const n = data.current;
    return { name: n, profile: { ...(data.profiles[n] ?? {}) }, history: data.history[n] ?? [], time: data.time[n] ?? 0, daily: data.daily[n] ?? { streak: 0, last: "", days: {} },
      coins: data.coins[n] ?? 0, owned: data.owned[n] ?? [], worn: { ...(data.worn[n] ?? {}) } as Record<string, string>, gift: data.gift[n] ?? "",
      trophies: data.trophies[n] ?? [], survival: data.survival[n] ?? [], stats: { ...(data.stats[n] ?? {}) },
      paid: Object.fromEntries((data.owned[n] ?? []).flatMap((id) => { const it = ITEMS.find((i) => i.id === id); return it && !it.reward && !it.admin && !GIFT_FREE.has(id) && it.price > 0 ? [[id, it.price]] : []; })) };
  },
  /** Aplica el progreso unido que devolvió la cuenta (no vuelve a avisar, para no sincronizar en bucle). */
  applySnapshot(s: Snapshot) {
    const n = s.name || data.current || "Jugador";
    data.current = n;
    data.profiles[n] = s.profile; data.history[n] = s.history; data.time[n] = s.time; data.daily[n] = s.daily;
    data.coins[n] = s.coins; data.owned[n] = s.owned; data.worn[n] = s.worn as Partial<Record<Slot, string>>; data.gift[n] = s.gift;
    data.trophies[n] = s.trophies ?? []; data.survival[n] = s.survival ?? []; data.stats[n] = s.stats ?? {};
    data.guideSeen[n] = true; // quien ya tiene cuenta no necesita la guía otra vez
    write();
  },
  get names() { return Object.keys(data.profiles); },
  login(name: string) {
    data.current = name;
    data.profiles[name] ??= {};
    save();
  },
  /** Partidas del jugador actual, de la más antigua a la más reciente. */
  get runs(): Run[] { return data.history[data.current] ?? []; },
  addRun(r: Run) {
    const h = (data.history[data.current] ??= []);
    h.push(r);
    if (h.length > MAX_RUNS) h.splice(0, h.length - MAX_RUNS);
    save();
  },
  /** Mejor puntaje de contrarreloj del jugador actual. */
  get bestTime() { return data.time[data.current] ?? 0; },
  recordTime(score: number) {
    const better = score > this.bestTime;
    if (better) { data.time[data.current] = score; save(); }
    return better;
  },
  /** Ajustes del ranking en línea. El código privado (pid) nunca sale del dispositivo, salvo para firmar las marcas. */
  /** Teclado con colores de dedos durante el juego. */
  get help() { return TOUCH ? !!data.helpTouch : data.help; },
  set help(v: boolean) { if (TOUCH) data.helpTouch = v; else data.help = v; save(); },
  get coins() { return isAdmin() ? 999999 : data.coins[data.current] ?? 0; },
  /** Lo que se muestra: el modo desarrollador tiene monedas infinitas. */
  get coinsText() { return isAdmin() ? "∞" : String(this.coins); },
  addCoins(n: number) { if (!isAdmin()) { data.coins[data.current] = this.coins + n; save(); } },
  owns(id: string) {
    const it = ITEMS.find((i) => i.id === id);
    if (it?.admin) return isAdmin(); // los de desarrollador solo existen en el modo admin
    return !!data.owned[data.current]?.includes(id);
  },
  /** Compra un accesorio y lo deja puesto. false si no alcanzan las monedas. */
  buy(id: string) {
    const it = ITEMS.find((i) => i.id === id);
    if (!it || this.owns(id) || this.coins < it.price || !forSale(it)) return false;
    if (!isAdmin()) data.coins[data.current] = this.coins - it.price;
    (data.owned[data.current] ??= []).push(id);
    this.wear(it.slot, id);
    return true;
  },
  /** Abre un paquete de regalo: añade lo que falte y devuelve los ids nuevos (en orden). */
  redeemPack(pack: string): string[] {
    const mine = (data.owned[data.current] ??= []), fresh = (GIFT_PACKS[pack] ?? []).filter((id) => !mine.includes(id));
    mine.push(...fresh);
    if (fresh.length) save();
    return fresh;
  },
  get worn(): Partial<Record<Slot, string>> {
    const w = data.worn[data.current] ?? {};
    return Object.fromEntries(Object.entries(w).filter(([, id]) => id && (!ITEMS.find((i) => i.id === id)?.admin || isAdmin()))) as Partial<Record<Slot, string>>;
  },
  wear(slot: Slot, id: string | null) {
    const w = (data.worn[data.current] ??= {});
    if (id && this.owns(id)) w[slot] = id; else w[slot] = ""; // "" (y no borrar): así la cuenta sabe que se lo quitó y no lo vuelve a poner al sincronizar
    save();
  },
  /** Regalo diario: una vez por día (UTC). Devuelve las monedas o 0 si ya se recogió. */
  get giftReady() { return data.gift[data.current] !== dateKey(); },
  get giftAmount() { return giftFor(this.dailyStreak); },
  claimGift() {
    if (!this.giftReady) return 0;
    const n = this.giftAmount;
    data.gift[data.current] = dateKey();
    this.addCoins(n);
    return n;
  },
  get guideSeen() { return !!data.guideSeen[data.current]; },
  markGuide() { data.guideSeen[data.current] = true; save(); },
  get online(): Online {
    let o = data.online[data.current];
    if (!o) { o = data.online[data.current] = { pid: crypto.randomUUID(), on: false, room: "" }; save(); }
    return o;
  },
  setOnline(patch: Partial<Omit<Online, "pid">>) { Object.assign(this.online, patch); save(); },
  get daily(): Daily { return data.daily[data.current] ?? { streak: 0, last: "", days: {} }; },
  /** Días seguidos vigentes: si pasó más de un día sin jugar el reto, la racha se perdió. */
  get dailyStreak() {
    const d = this.daily, today = dateKey();
    return d.last === today || d.last === prevKey(today) ? d.streak : 0;
  },
  recordDaily(day: string, r: DayResult) {
    const d = (data.daily[data.current] ??= { streak: 0, last: "", days: {} });
    const old = d.days[day];
    d.streak = nextStreak(d.last, day, d.streak);
    d.last = day;
    if (!old || r.stars > old.stars || (r.stars === old.stars && r.wpm > old.wpm)) d.days[day] = r;
    const keep = Object.keys(d.days).sort().slice(-60);
    d.days = Object.fromEntries(keep.map((k) => [k, d.days[k]]));
    save();
  },
  best(id: number): Best | undefined { return data.profiles[data.current]?.[id]; },
  /** Un nivel de la progresión se abre cuando el anterior tiene al menos una estrella. La práctica siempre está abierta. */
  /** Estrellas conseguidas en total (abren los mundos). */
  get totalStars() { return LEVELS.reduce((n, l) => n + (this.best(l.id)?.stars ?? 0), 0); },
  worldOpen(d: Diff) { return worldOpen(d, this.totalStars); },
  unlocked(id: number) {
    const lv = LEVELS.find((l) => l.id === id);
    if (!lv) return false;
    const seq = LEVELS.filter((l) => l.diff === lv.diff), i = seq.findIndex((l) => l.id === id);
    return levelOpen({ world: lv.diff, index: i, free: lv.free, prevCleared: i > 0 && !!this.best(seq[i - 1].id), totalStars: this.totalStars });
  },
  // ---- v1.0.0: supervivencia, trofeos y contadores
  survived(id: number) { return !!data.survival[data.current]?.includes(id); },
  /** Marca el nivel como superado en supervivencia; true si es la primera vez. */
  survive(id: number) { const s = (data.survival[data.current] ??= []); if (s.includes(id)) return false; s.push(id); save(); return true; },
  get survivalCount() { return data.survival[data.current]?.length ?? 0; },
  get claimed(): string[] { return data.trophies[data.current] ?? []; },
  claim(id: string) { const t = (data.trophies[data.current] ??= []); if (t.includes(id)) return false; t.push(id); save(); return true; },
  stat(k: string) { return data.stats[data.current]?.[k] ?? 0; },
  /** Suma a un contador (n) o guarda el máximo (max). */
  bump(k: string, n = 1, max = false) { const s = (data.stats[data.current] ??= {}); s[k] = max ? Math.max(s[k] ?? 0, n) : (s[k] ?? 0) + n; save(); },
  /** Regala un cosmético (premio de un trofeo) sin cobrarlo. */
  grant(id: string) { const o = (data.owned[data.current] ??= []); if (!o.includes(id)) { o.push(id); save(); } },
  record(id: number, r: Best) {
    const p = data.profiles[data.current];
    const old = p[id];
    const better = !old || r.stars > old.stars || (r.stars === old.stars && r.wpm > old.wpm);
    if (better) { p[id] = r; save(); }
    return better;
  },
};

/** Se puede comprar hoy: no es premio de trofeo y, si es de temporada, la temporada está en curso. */
export const forSale = (it: { reward?: true; gift?: true; season?: string }) => !it.reward && !it.gift && (!it.season || activeSeason()?.id === it.season);
