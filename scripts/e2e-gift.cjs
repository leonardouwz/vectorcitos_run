// Regalo por código (QR): abre `/?regalo=…` con el servidor simulado, comprueba la ventana del regalo, que el código sale de la URL,
// que la tienda muestra los cosméticos exclusivos a quien los canjeó y que a otro jugador no se le ven. Deja capturas gift-*.png.
// Uso (con `npx vite --port 5198` en marcha): node scripts/e2e-gift.cjs [ancho] [alto]
const { chromium } = require('playwright');
const [W = 390, H = 844] = process.argv.slice(2).map(Number);
const fail = (m) => { console.error('FALLO:', m); process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const open = async (url, redeem) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'es-ES', hasTouch: W < 800 });
    await ctx.addInitScript(() => { if (!localStorage.getItem('vectorcitos-run:v2')) { localStorage.setItem('vectorcitos-run:quality', 'low'); localStorage.setItem('vectorcitos-run:news', '9.9.9'); localStorage.setItem('vectorcitos-run:v2', JSON.stringify({ current: 'Ana', profiles: { Ana: {} }, guideSeen: { Ana: true } })); } });
    const p = await ctx.newPage();
    const calls = [];
    await p.route('**/api/**', (r) => {
      const req = r.request();
      if (req.method() === 'POST' && req.url().includes('/api/account')) { const body = JSON.parse(req.postData() || '{}'); calls.push(body); if (body.op === 'redeem') return r.fulfill({ status: redeem.status, contentType: 'application/json', body: JSON.stringify(redeem.body) }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await p.goto(url); await p.waitForSelector('#play'); await p.click('#play'); await p.waitForSelector('.shell');
    return { p, ctx, calls };
  };
  const shop = async (p, slot) => { await p.click('.h-tab[data-t=shop]', { force: true }); await p.waitForTimeout(900); await p.click(`.h-seg[data-s=${slot}]`, { force: true }); await p.waitForTimeout(500); return p.$$eval('.h-item', (els) => els.map((e) => e.dataset.id)); };

  // 1) con el código: ventana del regalo, URL limpia, cosméticos puestos y visibles en la tienda
  const a = await open('http://localhost:5198/?regalo=NAV-WV9A-MLBG', { status: 200, body: { items: ['cocoamug', 'trail-cocoa', 'title-fan'] } });
  await a.p.waitForSelector('dialog.h-gift', { timeout: 15000 }).catch(() => fail('no aparece la ventana del regalo'));
  if (!a.calls.some((c) => c.op === 'redeem' && c.code === 'NAV-WV9A-MLBG' && /^[\w-]{12,40}$/.test(c.device))) fail('no se pidió el canje con código y dispositivo');
  if (a.p.url().includes('regalo')) fail('el código sigue en la URL: ' + a.p.url());
  const n = await a.p.$$eval('dialog.h-gift li', (l) => l.length); if (n !== 3) fail('la ventana debería listar 3 cosméticos, lista ' + n);
  await a.p.waitForTimeout(1200); await a.p.screenshot({ path: `gift-${W}-ventana.png` });
  await a.p.click('#h-giftok'); await a.p.waitForTimeout(500);
  const heads = await shop(a.p, 'head'); if (!heads.includes('cocoamug')) fail('la taza no sale en la tienda de quien la canjeó');
  const worn = await a.p.evaluate(() => JSON.parse(localStorage.getItem('vectorcitos-run:v2')).worn.Ana);
  if (worn.head !== 'cocoamug' || worn.trail !== 'trail-cocoa' || worn.title !== 'title-fan') fail('no quedaron puestos: ' + JSON.stringify(worn));
  await a.p.click('.h-item[data-id="cocoamug"]', { force: true }); await a.p.waitForTimeout(1500); await a.p.screenshot({ path: `gift-${W}-tienda.png` });
  // recargar no vuelve a canjear
  const before = a.calls.filter((c) => c.op === 'redeem').length;
  await a.p.reload(); await a.p.waitForSelector('#play'); await a.p.click('#play'); await a.p.waitForSelector('.shell'); await a.p.waitForTimeout(1500);
  if (a.calls.filter((c) => c.op === 'redeem').length !== before || await a.p.$('dialog.h-gift')) fail('al recargar se volvió a canjear');
  await a.ctx.close();

  // 2) otro jugador sin código: no ve los exclusivos
  const c = await open('http://localhost:5198/', { status: 404, body: { error: 'invalid' } });
  for (const [slot, id] of [['head', 'cocoamug'], ['trail', 'trail-cocoa'], ['title', 'title-fan']]) if ((await shop(c.p, slot)).includes(id)) fail(`${id} se ve en la tienda de alguien que no lo canjeó`);
  if (c.calls.some((x) => x.op === 'redeem')) fail('se pidió un canje sin código');
  await c.ctx.close();

  // 3) código agotado: aviso y nada regalado
  const d = await open('http://localhost:5198/?regalo=NAV-WV9A-MLBG', { status: 410, body: { error: 'used_up' } });
  await d.p.waitForSelector('#toast', { timeout: 15000 }).catch(() => fail('no hay aviso de código agotado'));
  const t = await d.p.$eval('#toast', (e) => e.textContent); if (!/ya se usó/.test(t)) fail('aviso inesperado: ' + t);
  if (await d.p.$('dialog.h-gift')) fail('ventana de regalo con código agotado');
  await d.ctx.close();
  await b.close();
  console.log(process.exitCode ? 'con fallos' : 'regalo OK');
})();
