// node tools/test.cjs <build dir>: the real Marshmallow.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const Q = require(S + "Rules.js"), M = require(S + "Mouth.js"), L = require(S + "Layout.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const second of [true, false]) for (const deg of [0, 16]) {
  const W = boot(build, { aspect, second, numbers: deg > 0 }), step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }, find = (n) => W.visible().find((v) => v.name === n), on = (n) => !!find(n), count = (n) => W.sounds.filter((s) => s === n).length, goo = () => W.visible().filter((v) => v.name.startsWith("Goo")), dotsOn = () => W.visible().filter((v) => v.name.startsWith("Dot")).length;
  const band = aspect < 9 / 16 ? (1080 / aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * aspect), X = (v) => (v.l + v.r) / 2 * wide - (wide - 1080) / 2, Y = (v) => (v.t + v.b) / 2 * (1920 + 2 * band) - band;
  const finger = (p) => [540 + (p.x - 540) / Q.DRAG.gain, 1300 + (p.y - 1300) / Q.DRAG.gain], shoot = (p, wait = 1.6) => { const [x, y] = finger(p); W.touch("Start", 540, 1300); W.touch("Move", (540 + x) / 2, (1300 + y) / 2); step(0.1); W.touch("Move", x, y); step(0.1); W.touch("End", x, y); step(wait); };
  const a = { x: second ? 320 : 480, y: 640, em: 130, deg, mouth: 1 }, b = { x: 790, y: 600, em: 110, deg: -deg, mouth: 1 }, asFace = (f) => ({ x: f.x, y: f.y, em: f.em, turn: f.deg }), mouth = (f) => Q.toScreen(asFace(f), 0, 1);
  assert.strictEqual(W.prints.length, second ? 0 : 1); W.prints.length = 0;
  step(0.5); assert(on("OpenHint") && !on("Finger") && on("Bar") && on("Mallow")); shoot(mouth(a)); assert(!W.sounds.length, "nobody there: nothing is thrown");
  W.meet(a); if (second) W.meet(b, 1); W.junk = Array(93).fill({ x: NaN, y: NaN }); step(1); assert(on("OpenHint") && on("Finger")); assert.strictEqual(W.swipes, false);
  // a short drag, a downward drag and a touch far away do nothing
  W.touch("Start", 540, 1300); W.touch("End", 540, 1290); W.touch("Start", 540, 1300); W.touch("Move", 540, 1400); step(0.1); assert(!dotsOn()); W.touch("End", 540, 1400); W.touch("Start", 200, 700); W.touch("End", 200, 300); step(0.2); assert(!W.sounds.length && on("Finger"));
  // a hit, with the whole path shown
  { const [x, y] = finger(mouth(a)); W.touch("Start", 540, 1300); W.touch("Move", x, y); W.touch("Move", 0, 0, 2); step(0.1); assert.strictEqual(dotsOn(), 9); assert(!on("Finger")); W.touch("End", 0, 0, 2); step(0.1); assert(!W.sounds.length, "another finger"); W.touch("End", x, y); step(0.3); assert(on("Mallow") && !dotsOn()); step(0.35); }
  assert.deepStrictEqual(W.sounds, ["throw", "hit_1"]); assert(on("Spark0") && !on("Badge")); step(1); assert(!on("OpenHint") && !on("Finger"), "the lesson is over");
  if (second) shoot(mouth(b), 0.8); else shoot(mouth(a), 0.8); assert.strictEqual(count("hit_2"), 1); assert(on("Badge")); { const v = find("Badge"); assert(v.l >= -0.001 && v.r <= 1.001); if (second) assert(X(find("Spark0")) > 540, "sparks on the friend"); } step(1);
  // a closed mouth: it sticks to the chin and follows the face
  a.mouth = 0; step(0.3); { const [x, y] = finger(mouth(a)); W.touch("Start", 540, 1300); W.touch("Move", x, y); step(0.1); assert.strictEqual(dotsOn(), 3); W.touch("End", x, y); } step(1.6); assert.strictEqual(count("stick"), 1); assert.strictEqual(goo().length, 1);
  { const g = W.lens.goo[0], p = Q.toScreen(asFace(a), ...g.to); near(X(goo()[0]), p.x, 3, "goo x"); near(Y(goo()[0]), p.y, 3, "goo y"); assert(Q.clear(...g.to)); a.x += 60; step(0.6); near(X(goo()[0]), p.x + 60, 3, "goo follows"); }
  W.lose(); step(0.1); assert.strictEqual(goo().length, 1, "lost for a moment"); step(0.5); assert(!goo().length); W.meet(a); step(0.3); assert.strictEqual(goo().length, 1, "the goo comes back");
  // beside every face, then a fast next throw before the rest is over
  shoot({ x: 540, y: 80 }, 0.6); assert.strictEqual(count("miss"), 1); step(0.35); a.mouth = 1; shoot(mouth(a), 0.6); assert.strictEqual(count("throw"), 5); assert.strictEqual(count("hit_1"), 2);
  step(1.5); assert(!on("Bar") && !on("Mallow") && on("Star0") && on("Star2")); assert.strictEqual(W.swipes, true); step(1.5); assert.strictEqual(count("star_1"), 1); assert.strictEqual(count("star_2"), 1); assert.strictEqual(count("star_3"), 0); assert(find("Star1").file.endsWith("star_on.png") && find("Star2").file.endsWith("star_off.png")); assert(find("Total").file.endsWith("num_3.png"));
  { const v = find("Again"), y = (q) => q * (1920 + 2 * band) - band; assert(y(v.t) >= 230 && y(v.b) <= 1470); }
  W.touch("Start", 200, 500); step(0.1); assert(!on("Bar")); W.touch("Start", 540, 1366); step(0.2); assert(on("Bar") && !goo().length && !on("Star0") && !on("Finger")); assert.strictEqual(W.swipes, false); W.touch("End", 540, 1366);
  for (let i = 0; i < 5; i++) shoot(mouth(a), 1.6); assert.strictEqual(count("hit_5"), 1); step(1.5); assert.strictEqual(count("star_3"), 1); assert.deepStrictEqual(W.prints, []);
}
for (const p of require("./real_faces.json")) { const f = M.faceOf(p); assert(!f.open && Math.abs(f.turn) < 12, "a real closed mouth"); }
{ // two faces side by side, as in Lens Studio: the big number is on neither of them
  const W = boot(build, {}), step = (s) => { for (let i = 0; i < s * 30; i++) W.step(); }, A = { x: 390, y: 950, em: 145, mouth: 1 }, B = { x: 710, y: 715, em: 145, mouth: 1 }; W.meet(B); W.meet(A, 1); step(0.5);
  for (const f of [A, A, B]) { W.touch("Start", 540, 1300); const x = 540 + (f.x - 540) / 1.7, y = 1300 + (f.y + f.em - 1300) / 1.7; W.touch("Move", x, y); W.touch("End", x, y); step(0.9); const v = W.visible().find((q) => q.name === "Badge"); if (v) for (const o of [A, B]) assert(Math.hypot((v.l + v.r) / 2 * 1080 - o.x, (v.t + v.b) / 2 * 1920 - o.y) > 1.5 * o.em, "the number covers a face"); step(0.8); }
  assert(W.sounds.includes("hit_3")); }
// a player walks out of the camera at any moment of a round, and comes back or not: the round always goes on to its end, and starts again
let rounds = 0;
for (const when of ["drag", "fly", "after", "hold", "result"]) for (const who of [0, 1, "both", "swap"]) for (const back of [0.1, 0.8, null]) for (const nth of [0, 2, 4]) {
  const W = boot(build, {}), step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }, A = { x: 390, y: 950, em: 145, mouth: 0 }, B = { x: 710, y: 715, em: 145, mouth: 1 }, say = JSON.stringify({ when, who, back, nth }), count = (n) => W.sounds.filter((x) => x === n).length; let left = false, gone = 0;
  const leave = () => { if (left) return; left = true; if (who === 0 || who === "both") W.lose(0); if (who === 1 || who === "both") W.lose(1); if (who === "swap") { W.faces[0] = B; W.lose(1); } gone = W.now; }, home = () => { if (!left || back === null || W.now - gone < back) return; if (!W.faces[0] || who === "swap") W.meet(A, 0); if (!W.faces[1]) W.meet(B, 1); };
  W.meet(A); W.meet(B, 1); step(0.5);
  for (let n = 0; n < 40 && W.lens.state !== "result"; n++) { const f = n % 2 ? A : B, now = W.lens.score.marks.length === nth, x = 540 + (f.x - 540) / 1.7, y = 1300 + (f.y + f.em - 1300) / 1.7;
    if (now && when === "hold") leave(); W.touch("Start", 540, 1300); W.touch("Move", x, y); step(0.1); if (now && when === "drag") leave(); step(0.1); W.touch("End", x, y); step(0.2); if (now && when === "fly") leave(); step(0.5); if (now && when === "after") leave(); step(1); home();
    if (left && !W.faces[0] && !W.faces[1] && back === null) { const t = count("throw"), m = W.lens.score.marks.length; step(3); assert(W.lens.state === "result" || W.lens.state === "hold", "stuck " + say); if (W.lens.state === "result") break; W.touch("Start", 540, 1300); W.touch("Move", x, y); W.touch("End", x, y); step(1); assert(count("throw") === t && W.lens.score.marks.length === m && W.visible().some((v) => v.name === "OpenHint"), "waits for a face " + say); W.meet(A, 0); } }
  assert.strictEqual(W.lens.state, "result", "the round never ends " + say); assert.strictEqual(count("throw"), 5, say); assert.strictEqual(W.lens.score.marks.length, 5); if (when === "result") leave(); step(2); home(); const seen = W.visible().map((v) => v.name); assert(seen.includes("Again") && seen.includes("Total"), say);
  for (const v of W.visible()) assert([v.l, v.r, v.t, v.b].every(isFinite), "a picture without a place " + say);
  W.touch("Start", 540, 1366); step(0.3); assert.strictEqual(W.lens.state, "hold"); assert(!W.lens.goo.length); assert.deepStrictEqual(W.prints, []); rounds++; }
console.log(rounds, "rounds with a player walking out");
console.log("all good");
