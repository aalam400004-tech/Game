// Checks Rules.ts. Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/rules Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/rules/Rules.js
const R = require(require("path").resolve(process.argv[2])), assert = require("assert");
let last = 0; for (let n = 0; n < 60; n++) { const s = R.speed(n); assert(s >= last && s <= R.SPEED.max); last = s; }
for (let w = 0; w < 5000; w += 1) { assert(Math.abs(R.sweep(w)) <= R.SWEEP); assert(Math.abs(R.sweep(w + 1) - R.sweep(w)) <= 1.001); }
assert(R.isHit(R.HIT) && R.isHit(-R.HIT) && !R.isHit(R.HIT + 1));
let tested = 0, tight = 0;
for (let chin = 300; chin <= 1700; chin += 5) { const p = R.playPlace(chin); assert(p.y + R.BOX_DOWN * p.scale <= 1430.01); assert(p.scale >= R.SMALLEST); assert(p.y - R.BOX_UP * p.scale >= Math.min(chin, 1100), "play " + chin); }
const free = R.playPlace(null); assert(free.scale > .99 && Math.abs(free.y - R.HOLE.y) < 4, JSON.stringify(free));
for (let face = 120; face <= 1000; face += 20) for (let chin = 300; chin <= 1240; chin += 10) for (let x = 100; x <= 980; x += 110) {
  const mouth = chin - face * .22, d = R.drinkPlace(x, mouth, chin); tested++;
  assert(Object.values(d).every(Number.isFinite)); assert(d.y - R.BOX_UP * d.scale >= Math.min(chin, 1100), "box over chin " + [face, chin, JSON.stringify(d)]); assert(d.scale >= R.SMALLEST || mouth > 1090, "small " + [mouth, d.scale]); assert(d.y + R.BOX_DOWN * d.scale <= 1430.01);
  const end = d.y - (R.STRAW.body * d.stretch + R.STRAW.top) * d.scale; assert(Math.abs(end - mouth) < 1, "straw misses mouth " + end + " " + mouth); assert(Math.abs(d.x + R.STRAW.side * d.scale - x) < 1e-6);
  if (d.stretch > 2.5) tight++; }
for (let t = 0; t <= R.TIME.drink; t += .01) { const q = R.squeeze(t); assert(q.frame >= 0 && q.frame <= 4 && q.wide > .9 && q.wide <= 1.001); }
for (let t = -1; t < 1; t += .01) { const s = R.splatSize(t); assert(s >= 0 && s < 1.2, t + " " + s); }
assert.strictEqual(R.splatSize(1), 1);
const win = (n) => Math.round(2 * R.HIT / R.speed(n) * 1000);
console.log("ok,", tested, "faces;", tight, "with a very long straw; time over the hole:", [0, 1, 2, 3, 4, 5, 9].map((n) => win(n) + "ms").join(" "));
