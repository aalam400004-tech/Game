// Plays the real FaceClimber.ts (fake runtime) over the drawn person: node tools/preview.cjs <build dir> -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 360, A = 9 / 16, T = 9 / 20.5, X = 3 / 4, files = {}, data = (f) => (files[f] = files[f] || "data:image/png;base64," + fs.readFileSync(f).toString("base64"));
/** set: how the climb stands at the start. until: when the picture is taken */
const shot = (aspect, mood, f, set, until) => {
  let seed = 11; const real = Math.random; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const W = boot(build, { aspect, store: { faceclimber_best: 340 } }), c = W.lens.climb, band = aspect < A ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band, wide = Math.max(1080, 1920 * aspect), off = (1080 - wide) / 2;
  const turn = 1.1 * f.em * Math.sin(((f.yaw || 0) * Math.PI) / 180); // the head stays, the eyes go to the side
  W.meet({ ...f, x: f.x + turn }); Object.assign(c, set); for (let i = 0; i < 900 && !until(c, W.lens); i++) W.step(); W.step(); Math.random = real;
  const img = (v) => { const w = (v.r - v.l) * wide, h = (v.b - v.t) * H, x = v.l * wide + off, y = v.t * H - band; return `<image href="${data(v.file)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" transform="rotate(${v.deg} ${x + w / 2} ${y + h / 2})" opacity="${v.tint.w}"/>`; }, line = (y) => `<path d="M${off} ${y}H${off + wide}" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(W0 * wide) / 1080}" height="${(W0 * H) / 1080}" viewBox="${off} ${-band} ${wide} ${H}"><rect x="${off}" y="${-band}" width="${wide}" height="${H}" fill="#A9BFCC"/>${S.room()}${S.person(mood, { x: f.x, y: f.y, s: f.em / 134, lean: f.deg || 0, turn })}${W.visible().map(img).join("")}${line(230)}${line(1440)}</svg>`;
};
(async () => {
  const him = { x: 540, y: 760, em: 134 }, near = { x: 560, y: 720, em: 185 }, high = { x: 520, y: 470, em: 150 }, s = "smile", c = S.calm, later = (t) => (q, L) => L.time > t;
  const out = [[A, c, him, {}, later(0.4)], [A, c, { ...him, yaw: 14 }, {}, later(0.9)], [A, S.wide, { ...him, mouth: 1 }, { y: 1.05 }, (q) => q.phase === "spit" && q.t > 0.2], [A, c, him, { y: 0.1 }, later(0.3)], [A, s, { ...him, yaw: 16 }, { y: -1.15 }, (q) => q.phase === "top" && q.t > 0.4], [A, S.wow, him, { y: -0.8, faces: 6, x: 1.1 }, (q) => q.phase === "hang" && q.t > 0.35],
    [A, s, him, { y: -1.15, faces: 9 }, (q) => q.phase === "top" && q.t > 1.35], [A, c, near, { y: 0.8, faces: 3 }, later(0.4)], [A, s, high, { y: -1.15, faces: 4 }, (q) => q.phase === "top" && q.t > 0.4], [T, c, him, {}, later(0.6)], [T, s, near, { y: -1.15, faces: 9 }, (q) => q.phase === "top" && q.t > 1], [X, c, { ...him, yaw: -16 }, { y: -0.8, faces: 5 }, later(0.25)]].map((a) => shot(...a));
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 6 * W0 + 190, height: 640 + 834 });
  await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;align-content:flex-start}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${S.DEFS}${S.MORE}</svg>${out.join("")}`);
  await p.screenshot({ path: path.join(root, "preview/screens.png") }); await b.close();
})();
