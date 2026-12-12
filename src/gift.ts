// Regalos por código (QR): el enlace `?regalo=CODIGO` se guarda al abrir el juego y se canjea cuando ya hay jugador (servidor: api/_gifts.ts).
import { store } from "./store";

const PENDING = "vectorcitos-run:regalo", DEVICE = "vectorcitos-run:device";
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };

/** Al arrancar: guarda el código del enlace y lo quita de la barra de direcciones (para no canjearlo otra vez al recargar ni compartirlo sin querer). */
export function captureGift() {
  const u = new URL(location.href), code = u.searchParams.get("regalo");
  if (!code) return;
  ls.set(PENDING, code.slice(0, 40));
  u.searchParams.delete("regalo");
  history.replaceState(history.state, "", u.pathname + u.search + u.hash);
}

const device = () => {
  let id = ls.get(DEVICE);
  if (!id) { id = crypto.randomUUID(); ls.set(DEVICE, id); }
  return id;
};

/** Canjea el código pendiente. Devuelve los cosméticos recibidos, el motivo si falló, o null si no hay nada que canjear (o sin conexión: se reintenta luego). */
export async function redeemPending(): Promise<{ items: string[] } | { error: string } | null> {
  const code = ls.get(PENDING);
  if (!code || !store.current) return null;
  let session = "";
  try { session = JSON.parse(localStorage.getItem("vectorcitos-run:account") ?? "null")?.session ?? ""; } catch { /* sin cuenta */ }
  let r: Response;
  try {
    r = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json", ...(session ? { authorization: `Bearer ${session}` } : {}) }, body: JSON.stringify({ op: "redeem", code, device: device() }), signal: AbortSignal.timeout(10000) });
  } catch { return null; }
  if (r.status >= 500) return null;
  ls.set(PENDING, null);
  const j = (await r.json().catch(() => ({}))) as { items?: string[]; error?: string };
  if (!r.ok || !j.items) return { error: j.error ?? "invalid" };
  store.grantGift(j.items);
  return { items: j.items };
}
