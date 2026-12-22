// Runs the real NoseDraw.ts (Demo on) on the fake runtime and draws what it shows.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (red = Snapchat's own zones)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const W0 = 360;
const face = `<svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><rect width="1080" height="1920" fill="#7d8894"/><ellipse cx="540" cy="820" rx="270" ry="360" fill="#c9a389"/>
  <circle cx="440" cy="730" r="28" fill="#4a352b"/><circle cx="640" cy="730" r="28" fill="#4a352b"/><path d="M540 760 L510 880 H560" stroke="#8d6a55" stroke-width="14" fill="none"/><path d="M460 990 Q540 1040 620 990" stroke="#8d5050" stroke-width="18" fill="none"/></svg>`;
const snap = (W) => {
  const h = W0 / W.aspect;
  const s = W.visible().map((v) => `<img src="file://${v.file}" style="position:absolute;opacity:${v.alpha};left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%">`).join("");
  const z = (c) => `<div style="position:absolute;left:0;right:0;${c};background:rgba(229,72,77,.3)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${h}px;flex:none">${face}${s}${z("top:0;height:12%")}${z("bottom:0;height:25%")}</div>`;
};
const until = (W, ok) => { for (let i = 0; i < 3000 && !ok(W.lens.game); i++) W.step(); };
(async () => {
  const shots = [];
  let W = boot(process.argv[2], {});
  W.step(); shots.push(snap(W)); // no face yet
  W = boot(process.argv[2], { demo: true });
  until(W, (g) => g.phase === "count" && g.time > 0.5); shots.push(snap(W));
  until(W, (g) => g.stage === 1 && g.drawTime > 3); shots.push(snap(W));
  until(W, (g) => g.stage === 2 && g.phase === "score"); shots.push(snap(W));
  W.aspect = 9 / 19.5;
  until(W, (g) => g.stage === 3 && g.drawTime > 3.5); shots.push(snap(W));
  until(W, (g) => g.phase === "end"); W.step(); shots.push(snap(W));
  const tmp = path.join(os.tmpdir(), "nose-draw-preview.html");
  fs.writeFileSync(tmp, `<body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:1104px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1128, height: 1460 } });
  await p.goto("file://" + tmp);
  await p.screenshot({ path: path.resolve(__dirname, "../preview/screens.png") });
  await b.close();
})();
