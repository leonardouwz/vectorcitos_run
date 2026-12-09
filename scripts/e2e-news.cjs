// Ventana de novedades: sale una vez a quien ya jugaba y nunca a un jugador nuevo.
// Uso: VERCEL=1 VERCEL_GIT_COMMIT_REF=claude/v1-diseno npx vite --port 5198 y luego node scripts/e2e-news.cjs [3d]
const { chromium } = require('playwright');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  if (process.argv[2] !== '3d') await p.addInitScript(() => { const st = document.createElement('style'); st.textContent = '#scene{opacity:0!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); });
  const news = () => p.evaluate(() => !!document.querySelector('dialog.h-news[open]'));
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(600);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForSelector('.shell'); await p.waitForTimeout(600);
  ok(!(await news()), 'jugador nuevo: no ve novedades');
  // simula a quien ya jugaba en una versión anterior: tiene partidas y no ha visto estas novedades
  await p.evaluate(() => { const k = 'vectorcitos-run:v2', d = JSON.parse(localStorage.getItem(k)); d.history.Ana = [{ id: 1, wpm: 30, acc: 95, at: Date.now(), miss: {} }]; localStorage.setItem(k, JSON.stringify(d)); localStorage.removeItem('vectorcitos-run:news'); });
  await p.reload(); await p.waitForTimeout(600); await p.click('#play'); await p.waitForSelector('.shell'); await p.waitForTimeout(1200);
  ok(await news(), 'quien ya jugaba ve las novedades');
  ok((await p.$$('dialog.h-news li')).length >= 3, 'con varios puntos');
  await p.screenshot({ path: 'news.png' });
  await p.click('#h-newsok'); await p.waitForTimeout(300);
  ok(!(await news()), 'el botón cierra la ventana');
  await p.reload(); await p.waitForTimeout(600); await p.click('#play'); await p.waitForSelector('.shell'); await p.waitForTimeout(1000);
  ok(!(await news()), 'no vuelve a salir');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e.message.slice(0, 400)); process.exit(2); });
