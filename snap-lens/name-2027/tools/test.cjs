// node tools/test.cjs <build dir>: the real MyName2027.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/"), Q = require(S + "Rules.js"), L = require(S + "Layout.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
const kit = (opts) => {
  const W = boot(build, opts), a = W.aspect, band = a < 9 / 16 ? (1080 / a - 1920) / 2 : 0, wide = Math.max(1080, 1920 * a), K = { W }, X = (u) => u * wide - (wide - 1080) / 2, Y = (v) => v * (1920 + 2 * band) - band;
  K.step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; K.find = (n) => W.visible().find((v) => v.name === n); K.on = (n) => !!K.find(n); K.pic = (n) => K.find(n) && path.basename(K.find(n).file, ".png"); K.count = (n) => W.sounds.filter((s) => s === n).length;
  K.box = (v) => ({ x: (X(v.l) + X(v.r)) / 2, y: (Y(v.t) + Y(v.b)) / 2, l: X(v.l), r: X(v.r), t: Y(v.t), b: Y(v.b) }); K.tap = (x, y) => { W.touch("Start", x, y); W.touch("End", x, y); W.step(); };
  K.at = (x, y) => { const k = W.lens.kb; return [540 + (x - 540) * k, 1438 + (y - 1438) * k]; }; K.key = (k) => K.tap(...K.at(k[0], k[1]));
  K.type = (s, gap = 0.1) => { if (W.lens.entry.lang === "en" && /[\u0600-\u06FF]/.test(s)) K.key(L.KEY_LANG); for (const c of s) { if (c === " ") K.key(L.KEY_SPACE); else { const q = L.KEYS[W.lens.entry.lang].find((q) => q[0] === c); K.tap(...K.at(q[1], q[2])); } K.step(gap); } };
  /** the middles of the lights of a mesh */
  K.lights = (n) => { const m = W.meshes().find((q) => q.name === n), out = []; if (m) for (let i = 0; i < m.tris.length; i += 2) { const [p, , q] = m.tris[i]; out.push([X((p[0] + q[0]) / 2), Y((p[1] + q[1]) / 2)]); } return out; };
  return K; };
let most = 0;
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const name of ["SARA", "محمد", "عبد الرحمن", "I"]) for (const background of [null, { mask: true }]) {
  const K = kit({ aspect, background }), { W } = K, him = { x: 500, y: 640, em: 140, open: 0 }, T = W.lens; W.meet(him); K.step(1);
  // the night: with a mask only where the background is, and before everything else. Without one it is a thin one
  assert.strictEqual(K.pic("Night"), background ? "night" : "night_soft"); { const c = W.objects.find((o) => o.name === "NightCamera").comps["Component.Camera"], d = W.objects.find((o) => o.name === "DimCamera").comps["Component.Camera"]; assert.strictEqual(c.maskTexture, background || undefined); assert(!d.maskTexture && d.renderOrder < c.renderOrder && c.enableClearColor === false && c.renderLayer !== d.renderLayer); assert.strictEqual(K.find("Night").layer, c.renderLayer); const n = K.find("Night"); assert(n.l <= 1e-6 && n.r >= 1 - 1e-6 && n.t <= 1e-6 && n.b >= 1 - 1e-6, "the whole screen"); }
  // typing: always English first, an empty name does not start
  assert.strictEqual(K.pic("Keyboard"), "kb_en"); K.key(L.KEY_SPACE); K.key(L.KEY_GO); assert.strictEqual(T.show.state, "type"); assert(!K.on("Plate") && !W.text()); K.type(name); assert.strictEqual(W.text().text, name); assert(K.on("Plate")); assert(K.box(K.find("Plate")).t + 40 > T.face.lip - 60);
  // the rocket waits under the chin, and flies when the mouth opens
  K.key(L.KEY_GO); assert.strictEqual(T.show.state, "aim"); assert(!K.on("Keyboard") && !W.text() && K.on("Rocket")); assert.strictEqual(K.count("fuse"), 1); K.step(0.4); assert(K.box(K.find("Rocket")).t > T.face.lip); assert.strictEqual(T.show.state, "aim"); him.open = 0.5; K.step(0.1); him.open = 0; assert.strictEqual(T.show.state, "fly"); assert(W.stops.includes("fuse")); assert.strictEqual(K.count("launch"), 1); K.step(0.2); assert(K.lights("Rays").length > 0);
  // the name bursts out of the middle and stands where the rules want it, then the year
  K.step(0.35); assert.strictEqual(T.show.state, "sky"); assert(K.on("Boom") && K.on("Glow") && !K.on("Rocket")); assert.strictEqual(K.count("boom"), 1); K.step(1.6); assert.strictEqual(K.count("year"), 1); assert.strictEqual(K.count("shot"), 0);
  const w = T.words, got = K.lights("Words"), want = [...w.year.lights, ...w.name.lights]; assert.strictEqual(got.length, want.length); want.forEach((l, i) => { near(got[i][0], l.x, 1, "light x"); near(got[i][1], l.y, 1, "light y"); assert(l.x > 40 && l.x < 1040 && l.y > 230 && l.y < 1440, "on the screen"); });
  assert(K.on("Again") && K.on("Mouth")); assert(K.box(K.find("Again")).b <= 1460);
  // an open mouth: a ball out of the mouth, a burst behind the person, and the hint goes
  him.open = 0.5; K.step(0.1); assert.strictEqual(K.count("shot"), 1); assert(!K.on("Mouth")); K.step(0.5); assert(K.lights("Fireworks").length > 0); assert.strictEqual(W.meshes().find((m) => m.name === "Fireworks").layer, K.find("Night").layer); him.open = 0; const b = W.sounds.filter((s) => s.startsWith("burst")).length; K.tap(200, 700); assert.strictEqual(W.sounds.filter((s) => s.startsWith("burst")).length, b + 1);
  most = Math.max(most, W.meshes().reduce((s, m) => s + m.tris.length * 2, 0));
  // another name: empty and in English again, also after Arabic
  K.step(1.5); K.tap(540, 1376); assert.strictEqual(T.show.state, "type"); assert.strictEqual(K.count("again"), 1); assert.strictEqual(K.pic("Keyboard"), "kb_en"); assert(!W.text() && W.meshes().length === 0); assert.strictEqual(T.entry.text, "");
  // nobody there: it goes by itself within two seconds. Taps start it too
  W.lose(); K.step(0.5); K.type("A"); K.key(L.KEY_GO); K.step(1.9); assert.strictEqual(T.show.state, "sky"); K.step(1); assert(!K.on("Mouth") && K.lights("Words").length > 0); K.step(3); K.tap(540, 1376); K.type("B"); K.key(L.KEY_GO); K.tap(300, 300); assert.strictEqual(T.show.state, "fly"); assert.deepStrictEqual(W.prints, []);
}
// every key; the longest name; a near face with a small keyboard; the checkboxes
{ const K = kit({}), { W } = K; K.step(0.3); for (const l of ["en", "ar"]) { for (const q of L.KEYS[l]) { K.tap(q[1] + q[3] / 2 - 2, q[2] + q[4] / 2 - 2); assert.strictEqual(W.lens.entry.text, q[0]); K.key(L.KEY_DELETE); } K.key(L.KEY_LANG); } K.type("MMMMMMMMMMMMMM", 0); assert.strictEqual(W.lens.entry.letters, 12); }
{ const K = kit({ numbers: true, fallback: true }), { W } = K, me = { x: 540, y: 800, em: 260, open: 0 }; W.meet(me); K.step(1.5); assert(W.lens.kb < 1); K.type("محمد"); assert(/[\uFE80-\uFEFC]/.test(W.text().text)); K.key(L.KEY_GO); K.step(3); assert.deepStrictEqual(W.prints, []);
  let seed = 5; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 2500; i++) { if (i % 90 === 40) W.lose(); if (i % 90 === 50) W.meet(me); me.open = rnd() * 0.7; if (rnd() < 0.3) W.touch("Start", rnd() * 1080, rnd() * 1920); W.step(1 / 12); most = Math.max(most, W.meshes().reduce((s, m) => s + m.tris.length * 2, 0)); } assert.deepStrictEqual(W.prints, []); assert(W.lens.label.text.split("\n").every((t) => t.length < 34)); }
console.log("all good, most corners:", most);
