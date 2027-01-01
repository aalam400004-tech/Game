// node tools/test.cjs <build dir>: the driving, the points, the city, the paint, then the real DriftKSA.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const { Car, Round, hit, DEG, CAR, RULES } = require(S + "Drive.js"), W3 = require(S + "World.js"), R = require(S + "Roads.js"), { repaint } = require(S + "Paint.js"), L = require(S + "Layout.js"), { WORDS } = require(S + "Words.js"), { boot } = require("./fake-lens.cjs");
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, H = (turn, gas, hand, brake) => ({ turn, gas: !!gas, hand: !!hand, brake: !!brake });
{ // the car
  const go = (s, f) => { const c = new Car(0, 0, 0), r = new Round(), o = []; for (let i = 0; i < s * 60; i++) { c.step(1 / 60, f(i / 60)); r.step(1 / 60, c, o); } return { c, r, o }; };
  let q = go(25, () => H(0, 1)); assert(q.c.kmh > 105 && q.c.kmh <= 121 && Math.abs(q.c.y) < 1e-6, "top speed " + q.c.kmh); assert.strictEqual(q.r.points, 0, "straight on gives nothing");
  q = go(2, () => H(0, 1)); assert(q.c.x > 8, "moves in the first two seconds");
  q = go(20, (t) => (t < 2 ? H(0, 1) : t < 2.6 ? H(1, 1, 1) : H(1, 1))); assert(q.c.sliding && q.r.combo === RULES.most && q.r.points > 3000 && q.r.widest > 30 && Math.hypot(q.c.x - 20, q.c.y) < 30, "circles on one spot " + [q.r.points, q.c.x, q.c.y]);
  const a = go(8, (t) => (t < 2 ? H(0, 1) : H(1, 1, t < 2.6))), b = go(8, (t) => (t < 2 ? H(0, 1) : H(-1, 1, t < 2.6))); assert(Math.abs(a.c.y + b.c.y) < 1e-6 && Math.abs(a.r.points - b.r.points) < 1e-6, "left and right are the same");
  q = go(7, (t) => (t < 2 ? H(0, 1) : t < 2.6 ? H(1, 1, 1) : t < 3.4 ? H(0, 1) : t < 3.9 ? H(-1, 1) : H(0, 0))); assert(!q.c.sliding && Math.abs(q.c.slip) < 0.2, "the other way ends the drift"); assert(q.o.some((e) => e.what === "strong" || e.what === "clean"));
  q = go(8, (t) => (t < 2 ? H(0, 1) : H(0, 0, 0, 1))); assert(q.c.forward < -3 && q.c.forward > -7, "backwards " + q.c.forward); q = go(100, () => H(0, 0)); assert(q.r.over && q.o.filter((e) => e.what === "end").length === 1);
  for (let n = 0; n < 200; n++) { const c = new Car(0, 0, rnd() * 6); let h = H(0, 1); for (let i = 0; i < 900; i++) { if (rnd() < 0.05) h = H(Math.floor(rnd() * 3) - 1, rnd() < 0.7, rnd() < 0.3, rnd() < 0.2); c.step(1 / 60, h); assert(isFinite(c.x + c.y + c.head + c.w) && c.speed <= CAR.top + 0.01 && Math.abs(c.w) < 9); } }
  for (let n = 0; n < 300; n++) { const c = new Car(rnd() * 20 - 10, rnd() * 20 - 10, rnd() * 6), b = { x: 0, y: 0, turn: rnd() * 6, w: 16, d: 9 }; c.vx = rnd() * 30; if (hit(c, b) >= 0) { hit(c, b); assert(hit(c, b) < 0.01, "out of the wall"); } }
}
{ // the city
  for (const [x, y] of R.PALMS) assert(!R.ARENAS.some(([a, b]) => Math.abs(x - a) < 68 && Math.abs(y - b) < 68), "a palm in a place for drifting"); for (const [x, y] of R.HOUSES) assert(!R.ARENAS.some(([a, b]) => Math.abs(x - a) < 72 && Math.abs(y - b) < 72));
  const d = {}; let way = 0; for (let n = 0; n < 200; n++) { if (!W3.enter(d, -164, 36, 90, 260, rnd)) continue; let was = [d.x, d.y]; for (let t = 0; t < 900 && W3.drive(d, 1 / 30); t++) { way++; assert(Math.hypot(d.x - was[0], d.y - was[1]) < 1); was = [d.x, d.y]; if (way % 7 === 0) assert(!W3.indoors(d.x, d.y, 0), "a car in a house"); } }
}
{ // the paint
  const px = new Uint8Array(400 * 4).fill(255), m = new Uint8Array(400 * 4).fill(255); for (let i = 0; i < 400; i++) px.fill(120 + (i % 80), i * 4, i * 4 + 3); m.fill(0, 0, 40); const red = repaint(px, m, "#8A0F1B"); assert(red[800] > 2 * red[801] && red[800] > 90); assert.deepStrictEqual([...red.slice(0, 4)], [...px.slice(0, 4)], "only where the mask is white"); const black = repaint(px, m, "#0B0C0E"), white = repaint(px, m, "#F3F3F0"); assert(black[801] < 60 && white[801] > 200);
}
for (const k in WORDS) assert(WORDS[k].en && WORDS[k].ar, k);
const mid = (k, W) => { const b = L.PADS[k]; return [b[0] + b[2] / 2, b[1] + b[3] / 2 - (W.full ? 0 : L.LIFT)]; }, centre = (b) => [b[0] + b[2] / 2, b[1] + b[3] / 2];
for (const k in L.PADS) { const b = L.PADS[k]; assert(b[0] >= 20 && b[0] + b[2] <= 1060 && b[1] + b[3] <= 1860 && b[1] + b[3] - L.LIFT <= 1440 && Math.min(b[2], b[3]) >= 150, k); }
const real = Math.random; Math.random = rnd;
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const full of [true, false]) {
  const store = {}, W = boot(build, { aspect, full, store, numbers: true }), has = (n) => W.visible().find((v) => v.name === n), T = W.lens;
  W.run(1.5); assert.deepStrictEqual(W.prints, []); assert.strictEqual(has("GoWord").text, WORDS.go.ar, "Arabic first"); assert.strictEqual(W.swipes, true); assert(!W.pieces().some((p) => p.name === "Mine"));
  W.tap(L.LANG[0], L.LANG[1]); assert.strictEqual(has("GoWord").text, WORDS.go.en); W.tap(...L.TIMES[2]); assert.strictEqual(T.time, "night"); W.tap(L.CARDS.x + 90 + 4 * L.CARDS.step, L.CARDS.y + 60); W.tap(L.COLOURS.x + 5 * L.COLOURS.step, L.COLOURS.y); W.run(0.5); assert.strictEqual(T.choice * 10 + T.paint, 45); assert(has("Photo").tex.own, "painted"); assert.strictEqual(T.jobs.length, 0);
  W.tap(...centre(L.GO)); W.run(0.2); assert.strictEqual(T.state, "play"); assert.strictEqual(W.swipes, false); assert(!has("GoWord") && has("Gas") && W.pieces().some((p) => p.name === "Mine"));
  for (const v of W.visible()) if (/^Pad_/.test(v.name)) assert(v.b <= 1 && v.l >= 0 && v.r <= 1, v.name);
  const g = mid("gas", W), l = mid("left", W), h = mid("hand", W), x0 = T.car.x; W.down(...g, 1); W.run(2); assert(Math.hypot(T.car.x - x0) > 6, "drives"); W.down(...l, 2); W.down(...h, 3); W.run(0.6); W.up(0, 0, 3); W.run(2); assert(T.round.points > 50 && T.round.angle > 15, "drifts with three fingers"); for (const n of ["Smoke", "Marks"]) assert(W.pieces().some((p) => p.name === n), n); assert(has("AngleNumber") && has("Pad_gas").tex.file.includes("gas_on"));
  W.move(...mid("right", W), 2); W.step(); assert(T.held("right") && !T.held("left"), "the thumb slides over"); W.up(0, 0, 2); W.up(0, 0, 1); W.step(); assert.deepStrictEqual(T.hands(), { turn: 0, gas: false, brake: false, hand: false });
  for (let t = 0; t < 1500 && T.state === "play"; t++) { if (t % 20 === 0) { const ks = Object.keys(L.PADS); W.down(...mid(ks[Math.floor(rnd() * 5)], W), 10 + (t / 20) % 4); if (rnd() < 0.5) W.up(0, 0, 10 + Math.floor(rnd() * 4)); } W.step(rnd() < 0.05 ? 0.3 : 1 / 30); const tr = W.pieces().reduce((s, p) => s + p.i.length / 3, 0); assert(tr < 70000, "triangles " + tr); assert(W.pieces().length < 110); }
  T.round.points = 500; T.round.left = 0.01; W.run(0.2); assert.strictEqual(T.state, "over"); assert.strictEqual(store.driftksa_best, T.round.points); assert(T.round.points >= 500 && T.round.points < 600); W.tap(...centre(L.RESULT.again)); assert.strictEqual(T.state, "over", "not by the last touch of the round"); W.run(2); assert.strictEqual(has("Record").text, WORDS.fresh.en); assert(!Object.keys(W.on).some((k) => W.on[k]), "quiet"); assert(has("Photo").tex.own && has("CellNumber1").text.endsWith("°") && !W.pieces().some((p) => p.name === "Mine"), "the result"); W.tap(...centre(L.RESULT.cars)); assert.strictEqual(T.state, "menu"); W.tap(...centre(L.GO)); W.run(0.3); assert.strictEqual(T.round.points, 0); assert.deepStrictEqual(W.prints, []);
  const again = boot(build, { store }); assert.strictEqual(again.lens.choice * 10 + again.lens.paint, 45, "keeps the car"); assert.strictEqual(again.lens.record, store.driftksa_best);
}
{ // every car in every paint: the memory stays small, the right picture shows
  const W = boot(build, {}); W.run(1); for (let c = 0; c < 5; c++) for (let p = 0; p < 8; p++) { W.tap(L.CARDS.x + 90 + c * L.CARDS.step, L.CARDS.y + 60); W.tap(L.COLOURS.x + p * L.COLOURS.step, L.COLOURS.y); W.run(0.3); assert(W.visible().find((v) => v.name === "Photo").tex === W.lens.skins[["elantra", "accord", "camry", "shas", "cruiser"][c] + "_cut" + p]); }
  assert(Object.keys(W.lens.skins).length <= 13, "pictures " + Object.keys(W.lens.skins).length); const m = W.visible().find((v) => v.name === "Map"); assert(m);
}
{ const W = boot(build, { pixels: false }); W.run(2); W.tap(...centre(L.GO)); W.run(2); assert(W.visible().length > 10 && W.prints.length > 0, "without pixels the car keeps its own paint"); }
Math.random = real; console.log("all good");
