// End-to-end: player page + admin page in Chromium against the local Firebase emulator.
// Run (in tools/fb): FB_TEST=1 python3 ../../src/build.py ../../build/t && npx firebase emulators:exec --only firestore,auth --project demo-hub "node e2e.test.cjs"
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '../../build/t'), shots = process.env.SHOTS || dir;
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].split('#')[0].replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(b); } }); }).listen(5077);
let fails = 0; const check = (n, c) => { console.log((c ? '  ok    ' : '  FAIL  ') + n); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let A;
(async () => {
  const b = await chromium.launch();
  const ctxP = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctxP.addInitScript(() => { window.__FB_EMU = true; localStorage.setItem('bf-nick', 'سلطان'); });
  const P = await ctxP.newPage(); const errs = []; P.on('pageerror', (e) => errs.push(e.message));
  await P.route(/peerjs\.com/, (r) => r.abort());
  await P.goto('http://localhost:5077/index.html#test');
  await P.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  check('player signed in, name = سلطان', (await P.textContent('#c-name')) === 'سلطان');
  // simulate 5 throws with 100 coins earned
  await P.evaluate(async () => { const C = window.__hub.Cloud; for (let i = 0; i < 5; i++) { C.earn('bottle', 20); window.__hub.wal('bottle').coins += 20; window.__hub.wal('bottle').best = 77; C.played('bottle'); } await C.q; });
  check('flush waits for rate limit after wallet creation', await P.evaluate(() => window.__hub.Cloud.pend.bottle.dp === 5));
  await sleep(6000); await P.evaluate(async () => { window.__hub.Cloud.flushAll(); await window.__hub.Cloud.q; });
  check('throws flushed', await P.evaluate(() => window.__hub.Cloud.pend.bottle.dp === 0));

  // second player with the same name gets «سلطان2»
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx2.addInitScript(() => { window.__FB_EMU = true; localStorage.setItem('bf-nick', 'سلطان'); });
  const P2 = await ctx2.newPage(); await P2.route(/peerjs\.com/, (r) => r.abort());
  await P2.goto('http://localhost:5077/index.html#test');
  await P2.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  check('duplicate name becomes سلطان2', (await P2.textContent('#c-name')) === 'سلطان2');

  // admin
  const ctxA = await b.newContext({ viewport: { width: 820, height: 1180 } });
  await ctxA.addInitScript(() => { window.__FB_EMU = true; window.__FB_EMU_ADMIN = { sub: 'admin1', email: 'admin@example.com', email_verified: true }; });
  A = await ctxA.newPage(); A.on('pageerror', (e) => errs.push('admin: ' + e.message));
  await A.goto('http://localhost:5077/admin.html');
  await A.click('text=الدخول بحساب Google');
  await A.waitForSelector('.tabs');
  await A.waitForSelector('.stat b');
  await sleep(800);
  await A.screenshot({ path: shots + '/admin-stats.png' });
  check('stats: 2 players', (await A.textContent('.stat b')) === '2');
  // create a code for 1000 coins, any game
  await A.click('text=🎟️ الأكواد');
  await A.fill('.card input[dir=ltr]', 'HELLO1000');
  await A.click('text=إنشاء الكود');
  await A.waitForSelector('text=HELLO1000 >> nth=0');
  await sleep(300);
  // send a gift with 250 coins for basket
  await A.click('text=👥 اللاعبين'); await A.waitForSelector('.prow'); await sleep(300);
  const rows = await A.$$('.prow');
  for (const r of rows) { const t = await r.textContent(); if (t.includes('سلطان') && !t.includes('سلطان2')) { await (await r.$('.phead')).click(); break; } }
  await A.waitForSelector('.det textarea');
  await A.fill('.det textarea', 'مبروك! هدية من الإدارة');
  await A.fill('.det .grid2 input[type=number]', '250');
  await A.selectOption('.det .grid2 select', 'basket');
  await A.click('text=إرسال الرسالة');
  await A.waitForSelector('#toast.show');
  await A.screenshot({ path: shots + '/admin-player.png' });
  // announcement + event
  await A.click('text=📢 الإعلان والفعاليات');
  await A.waitForSelector('textarea');
  await A.fill('textarea', 'بطولة الجمعة الساعة 9!');
  await A.check('.chk input');
  await A.click('text=حفظ الإعلان'); await sleep(500);
  await A.click('text=تشغيل الفعالية'); await sleep(800);

  // same device: admin login must not take over the player's account; new messages arrive by polling
  const uid1 = await P.evaluate(() => window.__hub.Cloud.uid);
  await ctxP.addInitScript(() => { window.__FB_EMU_ADMIN = { sub: 'admin1', email: 'admin@example.com', email_verified: true }; });
  const A2 = await ctxP.newPage(); await A2.goto('http://localhost:5077/admin.html'); await A2.click('text=الدخول بحساب Google'); await A2.waitForSelector('.tabs'); await A2.close();
  await P.evaluate(async () => { await window.__hub.Cloud.poll(); });
  check('poll picks up the new message', await P.evaluate(() => window.__hub.Cloud.inbox.length === 1));
  // player: reload, sees announcement + event, inbox badge
  await P.reload(); await P.waitForFunction(() => window.__hub.Cloud.ready && window.__hub.Cloud.inbox.length, null, { timeout: 20000 });
  check('player keeps its account after admin login on the same device', await P.evaluate(() => window.__hub.Cloud.uid) === uid1);
  check('announcement shown', (await P.textContent('#ann')).includes('بطولة الجمعة'));
  check('event x2 shown', (await P.textContent('#ann')).includes('×2'));
  check('coins after reload = 100', await P.evaluate(() => window.__hub.wal('bottle').coins) === 100);
  await P.screenshot({ path: shots + '/player-hub.png' });
  await P.click('#c-inbox');
  await P.click('text=استلم 250');
  await sleep(1000);
  check('gift claimed -> basket 250', await P.evaluate(() => window.__hub.wal('basket').coins) === 250);
  await P.fill('#rcode', 'hello1000'); await P.click('text=استخدم'); await sleep(800);
  check('code asks for game', (await P.textContent('#pn-body')).includes('اختر اللعبة'));
  await P.click('#pn-body .gpick >> text=دفع القرص'); await P.click('text=استخدم'); await sleep(1200);
  check('code redeemed -> puck 1000', await P.evaluate(() => window.__hub.wal('puck').coins) === 1000);
  await P.screenshot({ path: shots + '/player-inbox.png' });
  await P.fill('#rcode', 'HELLO1000'); await P.click('text=استخدم'); await sleep(800);
  check('code twice refused', (await P.textContent('#pn-body')).includes('من قبل'));
  await P.click('#pn-body >> text=إغلاق');
  await P.click('#c-lb'); await sleep(1200);
  check('leaderboard lists سلطان', (await P.textContent('#pn-body')).includes('سلطان'));
  await P.click('#pn-body >> text=إغلاق');
  // buy a skin in puck shop
  await P.evaluate(() => { document.querySelector('.tile[data-game=puck]').click(); });
  await P.click('#pn-body >> text=المتجر'); await sleep(300);
  const buy = await P.$$('#shop .shop-item .btn:not([disabled])'); await buy[0].click(); await P.evaluate(() => window.__hub.Cloud.q); await sleep(500);
  const after = await P.evaluate(() => window.__hub.wal('puck').coins);
  await P.reload(); await P.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  check('purchase persisted in cloud (' + after + ')', after < 1000 && await P.evaluate(() => window.__hub.wal('puck').coins) === after);

  // admin bans player 1
  await A.click('text=👥 اللاعبين'); await sleep(800);
  for (const r of await A.$$('.prow')) { const t = await r.textContent(); if (t.includes('سلطان') && !t.includes('سلطان2')) { await (await r.$('.phead')).click(); break; } }
  A.on('dialog', (d) => d.accept());
  await A.fill('.det input[placeholder="السبب (اختياري)"]', 'تجربة');
  await A.click('.det button:text-is("حظر")'); await sleep(800);
  await P.reload(); await sleep(3000);
  check('banned screen shown', await P.isVisible('#banned'));
  await P.screenshot({ path: shots + '/player-banned.png' });
  check('no page errors', errs.length === 0); if (errs.length) console.log(errs);
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'E2E PASSED'); process.exit(fails ? 1 : 0);
})().catch(async (e) => { console.error(e); if (A) await A.screenshot({ path: shots + '/fail.png' }); process.exit(1); });
