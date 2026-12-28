// Plays the real PopThousand.ts (fake runtime) over the drawn person: node tools/preview.cjs <build dir> -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 360, files = {}, data = (f) => (files[f] = files[f] || "data:image/png;base64," + fs.readFileSync(f).toString("base64"));
const A = 9 / 16, T = 9 / 20.5, X = 3 / 4, HIM = { x: 540, y: 575, em: 121 };
/** left: shots left when it stops. wait: seconds after that. score: given before the last shots, to see the end */
const shot = (aspect, mood, f, left, wait, score) => {
  let seed = 7; const real = Math.random; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const W = boot(build, { aspect }), band = aspect < A ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band, wide = Math.max(1080, 1920 * aspect), off = (1080 - wide) / 2, g = W.lens.round; if (f) W.meet({ ...f, deg: f.deg || 0 }); const step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; step(1);
  while (g.shots > left) { if (g.phase === "ready") { step(0.4); if (score && g.shots === left + 1) g.score = score; W.touch("Start", 300, 500); } W.step(); } if (wait < 0) { while (g.phase !== "over") W.step(); wait = -wait; } step(wait); Math.random = real;
  const img = (v) => { const w = (v.r - v.l) * wide, h = (v.b - v.t) * H, x = v.l * wide + off, y = v.t * H - band; return `<image href="${data(v.file)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" transform="rotate(${v.deg} ${x + w / 2} ${y + h / 2})" opacity="${v.tint.w}"/>`; }, line = (y) => `<path d="M${off} ${y}H${off + wide}" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(W0 * wide) / 1080}" height="${(W0 * H) / 1080}" viewBox="${off} ${-band} ${wide} ${H}"><rect x="${off}" y="${-band}" width="${wide}" height="${H}" fill="#C9D5DA"/>${S.room()}${f ? `<g transform="rotate(${f.deg || 0} ${f.x} ${f.y})">${S.person(mood, { x: f.x, y: f.y, s: f.em / 134 })}</g>` : ""}${W.visible().map(img).join("")}${line(230)}${line(1440)}</svg>`;
};
(async () => {
  const c = S.calm, w = S.wow, s = "smile", near = { x: 560, y: 640, em: 180 }, lean = { x: 470, y: 600, em: 125, deg: 18 };
  const out = [[A, c, HIM, 10, 0], [A, w, HIM, 9, 0.35], [A, w, HIM, 9, 0.8], [A, c, HIM, 7, 1.6], [A, s, HIM, 4, 0.4, 980], [A, s, HIM, 0, -2, 999], [A, c, near, 10, 0], [A, s, near, 5, 0.3], [A, s, near, 0, -2, 999], [A, s, lean, 3, 1.5], [A, s, null, 6, 0.4], [T, c, HIM, 8, 0.3], [T, s, HIM, 0, -2, 999], [X, w, HIM, 7, 0.35]].map((a) => shot(...a));
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 6 * W0 + 70, height: 2 * 654 + 834 });
  await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;align-content:flex-start}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${S.DEFS}${S.MORE}</svg>${out.join("")}`);
  await p.screenshot({ path: path.join(root, "preview/screens.png") }); await b.close();
})();
