// Genera iconos de cosméticos desde su propio modelo 3D (fondo negro + fondo blanco → transparencia limpia).
// Uso (con `npx vite --port 5198` en marcha):  node scripts/render-icons.cjs <carpeta> id[:b] id2 ...
//   «:b» = verlo desde atrás (capa, alas, mochilas); «:h» = puesto sobre el robot, de frente; «:hb» = sobre el robot, de espaldas. Luego: python3 scripts/compose-icons.py <carpeta> id id2 ...  → public/icons/<id>.webp
const { chromium } = require('playwright');
const fs = require('fs');
const [out, ...args] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1, locale: 'es-ES' });
  await ctx.addInitScript(() => { localStorage.setItem('vectorcitos-run:quality', 'low'); localStorage.setItem('vectorcitos-run:v2', JSON.stringify({ current: 'Ana', profiles: { Ana: {} }, guideSeen: { Ana: true } })); });
  const p = await ctx.newPage();
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto('http://localhost:5198/'); await p.waitForSelector('#play'); await p.click('#play'); await p.waitForSelector('.shell');
  await p.click('.h-tab[data-t=shop]'); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#app{display:none!important}' });
  await p.waitForFunction(() => window.__icon, null, { timeout: 60000 });
  for (const arg of args) {
    const [id, view] = arg.split(':');
    const hero = (view || '').startsWith('h');
    await p.evaluate(([i, h]) => window.__icon.start(i, h), [id, hero]);
    await p.waitForTimeout(2500); // el personaje se desliza a su sitio en la tienda: se mide cuando ya quedó quieto
    const bx = await p.evaluate((i) => window.__icon.box(i), id);
    const m = Math.max(...bx.s), d = hero ? Math.max(2.7, 2.6 * m) : Math.max(1.0, 1.35 * m), back = view === 'b' || view === 'hb';
    await p.evaluate(([c, d, back]) => { window.__icon.cam({ a: back ? -0.5 : Math.PI - 0.5, d, y: c[1] + d * 0.16, ly: c[1], lx: c[0], lz: c[2] }); }, [bx.c, d, back]);
    for (const [k, hex] of [['k', 0x000000], ['w', 0xffffff]]) {
      await p.evaluate((h) => window.__icon.bg(h), hex); await p.waitForTimeout(450);
      await p.screenshot({ path: `${out}/${id}-${k}.png`, clip: { x: 194, y: 94, width: 512, height: 512 } });
    }
    await p.evaluate(() => window.__icon.stop());
    console.log('icono', id, JSON.stringify(bx.s.map((x) => +x.toFixed(2))));
  }
  await b.close();
})();
