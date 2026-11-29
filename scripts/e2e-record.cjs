// La ventana de un nivel muestra la mejor marca global. Uso: node scripts/e2e-record.cjs <nombre> <ancho> <alto> (vite en :5198)
const { chromium } = require('playwright');
const [n, w, h] = [process.argv[2] || 'r', +process.argv[3] || 390, +process.argv[4] || 844];
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 500, locale: 'es-ES' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ json: {} }));
  await p.route('**/api/players**', (r) => r.fulfill({ json: { marks: [{ h: 'AnaRun', s: 50, w: 52, a: 96 }] } }));
  await p.addInitScript(() => {
    const st = document.createElement('style');
    st.textContent = '#scene{opacity:0!important}';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
  });
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(700);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play');
  const settle = () => p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 120000 });
  await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities'); await settle();
  await p.$eval('.h-label[data-i="0"]', (e) => e.click());
  await p.waitForFunction(() => window.__vr.kind() === 'levels'); await p.waitForTimeout(300); await settle();
  const near = await p.evaluate(() => window.__vr.project(0, 0.5));
  await p.mouse.click(near.x, near.y);
  await p.waitForFunction(() => !document.querySelector('#h-win').hidden, null, { timeout: 15000 });
  await p.waitForFunction(() => { const e = document.querySelector('#h-rec'); return e && !e.hidden; }, null, { timeout: 8000 });
  const t = await p.textContent('#h-rec');
  ok(t.includes('@AnaRun') && t.includes('52'), 'la ventana del nivel muestra la mejor marca global: ' + t.trim());
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await p.screenshot({ path: `rec-${n}.png`, timeout: 120000 });
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
