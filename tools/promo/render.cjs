// Renders the promo video frames. Usage (repo root): node tools/promo/render.cjs [preview t1,t2,...]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../..'), work = path.join(root, 'build/promo');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
fs.copyFileSync(path.join(__dirname, 'video.html'), path.join(work, 'video.html'));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript((tl) => { window.TL = tl; }, TL);
  await p.goto('file://' + path.join(work, 'video.html'));
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => Promise.all([document.fonts.load('400 100px Lalezar'), document.fonts.load('700 100px Tajawal')]));
  const prev = process.argv[2] === 'preview';
  const times = prev ? process.argv[3].split(',').map(Number) : Array.from({ length: Math.round(TL.dur * TL.fps) }, (_, i) => i / TL.fps);
  const dir = path.join(work, prev ? 'preview' : 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cvs = await p.$('#v');
  for (let i = 0; i < times.length; i++) {
    await p.evaluate((t) => window.render(t), times[i]);
    await cvs.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + (prev ? '.png' : '.jpg')), ...(prev ? {} : { type: 'jpeg', quality: 92 }) });
    if (!prev && i % 150 === 0) console.log('frame', i, '/', times.length);
  }
  console.log('done', times.length, 'frames', errs.slice(0, 5));
  await b.close();
})();
