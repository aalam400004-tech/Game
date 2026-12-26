// node tools/test.cjs <build dir>: the real SurpriseEyes.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const R = require(S + "Rules.js"), L = require(S + "Layout.js"), F = require(S + "Face.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m} ${a} ${b}`);
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const mesh of [true, false]) for (const deg of [0, 18]) {
  const W = boot(build, { aspect, mesh, numbers: aspect > 0.7 }), step = (s) => { for (let i = 0; i < s * 30; i++) W.step(); }, on = (n) => W.visible().some((v) => v.name === n), raise = (b, s) => { const from = W.brow; for (let i = 1; i <= 5; i++) { W.brow = from + ((b - from) * i) / 5; W.step(); } step(s); };
  const get = (n) => W.bends().find((b) => b.name === n), f = { x: 500, y: 700, gap: 200, deg };
  step(0.5); assert.strictEqual(W.prints.length, mesh ? 0 : 1); W.prints.length = 0; assert(!on("Hint") && !W.bends().length, "nobody: nothing");
  W.meet(f); step(1); assert(on("Hint") && !W.bends().length, "the resting face is not changed"); assert(!W.sounds.length);
  const h = W.visible().find((v) => v.name === "Hint"), chin = W.lens.face.chin[1]; assert(((h.t + h.b) / 2) > 0.5);
  raise(1, 0.4); assert.deepStrictEqual(W.sounds, ["rise_1"]); assert.strictEqual(W.bends().length, 4); const a = (deg * Math.PI) / 180;
  near(get("BendLeft").x, 500 - 100 * Math.cos(a) + R.REACH.eyeUp * 200 * Math.sin(a), 2, "eye x"); near(get("BendLeft").y, 700 - 100 * Math.sin(a) - R.REACH.eyeUp * 200 * Math.cos(a), 2, "eye y"); near(get("BendLeft").r, R.REACH.eye * 200, 2, "eye r"); near(get("BendTop").r, R.REACH.top * 200, 2, "top r"); near(get("BendMouth").y, W.lens.face.mouth[1], 2, "mouth");
  near(get("BendLeft").power, R.LOOK.eye, 0.35, "eyes grow"); assert(get("BendMouth").power < 0.65, "the mouth shrinks"); assert(!on("Ray0")); step(0.4); assert(!on("Hint"), "learned");
  step(0.5); assert(on("Ray0") && on("Ray8")); assert(Math.abs(get("BendLeft").power - get("BendRight").power) > 0.001, "the eyes shake"); assert.deepStrictEqual(W.sounds, ["rise_1", "wobble"]);
  raise(0, 1.5); assert.deepStrictEqual(W.sounds, ["rise_1", "wobble", "back"]); assert(W.stops.includes("wobble")); assert(!W.bends().length && !on("Ray0") && !on("Hint"));
  raise(0.55, 0.5); { const p = (get("BendLeft").power - 1) / (R.LOOK.eye - 1); assert(p > 0.15 && p < 0.95, "half brows, half eyes " + p); }
  raise(1, 0.3); W.lose(); step(0.1); assert(!W.bends().length && !W.visible().length); W.brow = 0; W.junk = Array(93).fill({ x: NaN, y: NaN }); step(0.3); W.junk = [];
  W.meet({ x: 600, y: 800, gap: 260, deg: 0 }); step(1); assert(!W.bends().length && !on("Hint")); raise(1, 0.5); near(get("BendRight").x, 730, 3, "the new face"); assert.deepStrictEqual(W.prints, []);
}
for (const p of require("./real_faces.json")) { const b = F.browHeight(p); assert(b > 0.25 && b < 0.4, "brows at rest " + b); }
console.log("all good");
