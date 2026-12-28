const assert = require("assert"), Q = require((process.argv[2] || "/tmp/n27") + "/Rules.js");
// every key of the keyboards has lights, in every place in a word
const ar = "ضصثقفغعهخحجشسيبلاتنمكطذءؤرىةوزظدأإآئ", en = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; let most = 0;
for (const c of ar + en) for (const s of ar.includes(c) ? [c, c + "ب", "ب" + c, "ب" + c + "ب", "ل" + c] : [c, "A" + c + "B"]) { const w = Q.word(s, 0, 0, 900, 270); assert(w.lights.length >= Array.from(s).length + (s === "ا" || c === "ء" || s === "ل" ? 0 : 0), s); assert(w.lights.every((l) => isFinite(l.x + l.y))); }
// names fit, stay above the eyes and in the safe part, with the year apart from them
const names = ["SARA", "MOHAMMED", "ALI", "I", "WWWWWWWWWW", "AL MAHA NM", "محمد", "سارة", "عبدالرحمن", "نورة", "ا", "ضضضضضضضضضض", "ALEXANDRIA", "ليلى", "JJ"]; let small = 999;
for (const n of names) for (const f of [null, ...[110, 140, 170, 200].flatMap((em) => [560, 640, 720, 800, 900].map((y) => ({ x: 540, y, em })))]) {
  const p = Q.places(n, "2027", f), ys = (w) => [Math.min(...w.lights.map((l) => l.y)), Math.max(...w.lights.map((l) => l.y))], a = ys(p.name), b = ys(p.year), xs = p.name.lights.map((l) => l.x);
  assert(a[0] >= 255 && Math.min(...xs) >= 70 && Math.max(...xs) <= 1010 && b[1] <= 1400, n); if (f) assert(a[1] < f.y - .3 * f.em || f.y < 600, n + JSON.stringify(f) + a); assert(b[0] - a[1] > 25, "year " + n); if (f) assert(b[1] < f.y - 1.2 * f.em || b[0] > f.y + 1.6 * f.em, "year on the face " + JSON.stringify(f));
  most = Math.max(most, p.name.lights.length + p.year.lights.length); if (n !== "WWWWWWWWWW" && n[0] !== "ض") small = Math.min(small, p.name.size);
}
console.log("most lights", most, "smallest text", small | 0); assert(most < 420);
// the name is there within two seconds, with a mouth, a touch, or nothing
const run = (o) => { const s = new Q.Show(() => .5), out = []; s.go(out); let t = 0; while (!out.includes("boom")) { t += 1 / 30; if (o.touch && t > .1 && s.state === "aim") s.touch(5, 5, out); s.step(1 / 30, o.open === undefined ? 0 : o.open, [540, 900], out); assert(t < 3); } return [t, out, s]; };
for (const o of [{}, { open: null }, { open: .5 }, { touch: 1 }]) { const [t, out] = run(o); console.log(JSON.stringify(o), "name after", t.toFixed(2)); assert(t <= 2); assert.deepStrictEqual(out.slice(0, 3), ["aim", "launch", "boom"]); }
// later every opened mouth sends one ball; a mouth that stays open sends no more; and never too many at once
{ const [, , s] = run({}), out = []; for (let i = 0; i < 300; i++) s.step(1 / 30, i > 40 && i < 90 ? .5 : 0, [540, 900], out); assert.strictEqual(out.filter((e) => e === "shot").length, 1); assert(out.includes("year")); for (let i = 0; i < 40; i++) s.touch(300, 700, out); assert(s.bursts.length <= 5); s.again(); assert.strictEqual(s.state, "type"); }
assert(Math.abs(Q.fly(2, 3).far - 1) < 1e-9);
console.log("ok");
