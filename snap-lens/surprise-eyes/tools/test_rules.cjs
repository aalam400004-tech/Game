// Checks Rules.ts. Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/eyes Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/eyes/Rules.js
const Q = require(require("path").resolve(process.argv[2])), A = require("assert"), dt = 1 / 30;
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// people with resting brows from low to naturally high, with a shaky reading
for (let rest = 0; rest <= .6; rest += .05) for (const noise of [0, .03, .05]) {
  const b = new Q.Brow(), read = (v) => b.read(Math.max(0, Math.min(1, v + (rnd() - .5) * 2 * noise)), dt); let x = 0, most = 0;
  for (let i = 0; i < 300; i++) most = Math.max(most, read(rest)); A(most === 0, `goes off by itself: rest ${rest} noise ${noise} ${most}`);
  for (let i = 0; i < 90; i++) x = read(Math.min(1, rest + .6)); A(x > .9, `cannot be reached: rest ${rest} noise ${noise} ${x}`);
  for (let i = 0; i < 60; i++) x = read(rest); A(x === 0);
  for (let i = 0; i < 220; i++) x = read(Math.min(1, rest + .6)); A(x > .9, "fades while held up"); }
// a frown, short or long, on low and naturally high brows: the resting face must be calm again soon, and surprise must still work
for (const rest of [.18, .4, .6]) for (const low of [0, .1]) for (const sec of [.05, .5, 4]) {
  const b = new Q.Brow(), read = (v, s) => { let x = 0; for (let i = 0; i < s * 30; i++) x = b.read(v, dt); return x; };
  read(rest, 3); read(low, sec); A(read(rest, rest > .2 ? 16 : 3) === 0, `stays surprised after a frown: rest ${rest} low ${low} for ${sec}`); A(read(rest + .33, .3) > .9, `no surprise after a frown: rest ${rest}`); }
// starts with the brows already up: must work after they come down once
{ const b = new Q.Brow(); for (let i = 0; i < 60; i++) b.read(.8, dt); for (let i = 0; i < 30; i++) b.read(.1, dt); let x = 0; for (let i = 0; i < 10; i++) x = b.read(.7, dt); A(x === 1); }
// the spring is safe at any frame rate
for (const step of [1 / 60, 1 / 30, 1 / 12, .5, 3]) { const s = new Q.Springy(); let top = 0; for (let i = 0; i < 400; i++) { const v = s.step(i % 60 < 30 ? 1 : 0, step); A(Number.isFinite(v) && v >= -.2 && v <= Q.SPRING.most); top = Math.max(top, v); const k = Q.look(v, i / 9); A(k.left > .6 && k.right > .6 && k.mouth > .3 && k.top > .8); } if (step < .1) A(top > 1.02, "no bounce " + top); }
// one whistle, one wobble, one bounce per surprise; quick repeats do not whistle again
{ const s = new Q.Springy(), m = new Q.Moments(), log = []; for (let i = 0; i < 150; i++) log.push(...m.step(s.step(i > 15 && i < 75 ? 1 : 0, dt), dt)); A.deepStrictEqual(log, ["rise", "wobble", "back"]); A(m.learned); }
{ const s = new Q.Springy(), m = new Q.Moments(); let n = 0; for (let i = 0; i < 300; i++) n += m.step(s.step(i % 14 < 7 ? 1 : 0, dt), dt).filter((x) => x === "rise").length; A(n <= 11, "whistles " + n); }
for (let c = 200; c <= 1340; c += 5) { const h = Q.hintPlace(c); A(h.y + Q.HINT_HALF * h.scale <= 1440.01); A(h.y - Q.HINT_HALF * h.scale >= c, "hint over chin " + c); }
A.strictEqual(Q.hintPlace(null).y, 1330); console.log("ok");
