// Checks Rules.ts and measures the difficulty with made-up players. Run: npx tsc --strict --target es2019 --module commonjs --outDir /tmp/climb Assets/Scripts/Rules.ts && node tools/test_rules.cjs /tmp/climb/Rules.js
const Q = require(require("path").resolve(process.argv[2] || "/tmp/climb/Rules.js")), A = require("assert"), dt = 1 / 30;
const random = (s) => () => (s = s * 48271 % 2147483647) / 2147483647;
// a player sees the danger `late` seconds late, wants a lean, and turns the head at `quick` degrees a second, with a tremble
function round(seed, { late = .3, quick = 70, shake = 1.5, lean: most = 16, care = .5, still = false }, watch = () => {}) {
  const r = random(seed * 7919 + 1), c = new Q.Climb(random(seed * 104729 + 3)), seen = []; let head = 0, t = 0;
  while (c.phase !== "hang" && t < 200) {
    seen.push({ x: c.x, y: c.y, vx: c.vx, d: c.dangers.map((q) => ({ ...q })) }); const s = seen[Math.max(0, seen.length - 1 - Math.round(late / dt))]; let want = 0;
    if (!still) { const edge = Q.way(s.y).open ? Q.way(s.y).half : 9; want = -s.x * 9 - s.vx * 9; if (Math.abs(s.x) > edge - .4) want = -Math.sign(s.x) * most;
      for (const q of s.d) { const near = q.kind === "drop" ? q.y < s.y + .1 && s.y - q.y < .95 : Math.abs(q.x - s.x) < .9 && Math.abs(q.y - s.y) < .5; if (near && Math.abs(q.x + (q.kind === "fly" ? Math.sign(q.vx) * .1 : 0) - s.x) < care) { let away = Math.sign(s.x - q.x) || 1; if (Math.abs(s.x + away * .4) > edge - .15) away = -away; want = away * most; } } }
    want = Math.max(-most, Math.min(most, want)) + (r() - .5) * 2 * shake; head += Math.max(-quick * dt, Math.min(quick * dt, want - head)); const e = c.step(dt, head); watch(c, e); t += dt; }
  return { m: c.height, t };
}
module.exports = { round, random };
if (require.main === module) {
  for (let f = 0; f < 30; f++) A(Q.speed(f + 1) >= Q.speed(f) && Q.speed(f) <= Q.FACE_M / Q.PACE.least + 1e-9);
  for (let y = 1.5; y > -1.2; y -= .01) { const a = Q.way(y).half, b = Q.way(y - .01).half; A(a > .04 && Math.abs(a - b) < .06, "a jump in the way at " + y); }
  // he never stands over an eye: eyes from .3 to .9 to the side, .2 up and down; he is .42 wide and .5 tall
  for (let y = .4; y >= -.4; y -= .01) A(Q.way(y).half + .23 * 1.1 <= .32);
  let last; for (let s = 0; s < 400; s++) round(s, {}, (c) => { A([c.x, c.y, c.vx, ...Q.flight(c)].every(Number.isFinite)); A(c.height >= 0); if (c.phase === "climb" && last && last.p === "climb") A(c.height >= last.h); last = { p: c.phase, h: c.height }; if (c.phase === "fall") { const [x, y] = Q.flight(c); if (y > -.25 && y < .25) A(c.t < .2 || Math.abs(x) > .75, "falls over an eye " + x); } });
  // the manager's rule: neither the climber nor the bee over an eye (.3 to .86 to the side, .17 up and down) while playing
  for (let s = 0; s < 400; s++) round(s, { late: .22, quick: 100 }, (c) => { if (c.phase !== "climb") return; const z = Q.size(c), x = Math.abs(c.x); A(!(x + z * .85 > .3 && x - z * .85 < .86 && c.y - z < .17 && c.y + z * 1.15 > -.17), `over an eye at ${c.x} ${c.y}`); for (const d of c.dangers) if (d.kind === "fly") A(d.y < -.4, "a bee over an eye"); });
  // the mouth: eaten, then out over the lips, and never lost by it
  const m = new Q.Climb(random(5)); const ev = []; for (let t = 0; t < 6; t += dt) ev.push(...m.step(dt, 0, 1)); A(ev.includes("eaten") && ev.includes("spit"), ev.join()); A(!ev.includes("fall"));
  const P = { "still head": { still: true }, "slow": { late: .5, quick: 45, shake: 2.5 }, "usual": {}, "good": { late: .22, quick: 100, shake: 1, care: .42 }, "best": { late: .12, quick: 160, shake: .5, lean: 20, care: .4 } };
  for (const n in P) { const a = Array.from({ length: 600 }, (_, s) => round(s, P[n])).sort((x, y) => x.m - y.m), q = (k) => a[Math.floor(k * 599)].m, ts = a.map((x) => x.t).sort((x, y) => x - y); console.log(n.padEnd(11), "metres 10%/half/90%:", q(.1), q(.5), q(.9), "| over 100:", Math.round(a.filter((x) => x.m >= 100).length / 6) + "%", "| over 1000:", (a.filter((x) => x.m >= 1000).length / 6).toFixed(1) + "%", "| middle time", ts[300].toFixed(0) + "s"); }
  console.log("ok");
}
