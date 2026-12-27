// Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/cups Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/cups/Rules.js
const Q = require(require("path").resolve(process.argv[2])), A = require("assert"); let seed = 5; const rnd = (a, b) => (seed = (seed * 16807) % 2147483647, a + (b - a) * seed / 2147483647);
const near = (sd) => { const g = () => (rnd(0, 1) + rnd(0, 1) + rnd(0, 1) - 1.5) * 2 * sd; return [g(), g()]; };
// every pot can be hit in the middle, by a drag that stays on the table and starts at the ball
for (let i = 0; i < 6; i++) for (const dx of [-140, 0, 140]) { const o = Q.opening(i, dx), now = { x: 540 + (o.x - 540) / Q.DRAG.gain, y: Q.HAND.y + (o.y - Q.HAND.y) / Q.DRAG.gain }, t = Q.aim(Q.HAND, now); A(t && Math.hypot(t.x - o.x, t.y - o.y) < 1e-6); const r = Q.land(t, Q.ALL, dx); A(r.kind === "hit" && r.pot === i); A(Q.land(t, Q.ALL & ~(1 << i), dx).pot !== i); const e = Q.flight(t, 1); A(Math.hypot(e.x - o.x, e.y - o.y) < 1e-6); }
// a landing spot belongs to one pot only
for (let x = 300; x < 800; x += 4) for (let y = 860; y < 1100; y += 4) { let n = 0; for (let i = 0; i < 6; i++) if (Q.land({ x, y }, 1 << i).kind === "hit") n++; A(n <= 1, "two pots at " + x + "," + y); }
A.strictEqual(Q.aim(Q.HAND, { x: 540, y: 1300 }), null); A.deepStrictEqual([0, 1, 2, 5].map((k) => Q.dots(k).length), [9, 9, 3, 3]);
const pots = (m, p) => [0, 1, 2, 3, 4, 5].filter((i) => m.left[p] >> i & 1), hitAll = (m, n) => { m.begin(); for (let k = 0; k < 3 && !m.turnDone; k++) k < n ? A(m.toss(Q.opening(pots(m, m.turn)[0])).kind === "hit") : A(m.toss({ x: 100, y: 900 }).kind === "miss"); m.end(); };
const play = (...h) => { const m = new Q.Match(); h.forEach((n) => { A(m.result === Q.PLAYING); hitAll(m, n); }); return m; };
A.strictEqual(play(3, 3, 3).result, Q.PLAYING); A(play(3, 3, 3).last); A.strictEqual(play(3, 3, 3, 3).result, Q.DRAW); A.strictEqual(play(3, 3, 3, 2).result, 0); A.strictEqual(play(3, 2, 3).result, 0); A.strictEqual(play(3, 3, 2, 3).result, 1);
// whole matches through plain JSON, as between two phones; the replay shows the same thing that happened
const sum = {}; for (const [name, sd] of [["good", 14], ["middle", 24], ["beginner", 42]]) { const w = [0, 0, 0]; let turns = 0, hits = 0, all = 0; for (let g = 0; g < 4000; g++) { let m = new Q.Match(), n = 0;
  while (m.result === Q.PLAYING) { m = Q.Match.from(JSON.parse(JSON.stringify(m.data))); m.begin(); const log = []; while (!m.turnDone) { const left = pots(m, m.turn), o = Q.opening(left[Math.floor(rnd(0, left.length))]), e = near(sd), r = m.toss({ x: o.x + e[0], y: o.y + e[1] }); log.push(r); all++; if (r.kind === "hit") hits++; } m.end(); n++;
    A.deepStrictEqual(Q.Match.from(JSON.parse(JSON.stringify(m.data))).replay().map((x) => x.landing), log); A(n < 400); }
  w[m.result]++; turns += n; } sum[name] = { in: Math.round(100 * hits / all) + "%", turns: +(turns / 4000).toFixed(1), first: w[0], second: w[1], draw: w[2] }; }
// alone
for (const sd of [14, 24, 42]) { let tot = 0; for (let g = 0; g < 2000; g++) { const s = new Q.Solo(); while (!s.done && s.score < 500) { s.step(rnd(1, 2)); A(Math.abs(s.dx) <= 140); const left = [0, 1, 2, 3, 4, 5].filter((i) => s.left >> i & 1), o = Q.opening(left[0], s.dx), e = near(sd * (1 + s.speed / 3)); s.toss({ x: o.x + e[0], y: o.y + e[1] }); s.refill(); A(s.left); } tot += s.score; } sum["alone " + sd] = tot / 2000; }
console.log("ok", sum);
