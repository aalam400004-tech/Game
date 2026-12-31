const assert = require("assert"), Q = require((process.argv[2] || "/tmp/fa") + "/Rules.js"), F = { x: 540, y: 760, em: 145, roll: 0 };
const e = new Q.NameEntry(); assert.strictEqual(e.lang, "en"); assert(!e.ready); e.type("A"); assert(e.ready);
for (let i = 0; i < 8; i++) { const [x, y, r] = Q.award(i); assert(x - r >= 40 && x + r <= 1040 && y - r >= 230 && y + r <= 1435); for (let j = 0; j < i; j++) { const o = Q.award(j); assert(Math.hypot(o[0] - x, o[1] - y) > 2 * r); } }
// from the choice to the cup on the head
const run = (open, face, tap) => { const s = new Q.Show(), out = []; s.named(); s.step(.2, 0, face, out); s.choose(3, out); let t = 0; while (!out.includes("land")) { t += 1 / 30; s.step(1 / 30, open, face, out); if (tap) s.touch(1, 1, out); assert(t < 5); } return [t, out, s]; };
for (const a of [[0, F], [.5, F], [0, null], [0, F, true]]) { const [t, out, s] = run(...a); console.log("cup after", t.toFixed(2)); assert(t < 3.1); assert.deepStrictEqual(out, ["pick", "open", "drop", "land"]); assert(s.cup(a[1])); }
{ const [, , s] = run(0, F), out = []; for (let i = 0; i < 90; i++) s.step(1 / 30, 0, F, out); let c = s.cup(F); assert(Math.abs(c.turn) < 1 && Math.abs(c.squash - 1) < .01); const T = { ...F, roll: 20 }; for (let i = 0; i < 90; i++) s.step(1 / 30, 0, T, out); assert(Math.abs(s.cup(T).turn - 20) < 1);
  for (let i = 0; i < 60; i++) s.step(1 / 30, .5, F, out); assert.strictEqual(out.filter((v) => v === "cheer").length, 1); s.again(); assert.strictEqual(s.state, "type"); assert.strictEqual(s.cup(F), null); }
// the cup never covers the eyes and the plate never the face or the button
for (let em = 100; em <= 200; em += 20) for (let y = 560; y <= 900; y += 40) { const f = { x: 540, y, em, roll: 0 }, [, , s] = run(0, f), c = s.cup(f), p = Q.plateY(f); assert(c.y < y - em && c.tall >= em); assert(p + 80 <= 1330 && (p - 80 > y + em + 20), [em, y, p] + ""); }
console.log("ok");
