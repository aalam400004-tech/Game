// node tools/test.cjs <build dir>  (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
const path = require("path");
const assert = require("assert");
const dir = path.resolve(process.argv[2], "Assets/Scripts");
const D = require(path.join(dir, "DictionaryData.js"));
const G = require(path.join(dir, "CardGenerator.js"));
const A = require(path.join(dir, "ArabicText.js"));

console.log("meanings", D.MEANINGS.length, "examples", D.EXAMPLES.length, "synonyms", D.SYNONYMS.length);
assert(D.MEANINGS.length >= 60 && D.EXAMPLES.length >= 30 && D.SYNONYMS.length >= 50);
for (const list of [D.MEANINGS, D.EXAMPLES, D.SYNONYMS]) assert.strictEqual(new Set(list).size, list.length, "duplicates");

// every template fills cleanly for both genders
for (const t of [...D.MEANINGS, ...D.EXAMPLES, ...D.SYNONYMS, ...D.SPECIAL_NAMES.flatMap(s => [...s.meanings, ...s.examples, ...s.synonyms])]) {
  for (const g of ["m", "f"]) {
    const s = G.fill(t, "نورة", g);
    assert(!/[{}|]/.test(s), "unfilled token: " + t);
  }
}
for (const e of D.EXAMPLES) assert(e.includes("{name}"), "example without name: " + e);

// same name -> same first card
const a = G.makeCard("عبدالعزيز", true), b = G.makeCard("عبدالعزيز", true);
assert.deepStrictEqual(a, b);
assert.notDeepStrictEqual(G.makeCard("تركي", true).meanings, a.meanings);

// popularity range, distinct picks, rarity spread on rerolls
const counts = {};
const recent = {};
for (let i = 0; i < 4000; i++) {
  const c = G.makeCard("تركي", false, Math.random, i % 20 === 0 ? {} : recent);
  const p = parseInt(c.popularity);
  assert(p >= 80 && p <= 99, c.popularity);
  assert.strictEqual(new Set(c.meanings).size, 2);
  assert.strictEqual(new Set(c.synonyms).size, 3);
  counts[c.rarity.id] = (counts[c.rarity.id] || 0) + 1;
}
console.log("rarity spread /4000:", counts);

// specials and gender
const cases = [
  ["محمد", "محمد", "m"], ["Mohammed Alotaibi", "محمد", "m"], ["عبد الله", "عبدالله", "m"],
  ["ساره", "سارة", "f"], ["Sarah 🌸", "سارة", "f"], ["نوره", "نورة", "f"], ["نُورَة", "نورة", "f"],
];
for (const [name, key, g] of cases) {
  const sp = G.findSpecial(name);
  assert(sp && sp.keys[0] === key, "special " + name);
  assert.strictEqual(G.guessGender(name), g, "gender " + name);
  const c = G.makeCard(name, true);
  assert(c.special && /^99\d%$/.test(c.popularity) && c.note.length > 0, name + " " + c.popularity);
}
for (const [n, g] of [["العنود", "f"], ["حمزة", "m"], ["منيرة", "f"], ["تركي", "m"], ["Lama", "f"], ["لطيفة", "f"]]) {
  assert.strictEqual(G.guessGender(n), g, "gender " + n);
}
assert.strictEqual(G.makeCard("  ", true).name, D.UI.defaultName);

console.log("\nsample (girl):", JSON.stringify(G.makeCard("شهد", true), null, 1));
console.log("\nsample (special):", JSON.stringify(G.makeCard("محمد", true), null, 1));

// Arabic fallback
assert.strictEqual(A.shape("لا"), "\uFEFB");
assert.strictEqual(A.shape("سلام"), "\uFEB3\uFEFC\uFEE1");
assert.strictEqual(A.toVisual("hello", 10), "hello");
const v = A.toVisual("الشعبية: 93% 📖", 0);
assert(v.startsWith("📖 93%"), v);
console.log("\nfallback visual:", v);
console.log("\nALL TESTS PASSED");
