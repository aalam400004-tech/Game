// node tools/test.cjs <build dir>: the real JuiceStraw.ts on a fake Lens Studio, then the manager's three rules on many faces.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const R = require(S + "Rules.js"), L = require(S + "Layout.js"), F = require(S + "Face.js"), { boot } = require("./fake-lens.cjs");
assert.strictEqual(F.fromPoints([]), null); assert.strictEqual(F.fromPoints(Array(93).fill([0, 0])), null); assert.strictEqual(F.fromPoints(Array(93).fill([NaN, NaN])), null);
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m} ${a} ${b}`);
for (const p of require("./real_faces.json")) { // two real faces, read in Lens Studio: the splashes stay off the eyes and the lips, and touch the cheeks
  const f = F.fromPoints(p); assert(f.unit > 150 && Math.abs(f.lean) < 8); near(f.chin[1], Math.max(...p.map((q) => q[1])), 3, "chin");
  L.FACE_SPLATS.forEach(([x, y], i) => { const c = F.onFace(f, x, y), r = ((L.BOX["splat_orange_" + (i + 1)][2] / 3.4) * f.unit) / L.FACE_UNIT, d = (q) => Math.hypot(q[0] - c[0], q[1] - c[1]);
    for (let j = 36; j < 68; j++) assert(d(p[j]) > r * 1.2, `splash ${i + 1} on point ${j}`); assert(Math.min(...p.slice(0, 17).map(d), ...(i === 2 ? p.slice(68, 75).map(d) : [])) < r, "the splash is on the face"); });
}
[[[385, 809], [692, 804]], [[418, 1031], [770, 1004]]].forEach(([l, r], i) => { // without landmarks: the ears of the same two faces give nearly the same face
  const a = F.fromHead(l, r), b = F.fromPoints(require("./real_faces.json")[i]); for (const k of ["eyes", "mouth", "chin"]) near(Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]), 0, 40, k); near(a.unit, b.unit, 15, "unit"); near(a.lean, b.lean, 3, "lean");
});
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const landmarks of [true, false]) {
  const W = boot(build, { aspect, landmarks }), g = () => W.lens.round, step = (s) => { for (let i = 0; i < s * 60; i++) W.step(1 / 60); }, on = (n) => W.visible().some((v) => v.name === n), file = (n) => path.basename(W.visible().find((v) => v.name === n).file, ".png");
  const tap = (good) => { for (let i = 0; i < 900; i++) { const o = R.sweep(g().way); if (good ? Math.abs(o) < 20 : Math.abs(o) > 90) { W.down(700, 900); W.up(); return; } W.step(1 / 60); } throw new Error("never there"); };
  step(0.5); assert.deepStrictEqual(W.prints, []); assert(on("Hand0") && on("Whoosh0") && file("Box0") === "box_orange_0"); assert(W.touch.touchBlocking && W.touch.exceptions.TouchTypeSwipe === true);
  // nobody there: miss, only the two splashes of the screen; taps too early do nothing
  tap(false); assert.strictEqual(g().phase, "drop"); step(0.9); assert(on("Splat4") && on("Splat5") && !on("Splat0") && !on("Hand0")); W.down(5, 5); W.up(); step(0.05); assert.strictEqual(g().phase, "splash");
  step(0.6); assert(on("Hand0") && file("Mark0") === "mark_no"); W.down(5, 5); W.up(); step(0.4); assert(g().phase === "play" && !on("Splat4") && !on("Hand0")); assert.strictEqual(g().drinks, 0);
  // nobody there: a drink where it stands
  tap(true); step(R.TIME.drop + R.TIME.cheer + R.TIME.lift + 1); assert.strictEqual(g().phase, "drink"); near(g().box.y, R.playPlace(null).y, 1, "stays"); step(1.6); assert(g().phase === "play" && g().drinks === 1 && file("Box0") === "box_berry_0");
  assert.deepStrictEqual(W.sounds, ["drop", "miss", "drop", "hit", "drink", "crush", "new_box"]);
  // the face comes in the middle of a drink: the box goes up, it does not jump
  W.lens.round.drinks = 0; tap(true); step(R.TIME.drop + R.TIME.cheer + R.TIME.lift + 0.5); W.meet({ x: 500, y: 600, w: 333 }); for (let i = 0, y = g().box.y; i < 40; i++) { W.step(1 / 60); assert(Math.abs(g().box.y - y) < 25, "jump"); y = g().box.y; } near(g().box.y, R.drinkPlace(W.lens.face.mouth[0], W.lens.face.mouth[1], W.lens.face.chin[1]).y, 2, "up"); W.lose(); step(1.6); assert.strictEqual(g().phase, "play");
  // with a face
  W.meet({ x: 500, y: 600, w: 333 }); step(0.5); tap(true); step(0.3); assert(file("Mark0") === "mark_ok" && on("Spark3") && on("Open0")); step(1.6); assert.strictEqual(g().phase, "drink"); assert(on("Shake0") && on("FillTop0"));
  { const b = g().box, f = W.lens.face, end = [b.x + R.STRAW.side * b.scale, b.y - (R.STRAW.body * g().stretch + R.STRAW.top) * b.scale]; near(end[0], f.mouth[0], 2, "mouth x"); near(end[1], f.mouth[1], 2, "mouth y"); }
  W.f = { x: 560, y: 660, w: 400 }; step(0.6); W.lose(); step(0.2); assert(isFinite(g().box.x)); step(1.5); assert(g().phase === "play" && g().drinks === 2 && file("Box0") === "box_grape_0");
  W.meet({ x: 540, y: 600, w: 333 }); step(0.3); tap(false); step(1); for (const i of landmarks ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3]) assert(on("Splat" + i), "splash " + i); assert(file("Splat2") === "splat_grape_3");
  W.f = { x: 400, y: 700, w: 420 }; step(0.6); assert(!on("Splat4"), "a splash of the screen leaves the face"); W.lose(); step(0.6); assert(on("Splat4") && !on("Splat0")); W.down(5, 5); W.up(); step(0.5); assert.strictEqual(g().phase, "play");
  W.fire("FaceLostEvent"); W.junk = Array(93).fill({ x: NaN, y: NaN }); step(0.2); assert.strictEqual(W.lens.face, null); W.junk = []; assert.deepStrictEqual(W.prints, []);
}
{ // the three rules, for every size, place and lean of a face
  const W = boot(build), g = () => W.lens.round; W.meet({ x: 540, y: 600, w: 333 }); W.step(); let n = 0, tight = 0, covered = 0;
  for (const w of [150, 250, 333, 450, 600, 750]) for (const x of [300, 540, 780]) for (const y of [400, 600, 800, 1000]) for (const deg of [0, -25, 25]) {
    const u = 0.348 * w; W.f = { x, y, w, deg }; W.lens.face = null; W.lens.round = new (require(S + "Round.js").Round)(); for (let i = 0; i < 60; i++) W.step(1 / 60); const f = W.lens.face; if (f.chin[1] > 1230) { tight++; continue; } n++;
    const lip = f.mouth[1] + 0.25 * f.unit, clear = (when) => { const b = g().box, top = b.y - R.BOX_UP * b.scale; assert(top > Math.min(f.chin[1], 1100), "over the chin " + when); assert(top > lip || f.mouth[1] > 1090, `over the mouth ${when} ${top} ${lip}`); assert(b.scale >= R.SMALLEST - 0.001 || f.mouth[1] > 1090, `small ${when} ${b.scale}`); if (f.chin[1] > 1105) covered++; }; clear("playing");
    while (Math.abs(R.sweep(g().way)) < 90) W.step(1 / 60); W.down(1, 1); for (let i = 0; i < 80; i++) W.step(1 / 60);
    const safe = [F.onFace(f, -0.45, 0), F.onFace(f, 0.45, 0), F.onFace(f, -0.44, 1), F.onFace(f, 0.44, 1)];
    for (const v of W.visible().filter((q) => /^Splat/.test(q.name))) { const cx = ((v.l + v.r) / 2) * 1080, cy = ((v.t + v.b) / 2) * 1920, r = ((v.r - v.l) * 1080) / 2 / 1.7; safe.forEach(([a, b], i) => assert(Math.hypot(a - cx, b - cy) > r * (i < 2 ? 1.32 + 0.2 * u / r : 1.2), `${v.name} covers ${["an eye", "an eye", "the mouth", "the mouth"][i]} ${JSON.stringify(W.f)}`)); }
    for (let i = 0; i < 60; i++) W.step(1 / 60); W.down(1, 1); for (let i = 0; i < 30; i++) W.step(1 / 60); while (Math.abs(R.sweep(g().way)) > 15) W.step(1 / 60); W.down(1, 1); for (let i = 0; i < 100; i++) W.step(1 / 60);
    assert.strictEqual(g().phase, "drink"); clear("drinking");
  }
  // the size (seen on a phone: a tiny box with nobody there): it comes back by itself, in every waiting phase; a face for a moment changes nothing
  const low = { x: 540, y: 1000, w: 450 }, sizes = () => g().box.scale, wait = (s) => { for (let i = 0; i < s * 60; i++) W.step(1 / 60); };
  for (const phase of ["play", "splash"]) { W.lens.round = new (require(S + "Round.js").Round)(); W.meet(low); W.lens.face = null; wait(1.5); near(sizes(), R.SMALLEST, 0.01, "low face"); if (phase === "splash") { while (Math.abs(R.sweep(g().way)) < 90) W.step(1 / 60); W.down(1, 1); wait(1.5); } assert.strictEqual(g().phase, phase); W.lose(); wait(1.5); assert.strictEqual(g().phase, phase); near(sizes(), 1, 0.01, "full size again: " + phase); near(g().box.y, R.HOLE.y, 2, "place"); }
  W.lens.round = new (require(S + "Round.js").Round)(); wait(0.5); for (let i = 0; i < 12; i++) { W.meet(low); wait(0.25); W.lose(); wait(0.3); near(sizes(), 1, 0.01, "a face for a moment"); }
  // front, back, front ... in the middle of everything: with nobody there the box is always full size, and a face is found again
  for (const how of ["frozen", "silent", "lost"]) for (const events of [true, false]) { const K = boot(build), go = (s) => { for (let i = 0; i < s * 60; i++) K.step(1 / 60); }, R1 = () => K.lens.round; if (!events) delete K.events.CameraBackEvent, delete K.events.CameraFrontEvent;
    for (let turn = 0; turn < 14; turn++) { K.frozen = undefined; if (how === "lost" || !turn) K.meet(low); else K.f = low; go(1.2); assert(K.lens.face, "no face after turning back"); if (turn % 7 !== 0) { K.down(1, 1); go([0.05, 0.3, 0.7, 1, 1.5, 2.5][turn % 6]); } K.turn(how, false); go(1.2); assert.strictEqual(K.lens.face, null, how + " leaves a face behind"); for (let i = 0; i < 900 && !["play", "splash"].includes(R1().phase); i++) K.step(1 / 60); go(1); near(R1().box.scale, 1, 0.01, `the box stays small: ${how} ${turn} ${R1().phase}`); if (R1().phase === "splash") { K.down(1, 1); go(1); } K.fire("CameraFrontEvent"); } }
  assert(n > 100); console.log(covered, "with the tip of the chin covered;", "all good,", n, "faces,", tight, "too low for a box under the chin"); let top = 0; for (let i = 0; i < 50; i++) top = Math.max(top, R.speed(i)); assert.strictEqual(top, R.SPEED.max);
}
