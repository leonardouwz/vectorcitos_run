// Prueba los conceptos Supervivencia y «Entrena tus fallos». Uso: node scripts/e2e-concepts.cjs (vite en :5198). Deja capturas concept-*.png
const { chromium } = require('playwright');
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, locale: 'es-ES' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(800);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(800);
  const open = async () => { await p.click('#play'); await p.waitForTimeout(400); await p.click('.lvl[data-id="1"]'); await p.waitForTimeout(400); };
  const startRun = async () => { await p.waitForSelector('#text .ch.now', { timeout: 15000 }); await p.waitForTimeout(3400); };
  const phrase = () => p.$$eval('#text .ch', (a) => a.map((x) => x.textContent).join(''));
  const lives = () => p.$$eval('#lives i.on', (a) => a.length);

  // Supervivencia
  await open();
  await p.click('#survive'); await startRun();
  ok(await lives() === 5, 'empieza con 5 vidas');
  await p.keyboard.type('##', { delay: 60 }); await p.waitForTimeout(300);
  ok(await lives() === 3, 'dos fallos quitan dos vidas');
  const t = await phrase(); await p.keyboard.type(t.split(' ').slice(0, 5).join(' ') + ' ', { delay: 20 }); await p.waitForTimeout(400);
  await p.screenshot({ path: 'concept-survival.png' });
  await p.keyboard.type('###', { delay: 80 }); await p.waitForTimeout(1200);
  ok(!!(await p.$('.big-lost')), 'sin vidas: pantalla de derrota');
  await p.screenshot({ path: 'concept-lost.png' });

  // Nivel normal con fallos → Entrena tus fallos
  await p.click('#back'); await p.waitForTimeout(300); await p.click('#go');
  for (let k = 0; k < 3; k++) {
    await startRun(); if (k) await p.waitForTimeout(0);
    const s = await phrase();
    for (const c of s) { if ('sr'.includes(c.toLowerCase())) await p.keyboard.type('#'); await p.keyboard.type(c, { delay: 6 }); }
    await p.waitForTimeout(900);
  }
  await p.waitForSelector('#drill', { timeout: 20000 }).catch(() => {});
  const label = await p.$eval('#drill', (e) => e.textContent).catch(() => '');
  ok(/s/.test(label) && /r/.test(label), 'resultados ofrecen entrenar s y r: ' + label);
  await p.waitForTimeout(1500); await p.screenshot({ path: 'concept-results.png' });
  await p.click('#drill'); await startRun();
  const d = await phrase();
  ok(d.split(' ').every((w) => /[sr]/i.test(w)), 'la frase de práctica solo trae palabras con s o r: ' + d);
  await p.screenshot({ path: 'concept-drill.png' });
  await p.keyboard.type(d, { delay: 8 }); await p.waitForTimeout(1500);
  ok(/Ya no fallaste/.test(await p.textContent('main')), 'al terminar sin fallos lo celebra');
  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
