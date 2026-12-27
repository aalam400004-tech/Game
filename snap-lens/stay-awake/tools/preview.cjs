// Plays the real StayAwake.ts (fake runtime) over the drawn player: node tools/preview.cjs <build dir> -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { DEFS, hero } = require("./lib.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), F0 = { x: 540, y: 740, gap: 175, deg: 0 }, W0 = 360;
let id = 0;
const own = (x) => { const n = "q" + ++id; return x.replaceAll('id="e', `id="${n}e`).replace(/url\(#e(\d)/g, `url(#${n}e$1`); };
const me = (f, brow, shut) => own(S.room() + (f === F0 ? S.person({ up: brow, lid: shut }) : f ? `<g transform="rotate(${f.deg} ${f.x} ${f.y})">${hero(f.x, f.y, { up: brow, lid: shut }, f.gap / 140)}</g>` : ""));
const files = {}, data = (f) => (files[f] = files[f] || "data:image/png;base64," + fs.readFileSync(f).toString("base64"));
const shot = (aspect, f, script) => {
  const W = boot(build, { aspect, camera: [720, Math.round(720 / aspect)] }), band = aspect < 9 / 16 ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band;
  W.meet(f); W.shut = 0;
  for (const [brow, shut, s] of script) { if (brow === "again") { W.touch(540, 1366); continue; } const a = W.brow, b = W.shut; for (let i = 0; i < Math.round(s * 30); i++) { const k = Math.min(1, (i + 1) / 3); W.brow = a + (brow - a) * k; W.shut = b + (shut - b) * k; W.step(); } }
  const img = (v) => { const w = (v.r - v.l) * 1080, h = (v.b - v.t) * H, x = v.l * 1080, y = v.t * H - band, t = `transform="rotate(${v.deg} ${x + w / 2} ${y + h / 2})" opacity="${v.tint.w}"`, s = v.tex.still || (v.tex.cut && W.lens.lost.tex.still);
    if (s) { const c = v.tex.cut ? W.cuts[W.cuts.length - 1] : { x: 0, y: 0, w: 1, h: 1 }; return `<g ${t}><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${c.x * 1080} ${c.y * H - band} ${c.w * 1080} ${c.h * H}" preserveAspectRatio="none"><rect x="0" y="${-band}" width="1080" height="${H}" fill="#C9D5DA"/>${me(s.f, s.brow, s.shut)}</svg></g>`; }
    if (v.name.match(/^(Edge|Dim|Flash)/)) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${[v.tint.x, v.tint.y, v.tint.z].map((c) => Math.round(c * 255))})" ${t}/>`;
    return `<image href="${data(v.file)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${t}/>`; };
  const line = (y) => `<path d="M0 ${y}H1080" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W0}" height="${(W0 * H) / 1080}" viewBox="0 ${-band} 1080 ${H}"><rect y="${-band}" width="1080" height="${H}" fill="#C9D5DA"/>${me(W.f, W.brow, W.shut)}${W.visible().map(img).join("")}${line(230)}${line(1440)}</svg>`;
};
(async () => {
  const go = [[0, 0, 1], [1, 0, 0.3], [0, 0, 0.2]], sleep = [...go, [0, 0, 1], [0, 1, 0.55]], keep = Array(14).fill([[1, 0, 0.4], [0, 0, 0.6]]).flat(), near = { x: 600, y: 800, gap: 290, deg: 10 }, far = { x: 330, y: 620, gap: 95, deg: -14 }, A = 9 / 16, T = 9 / 20.5;
  const out = [[A, F0, [[0, 0, 2.3]]], [A, F0, [...go, [0, 0, 2.9]]], [A, F0, [...go, [0, 0, 1.6], [1, 0, 0.17]]], [A, F0, [...sleep, [0, 1, 1]]], [A, F0, [...sleep, [0, 0, 2.55]]], [A, F0, [...sleep, [0, 0, 4]]], [A, F0, [...go, ...keep]],
    [T, F0, [...go, [0, 0, 2.9]]], [T, F0, [...sleep, [0, 1, 1.8]]], [T, F0, [...sleep, [0, 0, 4]]], [A, near, [...go, [0, 0, 2.9]]], [A, near, [...sleep, [0, 0, 4]]], [A, far, [...sleep, [0, 1, 1.8]]], [A, far, [...sleep, [0, 0, 4]]]].map((a) => shot(...a));
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 7 * W0 + 84, height: 1494 });
  await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg>${out.join("")}`);
  await p.screenshot({ path: path.join(root, "preview/screens.png") }); await b.close();
})();
