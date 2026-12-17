// Captures real basketball gameplay clips (JPEG frames) + a home-screen shot for the basketball promo.
// Run from repo root: FB_OFF=1 python3 src/build.py build/off && node tools/basket-promo/capture.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../..'), OUT = path.join(root, 'build/basket/clips');
const STEP = 33, DT = STEP / 1000, W = 390, H = 760, PRE = 6, AIMF = 16;

const init = () => {
  let s = 1; const rng = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = rng; window.__seed = (v) => { s = v; };
  let now = 1000; const q = [];
  window.requestAnimationFrame = (f) => { q.push(f); return q.length; };
  performance.now = () => now;
  window.__step = (n) => { for (let k = 0; k < (n || 1); k++) { now += 33; const fs = q.splice(0); fs.forEach((f) => f(now)); } };
  localStorage.setItem('bf-sound', '0'); localStorage.setItem('bf-nick', 'فهد');
};

// kind: 'swish' (clean + far), 'rim' (touches the rim and misses), 'move' (moving hoop, scores)
const SHOTS = [{ name: 'swish', S1: 5, want: 'swish' }, { name: 'rim', S1: 12, want: 'rim' }, { name: 'move', S1: 8, want: 'move', amp: 34 }];
(async () => {
  const b = await chromium.launch();
  if (!process.env.ONLY) fs.rmSync(OUT, { recursive: true, force: true });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await p.addInitScript(init); await p.route(/peerjs\.com|googleapis|gstatic/, (r) => (r.request().url().includes('fonts') ? r.continue() : r.abort()));
  // home screen
  await p.goto('file://' + path.join(root, 'build/off/index.html') + '#test');
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__step(20));
  fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, 'home.png') });
  await p.goto('file://' + path.join(root, 'build/off/index.html') + '?g=basket#test');
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__step(5));
  for (const sh of SHOTS.filter((x) => !process.env.ONLY || x.name === process.env.ONLY)) {
    const dir = path.join(OUT, sh.name); fs.mkdirSync(dir, { recursive: true });
    const best = await p.evaluate(({ sh, DT, PRE, AIMF }) => {
      const G = window.__hub.game(); let best = null;
      const prep = () => { window.__seed(sh.S1); G.reset(); G.st.clock = 0; G.st.amp = sh.amp || 0; for (let i = 0; i < PRE + AIMF; i++) G.update(DT, 'aiming'); };
      for (let i = 0; i < 2500; i++) {
        window.__seed(7000 + i); const L = 90 + Math.random() * 170, ang = Math.random() * Math.PI;
        const a = { ax: Math.cos(ang) * L, ay: Math.sin(ang) * L };
        prep(); if (!G.minPower(a)) continue;
        G.launch(a); let r = null, t = 0; while (!r && t < 8) { r = G.update(DT, 'flying'); t += DT; }
        if (!r) continue; const s = G.st;
        let score = -1;
        if (sh.want === 'swish' && r.ok && s.rim === 0 && s.board === 0) score = (s.nfar > .72 ? 100 : 0) - L / 10;
        if (sh.want === 'rim' && !r.ok && s.rim >= 1 && t < 3) score = s.rim * 10 + (r.title === 'لمست الحلقة' ? 30 : 0) - t;
        if (sh.want === 'move' && r.ok && s.rim === 0) score = 50 - L / 10;
        if (score > -1 && (!best || score > best.score)) best = { a, score, title: r.title, t, rim: s.rim };
      }
      return best;
    }, { sh, DT, PRE, AIMF });
    console.log(sh.name, best && best.title, best && best.rim, best && best.t.toFixed(2));
    if (!best) continue;
    let n = 0; const shot = async () => { await p.screenshot({ path: path.join(dir, String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 }); };
    await p.evaluate(({ sh }) => { const h = window.__hub, G = h.game(); window.__seed(sh.S1); window.__fx.clear(); h.S.mode = 'ready'; G.reset(); G.st.clock = 0; G.st.amp = sh.amp || 0; document.querySelector('#hint').classList.add('dim'); }, { sh });
    for (let i = 0; i < PRE; i++) { await p.evaluate(() => window.__step(1)); await shot(); }
    for (let i = 1; i <= AIMF; i++) {
      const e = i / AIMF, k = e * e * (3 - 2 * e);
      await p.evaluate(({ a, k }) => {
        const h = window.__hub, G = h.game(), q = G.origin(), v = window.__view;
        const X = (v.ox || 0) + q.x * v.scale, Y = (v.oy || 0) + q.y * v.scale;
        h.S.mode = 'aiming'; h.S.drag = { id: 1, sx: X, sy: Y, cx: X - a.ax * k, cy: Y + a.ay * k }; G.preview({ ax: a.ax * k, ay: a.ay * k });
        window.__step(1);
      }, { a: best.a, k });
      await shot();
    }
    await p.evaluate(({ a }) => { const h = window.__hub, G = h.game(); h.S.drag = null; G.launch(a); h.S.mode = 'flying'; }, { a: best.a });
    const fl = Math.min(Math.ceil(best.t / DT) + 45, 190);
    for (let i = 0; i < fl; i++) { await p.evaluate(() => window.__step(1)); await shot(); }
    const res = await p.evaluate(() => { const s = window.__hub.game().st; return { scored: s.scored, rim: s.rim }; });
    console.log('  frames', n, 'replay', JSON.stringify(res));
  }
  await b.close();
})();
