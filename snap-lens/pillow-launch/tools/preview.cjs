// Runs the real PillowLaunch.ts on the fake runtime and draws what it shows.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (dashed red = safe zone; the plain face stands in for the camera)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const build = path.resolve(process.argv[2]);
const W0 = 360;
const CAM = (cut) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block${cut ? ";clip-path:ellipse(38.5% 48% at 50% 50%)" : ""}"><rect width="100" height="100" fill="#8fa38a"/><path d="M20 45C16 0 84 0 80 45Z" fill="#33241c"/><ellipse cx="50" cy="52" rx="28" ry="38" fill="#d9b08c"/><path d="M22 42C24 12 76 12 78 42C66 24 34 24 22 42Z" fill="#33241c"/><circle cx="39" cy="47" r="3" fill="#33241c"/><circle cx="61" cy="47" r="3" fill="#33241c"/><path d="M38 70H62" stroke="#8d5050" stroke-width="3"/></svg>`;
const snap = (W) => {
  const s = W.visible().map((v) => {
    const at = `position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%;transform:rotate(${v.deg}deg)`;
    if (v.file === "face" || v.file === "still") return `<div style="${at}">${CAM(v.file === "still")}</div>`;
    return `<img src="file://${v.file}" style="${at};opacity:${v.tint.w}">`;
  }).join("");
  const h = Math.max(1920, 1080 / W.aspect), y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + (h - 1920) / 2) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none;background:#0f0">${s}${y(230)}${y(1440)}</div>`;
};
const wait = (W, s) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) W.step(1 / 60); };
const until = (W, phase, s) => { while (W.lens.toss.phase !== phase) W.step(1 / 60); while (W.lens.toss.t < s) W.step(1 / 60); };
Math.random = () => 0.5;
(async () => {
  const shots = [];
  let W = boot(build); wait(W, 0.5); shots.push(snap(W)); // nobody in the camera
  W.fire("FaceFoundEvent"); wait(W, 1.1); shots.push(snap(W));
  W.flick(150); until(W, "throw", 0.18); shots.push(snap(W));
  until(W, "hit", 0.2); shots.push(snap(W));
  until(W, "fly", 0.6); shots.push(snap(W)); until(W, "fly", 1.4); shots.push(snap(W)); until(W, "fly", 3.3); shots.push(snap(W));
  until(W, "land", 1.5); shots.push(snap(W));
  for (const aspect of [9 / 19.5, 3 / 4]) {
    W = boot(build, { aspect }); W.fire("FaceFoundEvent"); wait(W, 0.8); shots.push(snap(W));
    W.flick(100); until(W, "hit", 0.1); if (aspect < 0.5) shots.push(snap(W));
    until(W, "fly", 1.9); shots.push(snap(W)); until(W, "land", 1.5); shots.push(snap(W));
  }
  const tmp = path.join(os.tmpdir(), "pillow-preview.html");
  fs.writeFileSync(tmp, `<body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:1476px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
  await p.goto("file://" + tmp);
  await p.screenshot({ path: path.resolve(__dirname, "../preview/screens.png"), fullPage: true });
  await b.close();
})();
