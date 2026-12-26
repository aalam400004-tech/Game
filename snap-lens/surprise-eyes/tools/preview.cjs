// Plays the real SurpriseEyes.ts (fake runtime), bends the drawn player with the circles it asks for, and pictures it:
// node tools/preview.cjs <build dir> -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { DEFS, hero } = require("./lib.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 400, F0 = { x: 540, y: 760, gap: 210, deg: 0 };
const img = (v) => { const w = (v.r - v.l) * 1080, h = (v.b - v.t) * 1920, x = v.l * 1080, y = v.t * 1920; return `<image href="data:image/png;base64,${fs.readFileSync(v.file).toString("base64")}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" opacity="${v.tint.w}" transform="rotate(${v.deg} ${x + w / 2} ${y + h / 2})"/>`; };
const wrap = (x) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W0}" height="${(W0 * 16) / 9}" viewBox="0 0 1080 1920">${DEFS}${S.MORE}${x}</svg>`, line = (y) => `<path d="M0 ${y}H1080" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".7"/>`;
(async () => {
  const b = await chromium.launch(), { p } = await S.bench(b);
  const shot = async (f, script) => { const W = boot(build); W.meet(f); for (const [brow, s] of script) { const from = W.brow; for (let i = 0; i < Math.round(s * 30); i++) { W.brow = from + (brow - from) * Math.min(1, (i + 1) / 5); W.step(); } }
    const me = f === F0 ? S.person(W.brow) : `<g transform="rotate(${f.deg} ${f.x} ${f.y})">${hero(f.x, f.y, { up: W.brow }, f.gap / 140)}</g>`;
    return p.evaluate((a) => shot(a), { under: wrap(S.room() + me), over: wrap(W.visible().map(img).join("") + line(230) + line(1440)), bends: W.bends().map((c) => [c.x, c.y, c.r, c.power]), w: W0 }); };
  const near = { x: 540, y: 800, gap: 330, deg: 0 }, far = { x: 380, y: 620, gap: 110, deg: -12 }, out = [];
  for (const [f, s] of [[F0, [[0, 2.3]]], [F0, [[0, 1], [0.6, 0.5]]], [F0, [[0, 1], [1, 0.6]]], [F0, [[0, 1], [1, 1.5]]], [F0, [[0, 1], [1, 1], [0, 0.3]]], [near, [[0, 2.3]]], [near, [[0, 1], [1, 1.5]]], [far, [[0, 1], [1, 1.5]]]]) out.push(await shot(f, s));
  await p.setViewportSize({ width: 4 * W0 + 42, height: 1436 }); await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px}</style>${out.map((u) => `<img src="data:image/png;base64,${u}">`).join("")}`);
  await p.screenshot({ path: path.join(root, "preview/screens.png") }); await b.close();
})();
