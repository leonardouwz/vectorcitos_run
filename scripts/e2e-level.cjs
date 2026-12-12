// Juega el nivel 1 completo (3 frases) en un navegador real. Uso: node scripts/e2e-level.cjs (vite en :5198)
const { chromium } = require('playwright');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 700 }, locale: 'es-ES' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.addInitScript(() => { const st = document.createElement('style'); st.textContent = '#scene{opacity:0!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); });
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(600);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play'); await p.waitForTimeout(400);
  // v1: el nivel se abre desde el mapa 3D; aquí se lanza directo (el mapa lo prueba e2e-hub)
  await p.waitForFunction(() => window.__vr, null, { timeout: 60000 });
  await p.evaluate(() => window.__vr.play());
  await p.waitForSelector('#text .ch', { timeout: 15000 });
  const now = await p.evaluate(() => window.__vr.now());
  ok(now.theme === 'veryEasy' && now.mode === 'play', 'al jugar, el escenario es el del mundo: ' + JSON.stringify(now));
  const seen = [];
  for (let k = 0; k < 3; k++) {
    await p.waitForFunction(() => document.querySelector('#text .ch.now'), null, { timeout: 15000 });
    await p.waitForTimeout(k === 0 ? 4500 : 700); // cuenta atrás
    const t = await p.$$eval('#text .ch', (a) => a.map((x) => x.textContent).join(''));
    seen.push(t);
    await p.keyboard.type(t, { delay: 8 });
    await p.waitForTimeout(900);
  }
  ok(new Set(seen).size === 3, 'tres frases distintas: ' + JSON.stringify(seen));
  await p.waitForSelector('.banner, .stars, #next, #retry', { timeout: 20000 }).catch(() => {});
  ok(!!(await p.$('#retry')), 'aparecen los resultados');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
