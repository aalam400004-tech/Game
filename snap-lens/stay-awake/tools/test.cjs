// node tools/test.cjs <build dir>: the real StayAwake.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), fs = require("fs"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const L = require(S + "Layout.js"), F = require(S + "Face.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const camera of [[720, 1280], [1080, 1440], [720, 1560]]) for (const deg of [0, 14]) {
  const W = boot(build, { aspect, camera, numbers: deg > 0 }), step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }, find = (n) => W.visible().find((v) => v.name === n), on = (n) => !!find(n), count = (n) => W.sounds.filter((s) => s === n).length;
  const move = (k, to, s) => { const from = W[k]; for (let i = 1; i <= 3; i++) { W[k] = from + ((to - from) * i) / 3; W.step(); } step(s); }, raise = () => { move("brow", 1, 0.2); move("brow", 0, 0.2); };
  const band = aspect < 9 / 16 ? (1080 / aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * aspect), X = (v) => (v.l + v.r) / 2 * wide - (wide - 1080) / 2, Y = (v) => (v.t + v.b) / 2 * (1920 + 2 * band) - band;
  const f = { x: 500, y: 700, gap: 180, deg };
  step(0.5); assert(on("Hint") && on("Moon") && !on("Meter")); W.meet(f); step(1.2); assert(on("Hint") && !W.sounds.length);
  // blinks before the start do nothing
  move("shut", 1, 0.8); move("shut", 0, 0.3); assert(on("Hint") && !on("Shot"));
  raise(); assert(!on("Hint") && on("Meter") && on("NightTop")); assert.deepStrictEqual(W.sounds, ["wake", "lullaby"]);
  { const a = find("NightTop"), b = find("NightBottom"); assert(a.t <= 0 && b.b >= 1 && a.l < 0.001 && a.r > 0.999, "the night fills the edges"); }
  // a blink, a wink and a lost face do not lose
  move("shut", 1, 0.1); move("shut", 0, 0.3); assert.strictEqual(W.copies, 1); raise(); assert.strictEqual(count("wake"), 2);
  { const t = W.lens.round.time; W.lose(); step(3); near(W.lens.round.time, t, 0.31, "waits without a face"); assert(on("Meter") && W.stops.includes("lullaby")); W.junk = Array(93).fill({ x: NaN, y: NaN }); step(0.3); W.meet(f); step(0.9); assert.strictEqual(count("lullaby"), 2); }
  raise(); W.touch(540, 1366); assert.strictEqual(W.lens.round.state, "play", "no button yet");
  // asleep: the photo, the drawings, the frame
  move("shut", 1, 0.55); assert(on("Shot") && on("Flash") && on("EdgeLeft") && !on("Meter"), "photo"); assert(W.stops.filter((s) => s === "lullaby").length === 2);
  { const s = find("Shot"), pw = (s.r - s.l) * wide, ph = (s.b - s.t) * (1920 + 2 * band); near(pw / ph, camera[0] / camera[1], 0.002, "the photo is not stretched"); assert(s.l < 0.001 && s.r > 0.999 && s.t < 0.001 && s.b > 0.999); assert.strictEqual(W.cuts.length, 1); }
  step(0.8); assert(on("Glasses") && on("Pen") && !on("Frame")); near(X(find("Glasses")), 500 - 2 * Math.sin(deg * Math.PI / 180) * 180 / 140, 2, "glasses");
  step(0.8); { const m = find("Moustache"), lip = W.lens.lost.face.lip, a = deg * Math.PI / 180, u = 27 * 180 / 140; near(X(m), lip[0] + u * Math.sin(a), 2, "moustache x"); near(Y(m), lip[1] - u * Math.cos(a), 2, "the moustache is above the lips"); }
  W.lose(); step(2); assert(on("Frame") && on("Part") && on("Dim") && on("Star") && on("Heart") && on("Again") && !on("Shot") && !on("Pen"));
  { const p = find("Part"), w = (p.r - p.l) * wide, h = (p.b - p.t) * (1920 + 2 * band), c = W.cuts[0]; near(w, 680, 1, "window"); near(h, 740, 1, "window"); near(c.w * camera[0] / (c.h * camera[1]), 680 / 740, 0.01, "the part is not stretched"); }
  assert.strictEqual(count("shutter"), 1); assert.strictEqual(count("snore"), 1); assert.strictEqual(count("scribble"), 2); assert.strictEqual(count("pop"), 2);
  for (const n of ["Again", "Meter"]) if (find(n)) { const v = find(n), y = (q) => q * (1920 + 2 * band) - band; assert(y(v.t) >= 230 && y(v.b) <= 1470, n + " outside the safe zone"); }
  W.shut = 0; W.meet(f); step(1); W.touch(200, 600); assert.strictEqual(W.lens.round.state, "lost"); W.touch(540, 1366); step(0.1); assert(on("Meter") && !on("Frame") && !on("Hint"));
  // nobody raises: full, with the photo of the last blink
  step(1); move("shut", 1, 0.1); move("shut", 0, 0.2); const copies = W.copies; step(5); assert.strictEqual(W.lens.round.state, "lost"); assert.strictEqual(W.copies, copies, "the blink is the photo"); assert(W.lens.lost.tex.still.shut > 0.4);
  // a good player wins
  step(4); W.touch(540, 1366); while (W.lens.round.state === "play") { raise(); step(0.4); } assert.strictEqual(W.lens.round.state, "won"); step(0.1); assert(on("SunBig") && on("Glow") && !on("Meter")); assert.strictEqual(count("win"), 1); step(1.2); assert(on("Again") && on("Spark5")); W.touch(540, 1366); step(0.2); assert(on("Meter"));
  assert.deepStrictEqual(W.prints, []);
}
{ // the copy fails: the round still ends and starts again
  const W = boot(build, { photo: false }), step = (s) => { for (let i = 0; i < s * 30; i++) W.step(); }; W.meet({ x: 500, y: 700, gap: 180 }); step(1.2); W.brow = 1; step(0.3); W.brow = 0; step(8); assert.strictEqual(W.lens.round.state, "lost"); assert(W.visible().some((v) => v.name === "Moustache") && !W.visible().some((v) => v.name === "Part")); W.touch(540, 1366); step(0.2); assert.strictEqual(W.lens.round.state, "play"); }
for (const p of JSON.parse(fs.readFileSync(path.join(__dirname, "real_faces.json")))) { // two real faces: between the nose and the lip there is room for the moustache
  const s = F.spotsOf(p), g = s.gap / L.GAP, lip = F.turned((s.lip[0] - s.eyes[0]) / g, (s.lip[1] - s.eyes[1]) / g, -s.lean), nose = F.turned((p[33][0] - s.eyes[0]) / g, (p[33][1] - s.eyes[1]) / g, -s.lean); console.log("lip", lip.map(Math.round), "under the nose", nose.map(Math.round)); }
console.log("all good");
