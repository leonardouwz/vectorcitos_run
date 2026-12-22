// Prueba del menú principal v1 en un navegador real. Uso: node scripts/e2e-hub.cjs <nombre> <ancho> <alto> <táctil 1/0> [3d]
// (necesita `npm run build && npx vite preview --port 5198` y playwright). Con "3d" deja la escena visible y saca capturas.
const { chromium } = require('playwright');
const [n, w, h, touch, with3d] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5] === '1', process.argv[6] === '3d'];
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < 500, locale: 'es-ES' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  if (!with3d) {
    await p.addInitScript(() => {
      const st = document.createElement('style');
      st.textContent = '#scene{opacity:0!important}';
      document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
    });
  }
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('vectorcitos-run:v2')));
  const shot = (k) => p.screenshot({ timeout: 120000, path: `hub-${n}-${k}.png` });
  await p.goto('http://localhost:5198/');
  await p.waitForTimeout(700);
  await p.click('#play');
  await p.fill('#name', 'Ana');
  await p.press('#name', 'Enter');
  await p.waitForTimeout(300);
  await p.click('#ok');
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const k = 'vectorcitos-run:v2';
    const d = JSON.parse(localStorage.getItem(k));
    d.coins.Ana = 600;
    localStorage.setItem(k, JSON.stringify(d));
  });
  await p.reload();
  await p.waitForTimeout(500);
  await p.click('#play');
  await p.waitForTimeout(600);

  ok((await p.$('.shell')) !== null, 'entra al menú principal (carcasa)');
  ok((await p.$$('.h-tab')).length === 5, 'cinco pestañas de navegación');
  ok((await p.textContent('#h-name')) === 'Ana', 'el HUD muestra al jugador');
  ok((await p.textContent('#h-coins')) === '600', 'el HUD muestra las monedas');
  if (with3d) await shot('play');
  // Jugar = mapa 3D: mundos (ciudades) y niveles (camino en zigzag)
  await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities');
  const settle = () => p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 90000 });
  await settle();
  ok((await p.$$('.h-label')).length === 6, 'mapa principal: una ciudad por mundo');
  ok((await p.$eval('.h-panel', (e) => getComputedStyle(e).display)) === 'none', 'la pestaña Jugar usa todo el escenario (sin panel)');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await settle();
  await p.click('.h-label[data-i="2"]');
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__vr.kind() === 'cities'), 'un mundo sin estrellas suficientes no se abre');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('ArrowLeft');
  await settle();
  await p.click('.h-label[data-i="0"]');
  await settle();
  ok(await p.evaluate(() => window.__vr.kind() === 'levels' && window.__vr.world() === 'veryEasy'), 'entrar al primer mundo (Muy fácil) muestra su camino de niveles');
  ok((await p.textContent('#h-crumb')).includes('Muy fácil'), 'la ruta indica el mundo');
  const near = await p.evaluate(() => window.__vr.project(0, 0.5));
  ok(near.on, 'el nivel 1 está a la vista');
  await p.mouse.click(near.x, near.y);
  await settle();
  ok(await p.$eval('#h-win', (e) => !e.hidden), 'tocar un nivel en el mapa abre su ventana');
  if (with3d) await shot('window');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  ok(await p.$eval('#h-win', (e) => e.hidden), 'Escape cierra la ventana');
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(250);
  ok(await p.$eval('#h-win', (e) => e.hidden), 'un nivel bloqueado (el 2) no abre ventana');
  await p.keyboard.press('ArrowLeft');
  await settle();
  ok(await p.$eval('#h-win', (e) => !e.hidden), 'las flechas seleccionan niveles');
  await p.click('#h-wingo');
  await p.waitForTimeout(500);
  ok((await p.$('.play')) !== null, 'Jugar desde la ventana abre el nivel');
  await p.click('#exitbtn');
  await settle();
  ok((await p.$('.shell')) !== null && (await p.evaluate(() => window.__vr.kind() === 'levels' && window.__vr.world() === 'veryEasy')), 'salir del nivel vuelve al camino del mismo mundo');
  ok((await p.$('#h-cont')) !== null, 'el recuadro Continuar está en el mapa');
  await p.click('#h-leave');
  await settle();
  ok(await p.evaluate(() => window.__vr.kind() === 'cities'), 'el botón Mundos vuelve al mapa principal');
  // Navegación
  await p.click('.h-tab[data-t=daily]');
  await p.waitForTimeout(300);
  ok((await p.$('#h-daily')) !== null, 'pestaña Reto: botón de jugar');
  if (with3d) await shot('daily');
  await p.click('.h-tab[data-t=shop]');
  await p.waitForTimeout(300);
  ok((await p.$$('.h-item')).length > 5, 'pestaña Tienda: objetos');
  await p.click('[data-id=propeller]');
  await p.waitForTimeout(150);
  ok(!(await p.$eval('#h-act', (e) => e.disabled)), 'botón de comprar activo');
  await p.click('#h-act');
  await p.waitForTimeout(200);
  let d = await st();
  ok(d.owned.Ana?.includes('propeller') && d.coins.Ana === 490 && d.worn.Ana?.head === 'propeller', 'comprar: inventario, monedas y puesto');
  // el contador del HUD sube o baja contando (en equipos lentos tarda más cuadros)
  ok(await p.waitForFunction(() => document.getElementById('h-coins').textContent === '490', null, { timeout: 15000 }).then(() => true, () => false), 'comprar: el HUD se actualiza');
  // en teléfono/tablet el recuadro de lo puesto no se muestra: se quita con la X del panel de lo puesto
  if (await p.isVisible('#h-act')) await p.click('#h-act');
  else { await p.click('.h-wornbtn'); await p.click('.h-wornx[data-off=head]'); await p.click('[data-id=propeller]'); }
  await p.waitForTimeout(200);
  d = await st();
  ok(!d.worn.Ana?.head, 'quitar funciona');
  await p.click('#h-act');
  await p.waitForTimeout(200);
  d = await st();
  ok(d.worn.Ana?.head === 'propeller', 'poner funciona');
  await p.click('[data-id=spacehelmet]');
  await p.waitForTimeout(150);
  ok(await p.$eval('#h-act', (e) => e.disabled), 'sin monedas el botón se desactiva');
  if (with3d) await shot('shop');
  await p.click('.h-tab[data-t=progress]');
  await p.waitForTimeout(300);
  ok((await p.$('#h-rank')) !== null, 'pestaña Progreso: acceso al ranking');
  await p.click('.h-tab[data-t=more]');
  await p.waitForTimeout(300);
  const mus = await p.$eval('#h-music', (e) => e.getAttribute('aria-checked'));
  await p.click('#h-music');
  await p.waitForTimeout(100);
  ok((await p.$eval('#h-music', (e) => e.getAttribute('aria-checked'))) !== mus, 'ajustes: el interruptor de música cambia');
  ok((await st()).music === (mus !== 'true'), 'ajustes: se guarda');
  await p.click('[data-l=en]');
  await p.waitForTimeout(400);
  ok((await p.textContent('.h-tab[data-t=more] span')) === 'Settings', 'cambiar a inglés actualiza los textos');
  await p.click('[data-l=es]');
  await p.waitForTimeout(300);
  if (with3d) await shot('more');
  await p.click('.h-tab[data-t=daily]');
  await p.waitForTimeout(200);
  await p.goBack();
  await p.waitForTimeout(300);
  ok(await p.$eval('.h-tab[data-t=more]', (e) => e.getAttribute('aria-current') === 'page'), 'el botón atrás del navegador vuelve a la pestaña anterior');
  await p.focus('.h-tab[data-t=more]');
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(250);
  ok(await p.$eval('.h-tab[data-t=play]', (e) => e.getAttribute('aria-current') === 'page'), 'las flechas mueven entre pestañas');
  // Nivel jugando y resultados, en la misma carcasa
  await p.waitForFunction(() => window.__vr && !window.__vr.moving(), null, { timeout: 90000 });
  await p.click('.h-label[data-i="0"]');
  await p.waitForFunction(() => window.__vr.kind() === 'levels' && !window.__vr.moving(), null, { timeout: 90000 });
  const n1 = await p.evaluate(() => window.__vr.project(0, 0.5));
  await p.mouse.click(n1.x, n1.y);
  await p.waitForFunction(() => !document.getElementById('h-win').hidden, null, { timeout: 30000 });
  const coinsBefore = (await st()).coins.Ana;
  await p.click('#h-wingo');
  await p.waitForTimeout(500);
  ok((await p.$('#exitbtn')) !== null && (await p.$('#clock')) !== null && (await p.$('.r-top')) !== null, 'nivel jugando: barra superior con salir y reloj');
  // Cada nivel son 3 frases seguidas
  let prev = '';
  for (let k = 0; k < 3; k++) {
    await p.waitForFunction((pv) => { const a = document.getElementById('phrase')?.getAttribute('aria-label'); return !document.getElementById('cd').textContent && a && a !== pv; }, prev, { timeout: 30000 });
    await p.waitForTimeout(400);
    prev = await p.getAttribute('#phrase', 'aria-label');
    await p.keyboard.type(prev, { delay: 25 });
  }
  await p.waitForSelector('.r-res', { timeout: 30000 });
  ok((await p.$('.shell')) !== null && (await p.$('#h-who')) !== null, 'resultados: dentro de la carcasa (barra de estado)');
  ok((await p.$$('.r-stars i.on')).length >= 1, 'resultados: estrellas ganadas');
  ok((await p.$$('.r-tiles div')).length === 4, 'resultados: cuatro cifras (palabras por minuto, precisión, errores, tiempo)');
  ok((await p.$('#retry')) !== null && (await p.$('#next')) !== null, 'resultados: Siguiente nivel y Reintentar');
  const after = (await st()).coins.Ana;
  ok(after > coinsBefore, 'resultados: dan monedas (' + coinsBefore + ' → ' + after + ')');
  ok(await p.waitForFunction((v) => document.getElementById('h-coins').textContent === String(v), after, { timeout: 15000 }).then(() => true, () => false), 'resultados: el contador de monedas del HUD sube');
  await p.click('#retry');
  await p.waitForTimeout(600);
  ok((await p.$('.r-top')) !== null, 'Reintentar abre el nivel otra vez');
  await p.click('#exitbtn');
  await p.waitForSelector('.shell', { timeout: 30000 });
  const ov = await p.evaluate(() => {
    const a = document.getElementById('app');
    return { h: a.scrollHeight - a.clientHeight, x: document.documentElement.scrollWidth - innerWidth };
  });
  ok(ov.h <= 1 && ov.x <= 1, 'la pantalla no se desborda (' + JSON.stringify(ov) + ')');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await shot('end');
  await b.close();
  console.log(n, fails.length ? 'FALLOS: ' + fails.length : 'TODO BIEN');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(n, e.message.slice(0, 400)); process.exit(2); });
