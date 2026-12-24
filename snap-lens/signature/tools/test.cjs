// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path"), assert = require("assert");
const build = path.resolve(process.argv[2]), S = (n) => require(path.join(build, "Assets/Scripts", n + ".js"));
const L = S("Layout"), I = S("Ink"), N = S("NameEntry"), { signature } = S("Signature");
const { boot } = require("./fake-lens.cjs");
const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];

// ---- everything to tap or read is in the safe zone, and nothing covers something else ----
{
  const cover = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const lang of ["ar", "en"]) {
    const keys = [...L.keyRects(lang), ...Object.values(L.LAST_ROW[lang])], res = [L.AGAIN, L.PAPER, L.COMMENT, 0, 1, 2].map((b) => (typeof b === "number" ? L.styleBox(b, lang) : b));
    for (const set of [[L.TITLE, L.FIELD, ...keys], res]) set.forEach((a, i) => {
      assert(a.y >= L.SAFE_TOP && a.y + a.h <= L.SAFE_BOTTOM && a.x >= 20 && a.x + a.w <= 1060, JSON.stringify(a));
      set.forEach((b, j) => assert(i === j || !cover(a, b), JSON.stringify([a, b])));
    });
    for (const k of L.keyRects(lang)) assert.strictEqual(L.hitKey(L.keyRects(lang), ...mid(k)).key, k.key);
  }
  const have = L.keyRects("ar").map((k) => k.key).sort().join(""), want = [..."ابتثجحخدذرزسشصضطظعغفقكلمنهويأإآىةؤئء"].sort().join("");
  assert.strictEqual(have, want, "every Arabic letter has a key");
  assert.strictEqual(L.keyRects("en").length, 26);
}

// ---- typing ----
{
  const e = new N.NameEntry(); assert.strictEqual(e.lang, "en");
  assert(!e.type(" ") && !e.text); for (const c of "SAMER") e.type(c);
  assert.strictEqual(e.text, "Samer"); e.type(" "); assert(!e.type(" ")); e.type("A"); e.type("L"); assert.strictEqual(e.text, "Samer Al");
  for (let i = 0; i < 9; i++) e.type("X"); assert.strictEqual(e.letters().length, L.MAX_LETTERS);
  e.switchLang(); assert(e.lang === "ar" && !e.text);
}

// ---- the pen ----
{
  const line = [[100, 100, 6], [300, 100, 6], [300, 200, 3]], dot = [[50, 50, 8]];
  const all = new I.Ink(400, 300), P = new I.Pen([line, dot]); assert(P.write(all, 1)); assert(!P.down);
  const a = (k, x, y) => k.px[(y * 400 + x) * 4 + 3];
  assert(a(all, 200, 100) === 255 && a(all, 300, 150) === 255 && a(all, 50, 50) === 255 && a(all, 200, 120) === 0 && a(all, 80, 80) === 0);
  assert.deepStrictEqual([...all.px.slice(0, 3)], I.INK_COLOR, "no grey edges");
  for (const steps of [7, 60, 500]) { // the same picture on every frame rate
    const some = new I.Ink(400, 300), copy = new Uint8Array(some.px.length), p = new I.Pen([line, dot]); let was = 0, end = false;
    for (let i = 0; i <= steps; i++) {
      end = p.write(some, i / steps); const d = some.take();
      if (d) for (let y = 0; y < d.h; y++) copy.set(d.px.subarray(y * d.w * 4, (y + 1) * d.w * 4), ((d.y + y) * 400 + d.x) * 4);
      let n = 0; for (let k = 3; k < some.px.length; k += 4) n += some.px[k]; assert(n >= was, "ink never disappears"); was = n;
    }
    assert(end); assert.deepStrictEqual(copy, some.px, "the sent parts add up to the whole picture");
    assert.deepStrictEqual(some.px, all.px, "the same picture on every frame rate");
  }
}

// ---- signatures: any name gives strokes that fit the paper ----
{
  const letters = L.keyRects("ar").map((k) => k.key), names = [...letters, ...letters.map((c) => "س" + c + "م"), "سامر", "ريم", "نجلاء", "لا", "عبد الله", "أبو فهد", "ءءء", "محمد عبدالعزي",
    ...L.keyRects("en").map((k) => k.key), "Samer", "Al Noor", "Wwwwwwwwwwww", "Iiiiiiiiiiii"];
  let slow = 0;
  for (const n of names) for (const st of [0, 1, 2]) {
    const t = Date.now(), raw = signature(n, st); slow = Math.max(slow, Date.now() - t);
    assert(raw.length, n); const f = I.fit(raw, 1075, 525);
    for (const s of f) for (const p of s) assert(p.length === 3 && p.every(Number.isFinite) && p[0] > 0 && p[0] < 1075 && p[1] > 0 && p[1] < 525 && p[2] > 0 && p[2] < 40, n + " " + st + " " + p);
  }
  assert.deepStrictEqual(I.fit(signature("", 1), 1075, 525), []);
  console.log("slowest signature:", slow, "ms here");
}

// ---- the same shapes as the approved pictures ----
{
  const ref = require("./reference.json"), flat = (S) => { const q = S.flat(), x = Math.min(...q.map((p) => p[0])), y = Math.min(...q.map((p) => p[1])); return q.map((p) => [p[0] - x, p[1] - y, p[2]]); };
  const far = (A, B) => Math.max(...A.map((a) => Math.min(...B.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))));
  for (const key in ref) {
    const [name, st] = key.split(":"), A = flat(ref[key]), B = flat(signature(name, +st)), w = Math.max(...A.map((p) => p[0]));
    const thin = (q) => q.filter((_, i) => i % 3 === 0), d = Math.max(far(thin(A), B), far(thin(B), A)) / w;
    assert(d < (key === "عبدالله:0" ? 0.08 : 0.01), key + " differs by " + (d * 100).toFixed(1) + "% of the width"); // one longer join, the name reads the same
  }
  console.log(Object.keys(ref).length, "approved signatures match");
}

// ---- the lens itself ----
for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const [lang, name, keys] of [["ar", "سامر", [..."سامر"]], ["en", "Samer", [..."SAMER"]]]) {
  const W = boot(build, { aspect }), wait = (s) => { for (let t = 0; t < s; t += 1 / 30) W.step(); }, names = () => W.visible().map((v) => v.name).join();
  const row = L.LAST_ROW, press = (c) => W.tap(...mid(L.keyRects(lang).find((k) => k.key === c))), inkSum = () => W.ink.px.reduce((s, v, i) => s + (i % 4 === 3 ? v : 0), 0);
  assert(W.touch.touchBlocking && W.touch.exceptions.TouchTypeSwipe);
  wait(0.5); assert.strictEqual(names(), "Title,Field,Name,Keyboard"); assert(W.visible()[0].file.endsWith("title_en.png"));
  W.tap(...mid(row.en.sign)); wait(0.5); assert.strictEqual(W.lens.screen, "type", "no name, no signature");
  if (lang === "ar") { W.tap(...mid(row.en.lang)); W.step(); assert(W.visible()[3].file.endsWith("kb_ar.png")); }
  keys.forEach(press); W.step(); assert.strictEqual(W.visible()[2].text, name);
  W.tap(...mid(row[lang].del)); press(keys[keys.length - 1]); W.tap(...mid(row[lang].sign)); W.step();
  assert.strictEqual(names(), "Paper,Ink,Pen"); wait(1.2); const half = inkSum(); assert(half > 0 && W.lens.screen === "sign");
  W.tap(540, 1378); assert.strictEqual(W.lens.style, 1); wait(2); assert.strictEqual(names(), "Paper,Ink,Comment,Style0,Style1,Style2,Again"); assert(inkSum() > half);
  const full = Buffer.from(W.ink.px), file = (n) => path.basename(W.visible().find((v) => v.name === n).file);
  assert.strictEqual(file("Style1"), `style_${lang}_1_on.png`); assert.strictEqual(file("Comment"), `comment_${lang}_1.png`);
  W.tap(...mid(L.styleBox(2, lang))); wait(0.3); W.tap(...mid(L.styleBox(0, lang))); wait(0.3); W.tap(...mid(L.styleBox(1, lang))); wait(2); // changes of mind
  assert(full.equals(Buffer.from(W.ink.px)), "nothing is left from the other styles"); assert(!names().includes("Pen"));
  W.tap(...mid(L.styleBox(0, lang))); W.step(); W.tap(...mid(L.AGAIN)); W.step(); assert.strictEqual(names(), "Title,Field,Name,Keyboard"); assert.strictEqual(W.lens.entry.text, ""); assert.strictEqual(W.lens.entry.lang, lang);
  assert(!W.lens.sounds.pen.isPlaying()); assert.deepStrictEqual(W.prints, []);
}
{ const W = boot(build, { demo: true }); for (let t = 0; t < 45; t += 1 / 30) W.step(); assert(W.lens.entry.text === "سامر" && W.lens.style === 2 && !W.lens.pen); assert.deepStrictEqual(W.prints, []); }
{ const W = boot(build, { arabicFallback: true }); W.lens.entry.type("س"); W.lens.entry.type("ا"); W.lens.showName(); assert.notStrictEqual(W.lens.nameText.text, "سا"); }
{ const W = boot(build, { font: null }); assert(W.prints[0].startsWith("❌") && !W.events.UpdateEvent); }
console.log("all good");
