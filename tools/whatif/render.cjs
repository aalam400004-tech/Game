// Renders a «ماذا لو» short drawn by an HTML page with window.render(t).
// Usage (repo root): node tools/whatif/render.cjs <page.html> <stt.json> <outdir> [preview t1,t2,...]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [page, sttFile, out, mode, list] = process.argv.slice(2);
const words = JSON.parse(fs.readFileSync(sttFile, 'utf8')).words.filter((w) => w.type === 'word');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((w) => { window.WORDS = w; }, words);
  await p.goto('file://' + path.resolve(page));
  await p.evaluate(() => Promise.all([document.fonts.load('700 100px "Aref Ruqaa"'), document.fonts.load('800 100px Tajawal')]));
  await p.evaluate(() => document.fonts.ready);
  const prev = mode === 'preview', fps = 30;
  const dur = await p.evaluate(() => window.DUR);
  const times = prev ? list.split(',').map(Number) : Array.from({ length: Math.round(dur * fps) }, (_, i) => i / fps);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i++) {
    const data = await p.evaluate((t) => { window.render(t); return document.getElementById('v').toDataURL('image/jpeg', .93); }, times[i]);
    fs.writeFileSync(path.join(out, String(i).padStart(4, '0') + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    if (!prev && i % 300 === 0) console.log('frame', i, '/', times.length);
  }
  console.log('done', times.length, 'frames', errs.slice(0, 5));
  await b.close();
})();
