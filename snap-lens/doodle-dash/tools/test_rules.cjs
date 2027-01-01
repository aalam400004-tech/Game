const assert = require("assert"), Q = require((process.argv[2] || "/tmp/dd") + "/Rules.js"), dt = 1 / 30;
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.2832 * rnd());
// the track keeps off the face, in every size and place of it
for (const f of [Q.NONE, { x: 430, y: 640, em: 110 }, { x: 640, y: 800, em: 180 }, { x: 540, y: 900, em: 210 }]) { const T = new Q.Track(f);
  for (let i = 0; i <= 300; i++) { const p = T.at(i / 300), dx = (p.x - f.x) / f.em, dy = (p.y - f.y) / f.em; assert(!(Math.abs(dx) < 1.05 && dy > -.75 && dy < 1.3), "on the face " + [f.em, dx.toFixed(2), dy.toFixed(2)]); assert(p.y > 420 && p.y < 1190); assert(Math.abs(p.turn) < 74, "steep " + p.turn); } }
const T = new Q.Track(Q.NONE); console.log("track", Math.round(T.length), "px; first lap", (T.length / 520).toFixed(1), "s");
// the way into the race: nobody draws, a ready-made one runs; and a drawing in five seconds
{ const r = new Q.Race(rnd), ev = []; let t = 0; while (r.state !== "run" && t < 20) { r.step(dt, 0, T, ev); t += dt; } console.log("ready-made one runs after", t.toFixed(1), "s"); assert(ev.join() === "ready,alive,go"); }
{ const r = new Q.Race(rnd), ev = []; r.pen(); let t = 0; while (r.state !== "run") { r.step(dt, 0, T, ev); t += dt; } assert(t < 6.8); }
// players: press when the thing is the right distance away, with a human error, and sometimes not looking
const play = (sd, lapse) => { const r = new Q.Race(rnd), ev = []; r.state = "hop"; let plan = new Map(), t = 0; while (r.state !== "over" && t < 400) { r.step(dt, 0, T, ev); t += dt; if (r.state !== "run") continue;
    for (const o of r.things) { if (!plan.has(o)) plan.set(o, rnd() < lapse ? -1 : .5 * Q.airOf(r.lap) + gauss() * sd); const at = plan.get(o), left = (o.u - r.u) * T.length / Q.speedOf(r.lap); if (at > 0 && left <= at && !o.done) { plan.set(o, -1); r.press(ev); } } }
  return [r.score, t]; };
for (const [n, sd, l] of [["perfect", 0, 0], ["good", .05, .01], ["middle", .075, .025], ["new", .11, .05]]) { const a = Array.from({ length: 400 }, () => play(sd, l)), s = a.map((x) => x[0]).sort((x, y) => x - y), q = a.map((x) => x[1]).sort((x, y) => x - y); console.log(n.padEnd(8), "score 10/50/90%:", s[40], s[200], s[360], " seconds", q[200].toFixed(0)); if (n === "perfect") assert(s[0] > 150, "always possible " + s[0]); }
// the body: a ring gets filled, an open line does not
{ const w = 40, f = (x, y) => Math.abs(Math.hypot(x - 20, y - 20) - 12) < 1.5, o = Q.inside(w, w, f); assert(o[20 * w + 20] === 1 && o[0] === 0 && o[20 * w + 8] === 0); const g = (x, y) => y === 10 && x > 5 && x < 30; assert(Q.inside(w, w, g).every((v) => v === 0)); }
{ const r = new Q.Race(rnd), ev = []; r.state = "over"; r.time = 2; r.step(dt, .4, T, ev); assert.strictEqual(r.state, "hop"); }
console.log("ok");
