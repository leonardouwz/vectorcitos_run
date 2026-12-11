// Captura cada cosmético 3D (cabeza, cara, cuerpo) en primer plano, de frente y (cuerpo) de espaldas, para revisar su detalle.
// Uso (con `npx vite --port 5198` en marcha): node scripts/e2e-cosmetics.cjs <carpeta> [id1,id2,...]. Usa el gancho window.__shopCam de la cámara de la tienda.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2], ids = (process.argv[3] || '').split(',').filter(Boolean);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'es-ES' });
  await ctx.addInitScript(() => { localStorage.setItem('vectorcitos-run:quality', 'low'); localStorage.setItem('vectorcitos-run:v2', JSON.stringify({ current: 'Ana', profiles: { Ana: {} }, guideSeen: { Ana: true }, coins: { Ana: 99999 } })); });
  const p = await ctx.newPage();
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto('http://localhost:5198/'); await p.waitForSelector('#play'); await p.click('#play'); await p.waitForSelector('.shell');
  await p.click('.h-tab[data-t=shop]'); await p.waitForTimeout(1500);
  const slots = { head: 'Cabeza', face: 'Cara', body: 'Cuerpo' };
  for (const [slot, label] of Object.entries(slots)) {
    await p.click(`.h-seg[data-s=${slot}]`); await p.waitForTimeout(600);
    const all = await p.$$eval('.h-item', (els) => els.map((e) => e.dataset.id));
    for (const id of all) {
      if (ids.length && !ids.includes(id)) continue;
      try { await p.evaluate((i) => document.querySelector(`.h-item[data-id="${i}"]`)?.scrollIntoView({ block: 'center' }), id); await p.click(`.h-item[data-id="${id}"]`, { timeout: 6000, force: true }); } catch (e) { console.log('skip', id); continue; } await p.waitForTimeout(900);
      const views = slot === 'body' ? [['f', Math.PI - 0.55, { d: 6.2, y: 2.0, ly: 1.15 }], ['b', -0.6, { d: 6.2, y: 2.0, ly: 1.15 }]] : [['f', Math.PI - 0.5, { d: 4.3, y: 2.4, ly: 1.75 }]];
      for (const [v, a, c] of views) { await p.evaluate((o) => { window.__shopCam = o; }, { a, ...c }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${slot}-${id}${views.length > 1 ? '-' + v : ''}.png`, clip: { x: 110, y: 40, width: 560, height: 520 } }); }
      console.log('shot', slot, id);
    }
  }
  await b.close();
})();
