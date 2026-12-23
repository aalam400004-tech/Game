// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]), S = (n) => require(path.join(build, "Assets/Scripts", n + ".js"));
const L = S("Layout"), G = S("Game"), C = S("Chart");
const { boot } = require("./fake-lens.cjs");
const DT = 1 / 30;

// ---- chart ----
C.CHART.forEach((n, i) => assert(n.t >= C.TRAVEL_SECONDS && n.t + G.HIT_WINDOW < G.ROUND_SECONDS && (!i || n.t > C.CHART[i - 1].t)));
{ // music.wav is exactly one loop
  const w = fs.readFileSync(path.join(__dirname, "../Assets/Audio/music.wav"));
  assert(Math.abs((w.length - 44) / w.readUInt32LE(28) - C.LOOP_SECONDS) < 0.002);
}

// ---- rules ----
/** presses: [time, side][] in song seconds */
function round(presses) {
  const g = new G.Game(), out = []; g.start();
  while (g.phase === "count") out.push(...g.update(DT, 0));
  const q = [...presses].sort((a, b) => a[0] - b[0]);
  for (let t = 0; g.phase === "play"; t += DT) { while (q.length && q[0][0] <= t) { const p = q.shift(); out.push(...g.press(p[1], p[0]).sounds); } out.push(...g.update(DT, t)); }
  return { g, out };
}
const perfect = (late = () => 0) => C.CHART.flatMap((n) => (n.lane === 2 ? [0, 1] : [n.lane]).map((s) => [n.t + late(), s]));
let R = round(perfect());
assert(R.g.phase === "win" && R.g.score() === 100 && R.g.misses === 0); assert.deepStrictEqual(R.out.slice(0, 3), ["tick", "tick", "tick"]);
assert.strictEqual(R.out.filter((s) => s === "tick").length, 3); assert.strictEqual(R.out[R.out.length - 1], "win");
R = round([]); assert(R.g.phase === "caught" && R.g.misses === 3); assert.deepStrictEqual(R.out.slice(3), ["miss", "miss", "caught"]);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 50; i++) assert.strictEqual(round(perfect(() => (rnd() - 0.5) * 0.2)).g.score(), 100, "0.1 s off is still fine");
const mash = (hz, sides) => Array.from({ length: Math.floor(24 * hz) }, (_, i) => sides.map((s) => [i / hz, s])).flat();
console.log("hammering both pads:", [2, 4, 8, 12].map((hz) => { const g = round(mash(hz, [0, 1])).g; assert.strictEqual(g.phase, "caught"); return `${hz}/s caught after ${g.hits} notes`; }).join(", "));
assert.strictEqual(round(mash(6, [0])).g.phase, "caught");
R = round([...perfect(), [2.5, 0], [3.5, 0]]); assert(R.g.misses === 0 && R.g.phase === "win", "two empty presses are free");
R = round([...perfect(), [2.5, 0], [3.5, 0], [4.5, 1]]); assert(R.g.misses === 1 && R.g.phase === "win", "three are a miss");
R = round([...perfect(), ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((t) => [t, 0])]); assert.strictEqual(R.g.misses, 0, "warming up is free");
// double notes need both fingers; one of them may be a little late
const pair = C.CHART.find((n) => n.lane === 2), rest = perfect().filter((p) => p[0] !== pair.t);
assert.strictEqual(round([...rest, [pair.t - 0.1, 0], [pair.t + 0.15, 1]]).g.misses, 0);
assert.strictEqual(round([...rest, [pair.t, 0]]).g.misses, 1);
R = round(perfect().slice(4)); assert(R.g.phase === "caught", "three missed notes");
R = round(perfect().slice(2)); assert(R.g.phase === "win" && R.g.score() === 95);

// ---- the clock follows the player ----
for (const [rate, start] of [[1, 0.15], [1.004, 0], [0.996, 0.05]]) {
  const k = new G.SongClock(); k.start(); let prev = 0, worst = 0;
  for (let t = DT; t < 24; t += DT) { const real = Math.max(0, (t - start) * rate), v = k.tick(DT, real % 8); assert(v > prev); prev = v; if (t > 1.5) worst = Math.max(worst, Math.abs(v - real)); }
  assert(worst < 0.03, "clock off by " + worst);
}
{ const k = new G.SongClock(); k.start(); let v; for (let i = 0; i < 300; i++) v = k.tick(DT, -1); assert(Math.abs(v - 10) < 1e-6, "no position: our own clock"); }

// ---- the real component on a fake runtime ----
const has = (W, n) => W.visible().find((v) => v.name === n);
const pic = (W, n) => path.basename(has(W, n).file, ".png");
// notes are not here: a late one slides a little below its pad, as in the approved picture
const UI = /^(Pad|Timer|Eye|Digit|Circle|Pill|Replay|Alert|Lane)/;
const look = (W) => { for (const v of W.visible()) {
  if (UI.test(v.name)) assert(v.t >= 230 / 1920 - 1e-6 && v.b <= 0.75 + 1e-6 && v.l >= 0 && v.r <= 1, `${v.name} leaves the safe zone at ${W.aspect.toFixed(2)}: ${v.t.toFixed(3)}-${v.b.toFixed(3)}`);
  if (v.name === "Red") assert(v.l <= 0 && v.r >= 1 && v.t <= 0 && v.b >= 1);
} const b = has(W, "Bg"); assert(b.t <= 1e-6 && b.b >= 1 - 1e-6 && b.l <= 0 && b.r >= 1, "the art covers the camera"); };
const wait = (W, s) => { for (let t = 0; t < s; t += DT) { W.step(DT); look(W); } };
const PAD = [[135, 1325], [945, 1325]];
/** Two fingers on the pads, at the times of the chart. */
function dance(W, keep = () => true) {
  if (W.lens.game.phase === "wait") W.step(DT);
  const q = C.CHART.filter(keep).flatMap((n) => (n.lane === 2 ? [0, 1] : [n.lane]).map((s) => [n.t, s]));
  for (let i = 0; i < 30 * 40 && (W.lens.game.phase === "count" || W.lens.game.phase === "play"); i++) {
    W.step(DT); look(W);
    while (W.lens.game.phase === "play" && q.length && q[0][0] <= W.lens.song) W.tap(...PAD[q.shift()[1]]);
  }
}
for (const aspect of [3 / 4, 9 / 16, 9 / 19.5, 9 / 21]) { // 3/4 = tablet
  const W = boot(build, { aspect });
  wait(W, 1); assert.strictEqual(W.lens.game.phase, "wait"); assert(has(W, "DrawnFace") && !has(W, "Face"));
  assert.deepStrictEqual(W.touch, { ...W.touch, touchBlocking: true }); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, true);
  W.fire("FaceFoundEvent"); W.step(DT); assert.strictEqual(W.lens.game.phase, "count"); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, false);
  const f = has(W, "Face"), px = (v) => (v - 0.5) * Math.max(1080, 1920 * W.aspect) + 540; // the crop covers the hole
  assert(px(f.l) < L.FACE_HOLE.cx - L.FACE_HOLE.rx && px(f.r) > L.FACE_HOLE.cx + L.FACE_HOLE.rx); assert.strictEqual(W.visible()[0].name, "Face");
  dance(W); assert.strictEqual(W.lens.game.phase, "win"); assert.strictEqual(W.lens.game.score(), 100);
  assert.strictEqual(pic(W, "Boss"), "boss_read"); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, true);
  wait(W, 1); W.tap(540, 1330); assert.strictEqual(W.lens.game.phase, "win", "too early"); assert(has(W, "Pill") && !has(W, "Replay"));
  wait(W, 1.2); W.tap(200, 1330); assert.strictEqual(W.lens.game.phase, "win"); W.tap(540, 1330); assert.strictEqual(W.lens.game.phase, "count");
  // one miss, then the face goes away and comes back, then caught
  dance(W, (n) => n.t > 24); assert.strictEqual(W.lens.game.phase, "caught"); W.step(DT);
  assert.strictEqual(pic(W, "Boss"), "boss_angry"); assert.strictEqual(pic(W, "Eye2"), "eye_on"); assert(has(W, "Red") && has(W, "Alert"));
  W.tap(540, 1330); assert.strictEqual(W.lens.game.phase, "caught", "too early"); wait(W, 1); W.fire("FaceLostEvent"); W.step(DT); assert(has(W, "DrawnFace") && !has(W, "Face"));
  W.tap(540, 1330); W.step(DT); assert.strictEqual(W.lens.game.misses, 0); assert.deepStrictEqual(W.prints, []);
}
{ // two fingers in the same frame: both legs move, one sound
  const W = boot(build); W.fire("FaceFoundEvent"); while (W.lens.game.phase !== "play") W.step(DT);
  let i = 0; while (W.lens.song < pair.t) { W.step(DT); while (C.CHART[i].t < pair.t && C.CHART[i].t <= W.lens.song) W.tap(...PAD[C.CHART[i++].lane]); }
  W.sounds.length = 0; const hits = W.lens.game.hits; W.tap(...PAD[0]); W.tap(...PAD[1]); W.step(DT);
  assert.strictEqual(W.lens.game.hits, hits + 1); assert.deepStrictEqual(W.sounds, ["hit"]); assert(pic(W, "Pad0") === "pad_l_hit" && pic(W, "Pad1") === "pad_r_hit");
  for (const n of ["Star0", "Swoosh0", "Swoosh1", "LaneGlow0", "GhostShin1"]) assert(has(W, n), n);
  assert(W.lens.pose[0] !== "rest" && W.lens.pose[1] !== "rest");
}
{ const W = boot(build, { music: 0.995 }); W.fire("FaceFoundEvent"); dance(W); assert.strictEqual(W.lens.game.score(), 100, "a slightly slow player"); }
{ const W = boot(build); wait(W, 0.5); W.tap(300, 600); wait(W, 0.1); assert.strictEqual(W.lens.game.phase, "count", "no face: a touch starts"); }
{ const W = boot(build, { face: null }); W.fire("FaceFoundEvent"); W.step(DT); assert(has(W, "DrawnFace")); assert(W.prints[0].includes("Face Crop Texture")); }
{ const W = boot(build, { demo: true }); wait(W, 30); assert(W.lens.game.phase === "win" && W.lens.game.score() === 100); }
// leg pictures join: the end of the thigh is the knee
for (const [n, p] of Object.entries(L.LEG_POSES)) { const t = L.legParts(p, 0), a = (t.shin.deg * Math.PI) / 180, g = L.LEG.shin, k = t.shin.box.h / g.h;
  const cx = t.shin.box.x + g.w / 2, cy = t.shin.box.y + t.shin.box.h / 2, d = (g.pivotY + g.length - g.h / 2) * k;
  assert(Math.hypot(cx - Math.sin(a) * d - p.ankle[0], cy + Math.cos(a) * d - p.ankle[1]) < 1e-6, n); }

let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
