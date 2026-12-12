// Estadística pura de tiempos de cuadro (sin navegador, para poder probarla).
export interface Summary { n: number; fps: number; p50: number; p95: number; p99: number; slow33: number; slow50: number }
export function summarize(ms: number[]): Summary {
  const n = ms.length;
  if (!n) return { n: 0, fps: 0, p50: 0, p95: 0, p99: 0, slow33: 0, slow50: 0 };
  const s = [...ms].sort((a, b) => a - b), at = (q: number) => s[Math.min(n - 1, Math.floor(n * q))];
  const sum = ms.reduce((a, b) => a + b, 0);
  return { n, fps: +((1000 * n) / sum).toFixed(1), p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1), p99: +at(0.99).toFixed(1), slow33: ms.filter((x) => x > 33.4).length, slow50: ms.filter((x) => x > 50).length };
}

