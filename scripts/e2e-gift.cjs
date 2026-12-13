// Regalo de Navidad: enlace del QR (?regalo=CODIGO), canje a mano en Ajustes, apertura del regalo y tienda.
// Uso (con vite en :5198): node scripts/e2e-gift.cjs [ancho] [alto]   — el servidor se simula con el mismo código que api/_gift.ts.
const { chromium } = require('playwright');
const [W, H] = [+(process.argv[2] || 390), +(process.argv[3] || 800)];
const CODE = 'NAV-WV9A-MLBG';
let bad = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLO'} ${m}`); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const touch = W < 600;
  const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: touch, isMobile: touch, locale: 'es-ES' });
  await c.addInitScript(() => localStorage.setItem('vectorcitos-run:quality', 'low'));
  const mock = async (r) => {
    const code = String(JSON.parse(r.request().postData() || '{}').code || '').toUpperCase();
    await r.fulfill(code === CODE ? { status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pack: 'navidad-2026' }) } : { status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'invalid' }) });
  };
  await c.route('**/api/gift', mock);
  const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/api\/(gift|account|levels|players)/.test(m.text()) && !/404|Failed to load/.test(m.text())) errs.push(m.text()); });
  // 1) jugador nuevo que llega por el QR: crea su jugador y el código aparece ya escrito
  await p.goto(`http://localhost:5198/?regalo=${CODE}`);
  ok(!/regalo=/.test(p.url()), 'la dirección queda limpia (sin ?regalo)');
  await p.waitForSelector('#play'); await p.click('#play');
  await p.waitForSelector('#name', { timeout: 60000 }); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.click('#ok');
  await p.waitForSelector('.gift-dlg', { timeout: 60000 });
  ok((await p.inputValue('#g-code')) === CODE, 'el código del QR llega escrito');
  await p.click('#g-go');
  await p.waitForSelector('#g-box', { timeout: 30000 }); await p.waitForTimeout(600);
  await p.screenshot({ path: `gift-box-${W}.png` });
  await p.click('#g-box'); await p.waitForTimeout(1000); await p.screenshot({ path: `gift-burst-${W}.png` });
  await p.waitForSelector('.gift-grid:not([hidden])', { timeout: 30000 }); await p.waitForTimeout(2500); await p.screenshot({ path: `gift-mid-${W}.png` });
  const n = await p.locator('.gift-card').count();
  ok(n === 16, `el regalo trae 16 cosas (${n})`);
  await p.waitForSelector('#g-shop:not([disabled])', { timeout: 30000 });
  await p.screenshot({ path: `gift-open-${W}.png` });
  const names = await p.locator('.gift-face').allInnerTexts();
  ok(names.join(' ').includes('Taza de chocolate') && names.join(' ').includes('Barba de Papá Noel'), 'salen la taza y la barba');
  const owned = await p.evaluate(async () => { const m = await import('/src/store.ts'); return ['cocoamug', 'santabeard', 'trail-cocoa', 'title-regalo', 'santahat', 'trail-snow', 'aura-frost'].map((id) => m.store.owns(id)); });
  ok(owned.every(Boolean), 'quedan guardados los exclusivos, la Navidad y las sorpresas');
  // 2) tienda: los exclusivos se ven (y están puestos)
  await p.click('#g-shop'); await p.waitForSelector('.h-seg[data-s=head]'); await p.waitForTimeout(1500);
  ok(await p.locator('[data-id=cocoamug]').count() === 1, 'la taza aparece en la tienda del que la tiene');
  await p.screenshot({ path: `gift-shop-${W}.png` });
  // 3) dispositivo sin regalo: la tienda no muestra los exclusivos
  const c2 = await b.newContext({ viewport: { width: W, height: H }, locale: 'es-ES' }); await c2.route('**/api/gift', mock);
  const p2 = await c2.newPage();
  await p2.addInitScript(() => localStorage.setItem('vectorcitos-run:quality', 'low'));
  await p2.goto('http://localhost:5198/'); await p2.waitForSelector('#play'); await p2.click('#play');
  await p2.waitForSelector('#name', { timeout: 60000 }); await p2.fill('#name', 'Beto'); await p2.press('#name', 'Enter'); await p2.click('#ok');
  await p2.waitForSelector('.h-tab[data-t=shop]', { timeout: 60000 }); await p2.click('.h-tab[data-t=shop]'); await p2.waitForSelector('.h-seg[data-s=head]');
  ok(await p2.locator('[data-id=cocoamug]').count() === 0, 'sin el regalo, la taza no se ve en la tienda');
  // 4) a mano en Ajustes: código malo, luego el bueno
  await p2.click('.h-tab[data-t=more]'); await p2.waitForSelector('#h-redeem'); await p2.click('#h-redeem');
  await p2.fill('#g-code', 'NAV-AAAA-BBBB'); await p2.click('#g-go');
  await p2.waitForFunction(() => document.querySelector('#g-msg')?.textContent?.includes('no es válido'), null, { timeout: 15000 });
  ok(true, 'un código malo dice que no es válido');
  await p2.screenshot({ path: `gift-bad-${W}.png` });
  await p2.fill('#g-code', ' nav-wv9a-mlbg '); await p2.click('#g-go');
  await p2.waitForSelector('#g-box', { timeout: 30000 }); await p2.click('#g-box');
  await p2.waitForSelector('.gift-grid:not([hidden])', { timeout: 30000 });
  await p2.waitForSelector('#g-skip:not([hidden])', { timeout: 10000 }); await p2.click('#g-skip'); // saltar la animación abre todo de golpe
  ok(await p2.locator('.gift-card.open').count() === 16, 'Saltar abre las 16 de golpe');
  ok(await p2.locator('.gift-card').count() === 16, 'a mano, con minúsculas y espacios, también canjea');
  // 5) canjear otra vez no duplica
  await p2.waitForSelector('#g-shop:not([disabled])', { timeout: 30000 }); await p2.click('#g-shop');
  await p2.click('.h-tab[data-t=more]'); await p2.click('#h-redeem'); await p2.fill('#g-code', CODE); await p2.click('#g-go');
  await p2.waitForFunction(() => !document.querySelector('.gift-dlg #g-code'), null, { timeout: 15000 });
  ok(await p2.locator('.gift-grid').count() === 0, 'canjear de nuevo no abre otro regalo');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
  console.log(bad ? 'HAY FALLOS' : 'TODO BIEN'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FALLO', e.message.slice(0, 300)); process.exit(1); });
