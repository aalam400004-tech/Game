// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), fs = require("fs"), assert = require("assert");
const build = path.resolve(process.argv[2]), S = (n) => require(path.join(build, "Assets/Scripts", n + ".js"));
const L = S("Layout"), { NameEntry } = S("NameEntry");
const { boot } = require("./fake-lens.cjs");
const KEYS = { ar: L.keyRects(L.KEYS_AR), en: L.keyRects(L.KEYS_EN) };

// ---- letters and flowers ----
for (const [lang, abc, count] of [["ar", L.ABC_AR, 29], ["en", L.ABC_EN, 26]]) {
  for (const k of KEYS[lang]) {
    const f = L.flowerIndex(k.key);
    assert(f >= 0 && f < 29 && fs.existsSync(path.join(__dirname, `../Assets/Textures/flower_${f}.png`)), k.key);
  }
  assert.strictEqual(new Set([...abc].map(L.flowerIndex)).size, count, "every letter has its own flower");
  for (const c of abc) assert(KEYS[lang].some((k) => k.key === c), c + " is not on the keyboard");
  for (const a of KEYS[lang]) for (const b of KEYS[lang]) if (a !== b) assert(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
  // no dead spots between two neighbour keys
  for (const k of KEYS[lang]) assert(L.hitKey(KEYS[lang], k.x + k.w + 3, k.y + 10) || !KEYS[lang].some((n) => n.y === k.y && n.x > k.x));
}
assert.strictEqual(L.ANGLES.length, L.MAX_LETTERS); assert.strictEqual(L.LENGTHS.length, L.MAX_LETTERS);

// ---- typing ----
{ const E = new NameEntry();
  assert.strictEqual(E.lang, "en"); assert(!E.type(" "));
  E.type("A"); assert(E.type(" ") && !E.type(" ")); E.trim(); assert.strictEqual(E.text, "A");
  for (let i = 0; i < 20; i++) E.type("B"); assert.strictEqual(E.letters().length, 10); assert(!E.type(" ")); }

// ---- the real component on a fake runtime ----
const key = (W, ch) => W.tapBox(ch === " " ? L.KB.space : KEYS[W.lens.entry.lang].find((k) => k.key === ch));
const type = (W, s) => { for (const ch of s) { key(W, ch); W.step(); } };
const has = (W, n) => W.visible().find((v) => v.name === n);
const pic = (W, n) => path.basename(has(W, n).file, ".png");
const wait = (W, s, each = () => {}) => { for (let t = 0; t < s; t += 1 / 30) { W.step(); each(W); } };
/** Corners of a turned picture, in screen fractions. */
const bounds = (v, W) => {
  const a = (v.deg * Math.PI) / 180, w = v.r - v.l, h = (v.b - v.t) / W.aspect, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const x = (v.l + v.r) / 2, y = (v.t + v.b) / 2, W2 = (w * c + h * s) / 2, H2 = ((w * s + h * c) / 2) * W.aspect;
  return { l: x - W2, r: x + W2, t: y - H2, b: y + H2 };
};
const safe = (W) => { for (const v of W.visible()) {
  if (v.name === "Background") { assert(v.l <= 0 && v.r >= 1 && v.t <= 0 && v.b >= 1, "background covers the screen"); continue; }
  const b = bounds(v, W);
  assert(b.t >= 230 / 1920 - 1e-6 && b.b <= 0.75 + 1e-6 && b.l >= -1e-6 && b.r <= 1 + 1e-6, `${v.name} leaves the safe zone at ${W.aspect.toFixed(2)}: ${JSON.stringify(b)}`);
} };
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21]) for (const [lang, name] of [["en", "SAMIRA NOR"], ["ar", "عبد الرحمن"]]) {
  const W = boot(build, { aspect });
  W.step(); safe(W);
  assert.strictEqual(pic(W, "Keyboard"), "kb_en"); assert.strictEqual(pic(W, "Title"), "title_en"); assert(!has(W, "Bow"));
  if (lang === "ar") { W.tapBox(L.KB.lang); W.step(); }
  assert.strictEqual(pic(W, "Keyboard"), "kb_" + lang); assert.strictEqual(pic(W, "Title"), "title_" + lang);
  W.tapBox(L.KB.ok); W.step(); assert.strictEqual(W.lens.screen, "type", "an empty name does not go on");
  W.sounds.length = 0;
  type(W, name); assert.strictEqual(has(W, "Name").text, name);
  const n = name.replace(/ /g, "").length;
  assert.strictEqual(W.sounds.filter((s) => s === "bloom").length, n);
  assert(has(W, "FlowerName")); wait(W, 1.2, safe); assert(!has(W, "FlowerName"));
  assert.strictEqual(W.visible().filter((v) => /^Flower\d/.test(v.name)).length, n);
  [...name.replace(/ /g, "")].forEach((c, i) => assert.strictEqual(pic(W, "Flower" + i), "flower_" + L.flowerIndex(c)));
  // the bottom of every stem is on the same point, whatever its angle and length
  for (const place of Object.values(L.BOUQUET)) for (let i = 0; i < 10; i++) {
    const f = L.flowerBox(i, place, 1), a = (f.deg * Math.PI) / 180, k = f.box.h / L.FLOWER.h, d = (L.FLOWER.stem - L.FLOWER.h / 2) * k;
    assert(Math.abs(f.box.x + f.box.w / 2 - d * Math.sin(a) - place.x) < 1e-6 && Math.abs(f.box.y + f.box.h / 2 + d * Math.cos(a) - place.y) < 1e-6);
  }
  // erase, and type it again
  W.tapBox(L.KB.del); W.step(); assert.strictEqual(has(W, "Name").text, name.slice(0, -1)); assert(!has(W, "Flower" + (n - 1)));
  key(W, name.slice(-1)); wait(W, 0.5);
  // bows
  W.tapBox(L.KB.ok); wait(W, 1, safe);
  assert.strictEqual(W.lens.screen, "bow"); assert.strictEqual(pic(W, "Pick"), "pick_" + lang); assert.strictEqual(pic(W, "Ok"), "ok_" + lang); assert(!has(W, "Keyboard"));
  L.BOWS.choices.forEach((b, i) => { W.tapBox(b); W.step(); assert.strictEqual(pic(W, "Bow"), "bow_" + i); });
  W.tapBox(L.BOWS.choices[4]);
  // bouquet and backgrounds
  W.tapBox(L.BOWS.ok); W.step(); W.tapBox(L.BOWS.ok); wait(W, 0.2); W.tapBox(L.BOWS.ok); wait(W, 0.8, safe);
  assert.strictEqual(W.lens.bg, 0, "a double tap on OK stays on the camera");
  assert.strictEqual(W.lens.screen, "done"); assert.strictEqual(has(W, "RibbonName").text, name); assert(!has(W, "Name") && !has(W, "Background"));
  assert.strictEqual(pic(W, "Hint"), "hint_" + lang); wait(W, 2); assert(!has(W, "Hint"));
  for (let i = 1; i <= L.BACKGROUNDS.length; i++) {
    W.tap(540, 600); W.step(); safe(W);
    const hexOf = (t) => "#" + [t.x, t.y, t.z].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
    const want = L.BACKGROUNDS[i % L.BACKGROUNDS.length];
    assert.strictEqual(has(W, "Background") ? hexOf(has(W, "Background").tint) : "", want);
    if (want) assert.strictEqual(W.visible()[0].name, "Background", "background is behind everything");
  }
  // again: empty, same language
  W.tapBox(L.FINAL.again); W.step(); W.tapBox(L.FINAL.again); wait(W, 0.5, safe);
  assert.strictEqual(W.lens.entry.text, ""); assert(!has(W, "Bow") && has(W, "Title")); assert.strictEqual(pic(W, "Keyboard"), "kb_" + lang);
  type(W, lang === "ar" ? "نور" : "NOR"); assert.strictEqual(pic(W, "Bow"), "bow_0");
  assert.deepStrictEqual(W.prints, []);
}
{ const W = boot(build); assert.strictEqual(W.touch.touchBlocking, true); assert.deepStrictEqual(W.touch.exceptions, { TouchTypeSwipe: true }); }
{ const W = boot(build, { demo: true }); wait(W, 15, safe); assert.strictEqual(W.lens.screen, "done"); assert.strictEqual(W.lens.bg, L.BACKGROUNDS.length - 1); }
assert(boot(build, { font: null }).prints[0].includes("Font"));

let size = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : (size += fs.statSync(path.join(d, e.name)).size));
walk(path.resolve(__dirname, "../Assets"));
assert(size < 4 * 1024 * 1024);
console.log("OK, assets", (size / 1048576).toFixed(2), "MB");
