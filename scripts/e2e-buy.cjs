// Comprar y poner cosméticos tras entrar a la tienda varias veces (antes cada visita sumaba otro «clic» y el botón se cancelaba solo).
// Uso (con vite en :5198): node scripts/e2e-buy.cjs [ancho] [alto]
const { chromium } = require('playwright');
const [W, H] = [+(process.argv[2] || 390), +(process.argv[3] || 800)];
let bad = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FALLO'} ${m}`); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const touch = W < 600;
  const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: touch, isMobile: touch, locale: 'es-ES' });
  await c.addInitScript(() => localStorage.setItem('vectorcitos-run:quality', 'low'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const tap = (s) => (touch ? p.tap(s) : p.click(s));
  await p.goto('http://localhost:5198/'); await p.waitForSelector('#play'); await p.click('#play');
  await p.waitForSelector('#name', { timeout: 60000 }); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.click('#ok');
  await p.waitForSelector('.h-tab[data-t=shop]', { timeout: 60000 });
  await p.evaluate(async () => { const m = await import('/src/store.ts'); m.store.addCoins(3000); });
  const st = () => p.evaluate(async () => { const m = await import('/src/store.ts'); return { coins: m.store.coins, owned: m.store.snapshot().owned, worn: m.store.worn }; });
  // entrar y salir de la tienda varias veces (como juega la gente: tienda → progreso → tienda …)
  for (let i = 0; i < 3; i++) { await tap('.h-tab[data-t=shop]'); await p.waitForSelector('.h-seg[data-s=head]'); await tap('.h-tab[data-t=progress]'); await p.waitForTimeout(300); }
  await tap('.h-tab[data-t=shop]'); await p.waitForSelector('.h-seg[data-s=head]'); await p.waitForTimeout(500);
  await tap('[data-id=party]'); await p.waitForTimeout(300); console.log('estado antes de comprar:', JSON.stringify(await st()), await p.locator('#h-sdetail').innerText().catch(() => '?'));
  await tap('#h-act'); await p.waitForTimeout(500);
  let s = await st(); ok(s.owned.includes('party') && s.worn.head === 'party' && s.coins === 2960, 'comprar tras visitar la tienda 4 veces: queda comprado, puesto y cobrado una vez');
  await tap('[data-id=catears]'); await tap('#h-act'); await p.waitForTimeout(500);
  s = await st(); ok(s.worn.head === 'catears' && s.owned.length === 2, 'segunda compra: queda puesta');
  await tap('[data-id=party]'); await tap('#h-act'); await p.waitForTimeout(500);
  s = await st(); ok(s.worn.head === 'party', 'Poner un cosmético que ya tienes lo pone');
  await tap('#h-act'); await p.waitForTimeout(500);
  s = await st(); ok(!s.worn.head, 'Quitar lo quita');
  ok(errs.length === 0, 'sin errores ' + JSON.stringify(errs.slice(0, 2)));
  await b.close();
  console.log(bad ? 'HAY FALLOS' : 'TODO BIEN'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FALLO', e.message.slice(0, 300)); process.exit(1); });
