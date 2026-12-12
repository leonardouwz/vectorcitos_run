// Revisión automática de interfaz con puntuación. Recorre las pantallas del juego en varios tamaños de dispositivo
// y puntúa cada una de 0 a 100 (resta por desbordes, botones pequeños, botones tapados, fuera de pantalla y texto con poco contraste).
// Uso (con `npx vite --port 5198` en marcha):
//   node scripts/ui-audit.cjs                        todos los tamaños
//   node scripts/ui-audit.cjs --only=phone,pc        solo esos tamaños
//   node scripts/ui-audit.cjs --shots=carpeta        además guarda una captura por pantalla (para design-critique / accessibility-review)
//   node scripts/ui-audit.cjs --quality=auto       calidad gráfica (por defecto «low»: el diseño no depende de ella y va mucho más rápido)
//   node scripts/ui-audit.cjs --screens=inicio-nuevo,tienda   solo esas pantallas
//   node scripts/ui-audit.cjs --min=90               nota mínima (por defecto 90); sale con código 1 si alguna pantalla baja de ella
// Escribe también ui-audit.json (o --json=ruta) con todos los datos. Para varios procesos a la vez: ver CLAUDE.md.
// Pantallas nuevas: añade su función a SCREENS (abre la pantalla y vuelve; la revisión la hace el resto).
const { chromium } = require('playwright');
const fs = require('fs');
const arg = (k, d) => (process.argv.find((a) => a.startsWith('--' + k + '=')) || '').split('=')[1] || d;
const SIZES = {
  'phone-small': [360, 640, true], 'phone': [390, 844, true], 'phone-large': [430, 932, true], 'phone-land': [844, 390, true],
  'tablet-small': [768, 1024, true], 'tablet': [820, 1180, true], 'tablet-land': [1180, 820, true],
  'laptop': [1280, 720, false], 'pc': [1440, 900, false], 'pc-large': [1920, 1080, false],
};
const onlyScreens = arg('screens', '').split(',').filter(Boolean), only = arg('only', '').split(',').filter(Boolean), MIN = +arg('min', 90), SHOTS = arg('shots', ''), JSON_OUT = arg('json', 'ui-audit.json');
const SEL = 'button:not([hidden]), a[href], select, [role=switch], [role=tab], [role=radio]';
const settle = (p) => p.waitForFunction(() => !window.__vr.moving(), null, { timeout: 120000 });
const tab = (t) => async (p) => { await p.click(`.h-tab[data-t=${t}]`); await p.waitForTimeout(700); };
// Cada pantalla deja la interfaz lista para revisarla. Añade aquí las nuevas.
const SCREENS = {
  'mapa-mundos': async (p) => { await p.click('.h-tab[data-t=play]'); await p.waitForFunction(() => window.__vr && window.__vr.kind() === 'cities', null, { timeout: 120000 }); await settle(p); },
  'mapa-niveles': async (p) => { await p.click('.h-label[data-i="0"]'); await p.waitForFunction(() => window.__vr.kind() === 'levels', null, { timeout: 120000 }); await settle(p); },
  'ventana-nivel': async (p) => { const q = await p.evaluate(() => window.__vr.project(0, 0.5)); await p.mouse.click(q.x, q.y); await p.waitForSelector('#h-win:not([hidden])', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(700); },
  'reto': tab('daily'), 'tienda': async (p) => { await tab('shop')(p); await p.click('[data-id=propeller]'); await p.waitForTimeout(400); },
  'progreso': tab('progress'), 'ajustes': tab('more'),
  'resultados': async (p) => { // juega el nivel 1 entero para ver la pantalla de resultados
    await p.evaluate(() => window.__vr.play()); await p.waitForSelector('#text .ch', { timeout: 30000 });
    for (let k = 0; k < 3; k++) { await p.waitForFunction(() => document.querySelector('#text .ch.now'), null, { timeout: 30000 }); await p.waitForTimeout(k === 0 ? 4800 : 800); const t = await p.$$eval('#text .ch', (a) => a.map((x) => x.textContent).join('')); await p.keyboard.type(t, { delay: 8 }); await p.waitForTimeout(900); }
    await p.waitForSelector('#retry', { timeout: 40000 }); await p.waitForTimeout(2200); },
};
// Todo lo que se mide dentro de la página (se ejecuta en el navegador)
function inspect({ SEL, touch, w }) {
  const out = []; // [tipo, texto]
  const vis = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const clip = (e) => { const r = e.getBoundingClientRect(); let L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflow === 'visible') continue; const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); }
    return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T }; };
  const name = (e) => (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' «' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 18) + '»';
  if (document.documentElement.scrollWidth > w + 1) out.push(['desborde', 'la página se desplaza en horizontal']);
  const rects = [...document.querySelectorAll(SEL)].filter((e) => (e.offsetParent !== null || getComputedStyle(e).position === 'fixed') && getComputedStyle(e).pointerEvents !== 'none' && +getComputedStyle(e).opacity > 0)
    .map((e) => [e, e.getBoundingClientRect(), clip(e)]).filter(([, r, c]) => vis(r) && c.width > 0 && c.height > 0)
    .map(([e, r, c]) => (c.height < r.height - 2 || c.width < r.width - 2 ? [e, c, true] : [e, r, false]));
  for (const [e, r, clipped] of rects) {
    if (touch && !clipped && (r.height < 36 || r.width < 36) && !e.closest('.h-seggroup, .glegal')) out.push(['pequeño', `${Math.round(r.width)}×${Math.round(r.height)} ${name(e)}`]);
    if (r.right > innerWidth + 1 || r.left < -1) out.push(['fuera', name(e)]);
  }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const [a, ra] = rects[i], [c, rc] = rects[j]; if (a.contains(c) || c.contains(a)) continue;
    const ix = Math.min(ra.right, rc.right) - Math.max(ra.left, rc.left), iy = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top);
    if (ix > 4 && iy > 4) { const top = document.elementFromPoint(Math.max(ra.left, rc.left) + ix / 2, Math.max(ra.top, rc.top) + iy / 2); if (top && (a.contains(top) || c.contains(top))) out.push(['tapado', `${name(a)} con ${name(c)}`]); }
  }
  // el botón de Google (dentro de un iframe en la vida real) no puede ser más ancho que su contenedor ni salirse de la pantalla
  for (const box of document.querySelectorAll('.gbtn')) { const q = box.getBoundingClientRect(); for (const c of box.children) { const r = c.getBoundingClientRect(); if (r.width > 0 && (r.right > q.right + 1 || r.left < q.left - 1 || r.right > innerWidth || r.left < 0)) out.push(['cortado', 'botón de Google más ancho que su contenedor (' + Math.round(r.width) + ' px en ' + Math.round(q.width) + ')']); } }
  // contraste del texto sobre superficies de interfaz (paneles, tarjetas, botones); el texto suelto sobre el 3D no se mide
  const rgba = (s) => { const m = s.match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] === undefined ? 1 : +m[3] } : null; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mix = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const seen = new Set();
  for (const e of document.querySelectorAll('.h-panel *, .h-wincard *, .h-sheet *, main.center *, .gcard *')) {
    if (e.children.length || !(e.textContent || '').trim() || e.closest('svg')) continue;
    const r = e.getBoundingClientRect(); if (!vis(r)) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const layers = []; let grad = false; for (let a = e; a; a = a.parentElement) { const st = getComputedStyle(a), bg = rgba(st.backgroundColor); if (st.backgroundImage.includes('gradient')) grad = true; if (bg && bg.a > 0) layers.push(bg); }
    if (grad) continue; // fondo con degradado: no se puede medir con un solo color
    let bg = { r: 5, g: 6, b: 28, a: 1 }; for (const l of layers.reverse()) bg = mix(l, bg);
    const fg = rgba(cs.color); if (!fg) continue; const c = mix(fg, bg), L1 = lum(c), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700), min = big ? 3 : 4.5;
    const k = (e.textContent || '').trim().slice(0, 20); if (ratio < min && !seen.has(k)) { seen.add(k); out.push(['contraste', `${ratio.toFixed(1)}:1 «${k}»`]); }
  }
  return out;
}
const PENALTY = { desborde: 25, tapado: 15, fuera: 15, cortado: 15, pequeño: 8, contraste: 4 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const rows = [];
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [dev, [w, h, touch]] of Object.entries(SIZES).filter(([n]) => !only.length || only.includes(n))) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && Math.min(w, h) < 600, locale: 'es-ES' });
    await ctx.addInitScript((q) => { try { localStorage.setItem('vectorcitos-run:quality', q); } catch {} }, arg('quality', 'low'));
    const p = await ctx.newPage();
    // Google simulado: el servidor «tiene» Google configurado y el botón es un bloque de 40 px del ancho que pida la aplicación (el real es un iframe de ese ancho)
    await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: r.request().method() === 'GET' && r.request().url().includes('/api/account') ? '{"google":"audit-client"}' : '{}' }));
    await p.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: "window.google={accounts:{id:{initialize(){},renderButton(el,o){const d=document.createElement('div');d.style.cssText='width:'+o.width+'px;height:40px;border-radius:20px;background:#fff;color:#222;display:flex;align-items:center;justify-content:center;font:500 14px sans-serif';d.textContent='Continuar con Google';el.appendChild(d);}}}};" }));
    const check = async (name, open) => {
      if (onlyScreens.length && !onlyScreens.includes(name)) { if (!['mapa-mundos', 'mapa-niveles', 'ventana-nivel'].includes(name) || !onlyScreens.some((n) => ['ventana-nivel'].includes(n))) return; }
      let found;
      try {
        await open(p);
        found = await p.evaluate(inspect, { SEL, touch, w });
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/${dev}-${name}.png`, timeout: 120000 });
      } catch (e) { found = [['error', e.message.split('\n')[0]]]; }
      const score = Math.max(0, 100 - found.reduce((n, [k]) => n + (PENALTY[k] ?? 20), 0));
      rows.push({ dispositivo: dev, pantalla: name, nota: score, problemas: found.map(([k, t]) => `${k}: ${t}`) });
      console.log(`${score >= MIN ? 'ok  ' : 'FALLO'} ${String(score).padStart(3)}  ${dev} · ${name}`);
      found.forEach(([k, t]) => console.log(`        - ${k}: ${t}`));
    };
    // 1) dispositivo vacío: inicio con «¿Ya tienes una cuenta?» y «Quién juega» con el botón de Google
    await p.goto('http://localhost:5198/'); await p.waitForSelector('#play'); await p.waitForSelector('#haveacct:not([hidden])', { timeout: 15000 }).catch(() => {});
    await check('inicio-nuevo', async () => { await p.waitForTimeout(500); });
    await check('quien-juega', async () => { await p.click('#play'); await p.waitForSelector('#gprofile:not([hidden]) iframe, #gprofile:not([hidden]) .gbtn > div', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600); });
    await p.fill('#name', 'Ana'); await p.press('#name', 'Enter'); await p.click('#ok');
    // 2) ya juega sin cuenta: inicio con «Guarda tu progreso» y su pantalla
    await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('#play'); await p.waitForSelector('#savegoogle:not([hidden])', { timeout: 15000 }).catch(() => {});
    await check('inicio-con-progreso', async () => { await p.waitForTimeout(500); });
    await check('guarda-progreso', async () => { await p.click('#savegoogle'); await p.waitForSelector('#gsave:not([hidden]) .gbtn > div', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600); });
    await p.click('#back'); await p.waitForSelector('#play'); await p.click('#play'); await p.waitForSelector('.shell');
    for (const [name, open] of Object.entries(SCREENS)) await check(name, open);
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(JSON_OUT, JSON.stringify(rows, null, 1));
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + r.nota, 0) / rows.length) : 0, bad = rows.filter((r) => r.nota < MIN);
  console.log(`\nNota media ${avg}/100 · ${rows.length - bad.length}/${rows.length} pantallas ≥ ${MIN} · datos en ${JSON_OUT}`);
  process.exit(bad.length ? 1 : 0);
})();
