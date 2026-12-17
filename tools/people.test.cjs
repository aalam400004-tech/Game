// Two players in two browser contexts, with PeerJS replaced by an in-memory broker in Node.
// Checks: online list, invite + accept, invite + decline, daily reward, missions, achievements, and (CLOUD=1) gifts.
// Local only:  FB_OFF=1 python3 src/build.py build/off && node tools/people.test.cjs build/off
// With gifts:  FB_TEST=1 python3 src/build.py build/t && (cd tools/fb && npx firebase emulators:exec --only firestore,auth --project demo-hub "CLOUD=1 node ../people.test.cjs ../../build/t")
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || 'build/off'), CLOUD = !!process.env.CLOUD, shots = process.env.SHOTS || dir;
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].split('#')[0].replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(b); } }); }).listen(5078);
let fails = 0; const check = (n, c) => { console.log((c ? '  ok    ' : '  FAIL  ') + n); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FAKE = `(() => {
  const peers = {};
  class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); } emit(e, ...a) { (this.h[e] || []).forEach((f) => { try { f(...a); } catch (x) { console.error(x); } }); } }
  class Conn extends Em {
    constructor(peer, local, cid) { super(); this.peer = peer; this.local = local; this.cid = cid; this.open = false; }
    send(d) { if (this.open) window.__fpOut(JSON.stringify({ t: 'data', from: this.local, to: this.peer, cid: this.cid, d })); }
    close() { if (!this.open) return; this.open = false; window.__fpOut(JSON.stringify({ t: 'close', from: this.local, to: this.peer, cid: this.cid })); this.emit('close'); }
  }
  class Peer extends Em {
    constructor(id) {
      super(); this.id = id || ('anon' + Math.random().toString(36).slice(2, 10)); this.conns = {}; this.destroyed = false;
      window.__fpOut(JSON.stringify({ t: 'reg', id: this.id })).then((ok) => { if (ok === 'ok') { peers[this.id] = this; this.emit('open', this.id); } else this.emit('error', { type: 'unavailable-id' }); });
    }
    connect(to) {
      const cid = Math.random().toString(36).slice(2), c = new Conn(to, this.id, cid); this.conns[cid] = c;
      window.__fpOut(JSON.stringify({ t: 'conn', from: this.id, to, cid })).then((ok) => { if (ok === 'ok') { c.open = true; c.emit('open'); } else this.emit('error', { type: 'peer-unavailable' }); });
      return c;
    }
    destroy() { if (this.destroyed) return; this.destroyed = true; for (const c of Object.values(this.conns)) c.close(); delete peers[this.id]; window.__fpOut(JSON.stringify({ t: 'unreg', id: this.id })); }
    reconnect() {}
  }
  window.__fpIn = (m) => {
    const p = peers[m.to]; if (!p) return;
    if (m.t === 'conn') { const c = new Conn(m.from, m.to, m.cid); c.open = true; p.conns[m.cid] = c; p.emit('connection', c); setTimeout(() => c.emit('open'), 0); }
    else if (m.t === 'data') { const c = p.conns[m.cid]; if (c && c.open) c.emit('data', m.d); }
    else if (m.t === 'close') { const c = p.conns[m.cid]; if (c && c.open) { c.open = false; c.emit('close'); } }
  };
  Object.defineProperty(window, 'Peer', { get: () => Peer, set: () => {}, configurable: false });
})();`;
const reg = new Map(), chains = new Map();
function deliver(page, m) {
  const p = (chains.get(page) || Promise.resolve()).then(() => page.evaluate((x) => window.__fpIn && window.__fpIn(x), m)).catch(() => {});
  chains.set(page, p);
}
async function player(b, nick, extra) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.exposeBinding('__fpOut', ({ page }, json) => {
    const m = JSON.parse(json);
    if (m.t === 'reg') { if (reg.has(m.id)) return 'taken'; reg.set(m.id, page); return 'ok'; }
    if (m.t === 'unreg') { if (reg.get(m.id) === page) reg.delete(m.id); return 'ok'; }
    const to = reg.get(m.to); if (!to) return 'none';
    deliver(to, m); return 'ok';
  });
  await ctx.addInitScript(FAKE);
  await ctx.addInitScript(([n, cloud, ex]) => { if (cloud) window.__FB_EMU = true; localStorage.setItem('bf-nick', n); if (ex) for (const k in ex) localStorage.setItem(k, ex[k]); }, [nick, CLOUD, extra || null]);
  const P = await ctx.newPage(); P.errs = []; P.on('pageerror', (e) => P.errs.push(e.message));
  await P.route(/peerjs\.com|fonts\.g/, (r) => r.abort());
  await P.goto('http://localhost:5078/index.html#test');
  if (CLOUD) await P.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  return P;
}
const coins = (P, g) => P.evaluate((g) => window.__hub.wal(g).coins, g);

(async () => {
  const b = await chromium.launch();
  // A has some history: 120 bottle throws (old progress gets its badges once)
  const A = await player(b, 'سلطان', { 'bf2-w': JSON.stringify({ bottle: { coins: 900, own: [0], use: 0, best: 30, plays: 120 } }) });
  const B = await player(b, 'نوف');
  await A.waitForFunction(() => /2/.test(document.querySelector('#badge').textContent), null, { timeout: 15000 });
  check('online badge counts 2', /2/.test(await A.textContent('#badge')));
  check('old progress: «متمرّن» (100 throws) unlocked', await A.evaluate(() => !!window.__hub.PG.ach.t100));

  // ---- daily reward
  console.log('daily reward');
  const c0 = await coins(B, 'basket');
  await B.click('#p-daily'); await B.waitForSelector('#panel:not([hidden]) .days');
  await B.screenshot({ path: path.join(shots, 'p-daily.png') });
  await B.click('#pn-body .gpick button:nth-child(2)');
  await B.click('#pn-body .btn.primary.wide');
  check('daily +20 in basket', (await coins(B, 'basket')) === c0 + 20);
  check('daily cannot be taken twice', await B.evaluate(() => !window.__hub.Daily.can()));
  await B.click('#pn-body .acts .btn');

  // ---- missions + achievements via events
  console.log('missions / achievements');
  const ms = await B.evaluate(() => window.__hub.Prog.day().map((m) => m.k + ':' + m.g + ':' + m.n));
  check('3 missions today ' + ms.join(' '), ms.length === 3);
  const before = await B.evaluate(() => Object.fromEntries(['bottle', 'basket', 'paper', 'puck', 'cans'].map((g) => [g, window.__hub.wal(g).coins])));
  await B.evaluate(() => {
    const P = window.__hub.Prog;
    for (const m of P.day()) {
      const g = m.g || 'cans';
      for (let i = 0; i < 25; i++) P.throwEv({ g, ok: true, pts: 10, streak: i + 1, base: 3, duel: false, score: 10 * (i + 1) });
      if (m.k === 'games') for (const x of ['bottle', 'basket', 'paper']) P.throwEv({ g: x, ok: false, pts: 0, streak: 0, duel: false, score: 0 });
      if (m.k === 'win' || m.k === 'duel') { P.duelEv({ g, win: true, bot: 'hard', sudden: false }); P.duelEv({ g, win: true, bot: 'hard', sudden: false }); }
    }
  });
  check('all 3 missions done', await B.evaluate(() => window.__hub.Prog.day().every((m) => m.done)));
  const after = await B.evaluate(() => Object.fromEntries(['bottle', 'basket', 'paper', 'puck', 'cans'].map((g) => [g, window.__hub.wal(g).coins])));
  check('rewards added coins', Object.keys(after).some((g) => after[g] > before[g]));
  check('badges: first throw, streak 20, solo 100', await B.evaluate(() => ['ok1', 'st5', 'st10', 'st20', 'solo100'].every((k) => window.__hub.PG.ach[k])));
  await B.click('#p-ms'); await B.waitForSelector('#panel:not([hidden]) .mission');
  await B.screenshot({ path: path.join(shots, 'p-missions.png') }); await B.click('#pn-body .acts .btn');
  await B.click('#p-ach'); await B.waitForSelector('#panel:not([hidden]) .achs');
  await B.screenshot({ path: path.join(shots, 'p-ach.png') }); await B.click('#pn-body .acts .btn');
  await sleep(3500);
  await B.screenshot({ path: path.join(shots, 'p-hub.png') });

  // ---- online list + invite + decline
  console.log('online list / invites');
  await A.click('#badge'); await A.waitForSelector('#people:not([hidden]) .person');
  check('A sees نوف in the list', (await A.textContent('#people .person')).includes('نوف'));
  await A.screenshot({ path: path.join(shots, 'p-people.png') });
  await A.click('#people .person .btn:first-of-type');
  await A.click('#people .gpick button:nth-child(2)');   // basket
  await A.click('#people .btn.primary.wide');
  await B.waitForSelector('#ask:not([hidden])', { timeout: 10000 });
  check('B gets the invite', (await B.textContent('#ask')).includes('سلطان'));
  await B.screenshot({ path: path.join(shots, 'p-ask.png') });
  await B.click('#ask .btn:nth-of-type(2)');   // رفض
  await A.waitForFunction(() => !window.__hub.D.on, null, { timeout: 10000 }).catch(() => {});
  check('decline: A leaves the waiting room', await A.evaluate(() => !window.__hub.D.on));

  // invite again, accept
  await A.click('#b-duel'); await A.waitForSelector('#panel:not([hidden])');
  await A.click('text=تحدّى أحد من المتصلين الآن');
  await A.waitForSelector('#people:not([hidden]) .person');
  await A.click('#people .person .btn:first-of-type');
  await A.click('#people .btn.primary.wide');   // same game (basket, A is in it)
  await B.waitForSelector('#ask:not([hidden])', { timeout: 10000 });
  await B.click('#ask .btn.primary');
  await A.waitForFunction(() => window.__hub.D.opp && window.__hub.D.phase === 'ready', null, { timeout: 15000 }).catch(() => {});
  await B.waitForFunction(() => window.__hub.D.opp && window.__hub.D.phase === 'ready', null, { timeout: 15000 }).catch(() => {});
  check('A in duel with نوف', await A.evaluate(() => window.__hub.D.opp && window.__hub.D.opp.n === 'نوف' && window.__hub.game().id === 'basket'));
  check('B in duel with سلطان', await B.evaluate(() => window.__hub.D.opp && window.__hub.D.opp.n === 'سلطان' && window.__hub.game().id === 'basket'));
  await B.screenshot({ path: path.join(shots, 'p-duel.png') });
  await A.waitForTimeout(500);
  await A.evaluate(() => { const D = window.__hub.D; });
  // A sees B as «في تحدي» in the list from the hub of a third player? (status) — check presence flag
  check('A shows busy in lobby presence', await B.evaluate(() => window.__hub.People.list().some((p) => p.n === 'سلطان' && p.b === 2)));

  if (CLOUD) {
    console.log('gifts (cloud)');
    // leave the duel, go to hub
    for (const P of [A, B]) { await P.click('#pn-body .acts .btn:last-child'); await P.click('#b-back'); }
    await A.waitForFunction(() => window.__hub.S.view === 'hub');
    // the 900 coins A brought are already in the cloud wallet (created with them)
    const a0 = await coins(A, 'bottle');
    await A.click('#badge'); await A.waitForSelector('#people:not([hidden]) .person');
    await A.click('#people .person .btn:last-of-type');
    await A.click('#people .gpick button:nth-child(1)');   // bottle
    await A.waitForSelector('#people .shop-item');
    await A.screenshot({ path: path.join(shots, 'p-gift.png') });
    await A.click('#people .shop-item .btn >> nth=0'); await A.click('#people .shop-item .btn >> nth=0');
    await A.waitForFunction(() => { const e = document.querySelector('#people .note[role=status]'); return e && e.textContent !== '…'; }, null, { timeout: 15000 });
    const msgA = await A.textContent('#people .note[role=status]');
    check('gift sent: ' + msgA, msgA.includes('وصلت'));
    const a1 = await coins(A, 'bottle');
    check('A paid 100, got 50 for the «كريم» badge: ' + a0 + ' → ' + a1, a1 === a0 - 100 + 50);
    await B.waitForFunction(() => window.__hub.wal('bottle').own.length > 1, null, { timeout: 15000 }).catch(() => {});
    check('B received the skin', await B.evaluate(() => window.__hub.wal('bottle').own.length > 1));
    await B.screenshot({ path: path.join(shots, 'p-gift-got.png') });
    check('badge «كريم» for A', await A.evaluate(() => !!window.__hub.PG.ach.gift));
  }
  check('no page errors A ' + A.errs.join(' | '), !A.errs.length);
  check('no page errors B ' + B.errs.join(' | '), !B.errs.length);
  await b.close(); srv.close();
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
