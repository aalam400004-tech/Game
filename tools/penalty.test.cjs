// Penalty duel in two browsers (PeerJS replaced by the in-memory broker of people.test.cjs), then a match with the computer.
// Run: FB_OFF=1 python3 src/build.py build/off && node tools/penalty.test.cjs build/off
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || 'build/off'), shots = process.env.SHOTS || dir;
const src = fs.readFileSync(path.join(__dirname, 'people.test.cjs'), 'utf8');
const FAKE = src.slice(src.indexOf('const FAKE = `') + 14, src.indexOf('`;\nconst reg'));
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].split('#')[0].replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(b); } }); }).listen(5079);
let fails = 0; const check = (n, c) => { console.log((c ? '  ok    ' : '  FAIL  ') + n); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reg = new Map(), chains = new Map();
function deliver(page, m) {
  const p = (chains.get(page) || Promise.resolve()).then(() => page.evaluate((x) => window.__fpIn && window.__fpIn(x), m)).catch(() => {});
  chains.set(page, p);
}
async function player(b, nick, url) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.exposeBinding('__fpOut', ({ page }, json) => {
    const m = JSON.parse(json);
    if (m.t === 'reg') { if (reg.has(m.id)) return 'taken'; reg.set(m.id, page); return 'ok'; }
    if (m.t === 'unreg') { if (reg.get(m.id) === page) reg.delete(m.id); return 'ok'; }
    const to = reg.get(m.to); if (!to) return 'none';
    deliver(to, m); return 'ok';
  });
  await ctx.addInitScript(FAKE);
  await ctx.addInitScript((n) => { localStorage.setItem('bf-nick', n); }, nick);
  const P = await ctx.newPage(); P.errs = []; P.on('pageerror', (e) => P.errs.push(e.message));
  await P.route(/peerjs\.com|fonts\.g/, (r) => r.abort());
  await P.goto('http://localhost:5079/index.html' + url + '#test');
  return P;
}
const H = (P, f, a) => P.evaluate(f, a);
async function screenOf(P, w) {   // world -> page coords
  const box = await P.locator('#c').boundingBox();
  const v = await H(P, (w) => { const V = window.__view; return { x: V.ox + w.x * V.scale, y: w.y * V.scale }; }, w);
  return { x: box.x + v.x, y: box.y + v.y };
}
async function tapCell(P, k) {
  const w = await H(P, (k) => window.__hub.game().cellPos(k), k), s = await screenOf(P, w);
  await P.mouse.click(s.x, s.y);
}
async function shoot(P, ax, ay) {
  const o = await H(P, () => window.__hub.game().origin()), s = await screenOf(P, o);
  const x0 = s.x, y0 = s.y - 120;
  await P.mouse.move(x0, y0); await P.mouse.down();
  for (let i = 1; i <= 8; i++) await P.mouse.move(x0 - ax * i / 8, y0 + ay * i / 8);
  await P.mouse.up();
}
const myTurn = (P) => H(P, () => window.__hub.myTurn());
const hlen = (P) => H(P, () => window.__hub.D.h.length);
const waitTurn = (P, t) => P.waitForFunction(() => window.__hub.myTurn() && window.__hub.S.mode === 'ready', null, { timeout: t || 15000 });
// aims (drag) for each cell's middle-ish spot
const AIM = { 0: [-55, 80], 1: [0, 80], 2: [55, 80], 3: [-80, 160], 4: [0, 160], 5: [80, 160] };   // drag left (+ax) sends the ball right

(async () => {
  const b = await chromium.launch();
  const A = await player(b, 'سلطان', '?g=penalty&room=pnlt');
  await sleep(1500);
  const B = await player(b, 'نوف', '?g=penalty&room=pnlt');
  for (const P of [A, B]) await P.waitForFunction(() => window.__hub.D.phase === 'ready', null, { timeout: 15000 });
  for (const P of [A, B]) await P.click('#pn-body .btn.primary');
  for (const P of [A, B]) await P.waitForFunction(() => window.__hub.D.phase === 'play', null, { timeout: 15000 });
  await sleep(300);
  let S = (await myTurn(A)) ? A : B, K = S === A ? B : A;
  check('one shooter, one keeper', (await myTurn(S)) && !(await myTurn(K)));

  // 1) the shooter waits for the keeper
  await sleep(600);
  check('shooter cannot shoot before the pick', await H(S, () => !window.__hub.game().canShoot()));
  check('shooter sees «الحارس يختار»', (await S.textContent('#feed')).includes('الحارس يختار'));
  check('keeper sees «أنت الحارس»', (await K.textContent('#feed')).includes('أنت الحارس'));
  await K.screenshot({ path: path.join(shots, 'pen-keeper-pick.png') });
  await S.screenshot({ path: path.join(shots, 'pen-shooter-wait.png') });
  await tapCell(K, 5);
  check('keeper pick sent [m, idx, cell]', JSON.stringify(await H(K, () => window.__hub.D.k)) === '[1,0,5]');
  await S.waitForFunction(() => window.__hub.game().canShoot(), null, { timeout: 5000 });
  check('shooter can shoot once the pick arrived', true);
  await K.screenshot({ path: path.join(shots, 'pen-keeper-picked.png') });
  // 2) shoot exactly where the keeper went: top-right (cell 5)
  await shoot(S, ...AIM[5]);
  await sleep(450); await K.screenshot({ path: path.join(shots, 'pen-keeper-watch.png') });
  await S.waitForFunction(() => window.__hub.D.h.length === 1, null, { timeout: 8000 });
  check('saved by the keeper: 0 points', (await H(S, () => window.__hub.D.h[0])) === 0);
  check('shooter saw the keeper dive to cell 5', (await H(S, () => window.__hub.game().st.kc)) === 5);
  await K.waitForFunction(() => window.__hub.D.opp && window.__hub.D.opp.h.length === 1, null, { timeout: 8000 });

  // 3) roles swap; this time the keeper does not pick: the auto pick lets the shooter go
  [S, K] = [K, S];
  await waitTurn(S);
  const t0 = Date.now();
  await S.waitForFunction(() => window.__hub.game().canShoot(), null, { timeout: 12000 });
  const waited = (Date.now() - t0) / 1000;
  check('no pick: shooter can shoot after the keeper timer (' + waited.toFixed(1) + 's)', waited > 4 && waited < 9);
  const auto = await H(K, () => window.__hub.D.k);
  check('keeper auto pick sent ' + JSON.stringify(auto), Array.isArray(auto) && auto[1] === 0);
  const far = (auto[2] % 3) === 0 ? 5 : 3;   // shoot to the other side
  await shoot(S, ...AIM[far]);
  await S.waitForFunction(() => window.__hub.D.h.length === 1, null, { timeout: 8000 });
  check('goal on the far side: 5 points', (await H(S, () => window.__hub.D.h[0])) === 5);

  // 4) play the rest fast: keeper picks low-middle, shooter aims at the low corners
  for (let round = 0; round < 8; round++) {
    const done = await H(A, () => window.__hub.D.phase === 'final');
    if (done) break;
    [S, K] = (await myTurn(A)) ? [A, B] : (await myTurn(B)) ? [B, A] : [null, null];
    if (!S) { await sleep(400); round--; continue; }
    await K.waitForFunction(() => window.__hub.game().status().includes('أنت الحارس'), null, { timeout: 8000 }).catch(() => {});
    await tapCell(K, 1);
    await S.waitForFunction(() => window.__hub.game().canShoot(), null, { timeout: 5000 });
    const n = await hlen(S);
    await shoot(S, ...AIM[round % 2 ? 0 : 2]);
    await S.waitForFunction((n) => window.__hub.D.h.length === n + 1, n, { timeout: 8000 });
    await sleep(200);
  }
  await A.waitForFunction(() => window.__hub.D.phase === 'final', null, { timeout: 20000 }).catch(() => {});
  const fa = await H(A, () => [window.__hub.D.h, window.__hub.D.opp.h]), fb = await H(B, () => [window.__hub.D.h, window.__hub.D.opp.h]);
  console.log('   A', JSON.stringify(fa), ' B', JSON.stringify(fb));
  check('both pages agree on the score', JSON.stringify(fa) === JSON.stringify([fb[1], fb[0]]));
  check('match ended', await H(A, () => window.__hub.D.phase === 'final') && await H(B, () => window.__hub.D.phase === 'final'));
  await sleep(1800); await A.screenshot({ path: path.join(shots, 'pen-final.png') });

  // 5) the computer
  console.log('computer');
  const C = await player(b, 'ريم', '?g=penalty');
  await C.waitForFunction(() => !!window.__hub.startBot);
  await H(C, () => window.__hub.startBot('hard'));
  await waitTurn(C);
  await shoot(C, ...AIM[3]);
  await C.waitForFunction(() => window.__hub.D.h.length === 1, null, { timeout: 8000 });
  await C.waitForFunction(() => window.__hub.game().status().includes('أنت الحارس'), null, { timeout: 8000 });
  check('vs computer: I am the keeper on its turn', true);
  await sleep(800);
  check('the computer waits for my pick', await H(C, () => !window.__hub.S.bot && window.__hub.BOT.h.length === 0));
  await C.screenshot({ path: path.join(shots, 'pen-bot-keeper.png') });
  await tapCell(C, 4);
  await C.waitForFunction(() => window.__hub.BOT.h.length === 1, null, { timeout: 12000 });
  check('the computer shot after my pick (' + (await H(C, () => window.__hub.BOT.h[0])) + ' pts, keeper ' + (await H(C, () => window.__hub.game().st.kc)) + ')', true);
  for (const P of [A, B, C]) check('no page errors ' + (P.errs.join(' | ') || ''), P.errs.length === 0);
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
