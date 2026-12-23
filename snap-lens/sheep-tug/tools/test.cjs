// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]);
const L = require(path.join(build, "Assets/Scripts/Layout.js"));
const G = require(path.join(build, "Assets/Scripts/Game.js"));
const { boot } = require("./fake-lens.cjs");
const DT = 1 / 30;

// ---- rules (no Lens API) ----
/** Plays one round; rates = mouth openings per second of face 0 and face 1. */
function round(faces, rates, g = new G.Game()) {
  const out = [], acc = [0, 0];
  for (let i = 0; i < 30 * 60 && g.phase !== "end"; i++) {
    const op = [0, 0];
    if (g.phase === "play") rates.forEach((r, k) => { acc[k] += r * DT; while (acc[k] >= 1) { acc[k]--; op[k]++; } });
    out.push(...g.update(DT, faces, op));
  }
  assert.strictEqual(g.phase, "end");
  return { g, out };
}
let R = round([500, null], [0, 0]);
assert.strictEqual(R.g.winner, "sheep"); assert.strictEqual(R.g.score(), 0);
assert.deepStrictEqual(R.out, ["tick", "tick", "tick", "go", "baa", "lose"]);
const need = [1, 1.5, 2, 2.5, 3, 4, 5].map((r) => [r, round([500, null], [r, 0]).g]);
console.log("openings per second -> winner:", need.map(([r, g]) => `${r}: ${g.winner === "right" ? "player" : "sheep"} (${g.pull.toFixed(2)})`).join(", "));
assert(need[0][1].winner === "sheep" && need[4][1].winner === "right" && need[6][1].winner === "right");
// two players: the higher x is on the right, whatever the face index
R = round([800, 200], [3, 2]); assert.strictEqual(R.g.winner, "right"); assert.strictEqual(R.g.right, 0);
R = round([200, 800], [3, 2]); assert.strictEqual(R.g.winner, "left"); assert.strictEqual(R.g.left, 0); assert.strictEqual(R.g.score(), R.g.chomps.left);
assert(R.out.includes("win") && !R.out.includes("baa"));
// a tie goes on until the next opening
{
  const g = new G.Game(); for (let i = 0; i < 30 * 20; i++) g.update(DT, [800, 200], [0, 0]);
  assert.strictEqual(g.phase, "play"); assert(g.timeLeft() < 1e-6);
  g.update(DT, [800, 200], [1, 1]); assert.strictEqual(g.phase, "play");
  g.update(DT, [800, 200], [0, 1]); assert.strictEqual(g.phase, "end"); assert.strictEqual(g.winner, "left");
}
const run = (g, faces, sec, op = [0, 0]) => { const o = []; for (let i = 0; i < Math.round(sec / DT); i++) o.push(...g.update(DT, faces, op)); return o; };
// the friend comes in during the countdown: count again, two players
{ const g = new G.Game(); run(g, [500, null], 1.5); assert(!g.two); run(g, [300, 800], DT); assert(g.two && g.phase === "count" && g.countDigit() === 3); }
// the friend keeps coming and going during the countdown: only one recount, the round always starts
{ const g = new G.Game(); let back = 0, t = 0; run(g, [500, null], 1);
  for (let k = 0; k < 40 && g.phase !== "play"; k++) for (let i = 0; i < 15 && g.phase !== "play"; i++) {
    const d = g.time; g.update(DT, [500, k % 2 ? null : 800], [0, 0]); t += DT; if (g.phase === "count" && g.time < d) back++; assert(g.phase !== "wait"); }
  assert(g.phase === "play" && back === 1 && t < 3.2, `${back} recounts, ${t} s`); }
// the friend leaves during the countdown: it goes on, against the sheep (whichever face index is left)
{ const g = new G.Game(); run(g, [300, 800], 1.5); assert(g.two); run(g, [300, null], 0.6); assert(g.phase === "count" && !g.two && g.right === 0 && g.time > 2); }
// nobody left during the countdown: wait
{ const g = new G.Game(); run(g, [500, null], 1); run(g, [null, null], 0.6); assert.strictEqual(g.phase, "wait"); }
// the friend comes in during the round: nothing changes, their mouth does not count
{ const g = new G.Game(); run(g, [500, null], 3.2); assert.strictEqual(g.phase, "play"); run(g, [300, 800], 1, [0, 1]); assert(!g.two && g.chomps.left === 0 && g.chomps.right === 0); }
// two players, one leaves: a blink of the tracker is fine, longer goes back to the countdown
{ const g = new G.Game(); run(g, [300, 800], 4); assert(g.two && g.phase === "play"); run(g, [300, null], 0.3); assert.strictEqual(g.phase, "play");
  run(g, [300, null], 0.3); assert(g.phase === "count" && !g.two && g.pull === 0); }
// one player leaves: time and sheep stop, then go on
{ const g = new G.Game(); run(g, [500, null], 5); run(g, [null, null], 1); assert(g.paused); const t = g.time, p = g.pull; run(g, [null, null], 5);
  assert.strictEqual(g.time, t); assert.strictEqual(g.pull, p); run(g, [500, null], 0.1); assert(!g.paused && g.time > t);
  run(g, [null, 500], 0.1, [0, 1]); assert(g.chomps.right > 0, "same player under face index 1"); }

// ---- the real component on a fake runtime ----
const look = (W) => { for (const v of W.visible()) {
  assert(v.t >= 230 / 1920 - 1e-6 && v.b <= 0.75 + 1e-6, `${v.name} leaves the safe zone at ${W.aspect.toFixed(2)}: ${v.t.toFixed(3)}-${v.b.toFixed(3)}`);
  if (v.name !== "Rope") assert(v.l >= -1e-6 && v.r <= 1 + 1e-6, v.name + " leaves the screen");
} };
const has = (W, n) => W.visible().find((v) => v.name === n);
const file = (W, n) => path.basename(has(W, n).file, ".png");
function play(W, every) { // every[i] = frames between openings of face i
  for (let i = 0; i < 30 * 40 && W.lens.game.phase !== "end"; i++) {
    if (W.lens.game.phase === "play") every.forEach((n, k) => { if (n && i % n === 0) W.chomp(k); });
    W.step(DT); look(W);
    if (W.lens.game.phase === "play") assert.strictEqual(!!has(W, "Hint"), !W.lens.game.two, "small hint only against the sheep");
  }
  W.step(DT); look(W);
  assert.strictEqual(W.lens.game.phase, "end");
}
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21]) {
  let W = boot(build, { aspect });
  W.step(DT); look(W); assert(file(W, "Hint") === "hint_0" && has(W, "Sheep"));
  W.found(0); play(W, [8]);
  assert.strictEqual(file(W, "Sheep"), "sheep_lose");
  const c = has(W, "Crown"); assert(Math.abs((c.l + c.r) / 2 - 0.5) < 0.01, "crown over the head");
  W.gone(0); W.step(DT); assert(has(W, "Crown"), "crown stays without a face"); W.found(0);
  // replay: only its own button
  W.tap(0.5, 0.3); assert.strictEqual(W.lens.game.phase, "end");
  const b = has(W, "Replay"); W.tap((b.l + b.r) / 2, (b.t + b.b) / 2); assert.strictEqual(W.lens.game.phase, "wait");
  W.sounds.length = 0; play(W, []); assert.strictEqual(file(W, "Sheep"), "sheep_win"); assert.deepStrictEqual(W.sounds.slice(-2), ["baa", "lose"]);
  // two faces, face 1 on the right of the screen and faster
  W = boot(build, { aspect }); W.pose[0].x = -7; W.pose[1].x = 7; W.pose[0].z = W.pose[1].z = -60;
  W.found(0); W.step(DT); W.found(1); play(W, [12, 8]);
  assert(!has(W, "Sheep") && has(W, "GripFriend"));
  assert.strictEqual(W.lens.game.winner, "right"); assert.strictEqual(W.lens.game.right, 1);
  const k = has(W, "Crown"); assert((k.l + k.r) / 2 > 0.55, "crown over the winner");
}
for (const b of L.tapBoxes()) assert(b.y >= L.SAFE_TOP && b.y + b.h <= L.SAFE_BOTTOM);
{ const W = boot(build, { demo: true, withHead: false }); for (let i = 0; i < 900 && W.lens.game.phase !== "end"; i++) W.step(DT); assert.strictEqual(W.lens.game.winner, "right"); console.log("demo wins with", W.lens.game.chomps.right); }
assert(boot(build, { withHead: false }).prints.some((s) => s.includes("Head Binding")));

{ const W = boot(build); assert.strictEqual(W.touch.touchBlocking, true); assert.deepStrictEqual(W.touch.exceptions, { TouchTypeSwipe: true }); assert.deepStrictEqual(W.prints, []); }

let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
