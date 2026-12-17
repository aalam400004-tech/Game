// Renders the basketball promo. Usage (repo root):
//   node tools/basket-promo/render.cjs <outdir> [preview t1,t2,...]
// Needs build/basket/clips (from capture.cjs) and videos/basket/timeline.json.
const { chromium } = require('playwright');
const http = require('http');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../..');
const [out, mode, list] = process.argv.slice(2);
const TLD = JSON.parse(fs.readFileSync(path.join(root, 'videos/basket/timeline.json'), 'utf8'));
const clipDir = path.join(root, 'build/basket/clips');
const clips = {};
for (const n of ['swish', 'rim', 'move']) clips[n] = fs.readdirSync(path.join(clipDir, n)).sort().map((f) => '/build/basket/clips/' + n + '/' + f);
clips.home = ['/build/basket/clips/home.png'];
(async () => {
  // same-origin static server so the canvas is not tainted by the clip images
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : 'image/jpeg' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((tld) => { window.TLD = tld; window.CLIPS = {}; }, TLD);
  await p.goto(base + '/tools/basket-promo/video.html');
  await p.evaluate(() => Promise.all([document.fonts.load('700 100px "Aref Ruqaa"'), document.fonts.load('800 100px Tajawal'), document.fonts.load('400 100px Lalezar')]));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(async (clips) => {
    for (const [n, urls] of Object.entries(clips)) window.CLIPS[n] = await Promise.all(urls.map((u) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; })));
  }, clips);
  const prev = mode === 'preview', fps = 30, dur = await p.evaluate(() => window.DUR);
  const times = prev ? list.split(',').map(Number) : Array.from({ length: Math.round(dur * fps) }, (_, i) => i / fps);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i++) {
    const data = await p.evaluate((t) => { window.render(t); return document.getElementById('v').toDataURL('image/jpeg', .92); }, times[i]);
    fs.writeFileSync(path.join(out, String(i).padStart(4, '0') + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
    if (!prev && i % 300 === 0) console.log('frame', i, '/', times.length);
  }
  console.log('done', times.length, 'frames', 'scenes', JSON.stringify(await p.evaluate(() => window.SCENE_STARTS.map((x) => +x.toFixed(2)))), errs.slice(0, 5));
  await b.close(); srv.close();
})();
