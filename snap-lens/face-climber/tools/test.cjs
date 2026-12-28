// node tools/test.cjs <build dir>: the real FaceClimber.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/"), { boot } = require("./fake-lens.cjs"), F = require(S + "Face.js"), R = require(S + "Rules.js");
let seed = 7; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647; // the same rounds every time
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
// two real faces measured in Lens Studio: looking straight, the mouth closed
for (const p of require("./real_faces.json")) { const f = F.faceOf(p); assert(f.unit > 100 && Math.abs(f.lean) < 8 && f.open < R.MOUTH.open); }
/** Steers him like a player who sees a drop or a bee coming */
const steer = (c) => { let want = -c.x * 9 - c.vx * 9; const w = R.way(c.y); if (w.open && Math.abs(c.x) > w.half - 0.4) want = -Math.sign(c.x) * 15; for (const q of c.dangers) if ((q.kind === "drop" ? q.y < c.y + 0.1 && c.y - q.y < 1 : Math.abs(q.x - c.x) < 0.95 && Math.abs(q.y - c.y) < 0.5) && Math.abs(q.x - c.x) < 0.52) { let away = Math.sign(c.x - q.x) || 1; if (Math.abs(c.x + away * 0.4) > w.half - 0.1) away = -away; want = away * 17; } return want; };
let most = 0;
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) {
  const store = {}, W = boot(build, { aspect, store, numbers: true }), L = W.lens, go = (s, dt = 1 / 30) => { for (let i = 0; i < Math.round(s / dt); i++) W.step(dt); }, seen = (n) => W.visible().find((v) => v.name === n), pic = (n) => { const v = seen(n); return v ? path.basename(v.file, ".png") : ""; };
  const band = aspect < 9 / 16 ? (1080 / aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * aspect), box = (v) => ({ l: v.l * wide + (1080 - wide) / 2, r: v.r * wide + (1080 - wide) / 2, t: v.t * (1920 + 2 * band) - band, b: v.b * (1920 + 2 * band) - band });
  // nobody: only the numbers, he waits
  go(1); assert.strictEqual(L.climb.y, R.START.y, "waits"); assert.deepStrictEqual(W.visible().map((v) => v.name), ["BarBack", "BarFill", "Goal", "Digit0"], "no record yet, no hint");
  // the mountain is there from the first moment, and the hint until he turns clearly
  const f = { x: 540, y: 760, em: 150, deg: 0, yaw: 0 }; W.meet(f); W.step(); W.step(); for (const n of ["Cap", "Cloud0", "Cloud1", "Man", "Turn"]) assert(seen(n), n); f.yaw = 14; go(0.5); assert(!seen("Turn"), "hint gone"); assert(L.climb.x > 0.03, "turning right goes right"); assert(/climb_[12]$/.test(pic("Man")), pic("Man")); f.yaw = -14; go(0.9); assert(L.climb.vx < 0 && /_l$/.test(pic("Man")), "looks left");
  f.yaw = 0; L.climb.x = L.climb.vx = 0; f.deg = 20; go(0.3); near(L.climb.x, 0, 0.02, "a leaning head does not move him"); f.deg = 0;
  // the head goes away and comes back: he goes on from the same place
  f.yaw = 0; const y = L.climb.y; W.lose(); go(0.4); const held = L.climb.y; go(2); assert.strictEqual(L.climb.y, held); assert(!seen("Man") && seen("BarBack")); W.meet(f); go(0.1); assert(L.climb.y < y && seen("Man"));
  // the camera is turned around: the frozen points of the old one are no face; the new ones are
  W.frozen = true; W.fire("CameraBackEvent"); go(1); assert.strictEqual(L.face, null, "old face"); W.frozen = false; go(0.2); f.x = 500; go(0.3); near(L.face.x, 500, 4, "new face");
  // falling: rope, record saved, and again by himself
  f.yaw = 35; for (let i = 0; i < 300 && L.climb.phase !== "fall"; i++) W.step(); assert.strictEqual(pic("Man"), "falling"); f.yaw = 0; for (let i = 0; i < 60 && L.climb.phase !== "hang"; i++) W.step(); W.step(); assert(pic("Man") === "hanging" && seen("Rope")); if (L.climb.best > 0) { assert.strictEqual(store.faceclimber_best, L.climb.best); assert(seen("Crown") && seen("BarCrown")); } go(2.2); assert.strictEqual(L.climb.phase, "climb");
  // the mouth eats him and spits him out
  L.climb.x = 0; L.climb.vx = 0; L.climb.y = 1; L.climb.dangers = []; f.mouth = 1; W.step(); W.step(); assert.strictEqual(L.climb.phase, "eaten"); go(0.3); assert(!seen("Man")); f.mouth = 0; go(0.8); assert(pic("Man") === "cheer" && seen("Star0"), "spit");
  // the top of every face up to 1000: a new flag each time, gold at the end
  L.climb.phase = "climb"; for (let k = L.climb.faces + 1; k <= 10; k++) { L.climb.y = R.TOP + 0.01; L.climb.x = 0; L.climb.dangers = []; go(0.2); assert.strictEqual(L.climb.phase, "hop"); assert(!seen("Flag" + (k - 1))); go(0.6); assert(seen("Flag" + (k - 1)), "flag " + k); assert.strictEqual(store.faceclimber_best, Math.max(L.climb.best, k * 100), "saved on the peak"); assert.strictEqual(pic("Cap"), k === 10 ? "cap_gold" : "cap"); if (k === 10) { assert(seen("Rays")); for (let i = 0; i < 80; i++) { W.step(); most = Math.max(most, W.visible().length); const c = box(seen("Cap")); assert(c.b < f.y - 0.45 * f.em, "the snow stays above the eyes"); } } for (let i = 0; i < 200 && L.climb.phase !== "climb"; i++) W.step(); }
  assert.strictEqual(L.climb.height >= 1000, true); assert(!seen("Rays"), "rays end");
  for (const n of ["BarBack", "Digit0", "Goal"]) { const b = box(seen(n)); assert(b.t > 230 && b.b < 1480, n + " " + b.t + " " + b.b); }
  // the face turns: the eyes go to the side, the snow stays on the head
  { const mid = (n) => { const b = box(seen(n)); return (b.l + b.r) / 2; }; f.yaw = 0; go(0.5); const cap = mid("Cap"), x = f.x; for (const yaw of [15, -15]) { L.climb.dangers = []; f.yaw = yaw; f.x = x + R.BACK * f.em * Math.sin((yaw * Math.PI) / 180); go(0.4); near(mid("Cap"), cap, 6, "the snow stays"); } f.x = x; f.yaw = 0; }
  // near the top of the screen the snow comes lower and stays in the picture
  f.y = 420; go(1); assert(box(seen("Cap")).t > -10, "cap in the picture: " + box(seen("Cap")).t);
  // every event has its sound; a slow phone and a face that comes and goes give no errors
  for (let i = 0; i < 40; i++) { i % 7 === 3 ? W.lose() : W.meet(f); f.yaw = 20 * Math.sin(i); go(0.7, 1 / 12); }
  for (const s of ["step_1", "step_2", "step_3", "fall", "rope", "again", "eaten", "spit", "top", "goal", "tear"]) assert(W.sounds.includes(s), s); assert.deepStrictEqual(W.prints, []); assert.strictEqual(W.swipes, true);
}
assert.strictEqual(boot(build, { store: { faceclimber_best: 340 } }).visible().length, 0); { const W = boot(build, { store: { faceclimber_best: 340 } }); W.step(); assert(W.visible().some((v) => v.name === "Crown"), "the record is remembered"); }
// The manager's rule on the real pictures: neither he nor a bee covers an eye (the opening of the eye is about .16 em wide around .43 em), whole rounds
{ let climbed = 0; for (let k = 0; k < 12; k++) { const W = boot(build), L = W.lens, f = { x: 540, y: 760, em: 150, deg: 0, yaw: 0 }; W.meet(f); for (let i = 0; i < 2400 && L.climb.phase !== "hang"; i++) { f.yaw += Math.max(-2.5, Math.min(2.5, steer(L.climb) - f.yaw)); W.step(); if (L.climb.phase !== "climb" || Math.abs(L.climb.y) > 0.12) continue; const v = W.visible().find((q) => q.name === "Man"); near(((v.l + v.r) / 2) * 1080, 540, 45, "between the eyes"); assert((v.r - v.l) * 1080 < 0.55 * f.em); } climbed += L.climb.height; } console.log("12 rounds, middle", Math.round(climbed / 12), "m; most pictures at once", most); assert(climbed > 600); }
console.log("all good");
