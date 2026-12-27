// Plays the game with made-up players. Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/awake Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/awake/Rules.js
const Q = require(require("path").resolve(process.argv[2])), A = require("assert"); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// o: open = reading with open eyes, closed = reading with closed eyes, rest = resting brow, noise, brow(t) 0/1, eyes(t) 0 open / 1 closed / 2 wink
function play({ open = .08, closed = .92, rest = .1, noise = .03, fps = 30, lift = .3, low = () => 0, brow = () => 0, eyes = () => 0 }) {
  const f = new Q.Face(), r = new Q.Round(), dt = 1 / fps, log = []; let bl = open, bw = rest;
  const frame = (t, b, e) => { const n = () => (rnd() - .5) * 2 * noise, k = 1 - Math.pow(.02, dt / .1); bl += ((e === 1 ? closed : open) - bl) * k; bw += ((b ? Math.min(.97, rest + lift) : rest) - bw) * k; const c = (v) => Math.max(0, Math.min(1, v)); f.step(c(bl + n()), c((e === 2 ? .95 : bl) + n()), low(t) ? 0 : c(bw + n()), dt); for (const x of r.step(f, dt)) log.push([+r.time.toFixed(2), x]); };
  for (let t = 0; t < 1; t += dt) frame(t, 0, 0); for (let t = 0; t < .3; t += dt) frame(t, 1, 0); for (let t = 0; t < .2; t += dt) frame(t, 0, 0);
  A(r.state === "play", "does not start " + JSON.stringify({ open, rest, noise })); for (let t = 0; t < 14 && r.state === "play"; t += dt) frame(t, brow(t), eyes(t));
  return { end: r.state, t: r.time, log, last: log[log.length - 1][1] };
}
const every = (p, on) => (t) => t % p < on ? 1 : 0, people = []; for (const open of [.03, .15, .3, .45]) for (const rest of [.05, .25, .45]) for (const noise of [0, .04]) for (const fps of [15, 30, 60]) people.push({ open, rest, noise, fps });
let first = [99, 0];
for (const p of people) { const say = JSON.stringify(p);
  let g = play({ ...p }); A(g.last === "full", "idle " + say + g.last); first = [Math.min(first[0], g.t), Math.max(first[1], g.t)];
  g = play({ ...p, brow: () => 1 }); A(g.last === "full", "holding the brows up must not win " + say);
  g = play({ ...p, brow: every(1.1, .4) }); A(g.end === "won", "steady player loses " + say + JSON.stringify(g));
  for (const blink of [.1, .2, .3]) { g = play({ ...p, brow: every(1.1, .4), eyes: (t) => t % 2.3 > .6 && t % 2.3 < .6 + blink ? 1 : 0 }); A(g.end === "won", `blink of ${blink} loses ` + say + JSON.stringify(g)); }
  g = play({ ...p, brow: every(1.1, .4), eyes: (t) => t > 5 ? 1 : 0 }); A(g.last === "asleep" && g.t < 6.3, "sleeping not seen " + say + JSON.stringify(g));
  g = play({ ...p, brow: every(1.1, .4), eyes: (t) => t > 5 && t < 7 ? 2 : 0 }); A(g.end === "won", "wink loses " + say); }
for (const rest of [.18, .4]) for (const s of rest < .2 ? [.05, .5, 1, 2] : [.05, .5, 1]) { const g = play({ rest, lift: .26, brow: every(1.1, .4), low: (t) => t > 3.5 && t < 3.5 + s ? 1 : 0 }); A(g.end === 'won', `a frown of ${s} loses, rest ${rest} ` + JSON.stringify(g)); }
for (const noise of [0, .03]) { // the readings measured in Lens Studio
  const o = { open: .24, noise, brow: every(1.1, .4) }; let g = play({ ...o, closed: .6, eyes: (t) => t > 5 ? 1 : 0 }); A(g.last === "asleep" && g.t < 6.3, "closed eyes not seen " + JSON.stringify(g));
  g = play({ ...o, closed: .46, eyes: (t) => t > 5 && t < 9 ? 1 : 0 }); A(g.end === "won", "a big smile loses " + JSON.stringify(g)); }
{ const g = play({ eyes: every(3, .15) }); A(g.log.some((x) => x[1] === "keep") && g.last === "full"); }
{ let slow = 0; for (let p = 3; p > .5; p -= .05) if (play({ brow: every(p, .35) }).end === "won") { slow = p; break; } console.log("wins with a raise every", slow.toFixed(2), "s or faster; an idle player loses after", first.map((v) => v.toFixed(1)).join(" to "), "s"); }
for (let x = -50; x <= 1130; x += 40) for (let y = 100; y < 1700; y += 60) for (let g = 30; g < 600; g += 30) { const [l, t, w, h] = Q.photoCrop(x, y, g); A(l >= 0 && t >= -1e-9 && l + w <= 1080.001 && t + h <= 1920.001); }
for (let s = 0; s <= 1; s += .1) { const n = Q.night(s, 300, 1300); A(n.top <= 260 && n.bottom >= 1340); }
A(Q.drawn(0, Q.LOST.glasses, 8) === 0 && Q.drawn(9, Q.LOST.glasses, 8) === 8 && Q.pop(9, 3) === 1); console.log("ok,", people.length, "kinds of people");
