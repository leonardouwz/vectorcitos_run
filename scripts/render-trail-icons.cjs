// Iconos de las estelas: dibuja con la forma real de las partículas (src/trails.ts), teñida del color de la estela y con brillo.
// Uso (con vite en :5198): node scripts/render-trail-icons.cjs <carpeta> id1 id2 ...   Luego: python3 scripts/compose-trail-icons.py <carpeta> id1 id2 ...
const { chromium } = require('playwright');
const fs = require('fs');
const [out, ...ids] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 400, height: 400 } })).newPage();
  await p.goto('http://localhost:5198/'); await p.waitForSelector('#play');
  for (const id of ids) {
    const png = await p.evaluate(async (id) => {
      const { ITEMS } = await import('/src/cosmetics.ts'); const { shapeTexture } = await import('/src/trails.ts');
      const it = ITEMS.find((x) => x.id === id), tex = shapeTexture(it.shape), img = tex.image;
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      const hex = (n) => '#' + n.toString(16).padStart(6, '0');
      const PAL = { 'trail-cocoa': ['#fff1e2', '#a0582c', '#f6dcc0', '#7a3e1c', '#fff8f0'], 'trail-leaves': ['#d9381e', '#f08a24', '#f2c230', '#b5651d'], 'trail-gems': ['#35e0ff', '#ff6fd8', '#7dff6b', '#ffe14d'], 'trail-candy': ['#ff9ac2', '#9be7ff', '#ffe08a', '#b8f5a8'], 'trail-confetti': ['#ff4d6d', '#35e0ff', '#ffd23a', '#7dff6b'], 'trail-galaxy': ['#8a6bff', '#5aa9ff', '#ff6fd8', '#c58bff'], 'trail-notes': ['#ff6fb5', '#35e0ff', '#ffd23a', '#7dff6b'], 'trail-stars': ['#ff6fb5', '#35e0ff', '#ffd23a', '#7dff6b'], 'trail-sparkle': ['#ffffff', '#fff3b0', '#bfe9ff', '#ffffff'] };
      const cols = id === 'trail-comet' ? ['#fff3c4', '#ffd27a', '#ffb44d', '#ff9a3d', '#ff7a2a', '#e8581a'] : id === 'trail-ember' ? ['#ffd27a', '#ff9a3d', '#ff7a1a', '#ffb44d', '#ff5a1a'] : PAL[id] ?? (typeof it.trail === 'number' ? [hex(it.trail)] : ['#ff4d4d', '#ffb02e', '#35e0ff', '#c58bff']);
      let spots = [[128, 128, 112, -0.15], [60, 70, 64, 0.5], [198, 82, 58, -0.6], [76, 196, 56, 0.9], [196, 190, 62, 0.2]];
      if (id === 'trail-comet') spots = [[196, 70, 96, 0], [160, 104, 72, 0], [126, 138, 56, 0], [96, 166, 44, 0], [70, 190, 32, 0], [48, 210, 22, 0]]; // cabeza brillante y cola que se afina
      if (id === 'trail-ember') spots = [[120, 190, 56, 0], [70, 150, 34, 0], [170, 140, 40, 0], [100, 90, 26, 0], [150, 62, 22, 0], [196, 190, 24, 0], [60, 214, 20, 0]];
      spots.forEach(([x, y, s, rot], i) => {
        const t = document.createElement('canvas'); t.width = t.height = 128; const tg = t.getContext('2d');
        tg.drawImage(img, 0, 0, 128, 128); tg.globalCompositeOperation = 'multiply'; tg.fillStyle = cols[i % cols.length]; tg.fillRect(0, 0, 128, 128);
        tg.globalCompositeOperation = 'destination-in'; tg.drawImage(img, 0, 0, 128, 128);
        g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = cols[i % cols.length]; g.shadowBlur = 18; g.drawImage(t, -s / 2, -s / 2, s, s); g.restore();
      });
      return c.toDataURL('image/png');
    }, id);
    fs.writeFileSync(`${out}/${id}.png`, Buffer.from(png.split(',')[1], 'base64')); console.log('icono', id);
  }
  await b.close();
})();
