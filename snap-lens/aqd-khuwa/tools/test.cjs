// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]), S = (n) => require(path.join(build, "Assets/Scripts", n + ".js"));
const C = S("Contract"), T = S("Texts"), L = S("Layout"), A = S("ArabicText");
const { boot } = require("./fake-lens.cjs");

// ---- words ----
assert(T.CLAUSES.length >= 6 && new Set(T.CLAUSES).size === T.CLAUSES.length);
for (const c of T.CLAUSES) assert.strictEqual(c.split("{ن}").length, 2, "كل بند فيه {ن} مرة وحدة: " + c);
assert.strictEqual(A.toVisual("نسبة ٨٧٪", 0).split(" ")[0], "٪٨٧");
// Texts.ts is the same list as the approved DESIGN.md
const design = [...fs.readFileSync(path.join(__dirname, "../DESIGN.md"), "utf8").matchAll(/^\s+\d+\.\s+(.*\{ن\}.*)$/gm)].map((m) => m[1].trim());
assert.deepStrictEqual(T.CLAUSES, design, "Texts.ts and DESIGN.md differ");

// ---- result ----
const names = ["فهد", "سعد", "نورة", "سارة", "أحمد", "عبدالله", "ريم", "خالد", "لمى", "تركي", "هند", "ماجد", "شهد", "علي", "آمنة", "بدر"];
const percents = [], stamps = [0, 0, 0], used = {};
for (const a of names) for (const b of names) {
  const r = C.makeContract(a, b);
  assert.deepStrictEqual(C.makeContract(b, a), r, "order must not matter");
  assert.deepStrictEqual(C.makeContract(" " + a, b + " "), r);
  assert(r.percent >= 41 && r.percent <= 100);
  assert.strictEqual(r.stamp, r.percent < 60 ? 0 : r.percent < 90 ? 1 : 2);
  assert.strictEqual(new Set(r.clauses).size, 3);
  if (a !== b) for (const n of [a, b]) assert(r.clauses.some((c) => c.includes(n)), "both names appear");
  assert(!r.clauses.join().includes("{"));
  percents.push(r.percent); stamps[r.stamp]++;
  T.CLAUSES.forEach((c, i) => { if (r.clauses.some((x) => x.startsWith(c.split("{ن}")[0]) && x.endsWith(c.split("{ن}")[1]))) used[i] = 1; });
}
console.log("percent", Math.min(...percents), "-", Math.max(...percents), "stamps", stamps, "clauses used", Object.keys(used).length, "/", T.CLAUSES.length);
assert(stamps.every((n) => n > 0) && Object.keys(used).length === T.CLAUSES.length);
const p1 = C.makeContract("أحمد", "نورة").percent, p2 = C.makeContract("احمد", "نوره").percent;
assert.strictEqual(p1, p2, "spelling variants");
// one person's clauses stay theirs, however the other one spells or orders it
assert.deepStrictEqual(C.makeContract("$&", "سعد").clauses.filter((c) => c.includes("{")), []);

// ---- the real component on a fake runtime ----
const key = (W, ch) => W.tapBox(ch === " " ? L.KB.space : L.keyRects().find((k) => k.key === ch));
const type = (W, s) => { for (const ch of s) { key(W, ch); W.step(); } };
const text = (W, n) => W.visible().find((v) => v.name === n).text;
const safe = (W) => { for (const v of W.visible()) assert(v.t >= 0.12 - 1e-6 && v.b <= 0.75 + 1e-6 && v.l >= 0 && v.r <= 1, `${v.name} leaves the safe zone at ${W.aspect.toFixed(2)}: ${v.t.toFixed(3)}-${v.b.toFixed(3)}`); };
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21]) {
  const W = boot(build, { aspect });
  W.step(); safe(W);
  // empty names do not go through
  W.tapBox(L.KB.action); assert.strictEqual(W.lens.names.active, 0);
  type(W, " فهد"); assert.deepStrictEqual(W.lens.names.value, ["فهد", ""]);
  W.tapBox(L.KB.action); assert.strictEqual(W.lens.names.active, 1);
  W.tapBox(L.KB.action); assert.strictEqual(W.lens.contract, null);
  type(W, "سسعد"); W.tapBox(L.KB.backspace); W.tapBox(L.KB.backspace); type(W, "ععععععععععععععععع");
  assert.strictEqual(W.lens.names.value[1].length, 12, "12 letters at most");
  for (let i = 0; i < 20; i++) W.tapBox(L.KB.backspace);
  assert.strictEqual(W.lens.names.value[1], "");
  type(W, "سعد"); W.now += 1; W.step(); safe(W);
  // back to field 1, erase it, sign from field 2: refused, and field 1 is active again
  W.tapBox(L.INPUT.field1); for (let i = 0; i < 3; i++) W.tapBox(L.KB.backspace);
  W.tapBox(L.INPUT.field2); W.tapBox(L.KB.action);
  assert.strictEqual(W.lens.contract, null); assert.strictEqual(W.lens.names.active, 0);
  type(W, "فهد"); W.tapBox(L.KB.action); W.sounds.length = 0; W.tapBox(L.KB.action);
  assert(W.lens.contract);
  // the button does nothing before it shows
  W.step(1); W.tapBox(L.CONTRACT.again); assert(W.lens.contract);
  for (let t = 1; t < 6; t += 1 / 30) W.step();
  assert.deepStrictEqual(W.sounds, ["tap", "line", "line", "line", "stamp", "cheer"]);
  safe(W);
  const want = C.makeContract("فهد", "سعد");
  assert.strictEqual(text(W, "Percent"), "نسبة الخوّة " + C.arNum(want.percent));
  // the sign is a Text of its own, on the left of the number and touching it
  { const at = (n) => W.visible().find((v) => v.name === n), s = at("PercentSign"), p = at("Percent");
    assert(s.text === "٪" && s.align === "flex-end" && p.align === "flex-start" && s.size === p.size);
    assert(s.t === p.t && s.b === p.b && p.l > s.r && (p.l - s.r) * 1080 < 12); }
  assert.strictEqual(text(W, "Names"), "فهد  ×  سعد");
  want.clauses.forEach((c, i) => assert.strictEqual(text(W, "Clause" + i), c));
  assert(W.visible().find((v) => v.name === "Stamp").file.endsWith(`stamp_${want.stamp}.png`));
  W.tapBox(L.CONTRACT.again); W.step();
  assert.strictEqual(W.lens.contract, null); assert.deepStrictEqual(W.lens.names.value, ["", ""]);
  assert(W.visible().some((v) => v.name === "Keyboard"));
}
// fast typing must not flip the camera: Snapchat gets swipes only, never taps or double taps
{ const W = boot(build); assert.strictEqual(W.touch.touchBlocking, true); assert.deepStrictEqual(W.touch.exceptions, { TouchTypeSwipe: true }); assert.deepStrictEqual(W.prints, []); }
// every key types itself
{ const W = boot(build); for (const k of L.keyRects()) { W.lens.names.clear(); W.tapBox(k); assert.strictEqual(W.lens.names.value[0], k.key); } }
for (const b of L.tapBoxes()) assert(b.y >= L.SAFE_TOP && b.y + b.h <= L.SAFE_BOTTOM);
{ const W = boot(build, { demo: true }); for (let i = 0; i < 300 && !W.lens.contract; i++) W.step(); assert(W.lens.contract, "demo signs"); }
assert(boot(build, { font: null }).prints.some((s) => s.includes("Font")));

let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
