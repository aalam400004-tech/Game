// Calculated people who draw: a hand that wobbles and drifts. Used by the tests, the screens and the film.
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const arc = (x, y, a, b, from, to, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
/** skill 0 (bad) .. 1; parts: how many features they had time for */
function draw(R, seed, skill, parts = 9, f = R.USUAL) {
  const r = rnd(seed * 7919 + 13), g = (s) => (r() + r() + r() - 1.5) * s, bad = 1 - skill, e = f.eye;
  const lines = [arc(-e, 0, .25, .15, 1, 3.06), arc(e, 0, .25, .15, 1, 3.06), arc(0, f.mouth - .16, .4, .2, .95, .05), arc(0, .2, f.cheek, f.chin - .2, 1.02, -.02, 40),
    [[.02, .1], [-.1, .34], [-.17, .54], [-.05, .62], [.1, .58]], arc(-e, -.24, .3, .13, 1.1, 1.9), arc(e, -.24, .3, .13, 1.1, 1.9), arc(0, -.35, f.cheek * 1.02, 1.05, .98, 2.02, 40).map(([x, y], i) => [x, y - (i % 4 < 2 ? .17 : 0)])];
  return lines.slice(0, parts).map((l) => {
    const dx = g(.3 * bad), dy = g(.24 * bad), sx = 1 + g(.7 * bad), sy = 1 + g(.7 * bad), cx = l.reduce((s, p) => s + p[0], 0) / l.length, cy = l.reduce((s, p) => s + p[1], 0) / l.length, w1 = r() * 6, w2 = r() * 6, big = Math.max(...l.map((p) => Math.abs(p[0] - cx)));
    return l.map(([x, y], i) => [cx + (x - cx) * sx + dx + bad * .16 * big * Math.sin(i * .35 + w1), cy + (y - cy) * sy + dy + bad * .16 * big * Math.sin(i * .41 + w2)]);
  });
}
module.exports = { draw, arc, rnd };
