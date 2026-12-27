// node tools/test.cjs <build dir>: the real NameEgg.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const Q = require(S + "Rules.js"), L = require(S + "Layout.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`);
const kit = (opts) => {
  const W = boot(build, opts), a = W.aspect, band = a < 9 / 16 ? (1080 / a - 1920) / 2 : 0, wide = Math.max(1080, 1920 * a), K = { W };
  K.step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; K.find = (n) => W.visible().find((v) => v.name === n); K.on = (n) => !!K.find(n); K.pic = (n) => K.find(n) && path.basename(K.find(n).file, ".png"); K.count = (n) => W.sounds.filter((s) => s === n).length;
  K.box = (v) => ({ x: (v.l + v.r) / 2 * wide - (wide - 1080) / 2, y: (v.t + v.b) / 2 * (1920 + 2 * band) - band, l: v.l * wide - (wide - 1080) / 2, r: v.r * wide - (wide - 1080) / 2, t: v.t * (1920 + 2 * band) - band, b: v.b * (1920 + 2 * band) - band });
  K.at = (x, y) => { const k = W.lens.kb; return [540 + (x - 540) * k, 1438 + (y - 1438) * k]; };
  K.tap = (x, y) => { W.touch("Start", x, y); W.touch("End", x, y); W.step(); };
  K.key = (k) => K.tap(...K.at(k[0], k[1])); K.type = (s, gap = 0.1) => { if (W.lens.entry.lang === "en" && /[\u0600-\u06FF]/.test(s)) K.key(L.KEY_LANG); for (const c of s) { if (c === " ") K.key(L.KEY_SPACE); else { const q = L.KEYS[W.lens.entry.lang].find((q) => q[0] === c); assert(q, "no key for " + c); K.tap(...K.at(q[1], q[2])); } K.step(gap); } };
  K.hatch = () => { K.key(L.KEY_EGG); K.step(0.6); for (let i = 0; i < 3; i++) { K.tap(300, 400); K.step(0.25); } K.step(0.3); };
  return K; };
const PET = "creature_", commonName = "محمد", rareName = "سارة"; assert(!Q.creatureOf(commonName).rare && Q.creatureOf(rareName).rare);
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const [name, lang] of [[commonName, "ar"], [rareName, "ar"], ["SARA", "en"], ["عبد الرحمن", "ar"]]) for (const tracking of [false, true]) {
  const K = kit({ aspect, tracking, numbers: tracking }), { W } = K, c = Q.creatureOf(name), pet = PET + Q.CREATURES[c.index]; W.meet({ x: 500, y: 600, em: 137 }); K.step(1);
  // typing: English first, nothing on the plate yet, the egg button refuses an empty name
  assert.strictEqual(W.swipes, true); assert.strictEqual(K.pic("Keyboard"), "kb_en"); assert(K.on("Egg") && !K.on("Plate") && !W.text()); K.key(L.KEY_EGG); K.key(L.KEY_SPACE); assert.strictEqual(W.lens.state, "type"); assert.strictEqual(W.lens.entry.text, "");
  for (const v of ["Keyboard"]) { const b = K.box(K.find(v)); assert(b.t >= 230 && b.b <= 1445 && b.l >= 0 && b.r <= 1080, v); }
  if (lang === "ar") { K.key(L.KEY_LANG); assert.strictEqual(K.pic("Keyboard"), "kb_ar"); }
  const was = W.sounds.length; K.type(name[0], 0.05); assert.deepStrictEqual(W.sounds.slice(was), ["key", "wobble"]); assert(K.on("KeyDown")); assert(K.find("Egg").deg !== 0); K.step(0.3); assert(!K.on("KeyDown")); assert(K.on("Plate")); assert.strictEqual(W.text().text, name[0]);
  K.type(name.slice(1)); assert.strictEqual(W.text().text, name); { const b = K.box(K.find("Plate")), t = K.box(W.text()); near(b.x, 540, 1, "plate"); near(t.x, 540, 1, "name"); assert(b.t + 28 >= W.lens.face.lip, "the plate covers the mouth"); }
  // the egg goes to the middle and cracks by taps
  K.key(L.KEY_EGG); assert.strictEqual(W.lens.state, "arrive"); assert(!K.on("Keyboard") && !W.text()); K.step(0.6); assert.strictEqual(W.lens.state, "crack"); near(K.box(K.find("Egg")).x, 540, 2, "egg"); assert(!K.on("Crack"));
  for (let i = 1; i <= 3; i++) { K.tap(200, 500); assert.strictEqual(K.pic("Crack"), "crack_" + i); assert.strictEqual(K.count("crack_" + i), 1); assert(K.on("TapLines")); if (i < 3) { K.tap(200, 500); assert.strictEqual(W.lens.cracks, i, "a double tap is one crack"); K.step(0.3); assert(!K.on("TapLines")); } }
  K.step(0.35); assert.strictEqual(W.lens.state, "hatch"); assert.strictEqual(K.count("rare"), c.rare ? 1 : 0); assert.strictEqual(K.count("hatch"), c.rare ? 0 : 1); K.step(0.6); assert.strictEqual(K.pic("PetIn"), pet); assert(!K.on("Pet") && K.on("ShellFront") && !K.on("Egg") && K.on("ShellTop") && !W.text());
  assert.strictEqual(K.on("Rays"), c.rare); assert.strictEqual(K.pic("Glow"), c.rare ? "glow_gold" : "glow_white"); K.step(1.2); assert.strictEqual(K.pic("Pet"), pet); assert(!K.on("PetIn") && !K.on("ShellFront")); assert.strictEqual(K.count("squeak"), 1); assert.strictEqual(W.text().text, name); assert(K.pic("Plate").startsWith(c.rare ? "gold_" : "plate_")); { const b = K.box(K.find("Pet")); assert(b.t > 230 && b.b < 1440 && b.l > 60 && b.r < 1020, "the creature is whole " + JSON.stringify(b)); }
  if (tracking) W.shoulder = [820, 900]; K.step(1.1); assert.strictEqual(W.lens.state, "jump"); K.step(1.2); assert.strictEqual(W.lens.state, "dance"); assert.strictEqual(K.count("dance"), 1); assert.strictEqual(K.on("Glow"), c.rare); assert(K.on("Again")); { const b = K.box(K.find("Again")); assert(b.b <= 1470); }
  // the dance goes by the sound, whose clock is not ours; the feet are on the shoulder
  { const P = W.lens.place, w = tracking ? [820, 900 - 0.42 * 137] : [Q.besideFace(500, 600, 137).x, Q.besideFace(500, 600, 137).y]; near(P.x, w[0], 6, "shoulder x"); near(P.y, w[1], 6, "shoulder y"); }
  W.drift = 1.02; K.step(12); near(((W.lens.beat - W.lens.heard) % 4 + 6) % 4 - 2, 0, 0.12, "on the beat"); W.drift = 1; { const b = W.lens.beat; K.step(4); near(W.lens.beat - b, 4, 0.3, "the clock runs on"); }
  let blinks = 0, hops = 0; for (let i = 0; i < 120; i++) { W.step(); if (K.on("Blink")) { blinks++; assert.strictEqual(K.pic("Blink"), "blink_" + Q.CREATURES[c.index]); near(K.find("Blink").deg, K.find("Pet").deg, 1e-9, "blink"); } if (K.find("Pet").deg) hops++; } assert(blinks > 10 && blinks < 40 && hops > 60);
  // tracking that jumps away or goes: the creature goes beside the face, softly
  if (tracking) { W.shoulder = [100, 1500]; let x = W.lens.place.x; for (let i = 0; i < 30; i++) { W.step(); assert(Math.abs(W.lens.place.x - x) < 60); x = W.lens.place.x; } near(x, Q.besideFace(500, 600, 137).x, 8, "beside the face"); W.shoulder = null; K.step(0.5); assert(!W.lens.tracked); }
  // the face moves over: the creature changes sides once, not at every tremble; without a face it stays
  for (let i = 0; i < 60; i++) { W.faces[0] = { x: 560 + 30 * (i % 2 ? 1 : -1), y: 600, em: 100 }; W.step(); assert.strictEqual(W.lens.side, 1); } W.faces[0] = { x: 760, y: 600, em: 100 }; K.step(1.5); assert.strictEqual(W.lens.side, -1); near(W.lens.place.x, 540, 10, "other side"); W.lose(); K.step(1); near(W.lens.place.x, 540, 10, "stays"); assert(K.on("Pet")); W.meet({ x: 500, y: 600, em: 137 });
  K.tap(100, 300); assert.strictEqual(W.lens.state, "dance"); K.tap(540, 1376); assert.strictEqual(W.lens.state, "type"); assert.strictEqual(K.pic("Keyboard"), "kb_" + lang); assert(!W.text() && !K.on("Pet")); assert(W.stops.includes("dance")); assert.deepStrictEqual(W.prints, []); }
// a near face: the keyboard goes under the mouth, and the keys still work where they are seen
for (const [y, em] of [[700, 200], [800, 260], [900, 300]]) { const K = kit({}), { W } = K, m = { x: 540, y, em }; W.meet(m); K.step(1.5); const k = W.lens.kb, lip = W.lens.face.lip; assert(k < 1 && k >= 0.6); K.type("سلمان"); assert.strictEqual(W.text().text, "سلمان"); const b = K.box(K.find("Keyboard")), p = K.box(K.find("Plate")); if (k > 0.63) assert(p.t + 45 * k * 0.62 >= lip - 10, `the plate covers the mouth ${p.t} ${lip}`); near(b.r - b.l, 1058 * k, 1, "keyboard"); near(b.b, 1438 + 4 * k, 1, "bottom");
  { const e = K.box(K.find("Egg")); assert(e.b < b.t + 40, "the egg behind the keyboard"); } let sizes = new Set(); for (let i = 0; i < 60; i++) { W.faces[0] = { ...m, y: y + 6 * Math.sin(i) }; W.step(); sizes.add(W.lens.kb.toFixed(3)); } assert(sizes.size <= 3, "the keys swim"); }
// the tracked shoulder is on the other side of the face than the creature: beside the face, not over it
{ const K = kit({ tracking: true }), { W } = K; W.meet({ x: 760, y: 600, em: 100 }); W.shoulder = [1060, 830]; K.step(2); assert.strictEqual(W.lens.side, -1); assert(!W.lens.tracked); near(W.lens.place.x, 540, 10, "not over the face"); }
// near the camera, the whole creature is on the screen
for (const name of ["نورة", "سارة", "ريم", "محمد"]) for (const x of [430, 540, 640]) { const K = kit({}), { W } = K; W.meet({ x, y: 760, em: 230 }); K.step(1); K.type(name); K.hatch(); K.step(5); assert.strictEqual(W.lens.state, "dance"); W.lens.beat = 0; W.step(); const b = K.box(K.find("Pet")); assert(b.l > 0 && b.r < 1080, name + JSON.stringify(b)); }
// the two people tried in Lens Studio: [face x, y, em, shoulder x, y]. The feet near the top of the shoulder, the cheek stays free
for (const [x, y, em, sx, sy] of [[602, 637, 169, 941, 1070], [548, 715, 153, 873, 1120]]) for (const name of ["محمد", "سارة", "SARA", "M"]) { const K = kit({ tracking: true }), { W } = K; W.meet({ x, y, em }); W.shoulder = [sx, sy]; K.step(1); K.type(name); K.hatch(); K.step(5); const P = W.lens.place; assert(W.lens.tracked); near(P.x, sx, 75, name + " on the shoulder"); near(P.y, sy - 0.42 * em, 5, "feet"); W.lens.beat = 0; W.step(); const b = K.box(K.find("Pet")); assert(b.r < 1080 && b.l > x + 0.6 * em, name + " over the face " + JSON.stringify(b)); }
// typing rules, every key of both keyboards, fast fingers, erasing
{ const K = kit({}), { W } = K; K.step(0.3); for (const l of ["en", "ar"]) { for (const q of L.KEYS[l]) { K.tap(q[1] + q[3] / 2 - 2, q[2] + q[4] / 2 - 2); assert.strictEqual(W.lens.entry.text, q[0]); K.key(L.KEY_DELETE); assert.strictEqual(W.lens.entry.text, ""); } K.key(L.KEY_LANG); } K.key(L.KEY_LANG); K.type("عبدالرحمنمح", 0); assert.strictEqual(W.lens.entry.letters, 10); K.key(L.KEY_DELETE); assert.strictEqual(W.lens.entry.letters, 9); }
// nobody touches: it hatches by itself. Nobody in front of the camera: it works all the same
{ const K = kit({}), { W } = K; K.step(0.3); K.type("نورة "); K.key(L.KEY_EGG); assert.strictEqual(W.lens.typed, "نورة"); K.step(0.5 + 3 * 1.1 + 0.5); assert.strictEqual(W.lens.state, "hatch"); K.step(4); assert.strictEqual(W.lens.state, "dance"); near(W.lens.place.x, L.SHOULDER[0], 1, "default place"); }
// a sound without a position, and one that is cut off: the dance goes on
{ const K = kit({ clock: "none" }), { W } = K; K.type("ا"); K.hatch(); K.step(4.5); const b = W.lens.beat; K.step(2); near(W.lens.beat - b, 2, 0.1, "own clock"); }
{ const K = kit({}), { W } = K; K.type("ا"); K.hatch(); K.step(5); W.lens.sounds.dance.stop(); K.step(1.2); assert.strictEqual(K.count("dance"), 2); }
// a sound that never plays: one try a second, and the creature dances all the same
{ const K = kit({}), { W } = K; K.type("ا"); K.hatch(); W.lens.sounds.dance.play = () => W.sounds.push("dance"); W.lens.sounds.dance.isPlaying = () => false; K.step(4); const b = W.lens.beat, n = K.count("dance"); K.step(5); near(W.lens.beat - b, 5, 0.1, "dances without sound"); assert(K.count("dance") - n <= 5); }
// the letters come apart: the checkbox
{ const K = kit({ fallback: true }), { W } = K; K.type("محمد"); assert(/[\uFE80-\uFEFC]/.test(W.text().text)); K.step(0.2); }
console.log("all good");
