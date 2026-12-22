// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]);
const L = require(path.join(build, "Assets/Scripts/Layout.js"));
const G = require(path.join(build, "Assets/Scripts/Game.js"));
const { boot } = require("./fake-lens.cjs");
const DT = 1 / 30;

// ---- scoring ----
for (const id of L.SHAPES) {
  const s = L.shapePoints(id);
  assert.strictEqual(G.scoreTrail(s, s), 100, id + ": perfect trail");
  assert.strictEqual(G.scoreTrail(s, s.slice(0, 5)), 0, id + ": too short");
  const half = G.scoreTrail(s, s.slice(0, 48));
  assert(half > 45 && half < 65, id + ": half a shape = " + half);
  const scribble = [];
  for (let y = 410; y <= 1150; y += 40) for (let x = 170; x <= 910; x += 14) scribble.push({ x, y });
  const sc = G.scoreTrail(s, scribble);
  console.log(id, "half", half, "scribble everywhere", sc);
  assert(sc < 45, id + ": scribbling must not pay");
}
assert.deepStrictEqual([0, 44, 45, 69, 70, 100].map(G.medalFor), [0, 0, 1, 1, 2, 2]);
assert.strictEqual(G.average([81, 74, 62, 75]), 73);

// ---- game flow (no Lens API) ----
const still = { x: 540, y: 900, pxPerCm: 32 };
const run = (g, nose, sec) => { const out = []; for (let i = 0; i < Math.round(sec / DT); i++) out.push(...g.update(DT, nose)); return out; };
let g = new G.Game();
assert.deepStrictEqual(run(g, null, 2), []);
assert.strictEqual(g.phase, "wait");
assert.deepStrictEqual(run(g, still, 3.2), ["tick", "tick", "tick", "go"]);
assert.strictEqual(g.phase, "draw");
// short tracking drop freezes, a long one restarts the same stage from 3
g.update(DT, { ...still, y: 700 }); run(g, null, 0.2); assert.strictEqual(g.phase, "draw");
run(g, null, 0.5); assert.strictEqual(g.phase, "wait"); assert.strictEqual(g.trail.length, 0); assert.strictEqual(g.stage, 0);
// a player who never moves gets 0 and the game still ends
run(g, still, 60);
assert.strictEqual(g.phase, "end"); assert.deepStrictEqual(g.scores, [0, 0, 0, 0]);
g.restart(); assert.strictEqual(g.phase, "wait"); assert.strictEqual(g.scores.length, 0);
// countdown: 3 s before the first shape, 1.8 s before the others
g = new G.Game();
const counts = [0, 0, 0, 0];
for (let i = 0; i < 30 * 60 && g.phase !== "end"; i++) { g.update(DT, still); if (g.phase === "count") counts[g.stage] += DT; }
counts.forEach((c, i) => assert(Math.abs(c - (i ? 1.8 : 3)) < 0.1, "countdown " + i + " took " + c));
// no shape starts its 5 s while the head is still, only after the player moves (or after START_WAIT)
g = new G.Game();
for (let st = 0; st < 4; st++) {
  while (g.phase !== "draw") g.update(DT, still);
  assert.strictEqual(g.stage, st);
  run(g, still, 2.5);
  assert(!g.started && g.trail.length === 0 && g.drawTime === 0, L.SHAPES[st] + " started without moving");
  run(g, still, 0.7); assert(g.started, "START_WAIT");
  while (g.phase === "draw") g.update(DT, still);
}
// the cursor never leaves the guide box
g = new G.Game(); run(g, still, 3.2);
for (const [dx, dy] of [[9e3, 0], [-9e3, 0], [0, 9e3], [0, -9e3]]) {
  run(g, { ...still, x: 540 + dx, y: 900 + dy }, 0.5);
  const b = L.HUD.guide;
  assert(L.inside({ x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, g.cursor.x, g.cursor.y));
}

// ---- the real component on a fake runtime ----
function play(opts, drive) {
  const W = boot(build, opts);
  W.fire("FaceFoundEvent");
  let maxShown = 0;
  for (let i = 0; i < 30 * 90 && W.lens.game.phase !== "end"; i++) {
    if (drive) drive(W);
    W.step(DT);
    const v = W.visible();
    maxShown = Math.max(maxShown, v.length);
    // the first point drawn stays on screen until the end of the stage
    if (W.lens.game.trail.length > 1 && ["draw", "score"].includes(W.lens.game.phase)) {
      const p = W.lens.game.trail[0], d = W.objects.find((o) => o.name === "Dot0"), a = d.comps["Component.ScreenTransform"].anchors;
      assert(d.enabled && Math.abs(((a.l + a.r) / 2 + 1) * 540 - p.x) < 1, "start of the trail disappeared");
    }
    for (const s of v) assert(s.t >= 0.12 - 1e-6 && s.b <= 0.75 + 1e-6 && s.l >= 0 && s.r <= 1, `${s.name} leaves the safe zone at ${W.aspect.toFixed(2)}: ${s.t.toFixed(3)}-${s.b.toFixed(3)}`);
  }
  assert.strictEqual(W.lens.game.phase, "end");
  return { W, maxShown };
}
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21]) {
  const { W, maxShown } = play({ aspect, demo: true, withHead: false });
  console.log("demo", aspect.toFixed(2), W.lens.game.scores, "most pictures at once:", maxShown);
  assert(W.lens.game.scores.every((s) => s >= 70));
  assert.strictEqual(W.sounds.filter((s) => s === "go").length, 4);
  assert.strictEqual(W.sounds[W.sounds.length - 1], "end");
  // replay button: works on the picture, nothing else on the screen restarts
  const b = W.visible().find((s) => s.name === "Replay");
  W.tap(0.5, 0.3); assert.strictEqual(W.lens.game.phase, "end");
  W.tap((b.l + b.r) / 2, (b.t + b.b) / 2); assert.strictEqual(W.lens.game.phase, "wait");
  const t = L.tapBoxes()[0]; assert(t.y >= L.SAFE_TOP && t.y + t.h <= L.SAFE_BOTTOM);
}
// a head that only TURNS (3D, near and far) can draw every shape: the reach is enough
for (const z of [-30, -45, -65]) for (const aspect of [9 / 16, 9 / 19.5]) {
  let worst = 0;
  const { W } = play({ aspect }, (W) => {
    const G2 = W.lens.game;
    W.head.z = z;
    if (G2.phase !== "draw") { W.head.yaw = W.head.pitch = 0; return; }
    const N = G2.outline.length, p = G2.outline[Math.min(N - 1, Math.floor((G2.drawTime / 5) * N * 1.04))];
    // a player steering by eye: turn a little toward the target every frame
    W.head.yaw += (p.x - G2.cursor.x) * 0.0004;
    W.head.pitch += (p.y - G2.cursor.y) * 0.0004;
    worst = Math.max(worst, Math.abs(W.head.yaw), Math.abs(W.head.pitch));
  });
  console.log(`head turns, ${-z} cm away, aspect ${aspect.toFixed(2)}:`, W.lens.game.scores, "largest turn", Math.round((worst * 180) / Math.PI) + "°");
  assert(worst < 0.62, "needs too much head turning");
  assert(W.lens.game.scores.every((s) => s >= 60));
}
// the cursor goes where the nose goes on the screen: +yaw = screen right, +pitch = screen down
for (const [k, axis] of [["yaw", "x"], ["pitch", "y"]]) for (const v of [0.2, -0.2]) {
  const W = boot(build, {}); W.fire("FaceFoundEvent");
  while (W.lens.game.phase !== "draw") W.step(DT);
  const c0 = W.lens.game.cursor[axis], n0 = W.lens.readNose()[axis];
  W.head[k] = v; for (let i = 0; i < 20; i++) W.step(DT);
  assert(Math.sign(W.lens.game.cursor[axis] - c0) === Math.sign(v) && Math.sign(W.lens.readNose()[axis] - n0) === Math.sign(v), "cursor is reversed: " + k);
}
// setup mistakes give a clear message, not a crash
assert(boot(build, { withHead: false }).prints.some((s) => s.includes("Head Binding")));

// ---- files ----
let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
