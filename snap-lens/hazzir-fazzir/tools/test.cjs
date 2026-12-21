// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path");
const fs = require("fs");
const assert = require("assert");
const dir = path.resolve(process.argv[2], "Assets/Scripts");
const D = require(path.join(dir, "RiddleData.js"));
const Q = require(path.join(dir, "Quiz.js"));
const L = require(path.join(dir, "Layout.js"));
const A = require(path.join(dir, "ArabicText.js"));
const root = path.resolve(__dirname, "..");

// ---- riddles ----
console.log("riddles", D.RIDDLES.length);
assert(D.RIDDLES.length >= 50, "need 50+ riddles");
assert.strictEqual(new Set(D.RIDDLES.map((r) => r.q)).size, D.RIDDLES.length, "duplicate question");
const answers = D.RIDDLES.map((r) => r.a[0]);
const dupAns = answers.filter((a, i) => answers.indexOf(a) !== i);
console.log("answers used twice (ok if the riddles differ):", dupAns.join("، ") || "none");
let longest = "";
for (const r of D.RIDDLES) {
  assert.strictEqual(r.a.length, 4, "4 choices: " + r.q);
  assert.strictEqual(new Set(r.a).size, 4, "same choice twice: " + r.q);
  for (const a of r.a) {
    assert(Array.from(a).length <= 14, "choice too long: " + a);
    if (a.length > longest.length) longest = a;
  }
  assert(Array.from(r.q).length <= 70, "question too long: " + r.q);
  const all = r.q + r.a.join("");
  assert(!/[\u064B-\u0650\u0652\uD800-\uDFFF]/.test(all), "no tashkeel/emoji in riddles: " + r.q);
}
console.log("longest choice:", longest);

// ---- rounds ----
const seen = {};
const rounds = [];
for (let k = 0; k < 5; k++) rounds.push(Q.makeRound(Math.random, seen));
for (const round of rounds) {
  assert.strictEqual(round.length, D.ROUND_SIZE);
  assert.strictEqual(new Set(round.map((q) => q.id)).size, D.ROUND_SIZE, "riddle twice in a round");
  for (const q of round) {
    assert.strictEqual(q.options[q.correct], D.RIDDLES[q.id].a[0], "correct answer lost in shuffle");
    assert.deepStrictEqual([...q.options].sort(), [...D.RIDDLES[q.id].a].sort());
  }
}
// first rounds give fresh riddles until the pool runs low
const per = Math.floor(D.RIDDLES.length / D.ROUND_SIZE);
const firstIds = rounds.slice(0, per).flatMap((r) => r.map((q) => q.id));
assert.strictEqual(new Set(firstIds).size, firstIds.length, "riddles repeated too early");
// the right answer lands on every button about equally
const pos = [0, 0, 0, 0];
for (let i = 0; i < 4000; i++) pos[Q.makeRound(Math.random, {})[0].correct]++;
console.log("correct answer position /4000:", pos);
for (const n of pos) assert(n > 800 && n < 1200);

// ---- ranks ----
const want = ["r0", "r0", "r0", "r0", "r1", "r1", "r1", "r2", "r2", "r3", "r4"];
for (let s = 0; s <= 10; s++) assert.strictEqual(Q.rankFor(s).id, want[s], "rank for " + s);
assert.strictEqual(Q.scoreLabel(7), "٧ من ١٠");
assert.strictEqual(Q.progressLabel(9), "سؤال ١٠ من ١٠");

// ---- safe zone ----
// stage y -> screen fraction, on a 16:9 phone (stage fills it) and a tall 19.5:9 phone (bands top & bottom)
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21]) {
  const screenH = L.STAGE_W / aspect; // in stage pixels, full width
  const band = Math.max(0, (screenH - L.STAGE_H) / 2);
  for (const b of L.tapBoxes()) {
    const top = (b.y + band) / screenH, bottom = (b.y + b.h + band) / screenH;
    assert(b.y >= L.SAFE_TOP && b.y + b.h <= L.SAFE_BOTTOM, "outside SAFE_TOP/BOTTOM: " + JSON.stringify(b));
    assert(top >= 0.12 && bottom <= 0.75, `tap box in Snapchat zone at aspect ${aspect.toFixed(3)}: ${top.toFixed(3)}-${bottom.toFixed(3)}`);
  }
}
// everything important (cards, hud) stays out of the top 12% too
for (const b of [L.GAME.hud, L.START.card, L.RESULT.card]) assert(b.y / L.STAGE_H >= 0.12, "too high: " + JSON.stringify(b));
console.log("safe zone ok on 16:9, 19.5:9 and 21:9");

// ---- files & size ----
const need = ["start", "start_btn", "again_btn", "hud", "white", "card", "ans", "ans_ok", "ans_bad",
  "fb_ok", "fb_bad", "fb_time", "result", ...D.RANKS.map((r) => "rank_" + r.id)];
let bytes = 0;
for (const n of need) bytes += fs.statSync(path.join(root, "Assets/Textures", n + ".png")).size;
for (const n of ["tap", "right", "wrong", "tick", "end"]) bytes += fs.statSync(path.join(root, "Assets/Audio", n + ".wav")).size;
bytes += fs.statSync(path.join(root, "Assets/Fonts/HazzirTajawal-ExtraBold.ttf")).size;
console.log("lens assets", (bytes / 1024).toFixed(0), "KB");
assert(bytes < 4 * 1024 * 1024 * 0.5, "keep well under 4 MB");
// every texture/sound the script loads exists
const src = fs.readFileSync(path.join(root, "Assets/Scripts/HazzirFazzir.ts"), "utf8");
for (const m of src.matchAll(/requireAsset\("\.\.\/(\w+)\/([\w.]+)"\)/g)) {
  assert(fs.existsSync(path.join(root, "Assets", m[1], m[2])), "missing " + m[1] + "/" + m[2]);
}

// ---- Arabic fallback ----
const v = A.toVisual(D.RIDDLES[0].q, 20);
assert(v.length > 0 && !/[\u0627-\u064A]/.test(v.replace(/[\u0660-\u0669]/g, "")) , "fallback should only use joined forms");
assert(A.toVisual("سؤال ٣ من ١٠", 0).startsWith("١٠ "), "numbers keep their order in fallback");
console.log("\nfallback sample:", v);
console.log("\nALL TESTS PASSED");
