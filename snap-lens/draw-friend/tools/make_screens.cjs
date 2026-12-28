// The screens for approval, with the real Rules.ts (compiled to the folder given, default /tmp/draw): node make_screens.cjs [folder] [out]
const path = require("path"), fs = require("fs"), { chromium } = require("playwright");
const Q = require(path.join(process.argv[2] || "/tmp/draw", "Rules.js")), S = require("./screens.cjs"), { draw } = require("./people.cjs"), { G } = S, OUT = process.argv[3] || path.join(__dirname, "..", "preview"), f = { ...Q.USUAL, eye: .52, wide: .36, chin: 1.48 };
const calm = { up: 0, lid: 0, grin: 1 }, live = (o) => ({ ...Q.REST, ...o });
const F = { x: 500, y: 640, s: 1.12 }, em = 134 * F.s, onFace = (a = F) => (p) => [a.x + p[0] * em, a.y + p[1] * em];
const sheet = (seed, skill, n = 8) => { const strokes = draw(Q, seed, skill, n, f).map((l) => Q.finish(l, f, Q.REST)); return { strokes, score: Q.likeness(strokes, f) }; };
const SEED = +(process.env.SEED || 11), a = sheet(SEED, .62), b = sheet(SEED + 12, .4), part = (k) => ({ strokes: a.strokes.slice(0, k), score: 0 });
const small = Q.paperAt(F.x, F.y, em, Q.PAPER.small), big = Q.paperAt(F.x, F.y, em, Q.PAPER.big);
const at = (x, y, s, body, r = 0) => G(`translate(${x} ${y}) scale(${s}) rotate(${r})`, body);
const pencil = (left) => at(360, 1370, .92, S.pencil(left)), best = (n) => at(120, 1290, .5, S.crown()) + S.number(215, 1290, .46, n + "%");
const stars = (x, y, r, k = 6) => Array.from({ length: k }, (_, i) => { const t = i * 6.283 / k + .4; return at(x + r * Math.cos(t), y + r * Math.sin(t), .5 + .25 * (i % 2), S.spark([S.YEL, "#4FC3FF", "#FF6FA8"][i % 3])); }).join("");
const badge = (p, n, k = 1) => { const x = p.x - p.side * p.w * .38, y = p.y + p.w * .56, z = .8 * k; return at(x, y, z, S.stamp(), -10) + S.number(x, y, z * .72, n + "%"); };
const face = (st, now, look) => S.doodle(Q, st, f, now, onFace(), em, { look });
const tip = onFace()([-.52 + .25, .02]), open = { up: .2, lid: 0, open: .75 }, o = live({ open: .42, brow: .2 }), shut = live({ blinkL: 1, blinkR: 1 }), tilt = p => ({ ...p, tilt: p.side * 5 });
const pairL = Q.paperAt(F.x, F.y, em, 430, true), pairR = { ...pairL, x: 1080 - pairL.x, side: -pairL.side }, [R1, L1] = pairL.side > 0 ? [pairL, pairR] : [pairR, pairL];
const ghost = (l) => S.L(S.path(l, onFace()), "#fff", 20, 'stroke-dasharray="2 30" opacity=".95"');
const shots = [
  S.person(calm, F) + ghost(draw(Q, 1, 1, 1, f)[0]) + at(tip[0], tip[1], 1, S.hand()) + pencil(1) ,
  S.person({ up: 0, lid: 1, grin: 1 }, F) + face(part(2).strokes, shut) + S.paper(Q, part(2), f, shut, tilt(small)) + stars(onFace()([.52, 0])[0], onFace()([.52, 0])[1], 105, 5) + pencil(.72),
  S.person(open, F) + face(part(5).strokes, o) + S.paper(Q, part(5), f, o, tilt(small)) + pencil(.35),
  S.person(open, F) + S.paper(Q, a, f, o, { ...tilt(big), look: [.03, 0] }) + stars(big.x, big.y, big.w * .72, 9) + badge(big, a.score) + best(a.score),
  S.person({ up: 0, lid: 1, open: .35 }, F) + S.paper(Q, a, f, live({ blinkL: 1, blinkR: 1, open: .2 }), { ...tilt(big), roll: 6 }) + badge(big, a.score) + best(a.score) + at(200, 1130, 1, S.swap()),
  S.person(open, F) + S.paper(Q, a, f, o, { ...L1, tilt: -5 }) + S.paper(Q, b, f, o, { ...R1, tilt: 5 }) + badge({ ...L1, side: -1 }, a.score, 1) + badge({ ...R1, side: 1 }, b.score, 1) + (() => { const w = a.score > b.score ? L1 : R1; return at(w.x, w.y - w.w * .66, .8, S.crown(), a.score > b.score ? -5 : 5); })(),
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 540 * 3 + 28, height: 960 * 2 + 14 } });
  await p.setContent(`<style>body{margin:0;background:#14151f;display:grid;grid-template-columns:repeat(3,540px);gap:14px}svg{display:block}</style>` + shots.map((s) => S.svg(S.DEFS + S.MORE + S.room() + s, 540)).join("")); await p.screenshot({ path: path.join(OUT, "all.png") }); await br.close(); console.log("scores", a.score, b.score, "papers", small.w | 0, big.w | 0, pairL.w | 0);
})();
