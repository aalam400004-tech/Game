// Runs the real SheepTug.ts on the fake runtime and draws what it shows.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (red = Snapchat's own zones)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const W0 = 360;
const snap = (W) => {
  const faces = W.lens.heads.map((h, i) => { // a stand-in face where the fake head really is
    if (!W.lens.visible[i]) return "";
    const c = W.lens.headPoint(i, 0, 0), u = (W.lens.headPoint(i, 8, 0).x - W.lens.headPoint(i, -8, 0).x) / 16;
    return `<g transform="translate(${c.x} ${c.y}) scale(${u})"><ellipse cy="-1" rx="8.5" ry="12" fill="#c9a389"/><circle cx="-3.2" cy="-3" r="1" fill="#4a352b"/><circle cx="3.2" cy="-3" r="1" fill="#4a352b"/><ellipse cy="5" rx="2.4" ry="1.8" fill="#5a2d2d"/></g>`;
  }).join("");
  const h = W0 / W.aspect, H = 1080 / W.aspect, off = (H - 1920) / 2;
  const s = W.visible().map((v) => `<img src="file://${v.file}" style="position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%">`).join("");
  const z = (c) => `<div style="position:absolute;left:0;right:0;${c};background:rgba(229,72,77,.3)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${h}px;flex:none;background:#7d8894"><svg viewBox="0 ${-off} 1080 ${H}" style="position:absolute;inset:0;width:100%;height:100%">${faces}</svg>${s}${z("top:0;height:12%")}${z("bottom:0;height:25%")}</div>`;
};
const until = (W, ok, every = []) => { for (let i = 0; i < 3000 && !ok(W.lens.game); i++) { if (W.lens.game.phase === "play") every.forEach((n, k) => { if (n && i % n === 0) W.chomp(k); }); W.step(); } for (let i = 0; i < 12 && W.lens.game.phase === "end"; i++) W.step(); };
const one = (o) => { const W = boot(process.argv[2], o); W.pose[0].y = 5; W.pose[0].z = -48; W.found(0); return W; };
(async () => {
  const shots = [];
  let W = boot(process.argv[2], {}); W.step(0.5); shots.push(snap(W));
  W = one(); until(W, (g) => g.phase === "count" && g.time > 0.3); shots.push(snap(W));
  until(W, (g) => g.phase === "play" && g.time > 4, [9]); shots.push(snap(W));
  until(W, (g) => g.phase === "end", [9]); shots.push(snap(W));
  W = one({ aspect: 9 / 19.5 }); until(W, (g) => g.phase === "end", [22]); shots.push(snap(W));
  W = boot(process.argv[2], { aspect: 9 / 19.5 }); W.pose.forEach((p, i) => { p.x = i ? 8 : -8; p.y = 6; p.z = -70; }); W.found(0); W.found(1);
  until(W, (g) => g.phase === "play" && g.time > 3, [9, 11]); shots.push(snap(W));
  until(W, (g) => g.phase === "end", [9, 13]); shots.push(snap(W));
  const tmp = path.join(os.tmpdir(), "sheep-tug-preview.html");
  fs.writeFileSync(tmp, `<body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:1476px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1460 } });
  await p.goto("file://" + tmp);
  await p.screenshot({ path: path.resolve(__dirname, "../preview/screens.png") });
  await b.close();
})();
