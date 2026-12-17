// Renders the brand images into /brand: app icons, favicon and the share card (og.png).
// Run from the repo root: FB_OFF=1 python3 src/build.py build/off && node tools/brand/render.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../..'), out = path.join(root, 'brand');
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@500;700&display=swap">';
const C = { ink: '#12283c', sun: '#ffc93c', cap: '#ff5a47', water: '#3cbcf2', wallTop: '#c4dce6', wallBot: '#ecf4f7' };
const tiles = `linear-gradient(rgba(18,40,60,.06) 1px, transparent 1px) 0 0 / 56px 56px, linear-gradient(90deg, rgba(18,40,60,.06) 1px, transparent 1px) 0 0 / 56px 56px`;

// square app icon: «٤٠٤» glitch tile on navy
const icon = (s) => `<!doctype html><html dir="rtl"><head><meta charset="utf-8">${FONTS}<style>
html,body{margin:0;width:${s}px;height:${s}px;overflow:hidden}
.i{width:${s}px;height:${s}px;background:${C.ink};display:grid;place-items:center;position:relative}
.i::before{content:"";position:absolute;inset:0;background:${tiles.replace(/\.06/g, '.0').replace(/rgba\(18,40,60,\.0\)/g, 'rgba(255,255,255,.06)')};background-size:${s / 6}px ${s / 6}px}
.n{position:relative;font:400 ${s * .44}px/1 Lalezar;color:#fff;background:${C.cap};padding:${s * .07}px ${s * .07}px 0;border-radius:${s * .08}px;
 border:${Math.max(2, s * .03)}px solid #fff;transform:rotate(-6deg);text-shadow:${s * .022}px 0 0 ${C.water},${-s * .022}px 0 0 ${C.sun};box-shadow:${s * .035}px ${s * .035}px 0 rgba(0,0,0,.35)}
.a{position:absolute;z-index:2;top:${s * .12}px;right:${s * .1}px;font:400 ${s * .14}px/1 Lalezar;background:${C.sun};color:${C.ink};padding:${s * .025}px ${s * .05}px 0;border-radius:${s * .035}px;transform:rotate(-8deg)}
</style></head><body><div class="i">${s >= 120 ? '<span class="a">ألعاب</span>' : ''}<span class="n">٤٠٤</span></div></body></html>`;

// share card 1200x630: wordmark + real game tiles
const og = (grid) => `<!doctype html><html dir="rtl"><head><meta charset="utf-8">${FONTS}<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Tajawal}
.c{width:1200px;height:630px;box-sizing:border-box;padding:56px 64px;display:grid;grid-template-columns:1fr 500px;gap:40px;align-items:center;
 background:${tiles}, linear-gradient(180deg, ${C.wallTop}, ${C.wallBot} 75%)}
.logo{display:flex;align-items:center;gap:.16em;font:400 112px/1 Lalezar;color:${C.ink};margin:0}
.a{align-self:flex-start;margin-top:-.1em;padding:.12em .34em .02em;font-size:.4em;border-radius:.3em;background:${C.sun};border:4px solid ${C.ink};transform:rotate(-6deg)}
.n{padding:.12em .26em 0;border-radius:.22em;background:${C.cap};color:#fff;border:6px solid ${C.ink};box-shadow:.09em .09em 0 ${C.ink};transform:rotate(-5deg);text-shadow:.05em 0 0 ${C.water},-.05em 0 0 ${C.sun}}
p{margin:28px 0 0;font:700 34px/1.5 Tajawal;color:#2b465e}
.pill{display:inline-block;margin-top:26px;padding:10px 26px;border-radius:99px;background:${C.ink};color:#fff;font:700 28px/1.3 Tajawal}
.g{width:500px;height:518px;border-radius:26px;overflow:hidden;border:5px solid ${C.ink};box-shadow:12px 12px 0 rgba(18,40,60,.25);transform:rotate(2deg);background:url(data:image/png;base64,${grid}) top center/cover}
</style></head><body><div class="c"><div>
<h1 class="logo"><span class="a">ألعاب</span><span>عالم</span><span class="n">٤٠٤</span></h1>
<p>٥ ألعاب سحب وإفلات · العب لحالك أو تحدَّ أصحابك أونلاين</p>
<span class="pill">العب الحين مجاناً</span></div><div class="g"></div></div></body></html>`;

(async () => {
  const b = await chromium.launch();
  // 1) real hub tiles from the built page
  const hub = await b.newPage({ viewport: { width: 560, height: 1000 }, deviceScaleFactor: 2 });
  await hub.route(/peerjs\.com/, (r) => r.abort());
  await hub.goto('file://' + path.join(root, 'build/off/index.html'));
  await hub.evaluate(() => document.fonts.ready); await hub.waitForTimeout(800);
  const grid = (await (await hub.$('#grid')).screenshot()).toString('base64');
  // 2) icons
  for (const [name, s, px] of [['icon-512.png', 512, 512], ['icon-180.png', 180, 180], ['favicon-32.png', 32, 32]]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(icon(s)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, name) }); await p.close();
  }
  // 3) share card
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(og(grid)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, 'og.png') });
  await b.close(); console.log('brand images written to', out, fs.readdirSync(out));
})();
