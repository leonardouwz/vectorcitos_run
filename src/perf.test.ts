import { expect, test } from "vitest";
import { summarize } from "./stats";

test("summarize: FPS, percentiles y cuadros lentos", () => {
  const ms = [...Array(95).fill(16.7), 40, 40, 60, 60, 120];
  const s = summarize(ms);
  expect(s.n).toBe(100);
  expect(s.p50).toBe(16.7);
  expect(s.p95).toBeGreaterThanOrEqual(40);
  expect(s.p99).toBe(120);
  expect(s.slow33).toBe(5);
  expect(s.slow50).toBe(3);
  expect(s.fps).toBeLessThan(60);
  expect(summarize([]).n).toBe(0);
  expect(summarize([16.7, 16.7]).fps).toBe(59.9);
});
