// Checks Tower.ts. Run: npx tsc --target es2019 --module commonjs --outDir /tmp/rules Assets/Scripts/Tower.ts && node tools/test_tower.cjs /tmp/rules/Tower.js
const T = require(require("path").resolve(process.argv[2])), A = require("assert"), WIDE = 1.6, TALL = .5;
A.deepStrictEqual([0, 1, 2, 3, 4, 5, 9].map(T.flavour), ["orange", "berry", "grape", "orange", "gold", "berry", "gold"]);
A.deepStrictEqual([0, 1, 4, 5, 6, 10].map(T.points), [0, 1, 4, 7, 8, 14]);
for (let n = 0; n < 60; n++) A(T.points(n + 1) - T.points(n) === (T.isGold(n) ? 3 : 1));
for (let n = 0; n <= 60; n++) for (let room = 1; room < 9; room += .25) for (let now = 0; now < 3; now += .2) for (const lean of [-30, 0, 30]) {
  const p = T.pile(n, room, now, lean); A(p.length === (n ? Math.max(1, p.length) : 0) && p.length <= T.PILE.most);
  p.forEach((q, i) => { A(q.y <= T.PILE.seat && q.scale >= T.PILE.least && q.scale <= 1); A(Math.abs(q.x) < 1.2, "leans too far " + q.x); if (i) A(q.box === p[i - 1].box + 1); });
  if (n) A(p[p.length - 1].box === n - 1); // the newest is always seen
}
A.deepStrictEqual(T.landing(9), [0, 1, 1]); for (let t = 0; t < 1; t += .01) { const [up, w, h] = T.landing(t); A(up >= 0 && w > .9 && w < 1.2 && h > .65 && h < 1.1); }
// falling boxes never pass over the eyes or the mouth
for (let i = 0; i < 12; i++) for (let t = 0; t < 2; t += .01) { const [x, y] = T.tumble(i, t), at = T.PILE.seat - i * T.PILE.step + y; if (at > -.5 && at < 1.5) A(Math.abs(x) - .85 > .6, `box ${i} over the face at ${t}`); }
console.log("ok");
