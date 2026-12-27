// Plays the real Marshmallow.ts (fake runtime) over the drawn players: node tools/preview.cjs <build dir> -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { DEFS } = require("./lib.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), Q = require(path.join(build, "Assets/Scripts/Rules.js")), W0 = 360, files = {};
const data = (f) => (files[f] = files[f] || "data:image/png;base64," + fs.readFileSync(f).toString("base64")), mouth = (f) => ({ x: f.x, y: f.y + f.em });
const who = (f, i) => { const m = { up: 0.3, lid: 0, ...(f.mouth ? { open: 1.1 } : { grin: 1 }) }, g = { x: f.x, y: f.y, s: f.em / 134 }; return i ? S.friend(m, g) : S.person(m, g); };
const shot = (aspect, players, script) => {
  const W = boot(build, { aspect }), band = aspect < 9 / 16 ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band; players.forEach((f, i) => W.meet({ ...f }, i));
  const wait = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; wait(0.5);
  for (const [what, p, s] of script) { if (what === "wait") { wait(p); continue; } const x = 540 + (p.x - 540) / Q.DRAG.gain, y = 1300 + (p.y - 1300) / Q.DRAG.gain; W.touch("Start", 540, 1300); W.touch("Move", x, y); wait(0.1); if (what === "throw") W.touch("End", x, y); wait(s); }
  const img = (v) => { const w = (v.r - v.l) * 1080, h = (v.b - v.t) * H, x = v.l * 1080, y = v.t * H - band; return `<image href="${data(v.file)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" transform="rotate(${v.deg} ${x + w / 2} ${y + h / 2})" opacity="${v.tint.w}"/>`; }, line = (y) => `<path d="M0 ${y}H1080" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W0}" height="${(W0 * H) / 1080}" viewBox="0 ${-band} 1080 ${H}"><rect y="${-band}" width="1080" height="${H}" fill="#C9D5DA"/>${S.room()}${W.faces.map((f, i) => (f ? who(f, i) : "")).reverse().join("")}${W.visible().map(img).join("")}${line(230)}${line(1440)}</svg>`;
};
(async () => {
  const me = { x: 540, y: 640, em: 147, mouth: 0 }, open = { ...me, mouth: 1 }, one = { x: 300, y: 650, em: 110, mouth: 0 }, two = { x: 780, y: 600, em: 110, mouth: 1 }, near = { x: 620, y: 720, em: 260, mouth: 1 }, far = { x: 260, y: 600, em: 60, mouth: 1 }, A = 9 / 16, T = 9 / 20.5;
  const hit = (f) => ["throw", mouth(f), 1.6], off = (f, u, v, s = 1.6) => ["throw", { x: f.x + u * f.em, y: f.y + v * f.em }, s], miss = ["throw", { x: 540, y: 90 }, 1.6];
  const out = [[A, [me], [["wait", 0.3]]], [A, [open], [hit(open), ["throw", mouth(open), 0.35]]], [A, [open], [hit(open), ["throw", mouth(open), 0.75]]], [A, [open], [off(open, -0.85, 0.5)]], [A, [one, two], [hit(two), off(one, 0, 1), hit(two), ["drag", mouth(two), 0]]], [A, [open], [hit(open), off(open, -0.85, 0.5), hit(open), off(open, 0.5, -0.9), hit(open), ["wait", 1.5]]], [A, [me], [0, 1, 2, 3].map(() => hit(me))],
    [T, [me], [["wait", 0.3]]], [T, [open], [hit(open), ["throw", mouth(open), 0.75]]], [T, [open], [hit(open), hit(open), hit(open), miss, off(open, 0.9, 0.4), ["wait", 1.5]]], [A, [near], [hit(near), ["throw", mouth(near), 0.75]]], [A, [near], [off(near, -0.6, 0.4), off(near, 0.4, 0), off(near, 0.3, -0.9)]], [A, [far], [hit(far), ["throw", mouth(far), 0.75]]], [A, [], [["wait", 0.5]]]].map((a) => shot(...a));
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 7 * W0 + 84, height: 1494 });
  await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg>${out.join("")}`);
  await p.screenshot({ path: path.join(root, "preview/screens.png") }); await b.close();
})();
