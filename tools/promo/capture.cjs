// Captures real gameplay clips (PNG frames) from the built game for the promo video.
// Time is stepped by hand (fake requestAnimationFrame), randomness is seeded, and a successful aim is found first by simulation.
// Run from repo root: FB_OFF=1 python3 src/build.py build/off && node tools/promo/capture.cjs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../..'), OUT = path.join(root, 'build/promo/clips');
const STEP = 33, DT = STEP / 1000;
const W = 390, H = 760;

const init = () => {
  let s = 1; const rng = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = rng; window.__seed = (v) => { s = v; };
  let now = 1000; const q = [];
  window.requestAnimationFrame = (f) => { q.push(f); return q.length; };
  performance.now = () => now;
  window.__step = (n) => { for (let k = 0; k < (n || 1); k++) { now += 33; const fs = q.splice(0); fs.forEach((f) => f(now)); } };
  localStorage.setItem('bf-sound', '0'); localStorage.setItem('bf-nick', 'زيزو');
  matchMedia = ((m) => (q2) => (q2.includes('reduce') ? { matches: false, addListener() {}, addEventListener() {} } : m(q2)))(window.matchMedia.bind(window));
};

const PLAN = { bottle: [11, 22], basket: [5, 9], paper: [7, 3], puck: [4, 8], cans: [2, 6] };
(async () => {
  const b = await chromium.launch();
  for (const gid of Object.keys(PLAN)) {
    const [S1, S2] = PLAN[gid], dir = path.join(OUT, gid); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    await p.addInitScript(init); await p.route(/peerjs\.com|googleapis|gstatic/, (r) => (r.request().url().includes('fonts') ? r.continue() : r.abort()));
    await p.goto('file://' + path.join(root, 'build/off/index.html') + '?g=' + gid + '#test');
    await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__step(5));
    // 1) find a good aim by simulation
    const best = await p.evaluate(({ S1, S2, DT }) => {
      const G = window.__hub.game(); let best = null;
      for (let i = 0; i < 1500; i++) {
        window.__seed(9000 + i); const L = 90 + Math.random() * 170, ang = Math.random() * Math.PI;
        const a = { ax: Math.cos(ang) * L, ay: Math.sin(ang) * L };
        window.__seed(S1); if (G.clear) G.clear(); G.reset(); if (!G.minPower(a)) continue;
        window.__seed(S2); G.launch(a);
        let r = null, t = 0; while (!r && t < 14) { r = G.update(DT, 'flying'); t += DT; }
        if (r && r.ok && (!best || r.base > best.base || (r.base === best.base && L < best.L))) best = { a, base: r.base, title: r.title, L, t };
      }
      return best;
    }, { S1, S2, DT });
    console.log(gid, best && best.title, best && best.base, best && best.t.toFixed(2) + 's');
    if (!best) { await p.close(); continue; }
    // 2) replay it on screen, frame by frame
    let n = 0; const shot = async () => { await p.screenshot({ path: path.join(dir, String(n++).padStart(4, '0') + '.png') }); };
    await p.evaluate(({ S1 }) => { const h = window.__hub; window.__seed(S1); window.__fx.clear(); h.S.mode = 'ready'; h.S.throws = 1; if (h.game().clear) h.game().clear(); h.game().reset(); document.querySelector('#hint').classList.add('dim'); }, { S1 });
    for (let i = 0; i < 6; i++) { await p.evaluate(() => window.__step(1)); await shot(); }
    const AIMF = 16;
    for (let i = 1; i <= AIMF; i++) {
      const e = i / AIMF, k = e * e * (3 - 2 * e);
      await p.evaluate(({ a, k }) => {
        const h = window.__hub, G = h.game(), q = G.origin();
        // world -> css: scale = canvas css width / LW is not exposed; derive from the drawn canvas size and the game's logical size
        const sc = window.__view ? window.__view.scale : 1;
        const X = (window.__view ? window.__view.ox : 0) + q.x * sc, Y = q.y * sc;
        h.S.mode = 'aiming'; h.S.drag = { id: 1, sx: X, sy: Y, cx: X - a.ax * k, cy: Y + a.ay * k }; G.preview({ ax: a.ax * k, ay: a.ay * k });
        window.__step(1);
      }, { a: best.a, k });
      await shot();
    }
    await p.evaluate(({ S2, a }) => { const h = window.__hub, G = h.game(); h.S.drag = null; window.__seed(S2); G.launch(a); h.S.mode = 'flying'; }, { S2, a: best.a });
    const flightF = Math.ceil(best.t / DT) + 40;
    for (let i = 0; i < Math.min(flightF, 175); i++) { await p.evaluate(() => window.__step(1)); await shot(); }
    console.log('  frames', n); await p.close();
  }
  await b.close();
})();
