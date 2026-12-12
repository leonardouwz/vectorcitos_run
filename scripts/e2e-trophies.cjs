// Trofeos, supervivencia y temporada de Navidad. Uso: node scripts/e2e-trophies.cjs [ancho] [alto] (vite en :5198; corre en diciembre o con el reloj del sistema en temporada)
// Deja capturas trophy-*.png
const { chromium } = require('playwright');
const W = +(process.argv[2] || 412), H = +(process.argv[3] || 860);
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, locale: 'es-ES', hasTouch: false, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await p.goto('http://localhost:5198/'); await p.waitForTimeout(600);
  await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.waitForTimeout(300);
  await p.click('#ok'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(500);
  await p.click('#play'); await p.waitForTimeout(400);
  await p.waitForFunction(() => window.__vr, null, { timeout: 60000 });

  const playLevel = async (surv, mistakes = 0) => {
    await p.evaluate((s) => window.__vr.play(0, s), surv);
    await p.waitForSelector('#text .ch', { timeout: 15000 });
    for (let k = 0; k < 3; k++) {
      await p.waitForFunction(() => document.querySelector('#text .ch.now'), null, { timeout: 15000 });
      await p.waitForTimeout(k === 0 ? 4300 : 700);
      const t = await p.$$eval('#text .ch', (a) => a.map((x) => x.textContent).join(''));
      if (mistakes) {
        // una letra mal al empezar cada palabra: cada una cuesta una vida
        for (const w of t.split(' ')) { if (mistakes-- > 0) await p.keyboard.type('#'); await p.keyboard.type(w + ' ', { delay: 8 }); if (mistakes === 1) await p.screenshot({ path: 'trophy-lives.png' }); if (await p.$('.r-lost')) return; }
        if (await p.$('.r-lost')) return;
      } else await p.keyboard.type(t, { delay: 8 });
      await p.waitForTimeout(900);
      if (await p.$('.r-lost')) return;
    }
  };

  // 1) Primer nivel normal: trofeo «Primer paso» en los resultados
  await playLevel(false);
  await p.waitForSelector('#retry', { timeout: 20000 });
  await p.waitForTimeout(2200);
  const chips = await p.$$eval('.r-chips li', (a) => a.map((x) => x.textContent.trim()));
  ok(chips.some((c) => c.includes('Primer paso')), 'resultados muestran el trofeo: ' + JSON.stringify(chips));
  await p.screenshot({ path: 'trophy-results.png' });

  // 2) Supervivencia: 3 errores en palabras distintas = sin vidas
  await playLevel(true, 3);
  await p.waitForSelector('.r-lost', { timeout: 15000 });
  ok(true, 'sin vidas aparece la pantalla de derrota');
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'trophy-lost.png' });
  // 3) Supervivencia sin errores: se supera
  await p.click('#map'); await p.waitForTimeout(800);
  await playLevel(true);
  await p.waitForSelector('#retry', { timeout: 20000 }); await p.waitForTimeout(2200);
  const chips2 = await p.$$eval('.r-chips li', (a) => a.map((x) => x.textContent.trim()));
  ok(chips2.some((c) => c.includes('supervivencia')), 'supervivencia superada: ' + JSON.stringify(chips2));
  ok(chips2.some((c) => c.includes('Superviviente')), 'trofeo Superviviente');

  // 4) Progreso: lista de trofeos con el de Navidad primero
  await p.screenshot({ path: 'trophy-surv-res.png' }); await p.evaluate(() => document.querySelector('#map').click()); await p.waitForTimeout(1500);
  await p.click('.h-tab[data-t="progress"]'); await p.waitForTimeout(900);
  const tr = await p.$$eval('.h-trophy b', (a) => a.map((x) => x.textContent));
  ok(tr[0]?.startsWith('Navidad'), 'el trofeo de temporada va primero: ' + tr[0]);
  ok((await p.$$('.h-trophy.done')).length >= 2, 'trofeos conseguidos marcados');
  await p.screenshot({ path: 'trophy-progress.png' });

  // 5) Tienda: banda de temporada, gorro navideño a la venta y estela de premio bloqueada
  await p.click('.h-tab[data-t="shop"]'); await p.waitForTimeout(700);
  ok(!!(await p.$('.h-season')), 'banda de la temporada en la tienda');
  ok(!!(await p.$('.h-item[data-id="santahat"]:not(.off)')), 'gorro navideño a la venta');
  await p.click('.h-item[data-id="santahat"]'); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'trophy-shop-santa.png' });
  for (const id of ['antlers', 'elfhat', 'startopper']) { await p.click(`.h-item[data-id="${id}"]`); await p.waitForTimeout(1200); await p.screenshot({ path: `trophy-shop-${id}.png` }); }
  await p.click('[data-s="body"]'); await p.waitForTimeout(500);
  await p.click('.h-item[data-id="xmaslights"]'); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'trophy-shop-lights.png' });
  await p.click('[data-s="trail"]'); await p.waitForTimeout(500);
  ok(!!(await p.$('.h-item.off[data-id="trail-snow"]')), 'la nevada es premio y no se vende');

  ok(errs.length === 0, 'sin errores de consola ' + JSON.stringify(errs));
  await b.close();
  console.log(fails.length ? 'FALLÓ' : 'TODO BIEN');
})();
