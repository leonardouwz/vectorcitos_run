// Comunidad en un navegador real con el servidor simulado: abrir rankings, cambiar pestañas, ver un perfil y seguir.
// Uso: node scripts/e2e-community.cjs <nombre> <ancho> <alto>  (vite en :5198)
const { chromium } = require('playwright');
const [n, w, h] = [process.argv[2] || 'c', +process.argv[3] || 390, +process.argv[4] || 844];
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 500, locale: 'es-ES' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const rows = [
    { h: 'AnaRun', worn: { head: 'propeller', skin: 'skin-mint' }, stars: 42, total: 900, last: 12, wk: { k: 'x', s: 300 }, score: 300 },
    { h: 'Beto_1', worn: {}, stars: 30, total: 700, last: 3, wk: { k: 'x', s: 200 }, score: 200 },
  ];
  let follows = [];
  await p.route('**/api/**', (r) => r.fulfill({ json: {} }));
  await p.route('**/api/players**', (r) => r.fulfill({ json: { rows } }));
  await p.route('**/api/account', async (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { google: 'cid.apps.googleusercontent.com' } });
    const body = JSON.parse(r.request().postData() || '{}');
    if (body.op === 'follow') follows = [...new Set([...follows, body.handle.toLowerCase()])];
    if (body.op === 'unfollow') follows = follows.filter((x) => x !== body.handle.toLowerCase());
    if (body.op === 'handle') return r.fulfill({ json: { handle: body.handle } });
    return r.fulfill({ json: { follows, snapshot: body.snapshot, account: { name: 'Ana', picture: '', handle: 'Beto_1', follows } } });
  });
  await p.addInitScript(() => {
    const st = document.createElement('style');
    st.textContent = '#scene{opacity:0!important}';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
    localStorage.setItem('vectorcitos-run:account', JSON.stringify({ session: 'x.y', info: { name: 'Ana', picture: '', handle: 'Beto_1', follows: [] } }));
  });
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(700);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play'); await p.waitForTimeout(600);
  await p.click('.h-tab[data-t="progress"]', { force: true }); await p.waitForTimeout(500);
  await p.waitForSelector('#h-comm:not([hidden])', { timeout: 5000 });
  ok(true, 'la fila Comunidad aparece cuando hay Google configurado');
  await p.click('#h-comm');
  await p.waitForSelector('.c-row', { timeout: 8000 });
  ok((await p.$$('.c-row')).length === 2, 'el ranking muestra a los jugadores');
  ok((await p.$$('.c-chip')).length >= 2, 'cada jugador muestra sus accesorios');
  ok(await p.$eval('.c-row.me', (e) => e.textContent.includes('Beto_1')), 'tu fila está resaltada');
  await p.click('.c-tabs [data-t="all"]');
  await p.waitForSelector('.c-row');
  ok(true, 'cambiar a «Siempre» recarga la lista');
  await p.screenshot({ path: `comm-${n}-list.png`, timeout: 120000 });
  await p.click('.c-row[data-h="AnaRun"]');
  await p.waitForSelector('#c-follow');
  ok((await p.textContent('.c-profile h2')) === '@AnaRun', 'el perfil muestra el nombre');
  await p.click('#c-follow');
  await p.waitForFunction(() => document.querySelector('#c-follow') && document.querySelector('#c-follow').textContent.includes('Dejar'));
  ok(follows.includes('anarun'), 'seguir llega al servidor y el botón cambia');
  await p.screenshot({ path: `comm-${n}-profile.png`, timeout: 120000 });
  await p.click('#c-back');
  await p.waitForSelector('.c-row');
  ok(true, 'volver deja la lista');
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(over <= 0, 'la pantalla no se desborda ' + over);
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
