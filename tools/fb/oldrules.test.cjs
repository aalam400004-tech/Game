// The new page against the rules that are live now (before the user pastes the new ones): the 5 old games keep
// their cloud wallets and the penalty game stays local-only instead of breaking the cloud for everybody.
// Run (in tools/fb): FB_TEST=1 python3 ../../src/build.py ../../build/t && git show <old commit>:src/firestore.rules | sed ... > firestore.test.rules
//   && npx firebase emulators:exec --only firestore,auth --project demo-hub "node oldrules.test.cjs"   (EXPECT=new for the new rules)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '../../build/t'), NEW = process.env.EXPECT === 'new';
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url.split('?')[0].split('#')[0].replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(b); } }); }).listen(5076);
let fails = 0; const check = (n, c) => { console.log((c ? '  ok    ' : '  FAIL  ') + n); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.__FB_EMU = true; localStorage.setItem('bf-nick', 'ريم'); });
  const P = await ctx.newPage(); const errs = []; P.on('pageerror', (e) => errs.push(e.message));
  await P.route(/peerjs\.com/, (r) => r.abort());
  await P.goto('http://localhost:5076/index.html#test');
  await P.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  check('cloud ready, name = ريم', (await P.textContent('#c-name')) === 'ريم');
  check(NEW ? 'penalty has a cloud wallet' : 'penalty is local-only (old rules)', await P.evaluate((n) => !!window.__hub.Cloud.skip.penalty === !n, NEW));
  await P.evaluate(async () => { const C = window.__hub.Cloud, w = window.__hub.wal; for (const g of ['bottle', 'penalty']) for (let i = 0; i < 5; i++) { C.earn(g, 10); w(g).coins += 10; w(g).best = 33; C.played(g); } await C.q; });
  await sleep(6500); await P.evaluate(async () => { window.__hub.Cloud.flushAll(); await window.__hub.Cloud.q; }); await sleep(6500);   // rules: one write per second per throw
  await P.evaluate(async () => { window.__hub.Cloud.flushAll(); await window.__hub.Cloud.q; });
  check('bottle throws reached the cloud', await P.evaluate(() => window.__hub.Cloud.pend.bottle.dp === 0));
  check(NEW ? 'penalty throws reached the cloud' : 'penalty coins kept locally', await P.evaluate((n) => n ? window.__hub.Cloud.pend.penalty.dp === 0 : window.__hub.wal('penalty').coins === 50, NEW));
  // a reload keeps the coins
  await P.reload(); await P.waitForFunction(() => window.__hub.Cloud.ready, null, { timeout: 20000 });
  check('after reload: bottle 50 coins', await P.evaluate(() => window.__hub.wal('bottle').coins === 50));
  check('after reload: penalty 50 coins', await P.evaluate(() => window.__hub.wal('penalty').coins === 50));
  check('no page errors ' + errs.join(' | '), errs.length === 0);
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
