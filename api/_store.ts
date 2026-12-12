import { get, put } from "@vercel/blob";

/** Lee y guarda JSON en el Blob privado (null si no existe). */
export async function readJson<T>(path: string): Promise<T | null> {
  try { const r = await get(path, { access: "private" }); if (r && r.statusCode === 200) return JSON.parse(await new Response(r.stream).text()) as T; } catch { /* aún no existe */ }
  return null;
}
export const writeJson = (path: string, v: unknown) => put(path, JSON.stringify(v), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
