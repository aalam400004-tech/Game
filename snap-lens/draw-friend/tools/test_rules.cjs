const assert = require("assert"), R = require(process.argv[2] || "/tmp/draw/Rules.js"), { draw } = require("./people.cjs"), f = R.USUAL, box = (l) => [Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[1]))];
const kinds = (n, s, parts) => draw(R, n, s, parts).map((l) => R.finish(l, f, R.REST));
// every line of a fair drawing is understood
const want = ["eyeL", "eyeR", "mouth", "head", "nose", "browL", "browR", "hair"];
let ok = 0, all = 0;
for (let n = 1; n <= 300; n++) kinds(n, .7).forEach((s, i) => { all++; if (s.kind === want[i]) ok++; });
console.log("understood", (100 * ok / all).toFixed(1) + "%"); assert(ok / all > .93);
// it moves with the face
const [eL, eR, mo, he] = kinds(1, 1), now = { blinkL: 1, blinkR: 0, brow: 0, open: .5, smile: 0 }, tall = (l) => box(l)[1] - box(l)[0];
assert(tall(R.alive(eL, f, now)[0]) < .2 * tall(eL.pts)); assert(Math.abs(tall(R.alive(eR, f, now)[0]) - tall(eR.pts)) < 1e-9);
assert.strictEqual(R.alive({ ...mo, loop: false, half: [mo.half[0], .1] }, f, now).length, 2);
{ const line = R.finish([[-.35, 1], [.35, 1.02]], f, R.REST), c = R.inside(R.alive(line, f, now)); assert.strictEqual(line.kind, "mouth"); const gap = Math.max(...c.map((q) => q[2] - q[1])); assert(Math.abs(gap - .5) < .06, "gap " + gap); assert(Math.max(...R.inside(R.alive(line, f, R.REST)).map((q) => q[2] - q[1])) < .02); }
assert(box(R.alive(he, f, now)[0])[1] > box(he.pts)[1] + .2);
assert(R.pupil([eL, eR, mo], "eyeL") === eL);
// drawn while the mouth was open, it rests closed
{ const ring = Array.from({ length: 30 }, (_, i) => [.35 * Math.cos(i * .2166), 1.2 + .3 * Math.sin(i * .2166)]); const s = R.finish(ring, f, { ...R.REST, open: .45 }); assert.strictEqual(s.kind, "mouth"); assert(s.half[1] < .2); }
// scores
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1], run = (s, parts) => Array.from({ length: 300 }, (_, i) => R.likeness(kinds(i + 1, s, parts), f));
for (const [n, s, p] of [["wild", 0, 6], ["poor", .3, 7], ["usual", .55, 7], ["good", .8, 8], ["perfect", 1, 8]]) { const a = run(s, p); const m = med(a); console.log(n, "median", m, "from", a[30], "to", a[270]); if (n === "usual") assert(m > 50 && m < 80); if (n === "perfect") assert(m > 80); }
{ const t = R.truth(f), v = R.likeness(Object.values(t).map((l) => ({ kind: "free", pts: l, loop: false, mid: [0, 0], half: [1, 1] })), f); assert.strictEqual(v, 100); }
{ const mess = []; for (let y = -.5; y < 1.6; y += .12) mess.push([-1, y], [1, y + .06]); const v = R.likeness([R.finish(mess, f, R.REST)], f); console.log("scribble", v); assert(v < 50); }
assert.strictEqual(R.likeness([], f), 0);
// the paper never covers the face and stays in the safe part
for (let em = 90; em <= 190; em += 10) for (let x = 340; x <= 740; x += 40) for (let y = 480; y <= 760; y += 40) for (const most of [R.PAPER.small, R.PAPER.big]) for (const pair of [false, true]) {
  const p = R.paperAt(x, y, em, most, pair), h = p.w * 1.2; assert(p.x - p.w / 2 >= 39 && p.x + p.w / 2 <= 1041 && p.y - h / 2 >= 230 && p.y + h / 2 <= 1361, "edge " + [x, y, em]);
  const side = Math.abs(p.x - x) - p.w / 2 >= 1.29 * em, under = p.y - h / 2 >= y + 1.25 * em; assert(side || under, "covers " + [x, y, em, most, pair, p.w]);
}
// a round
{ const r = new R.Round(40), e = []; const step = (t) => { for (let i = 0; i < t * 30; i++) e.push(...r.step(1 / 30, true, f, R.REST)); };
  step(3); assert.strictEqual(r.state, "wait"); const ls = draw(R, 5, .9);
  for (const l of ls) { r.down(l[0], e); l.forEach((p) => r.move(p)); step(1); r.up(f, R.REST, e); }
  assert.strictEqual(e.filter((x) => x === "wake").length, 8); step(12); assert.strictEqual(r.state, "show"); assert(e.includes("record") && r.best === r.now.score); assert.strictEqual(r.shown(), r.best);
  assert.strictEqual(r.down([0, 0], e), false); assert.strictEqual(r.state, "wait"); assert(r.last.strokes.length === 8 && r.now.strokes.length === 0);
  r.down([0, 0], e); r.move([.2, 0]); step(13.99); assert(r.now.strokes.length === 1 && r.state === "show"); }
// a blink at the moment the finger lifts does not stretch the eye
{ const r = new R.Round(), l = draw(R, 5, 1, 1)[0], e = []; r.down(l[0], e); l.forEach((p) => { r.move(p); r.step(1 / 30, true, f, R.REST); }); r.up(f, { ...R.REST, blinkL: 1 }, e); assert(r.now.strokes[0].half[1] < .17); }
// drawn lips are shut while the mouth is shut, and open inside themselves
{ const l = R.finish(Array.from({ length: 31 }, (_, i) => [.36 * Math.cos(i * .2094), 1 + .13 * Math.sin(i * .2094)]), f, R.REST); assert(l.loop && l.kind === "mouth"); assert.strictEqual(R.gap(l, f, R.REST).length, 0);
  const g = R.gap(l, f, now, 1.5), o = R.inside(R.alive(l, f, now, 1.5)); assert(Math.max(...g.map((q) => q[2])) < Math.max(...o.map((q) => q[2])) && Math.min(...g.map((q) => q[1])) > Math.min(...o.map((q) => q[1]))); }
console.log("ok");
