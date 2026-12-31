// node tools/test.cjs <build dir>: the real PopInto2027.ts on a fake Lens Studio, with a clock of its own.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/"), { boot } = require("./fake-lens.cjs"), RealDate = Date;
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
/** from: the time on the phone when the lens opens */
const kit = (from, opts = {}) => {
  const K = {}; let start = +from; global.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(global.Date.now()); } static now() { return Math.round(start + (K.W ? K.W.now * 1000 : 0)); } };
  const W = (K.W = boot(build, opts)), a = W.aspect, band = a < 9 / 16 ? (1080 / a - 1920) / 2 : 0, wide = Math.max(1080, 1920 * a), X = (u) => u * wide - (wide - 1080) / 2, Y = (v) => v * (1920 + 2 * band) - band;
  K.jump = (s) => { start += s * 1000; }; K.step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; K.find = (n) => W.visible().find((v) => v.name === n); K.on = (n) => !!K.find(n); K.pic = (n) => K.find(n) && path.basename(K.find(n).file, ".png"); K.count = (n) => W.sounds.filter((s) => s === n).length;
  K.box = (v) => ({ x: (X(v.l) + X(v.r)) / 2, y: (Y(v.t) + Y(v.b)) / 2, l: X(v.l), r: X(v.r), t: Y(v.t), b: Y(v.b) }); K.tap = (x, y) => { W.touch("Start", x, y); W.touch("End", x, y); W.step(); };
  K.clock = () => [...Array(8)].map((_, i) => (W.text("Clock" + i) || { text: "" }).text).join(""); K.state = () => W.lens.show.state; K.number = () => W.text("Number") && W.text("Number").text; K.mesh = (n) => W.meshes().find((q) => q.name === n);
  return K; };
const zero = +new RealDate(2027, 0, 1);
// long before midnight: the clock is right to the second, nothing bursts, and nothing tells of 2027
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const background of [null, { mask: true }]) {
  const K = kit(zero - 8 * 3600e3 - 5 * 60e3 - 7e3 - 400, { aspect, background }), { W } = K, me = { x: 540, y: 780, em: 145, open: 0, deg: 8 }; W.meet(me); K.step(0.3);
  assert.strictEqual(K.clock(), "08:05:08"); K.step(0.2); assert.strictEqual(K.clock(), "08:05:07"); K.step(1); assert.strictEqual(K.clock(), "08:05:06"); assert.strictEqual(K.pic("Balloon"), "balloon_2026");
  assert(!K.on("Year")); for (const s of ["Night", "Dark", "Glow", "Sign", "Garland"]) assert(K.on(s), s); assert.strictEqual(K.pic("Night"), background ? "night" : "night_soft"); assert.deepStrictEqual(W.sounds, ["night"]); me.open = 0.6; K.step(1); me.open = 0; K.tap(540, 500); K.step(5); assert.strictEqual(K.state(), "wait"); assert.strictEqual(W.sounds.length, 1); assert.strictEqual(W.meshes().length, 0); assert(!K.number());
  const b = K.box(K.find("Balloon")), r = W.lens.show.radius, g = K.box(K.find("Sign")); assert(b.y - r > 220, "out of the top"); assert(b.y + 1.2 * r < me.y - 0.5 * me.em, "eyes free"); assert(g.t > me.y + 1.2 * me.em && g.b < 1440, "clock on the chest"); for (let i = 0; i < 8; i++) { const c = W.text("Clock" + i), q = K.box(c); assert(q.x - 25 > g.l && q.x + 25 < g.r && c.order > K.find("Sign").order, "clock on the sign"); }
  for (const v of W.visible()) if (/^Mini|^Glint/.test(v.name)) { const x = K.box(v).x; assert(x < 250 || x > 830, "face free"); }
  // the phone sleeps: the clock is right again at once. The balloon has grown
  K.jump(7 * 3600); K.step(0.1); assert.strictEqual(K.clock().slice(0, 5), "01:05"); assert(W.lens.show.radius > r + 5);
  // the last ten seconds, and midnight itself
  K.jump(-(Date.now() - (zero - 10500)) / 1000); K.step(0.1); assert.strictEqual(K.state(), "wait"); assert.strictEqual(K.clock(), "00:00:11"); K.step(0.5); assert.strictEqual(K.state(), "count"); assert.strictEqual(K.number(), "10"); assert.strictEqual(K.clock(), ""); assert.strictEqual(K.pic("Balloon"), "balloon"); assert(!K.on("Sign") && W.stops.includes("night"));
  for (let n = 9; n > 0; n--) { K.step(1); assert.strictEqual(K.number(), String(n)); } assert.strictEqual(K.count("tick"), 10); assert.strictEqual(K.count("pop"), 0); while (Date.now() < zero) W.step(); W.step(); assert.strictEqual(K.state(), "year"); near(Date.now(), zero, 70, "right at midnight"); assert.strictEqual(K.count("pop"), 1); assert.strictEqual(K.count("beat"), 1);
  K.step(0.4); assert(K.on("Year") && K.on("Night") && K.mesh("Confetti") && !K.on("Balloon") && !K.number()); assert.strictEqual(K.pic("Night"), background ? "night" : "night_soft"); { const y = K.box(K.find("Year")); near(y.x, 540, 2, "year"); assert(y.y >= 1035 && y.y <= 1245 && y.b < 1440); assert(y.t > me.y + 1.2 * me.em, "under the mouth"); }
  // laughing does not take it away: an open mouth from before, and a short one. A long one after three seconds starts again from 3
  me.open = 0.6; K.step(4); assert.strictEqual(K.state(), "year"); assert(K.count("burst_1") > 1); me.open = 0; K.step(0.2); me.open = 0.6; K.step(0.3); me.open = 0; K.step(0.5); assert.strictEqual(K.state(), "year"); assert(!K.mesh("Confetti")); assert(K.on("Year"));
  me.open = 0.6; K.step(0.6); me.open = 0; assert.strictEqual(K.count("again"), 1); assert(W.stops.includes("beat")); assert(!K.on("Year")); K.step(0.5); assert.strictEqual(K.number(), "3"); K.step(3); assert.strictEqual(K.state(), "year"); assert.strictEqual(K.count("pop"), 2); assert.strictEqual(K.count("tick"), 13); assert.deepStrictEqual(W.prints, []); assert(!W.lens.label);
}
// opened after midnight, a second or a month: 3, 2, 1. Never a clock with zeros
for (const late of [0, 1, 3600, 40 * 86400]) { const K = kit(zero + late * 1000), { W } = K; W.meet({ x: 500, y: 800, em: 150 }); K.step(0.5); assert.strictEqual(K.clock(), ""); assert.strictEqual(K.pic("Balloon"), "balloon"); K.step(0.6); assert.strictEqual(K.number(), "3"); K.step(1); assert.strictEqual(K.number(), "2"); K.step(1); assert.strictEqual(K.number(), "1"); K.step(1); assert.strictEqual(K.state(), "year"); assert.strictEqual(K.count("pop"), 1); }
// opened in the last seconds, and a phone that slept over midnight
{ const K = kit(zero - 4200); K.step(0.1); assert.strictEqual(K.number(), "5"); K.step(4.3); assert.strictEqual(K.state(), "year"); }
{ const K = kit(zero - 60e3); K.step(1); K.jump(3600); K.step(1); assert.strictEqual(K.number(), "3"); }
{ const K = kit(zero - 6e3); K.step(1); K.jump(60); K.step(0.1); assert.strictEqual(K.state(), "year"); }
// nobody there: a touch starts again; and a firework where it touches
{ const K = kit(zero + 1000), { W } = K; K.step(6); const n = W.lens.show.bursts.length; assert.strictEqual(K.state(), "year"); K.step(2.2); K.tap(300, 500); assert.strictEqual(K.count("again"), 1); }
// the switch for testing: before, at and after zero, and TEST on the screen. Without it no word of it
{ const K = kit(zero - 9e6, { testLeft: 12 }); K.step(1); assert(/^TEST 12/.test(K.W.lens.label.text)); assert.strictEqual(K.clock(), "00:00:11"); K.step(11.2); assert.strictEqual(K.state(), "year"); }
{ const K = kit(zero - 9e6, { testLeft: -1, numbers: true }); K.step(1); assert.strictEqual(K.number(), "3"); assert(K.W.lens.label.text.split("\n").every((l) => l.length < 44)); }
assert(/testLeft: number = 0;/.test(require("fs").readFileSync(path.join(__dirname, "../Assets/Scripts/PopInto2027.ts"), "utf8")));
// a long time of anything, near and far faces: always on the screen
{ const K = kit(zero + 1000, { numbers: true }), { W } = K, me = { x: 540, y: 800, em: 150 }; let seed = 7, most = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) { if (i % 90 === 40) W.lose(); if (i % 90 === 50) W.meet(me); if (i % 30 === 0) Object.assign(me, { x: 200 + 700 * rnd(), y: 500 + 600 * rnd(), em: 80 + 200 * rnd(), deg: 60 * rnd() - 30 }); me.open = i % 200 > 160 ? 0.5 : rnd() * 0.3; if (rnd() < 0.1) W.touch("Start", rnd() * 1080, rnd() * 1920); W.step(1 / 15); most = Math.max(most, W.meshes().reduce((s, m) => s + m.tris.length * 2, 0)); const b = K.find("Balloon"); if (b) assert(K.box(b).y > 200); } assert(K.count("pop") > 20); assert.deepStrictEqual(W.prints, []); console.log("all good, most corners:", most); }
