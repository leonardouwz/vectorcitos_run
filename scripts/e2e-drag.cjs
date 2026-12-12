// Arrastre directo del mapa y «Continuar» arriba en el celular. Uso: node scripts/e2e-drag.cjs <nombre> <ancho> <alto> (vite en :5198)
const { chromium } = require('playwright');
const [n, w, h, world] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] || 0)]; // world: 0 fácil (mar), 1 medio, 2 difícil (ciudad)
const ok = (c, m) => console.log(c ? 'ok  ' : 'FAIL', m);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 500, locale: 'es-ES' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(700);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300); await p.click('#ok'); await p.waitForTimeout(500);
  await p.evaluate(() => { const k = 'vectorcitos-run:v2', d = JSON.parse(localStorage.getItem(k)); d.profiles.Ana = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, { stars: 3, wpm: 30, acc: 95 }])); localStorage.setItem(k, JSON.stringify(d)); });
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play'); await p.waitForTimeout(600);
  const settle = () => p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 120000 });
  await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities'); await settle();
  await p.screenshot({ path: `drag-${n}-cities.png`, timeout: 120000 });
  const d = await p.$('.h-dock'); const box = d && await d.boundingBox();
  console.log('dock', JSON.stringify(box));
  await p.$eval(`.h-label[data-i="${world}"]`, (e) => e.click()); await p.waitForFunction(() => window.__vr.kind() === 'levels'); await p.waitForTimeout(300); await settle();
  await p.screenshot({ path: `drag-${n}-levels.png`, timeout: 120000 });
  const f0 = await p.evaluate(() => window.__vr.focus());
  const a = await p.evaluate((f) => window.__vr.project(f + 1, 0.5), f0), c = await p.evaluate((f) => window.__vr.project(f, 0.5), f0);
  // agarrar en el centro y arrastrar hacia donde baja el camino (el siguiente nivel se acerca al foco)
  const sx = w / 2, sy = h * 0.5, dx = c.x - a.x, dy = c.y - a.y;
  await p.mouse.move(sx, sy); await p.mouse.down();
  for (let i = 1; i <= 8; i++) { await p.mouse.move(sx + (dx * 3 * i) / 8, sy + (dy * 3 * i) / 8); await p.waitForTimeout(16); }
  await p.mouse.up(); await settle();
  const f1 = await p.evaluate(() => window.__vr.focus());
  ok(f1 > f0, `arrastrar avanza el camino (${f0} → ${f1})`);
  await p.screenshot({ path: `drag-${n}-after.png`, timeout: 120000 });
  // el escenario no se pega a la cámara: capturas en dos focos seguidos
  for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight');
  await settle(); await p.waitForTimeout(500); await p.screenshot({ path: `drag-${n}-mid1.png`, timeout: 120000 });
  for (let i = 0; i < 2; i++) await p.keyboard.press('ArrowRight');
  await settle(); await p.waitForTimeout(500); await p.screenshot({ path: `drag-${n}-mid2.png`, timeout: 120000 });
  // dibujo dinámico: solo se dibuja una ventana de niveles alrededor del foco
  const n0 = await p.evaluate(() => [window.__vr.vis(), window.__vr.count()]);
  for (let i = 0; i < 22; i++) await p.keyboard.press('ArrowRight');
  await settle(); await p.waitForTimeout(800);
  const n1 = await p.evaluate(() => [window.__vr.vis(), window.__vr.count(), window.__vr.focus()]);
  ok(n0[0] < n0[1] && n1[0] < n1[1], `solo se dibuja una ventana (${n0[0]}/${n0[1]} → ${n1[0]}/${n1[1]} con foco ${n1[2]})`);
  await p.screenshot({ path: `drag-${n}-far.png`, timeout: 120000 });
  await b.close();
})();
