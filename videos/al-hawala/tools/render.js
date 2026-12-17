// Renders index.html frame by frame with Playwright and pipes JPEGs into ffmpeg.
// usage: node render.js stills <outDir> t1 t2 ...
//        node render.js video  <out.mp4> [workers]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const BASE = path.dirname(__dirname);
const TL = JSON.parse(fs.readFileSync(path.join(BASE, 'timeline.json'), 'utf8'));

async function openPage(browser, scale) {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: scale });
  await page.addInitScript(tl => { window.TIMELINE = tl; }, TL);
  await page.goto('file://' + path.join(BASE, 'index.html'));
  await page.evaluate(() => window.READY);
  return page;
}

(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  const browser = await chromium.launch();
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    const page = await openPage(browser, 1);
    for (const t of rest) {
      await page.evaluate(t => window.render(t), parseFloat(t));
      await page.screenshot({ path: path.join(out, `t${String(t).padStart(6, '0')}.png`) });
    }
  } else {
    const fps = TL.fps, N = Math.ceil(TL.duration * fps), W = parseInt(rest[0] || '4');
    const per = Math.ceil(N / W), parts = [];
    const t0 = Date.now();
    await Promise.all(Array.from({ length: W }, async (_, w) => {
      const a = w * per, b = Math.min(N, a + per);
      if (a >= b) return;
      const part = `${out}.part${w}.mp4`; parts[w] = part;
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), part], { stdio: ['pipe', 'inherit', 'inherit'] });
      const page = await openPage(browser, 2);
      for (let i = a; i < b; i++) {
        await page.evaluate(t => window.render(t), i / fps);
        const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if (w === 0 && (i - a) % 150 === 0) console.log(`worker0 ${i - a}/${b - a} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
      ff.stdin.end();
      await new Promise(r => ff.on('close', r));
    }));
    fs.writeFileSync(`${out}.list`, parts.filter(Boolean).map(p => `file '${path.resolve(p)}'`).join('\n'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${out}.list`, '-c', 'copy', out]);
    parts.forEach(p => p && fs.unlinkSync(p)); fs.unlinkSync(`${out}.list`);
    console.log('done', out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await browser.close();
})();
