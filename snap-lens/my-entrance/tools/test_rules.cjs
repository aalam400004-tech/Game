const assert = require("assert"), Q = require((process.argv[2] || "/tmp/me") + "/Rules.js"), F = { x: 540, y: 740, em: 145 };
assert.strictEqual(new Q.NameEntry().lang, "en");
// one raise counts once, and resting, slow drifting brows never do
{ const b = new Q.Brow(); let n = 0; for (let i = 0; i < 600; i++) { const t = i / 30; if (b.step(.15 + .05 * Math.sin(t) + (t > 5 && t < 5.7 ? .5 : 0) + (t > 9 && t < 9.4 ? .4 : 0), 1 / 30)) n++; } assert.strictEqual(n, 2); }
// every entrance comes, never twice in a row, half a second after the raise
{ const s = new Q.Show(), out = [], seen = []; s.go(out); for (let k = 0; k < 60; k++) { for (let i = 0; i < 50; i++) s.step(1 / 30, out); s.cue(out); assert.strictEqual(s.state, "dark"); let t = 0; while (s.state === "dark") { s.step(1 / 30, out); t += 1 / 30; } assert(t < .5); seen.push(s.theme); }
  assert.deepStrictEqual([...new Set(seen)].sort(), [0, 1, 2]); assert(seen.every((v, i) => !i || v !== seen[i - 1])); s.again(); assert.strictEqual(s.state, "type"); }
{ const s = new Q.Show(), out = []; s.go(out); for (let i = 0; i < 200; i++) s.step(1 / 30, out); assert(out.includes("hit"), "starts by itself"); }
// the face stays free; nothing important leaves the safe part
let most = 0; const HALF = { ember: 12, coin: 26, glint: 26, bubble: 50, duck: 85 };
for (let th = 0; th < 3; th++) for (const f of [F, { x: 500, y: 640, em: 120 }, { x: 560, y: 800, em: 160 }]) for (let t = 0; t < 12; t += .1) { const l = Q.scene(th, t, f); most = Math.max(most, l.length); for (const s of l) { assert(isFinite(s.x + s.y + s.w + s.h + s.alpha)); if (HALF[s.pic]) assert(Math.hypot((s.x - f.x) / 1.1, s.y - f.y - .4 * f.em) > 1.05 * f.em || s.y > f.y + 1.3 * f.em, [th, s.pic, t, s.x | 0, s.y | 0] + ""); }
  const b = Q.banner(th, t, f); assert(b.y - 125 > f.y + 1.2 * f.em && b.y < 1200); }
console.log("most pictures", most); assert(most <= 28);
console.log("ok");
