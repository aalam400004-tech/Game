// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]), S = (n) => require(path.join(build, "Assets/Scripts", n + ".js"));
const L = S("Layout"), G = S("Game"), F = S("FaceCut");
const { boot } = require("./fake-lens.cjs");
const DT = 1 / 30;

// ---- the oval cut ----
{
  const w = 200, h = 240, px = new Uint8Array(w * h * 4).fill(90); F.ovalAlpha(px, w, h, 0.4, 0.45);
  const a = (x, y) => px[(y * w + x) * 4 + 3];
  assert(a(0, 0) === 0 && a(199, 239) === 0 && a(100, 5) === 0 && a(100, 120) === 255 && a(100, 20) === 255 && a(15, 120) === 0 && a(30, 120) === 255);
  assert.strictEqual(px[0], 90, "colours stay");
  F.ovalAlpha(px, w, h, 0.4, 0.3, 0.5, 0.65); assert(a(100, 90) === 255 && a(100, 70) === 0 && a(100, 220) === 255, "moves up");
}

// ---- the flick ----
const flick = (step, frames, hz = 30, side = 0) => { const s = new G.Swipe(); s.begin(1, 0, 500, 1300); for (let i = 1; i <= frames; i++) s.move(1, i / hz, 500 + side * i, 1300 - i * step); return s.end(1, frames / hz, 500 + side * frames, 1300 - frames * step); };
assert.strictEqual(flick(0, 5), -1, "a tap"); assert.strictEqual(flick(-100, 4), -1, "down"); assert.strictEqual(flick(20, 5), -1, "too short");
assert.strictEqual(flick(30, 4, 30, 200), -1, "sideways"); assert.strictEqual(flick(300, 3), 1, "very fast");
assert(flick(60, 5) > 0 && flick(60, 5) < flick(120, 5) && flick(120, 5) < 1);
assert(Math.abs(flick(100, 6, 30) - flick(50, 12, 60)) < 0.05, "the same on 30 and 60 frames");
{ // hold for a second, then flick: only the flick counts
  const s = new G.Swipe(); s.begin(1, 0, 500, 1300); for (let t = DT; t < 1; t += DT) s.move(1, t, 500, 1300); for (let i = 1; i <= 4; i++) s.move(1, 1 + i * DT, 500, 1300 - i * 150);
  assert(s.end(1, 1 + 4 * DT, 500, 700) > 0.4);
  s.begin(1, 5, 500, 1300); s.move(2, 5.1, 500, 300); assert(s.dy === 0 && s.end(2, 5.2, 500, 300) === -1, "a second finger does nothing");
  s.begin(1, 9, 500, 1300); s.move(1, 9.2, 500, 800); for (let t = 9.2; t < 10; t += DT) s.move(1, t, 500, 800); assert.strictEqual(s.end(1, 10, 500, 800), 0, "dragged up, held and let go: the weakest throw");
  s.begin(1, 20, 500, 1300); for (let i = 1; i <= 4; i++) s.move(1, 20 + i * DT, 500, 1300 - i * 150); assert(s.end(1, 20 + 8 * DT, 500, 700) > 0.4, "a short stop before the finger leaves keeps the power");
  s.begin(1, 30, 500, 1300); s.move(1, 30.1, 500, 700); s.move(1, 30.4, 500, 1250); assert.strictEqual(s.end(1, 30.5, 500, 1250), -1, "pulled back down: no throw");
}

// ---- the distance ----
for (const [p, luck, m] of [[0, 0, 10], [0, 1, 11], [1, 0, 135], [1, 1, 150], [0.5, 0.5, 80]]) { const t = new G.Toss(); t.launch(p, luck); assert.strictEqual(t.metres, m); }
for (const dt of [1 / 60, 1 / 30, 0.1]) for (const p of [0, 0.4, 1]) {
  const t = new G.Toss(), out = t.launch(p, 0.5); let prev = 0;
  assert.deepStrictEqual(t.launch(1, 1), [], "one throw at a time");
  for (let s = 0; !t.canReplay(); s += dt) { assert(s < 7); out.push(...t.update(dt)); const m = t.sofar(); assert(m >= prev && m <= t.metres + 1e-9); prev = m; }
  assert.deepStrictEqual(out, ["whoosh", "hit", "wind", "land", "result"]); assert.strictEqual(t.sofar(), t.metres);
  t.replay(); assert.strictEqual(t.phase, "wait");
}

// ---- the real component on a fake runtime ----
const has = (W, n) => W.visible().find((v) => v.name === n);
const pic = (W, n) => path.basename(has(W, n).file).split(".")[0];
const look = (W) => {
  const V = W.visible(), covers = (v) => v.t <= 1e-6 && v.b >= 1 - 1e-6 && v.l <= 1e-6 && v.r >= 1 - 1e-6;
  assert(V.some((v) => /^(Sky|Majlis|Land)$/.test(v.name) && covers(v)), "the art covers the camera");
  if (has(W, "Majlis") && !has(W, "Live")) assert(has(W, "Patch"), "nothing behind the hole");
  for (const v of V) if (/^(Digit|Replay)/.test(v.name)) assert(v.t >= 225 / 1920 && v.b <= 0.75 && v.l >= 0 && v.r <= 1, v.name + " leaves the safe zone " + [v.t, v.b]);
  if (has(W, "Sky")) for (const n of ["City", "Ground"]) { const T = V.filter((v) => v.name.startsWith(n)).sort((a, b) => a.l - b.l); assert(T[0].l <= 1e-6 && T[2].r >= 1 - 1e-6 && T[0].r > T[1].l && T[1].r > T[2].l, n + " has a gap"); assert(n === "City" || W.aspect < 0.5 || T[0].b >= 1); }
  if (has(W, "Head")) { const h = has(W, "Head"), r = has(W, "Ring"); assert(Math.abs(h.l + h.r - r.l - r.r) < 1e-6 && Math.abs(h.t + h.b - r.t - r.b) < 1e-6 && h.deg === r.deg, "ring around the head"); }
};
const wait = (W, s) => { for (let t = 0; t < s - 1e-6; t += DT) { W.step(DT); look(W); } };
const until = (W, p) => { for (let i = 0; W.lens.toss.phase !== p; i++) { assert(i < 300); W.step(DT); look(W); } };
for (const aspect of [3 / 4, 9 / 16, 9 / 19.5, 9 / 21]) {
  const W = boot(build, { aspect });
  wait(W, 0.5); assert(has(W, "Patch") && pic(W, "Head") === "head_default" && has(W, "Finger")); assert.strictEqual(W.touch.touchBlocking, true); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, false);
  W.fire("FaceFoundEvent"); W.step(); assert(has(W, "Live") && !has(W, "Head") && !has(W, "Patch")); assert.strictEqual(W.visible()[0].name, "Live");
  W.down(540, 1300); W.step(); W.up(540, 1300); assert.strictEqual(W.lens.toss.phase, "wait", "a tap");
  W.down(540, 1600); for (let i = 1; i < 5; i++) W.move(540, 1600 - i * 200); W.up(540, 800); assert.strictEqual(W.lens.toss.phase, "wait", "from Snapchat's own area");
  W.down(540, 1300); W.move(300, 1200); W.step(); const p = has(W, "Pillow"); assert((p.l + p.r) / 2 < 0.48 && !has(W, "Finger"), "the pillow follows the finger"); W.up(540, 1250);
  W.flick(130); assert.strictEqual(W.lens.toss.phase, "throw"); assert.deepStrictEqual(W.sounds, ["whoosh"]);
  W.step(); assert.strictEqual(W.copies, 1); const still = W.lens.still; assert(still && still.pixels[3] === 0 && still.pixels[(128 * 256 + 128) * 4 + 3] === 255);
  W.fire("FaceLostEvent"); // the camera moves away right after the throw
  until(W, "hit"); W.step(); assert.strictEqual(pic(W, "Head"), "still"); until(W, "fly"); wait(W, 1); assert.strictEqual(pic(W, "Head"), "still"); assert(W.lens.sounds.wind.isPlaying());
  W.flick(200); assert.strictEqual(W.lens.toss.phase, "fly"); until(W, "land"); assert(!W.lens.sounds.wind.isPlaying()); W.step(); W.down(540, 1340); assert.strictEqual(W.lens.toss.phase, "land", "too early");
  wait(W, 1.3); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, true); assert(has(W, "Replay") && has(W, "Digit1")); assert.strictEqual(W.copies, 1);
  W.down(100, 1340); assert.strictEqual(W.lens.toss.phase, "land"); W.down(540, 1340); assert.strictEqual(W.lens.toss.phase, "wait"); W.up(540, 1340); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, false);
  W.step(); assert(has(W, "Patch") && !has(W, "Finger")); W.flick(130); until(W, "hit"); W.step(); assert.strictEqual(pic(W, "Head"), "head_default", "nobody there: the drawn head"); assert.deepStrictEqual(W.prints, []);
}
{ // digits show the distance
  const W = boot(build); W.flick(400); until(W, "land"); wait(W, 1.5); const n = String(W.lens.toss.metres); assert.strictEqual(n.length, 3);
  assert.strictEqual([0, 1, 2, 3].map((i) => pic(W, "Digit" + i).slice(6)).join(""), n + "m");
}
{ const W = boot(build, { cut: false }); W.fire("FaceFoundEvent"); W.step(); W.flick(130); until(W, "fly"); W.step(); assert.strictEqual(pic(W, "Head"), "head_default"); assert.strictEqual(W.prints.length, 2, "both ways tried"); }
{ const W = boot(build, { face: null }); W.fire("FaceFoundEvent"); W.step(); assert(has(W, "Patch")); assert(W.prints[0].includes("Face Crop Texture")); }
{ const W = boot(build, { faceZoom: 0.8 }); assert(Math.abs(W.lens.face.control.textureScale.x - 1.5625) < 1e-9); W.lens.faceUp = 30; W.fire("FaceFoundEvent"); W.step(); const v = has(W, "Live"), R = L.SIT.head; assert(v.l * 1080 < R.x - L.OVAL.rx * R.s && v.r * 1080 > R.x + L.OVAL.rx * R.s && v.t * 1920 < R.y - L.OVAL.ry * R.s && v.b * 1920 > R.y + L.OVAL.ry * R.s, "the crop always covers the hole"); }
{ const W = boot(build, { demo: true }); wait(W, 8); assert.strictEqual(W.lens.toss.phase, "land"); }

let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
