// Mide el costo de dibujar el mapa 3D y una partida con distintos equipos simulados y calidades.
// Uso: node scripts/perf.cjs   (necesita vite en :5198). Usa CPU limitada y el tamaño/densidad de cada equipo.
// OJO: aquí el GPU es por software (swiftshader), así que los milisegundos no son los de un equipo real:
// sirven para comparar calidades y equipos entre sí; las llamadas de dibujo y triángulos sí son reales.
const { chromium } = require('playwright');
const DEVICES = {
  'telefono-bajo': { viewport: { width: 360, height: 740 }, dpr: 2, touch: true, mobile: true, cpu: 6 },
  'telefono': { viewport: { width: 390, height: 844 }, dpr: 3, touch: true, mobile: true, cpu: 4 },
  'tablet': { viewport: { width: 820, height: 1180 }, dpr: 2, touch: true, mobile: false, cpu: 3 },
  'pc': { viewport: { width: 1440, height: 900 }, dpr: 1, touch: false, mobile: false, cpu: 1 },
};
const QUALITIES = (process.argv[2] || 'auto,low,high').split(',');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const rows = [];
  const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
  for (const [name, d] of Object.entries(DEVICES).filter(([n]) => !ONLY || ONLY.includes(n))) for (const q of QUALITIES) {
    const ctx = await b.newContext({ viewport: d.viewport, deviceScaleFactor: d.dpr, hasTouch: d.touch, isMobile: d.mobile, locale: 'es-ES' });
    await ctx.addInitScript((q) => { try { localStorage.setItem('vectorcitos-run:quality', q); } catch {} }, q);
    const p = await ctx.newPage();
    await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: d.cpu });
    await p.goto('http://localhost:5198/'); await p.waitForTimeout(800);
    await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300); await p.click('#ok'); await p.waitForTimeout(400);
    await p.reload(); await p.waitForTimeout(500); await p.click('#play');
    await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities', null, { timeout: 120000 });
    await p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 120000 });
    await p.waitForTimeout(1500);
    const measure = () => p.evaluate(async () => {
      const frames = []; let last = performance.now(); const t0 = last;
      await new Promise((ok) => { const f = (t) => { frames.push(t - last); last = t; t - t0 < 4000 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
      frames.shift(); frames.sort((a, b) => a - b);
      const st = window.__vr.stats ? window.__vr.stats() : {};
      return { fps: +(1000 / (frames.reduce((a, b) => a + b, 0) / frames.length)).toFixed(1), p95: +frames[Math.floor(frames.length * 0.95)].toFixed(0), ...st };
    });
    const s = await measure();
    // y una partida en curso (nivel 1, después de la cuenta atrás)
    await p.evaluate(() => window.__vr.play());
    await p.waitForSelector('#text .ch', { timeout: 60000 }); await p.waitForTimeout(2500);
    const g = await measure();
    s.juego = g.fps; s.juegoP95 = g.p95; s.juegoCalls = g.calls; s.juegoTris = g.tris;
    rows.push({ equipo: name, calidad: q, ...s });
    console.log(JSON.stringify(rows[rows.length - 1]));
    await ctx.close();
  }
  await b.close();
  console.log('\n' + ['equipo', 'calidad', 'mapa fps', 'mapa p95', 'resolución', 'mapa llamadas', 'mapa triángulos', 'juego fps', 'juego p95', 'juego llamadas', 'juego triángulos'].join(' | '));
  for (const r of rows) console.log([r.equipo, r.calidad, r.fps, r.p95, r.pr, r.calls, r.tris, r.juego, r.juegoP95, r.juegoCalls, r.juegoTris].join(' | '));
})();
