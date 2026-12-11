// Revisión automática de interfaz: recorre cada pestaña en teléfono, tablet y PC y falla si hay
// desbordes, botones menores de 36 px (táctiles) o botones que se tapan entre sí.
// Uso (con `npx vite --port 5198` en marcha): node scripts/ui-audit.cjs   → sale con código 1 si hay fallos.
const { chromium } = require('playwright');
const SIZES = [['phone', 390, 844, true], ['tablet', 820, 1180, true], ['pc', 1440, 900, false]];
const TABS = ['play', 'daily', 'shop', 'progress', 'more'];
const SEL = 'button:not([hidden]), a[href], select, [role=switch], [role=tab], [role=radio]';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  let bad = 0;
  for (const [n, w, h, touch] of SIZES) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < 600, locale: 'es-ES' })).newPage();
    await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = '#scene{opacity:0!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
    await p.goto('http://localhost:5198/'); await p.click('#play'); await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.click('#ok');
    await p.waitForTimeout(500); await p.reload(); await p.click('#play'); await p.waitForSelector('.shell');
    for (const t of TABS) {
      await p.click(`.h-tab[data-t=${t}]`); await p.waitForTimeout(700);
      const found = await p.evaluate(({ SEL, touch, w }) => {
        const out = [], vis = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
        // rectángulo realmente visible: recortado por los contenedores con scroll (un botón escondido bajo el borde de un panel no cuenta)
        const clip = (e) => { let r = e.getBoundingClientRect(), L = r.left, T = r.top, R = r.right, B = r.bottom;
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflow === 'visible') continue; const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); }
          return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T }; };
        const els = [...document.querySelectorAll(SEL)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
        const rects = els.map((e) => [e, e.getBoundingClientRect(), clip(e)]).filter(([, r, c]) => vis(r) && c.width > 0 && c.height > 0).map(([e, r, c]) => (c.height < r.height - 2 || c.width < r.width - 2 ? [e, c, true] : [e, r, false]));
        const name = (e) => (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' «' + (e.textContent || '').trim().slice(0, 18) + '»';
        if (document.documentElement.scrollWidth > w + 1) out.push('desborde horizontal de la página');
        for (const [e, r, clipped] of rects) {
          if (touch && !clipped && (r.height < 36 || r.width < 36) && !e.closest('.h-seggroup')) out.push(`objetivo táctil pequeño (${Math.round(r.width)}×${Math.round(r.height)}): ${name(e)}`);
          if (r.right > innerWidth + 1 || r.left < -1) out.push('fuera de la pantalla: ' + name(e));
        }
        // dos botones de verdad se pisan (ignora los anidados y los que se ven recortados por un scroll)
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
          const [a, ra] = rects[i], [c, rc] = rects[j];
          if (a.contains(c) || c.contains(a)) continue;
          const ix = Math.min(ra.right, rc.right) - Math.max(ra.left, rc.left), iy = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top);
          if (ix > 4 && iy > 4) { const top = document.elementFromPoint(Math.max(ra.left, rc.left) + ix / 2, Math.max(ra.top, rc.top) + iy / 2); if (top && (a.contains(top) || c.contains(top))) out.push(`se tapan: ${name(a)} y ${name(c)}`); }
        }
        return [...new Set(out)];
      }, { SEL, touch, w });
      found.forEach((f) => { bad++; console.log(`FALLO [${n} · ${t}] ${f}`); });
      if (!found.length) console.log(`ok   [${n} · ${t}]`);
    }
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
