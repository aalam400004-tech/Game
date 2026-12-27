// Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/mallow Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/mallow/Rules.js
const Q = require(require("path").resolve(process.argv[2])), A = require("assert"); let seed = 9; const rnd = (a, b) => (seed = (seed * 16807) % 2147483647, a + (b - a) * seed / 2147483647);
const face = (o = {}) => ({ x: rnd(150, 930), y: rnd(350, 900), em: rnd(45, 260), turn: rnd(-35, 35), open: true, ...o }), n = { hit: 0, stick: 0, miss: 0 };
for (let i = 0; i < 40000; i++) { const f = face({ open: rnd(0, 1) > .4 }), p = { x: rnd(0, 1080), y: rnd(100, 1250) }, r = Q.land(p, [f]); n[r.kind]++;
  const [u, v] = Q.toFace(f, p), b = Q.toScreen(f, u, v); A(Math.hypot(b.x - p.x, b.y - p.y) < 1e-6);
  if (r.kind === "stick") A(Q.clear(...r.to), "covers eyes or mouth " + r.to); if (r.kind === "hit") A(f.open); }
for (let i = 0; i < 5000; i++) { const f = face(), m = Q.toScreen(f, 0, 1); A.strictEqual(Q.land(m, [f]).kind, "hit"); A.strictEqual(Q.land(m, [{ ...f, open: false }]).kind, "stick"); A.strictEqual(Q.land({ x: 0, y: 0 }, [{ ...f, x: 800, y: 900, em: 100 }]).kind, "miss");
  const g = [{ x: 300, y: 650, em: 110, turn: 0, open: true }, { x: 780, y: 600, em: 110, turn: 0, open: true }], k = i % 2, h = Q.land(Q.toScreen(g[k], 0, 1), g); A(h.kind === "hit" && h.face === k); }
// five misses on one face stay apart and never cover the eyes or mouth
for (let i = 0; i < 3000; i++) { const f = face({ open: false }), t = [[]]; for (let j = 0; j < 5; j++) { const r = Q.land(Q.toScreen(f, rnd(-.9, .9), rnd(-1.2, 1.3)), [f], t); A(r.kind === "stick" && Q.clear(...r.to)); A(t[0].every((q) => Math.hypot(q[0] - r.to[0], q[1] - r.to[1]) > .35), "on top of each other"); t[0].push(r.to); } }
// every mouth on the screen can be reached with a thumb, and the path ends on the target
for (let x = 120; x <= 960; x += 60) for (let y = 380; y <= 1150; y += 40) { const now = { x: 540 + (x - 540) / Q.DRAG.gain, y: 1300 + (y - 1300) / Q.DRAG.gain }, t = Q.aim(Q.HAND, now); A(t && Math.abs(t.x - x) < 1e-6 && Math.abs(t.y - y) < 1e-6 && now.x > 60 && now.x < 1020 && now.y > 700); const e = Q.flight(t, 1, .6); A(Math.hypot(e.x - x, e.y - y) < 1e-6); }
A.strictEqual(Q.aim(Q.HAND, { x: 700, y: 1290 }), null); A.deepStrictEqual([0, 1, 2, 3, 4, 5].map(Q.stars), [0, 0, 1, 2, 2, 3]); A.deepStrictEqual([0, 1, 2, 4].map((k) => Q.dots(k).length), [9, 9, 3, 3]);
{ const s = new Q.Score(); [1, 1, 0, 1, 1].forEach((h) => s.add(!!h)); A(s.hits === 4 && s.done && s.badge === 2); } console.log("ok", n);
