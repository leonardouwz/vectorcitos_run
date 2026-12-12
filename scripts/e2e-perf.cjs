// Diagnóstico de rendimiento: abre la página con #perf, graba 10 s deslizando el mapa y revisa el informe.
// Uso: node scripts/e2e-perf.cjs <nombre> <ancho> <alto>  (vite en :5198)
const { chromium } = require('playwright');
const [n, w, h] = [process.argv[2] || 'p', +process.argv[3] || 820, +process.argv[4] || 1180];
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2, locale: 'es-ES' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ json: {} }));
  await p.goto('http://localhost:5198/#perf'); await p.waitForTimeout(800);
  ok(!!(await p.$('.perf-box')), 'con #perf aparece el panel de diagnóstico');
  ok((await p.getAttribute('html', 'data-glass')) === 'off', 'en un dispositivo táctil el cristal viene apagado por defecto');
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play');
  const settle = () => p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 120000 });
  await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities'); await settle();
  await p.$eval('.h-label[data-i="0"]', (e) => e.click());
  await p.waitForFunction(() => window.__vr.kind() === 'levels'); await p.waitForTimeout(300); await settle();
  await p.click('#perf-rec');
  // desliza el mapa varias veces durante la grabación (con gesto táctil real: pointerType touch)
  const cdp = await p.context().newCDPSession(p);
  for (let k = 0; k < 6; k++) {
    const x = w / 2, y0 = h * 0.3, y1 = h * 0.6; // hacia abajo: el camino agarrado se acerca (avanza)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + ((y1 - y0) * i) / 10 }] }); await p.waitForTimeout(20); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(700);
  }
  await p.waitForFunction(() => !document.querySelector('#perf-out').hidden, null, { timeout: 90000 });
  const out = await p.textContent('#perf-out');
  console.log('\n' + out + '\n');
  ok(out.includes('Informe de rendimiento') && out.includes('GPU:'), 'el informe trae versión, equipo y GPU');
  ok(/Mientras deslizabas el mapa: \d+ cuadros/.test(out), 'el informe separa los cuadros mientras se desliza el mapa');
  const moved = await p.evaluate(() => window.__vr.focus());
  ok(moved >= 1, 'el gesto táctil movió el mapa (foco ' + moved + ')');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await p.screenshot({ path: `perf-${n}.png`, timeout: 120000 });
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
