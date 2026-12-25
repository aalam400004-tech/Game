// node tools/test.cjs <build dir>: the pen, the show, then the real DoodleWalks.ts on a fake Lens Studio.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const { Ink } = require(S + "Ink.js"), { Show } = require(S + "Show.js"), R = require(S + "Rig.js"), L = require(S + "Layout.js"), { boot } = require("./fake-lens.cjs");
{ // the pen
  const k = new Ink(200, 200, 6, 11), at = (x, y) => [...k.px.subarray(((199 - y) * 200 + x) * 4, ((199 - y) * 200 + x) * 4 + 4)];
  const go = (pts, c) => { k.down(...pts[0], c); for (const p of pts.slice(1)) k.move(...p); k.up(); };
  k.take(); go([[20, 50], [100, 50], [180, 50]], [255, 0, 0]); assert.deepStrictEqual(at(100, 50), [255, 0, 0, 255]); assert.deepStrictEqual(at(100, 59), [255, 255, 255, 255]); assert.strictEqual(at(100, 65)[3], 0); assert(k.filled(180, 50) && !k.filled(100, 150), "y goes down");
  const d = k.take(); assert(d.y > 120 && d.h < 40, "only the changed rows"); assert.strictEqual(k.take(), null);
  go([[100, 10], [100, 62]], [0, 0, 255]); assert.deepStrictEqual(at(100, 50), [0, 0, 255, 255], "new over old"); assert.deepStrictEqual(at(109, 50), [255, 0, 0, 255], "white never covers a colour");
  go([[-50, -50], [400, 400], [90, 90]], [0, 255, 0]); k.clear(); assert(!k.filled(100, 50));
}
const steps = 1 / 30;
for (let n = 0; n < 60; n++) { // the show on random drawings, with and without a head
  const w = 480, h = 510, g = new Uint8Array(w * h); let x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7;
  for (let i = 0; i < 60 + Math.random() * 300; i++) { a += Math.random() - 0.5; x = Math.min(w - 1, Math.max(0, x + 4 * Math.cos(a))); y = Math.min(h - 1, Math.max(0, y + 4 * Math.sin(a))); for (let u = -8; u < 9; u++) for (let v = -8; v < 9; v++) { const X = (x + u) | 0, Y = (y + v) | 0; if (X >= 0 && Y >= 0 && X < w && Y < h) g[Y * w + X] = 1; } }
  const r = R.makeRig(w, h, (X, Y) => g[Y * w + X] === 1, 2); if (!r) continue;
  const s = new Show(r, { x: 60 + r.cx * 2, y: 240 + r.cy * 2, k: 2 / r.scale }), snd = [], seen = new Set(); let head = n % 3 ? { x: 400 + 40 * (n % 6), y: 560, w: 370 } : null, was = null;
  const run = (sec) => { for (let i = 0; i < sec / steps; i++) { snd.push(...s.update(steps, head)); seen.add(s.phase); const p = s.at; assert(isFinite(p.x + p.sole + p.k) && !/null/.test(JSON.stringify(s.pose)));
    if (was) assert(Math.hypot(p.x - was.x, p.sole - was.sole) < (s.phase === "alive" ? 260 : 130), `jumps in ${s.phase} ${JSON.stringify([was, p])}`); was = { ...p };
    if (s.phase === "alive" && s.t > 0.3) { const mid = p.sole - R.standing(r) * p.k; assert(mid - r.halfH * p.k > L.ALIVE_TOP - 3 && p.sole < L.GROUND + 3, "between the mouth and the button"); } if (s.onGround) assert(p.x > 190 && p.x < 890); } };
  run(8); assert.strictEqual(s.phase, "dance"); assert.strictEqual(snd.filter((q) => q === "dance").length, 1); assert(snd.filter((q) => q === "step").length >= 5 && snd[0] === "alive");
  if (head) { assert(!s.onGround && Math.abs(s.at.sole - 560) < 1); head = { ...head, y: 700 }; was = null; run(0.1); }
  head = null; run(2); assert(s.onGround && s.at.k === s.k || Math.abs(s.at.k - s.k) < 0.02, "no head: on the ground"); head = { x: 500, y: 560, w: 360 }; was = null; run(2); assert(!s.onGround, "back on the head"); head = { x: 500, y: 130, w: 360 }; was = null; run(2); assert(s.onGround, "no room above the head");
  assert.strictEqual(snd.filter((q) => q === "dance").length, 1, "the music goes on");
}
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
for (const b of [L.TOOLS.clear, L.TOOLS.done, L.DRAW_AGAIN, ...L.TOOLS.colors]) assert(b[1] - b[2] > L.SAFE.top && b[1] + b[2] <= L.SAFE.bottom);
for (const [i, a] of [L.TOOLS.clear, ...L.TOOLS.colors, L.TOOLS.done].entries()) for (const b of [L.TOOLS.clear, ...L.TOOLS.colors, L.TOOLS.done].slice(i + 1)) assert(near(a, b) >= a[2] + b[2], "buttons do not overlap");
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const landmarks of [true, false]) {
  const W = boot(build, { aspect, landmarks }), on = (n) => W.visible().some((v) => v.name === n), file = (n) => path.basename(W.visible().find((v) => v.name === n).file, ".png"), step = (s) => { for (let i = 0; i < s * 30; i++) W.step(); };
  const line = (...p) => { W.down(...p[0]); W.step(); for (let i = 1; i < p.length; i++) for (let u = 0.2; u <= 1.001; u += 0.2) { W.move(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u); W.step(); } W.up(); W.step(); };
  step(0.5); assert.deepStrictEqual(W.prints, []); assert(on("Hint0") && on("Hand0") && file("Done0") === "btn_done_off"); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, false);
  W.down(884, 1350); W.up(); step(3); assert(!W.lens.show, "nothing to wake up");
  W.down(500, 800); W.up(); step(3); assert(!W.lens.show && !on("Ring0") && !on("Hint0"), "a dot is not enough"); W.down(196, 1350); W.up(); step(0.1); assert(on("Hint0"));
  W.down(464, 1350); W.up(); line([300, 700], [500, 500], [760, 720], [300, 720]); assert.strictEqual(W.lens.color, 1); assert(W.sounds.includes("scribble") && file("Done0") === "btn_done");
  step(1); assert(on("Ring0")); W.down(576, 1350); W.up(); step(1.8); assert(!W.lens.show && on("Ring0"), "a touch starts the wait again"); line([400, 600], [600, 610]); step(1.8); assert(!W.lens.show); step(0.4); assert(W.lens.show, "alive by itself"); assert.strictEqual(W.touch.exceptions.TouchTypeSwipe, true);
  assert(!on("Bar0") && on("Again0")); W.meet({ x: 540, y: 700, w: 340 }); step(8); assert.strictEqual(W.lens.show.phase, "dance"); assert(!W.lens.show.onGround);
  const spot = W.lens.show.at; assert(Math.abs(spot.x - 540) < 3 && Math.abs(spot.sole - (700 + 0.2 * 340 - 0.84 * 340)) < 6, JSON.stringify(spot));
  for (const n of ["Art", "Shoe0", "Shoe1", "Edge3", "Limb0", "Note1"]) assert(on(n), n); assert(!on("Shadow0"));
  W.meet({ x: 540, y: 520, w: 340 }); step(2.5); assert(!W.lens.show.onGround, "a head as high as in most selfies"); assert(aspect > 0.5 || W.lens.show.at.k > 0.9, "a tall phone has room");
  W.lose(); step(2); assert(on("Shadow0")); W.down(540, 1350); W.up(); step(0.2); assert(!W.lens.show && on("Hint0") && !W.lens.ink.filled(250, 235)); assert.deepStrictEqual(W.prints, []);
  line([300, 700], [500, 500], [760, 720]); W.down(884, 1350); W.up(); assert(W.lens.show, "the button"); step(3);
}
{ // a colour after the drawing: it still comes alive by itself; a short stop does not silence the pen
  const W = boot(build), step = (s) => { for (let i = 0; i < s * 30; i++) W.step(); };
  W.step(); W.down(300, 700); for (let i = 0; i < 20; i++) { W.move(300 + i * 20, 700 + i * 5); W.step(); if (i === 9) W.step(0.13); }
  assert.strictEqual(W.sounds.filter((s) => s === "scribble").length, 2); W.up(); step(1); W.down(576, 1350); W.up(); step(1.7); assert(!W.lens.show); step(0.6); assert(W.lens.show, "alive after a colour");
}
console.log("all good");
