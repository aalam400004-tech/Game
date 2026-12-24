// Runs the real SignMyName.ts on the fake runtime and draws what it shows.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (dashed red = safe zone; the plain face stands in for the camera)
const path = require("path"), fs = require("fs"), os = require("os"), zlib = require("zlib");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, "..");
const W0 = 420;
const png = ({ w, h, px }) => { // the ink texture; its first row is the bottom one
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) Buffer.from(px.buffer, (h - 1 - y) * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const part = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4, "latin1"); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6], 8);
  return "data:image/png;base64," + Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), part("IHDR", head), part("IDAT", zlib.deflateSync(raw)), part("IEND", Buffer.alloc(0))]).toString("base64");
};
const CAM = `<svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style="position:absolute;width:100%;height:100%"><rect x="-900" width="2900" height="1920" fill="#5b6675"/><path d="M210 1360C210 1040 360 970 540 970S870 1040 870 1360V1920H210Z" fill="#2F3E55"/><ellipse cx="540" cy="500" rx="150" ry="195" fill="#d9b08c"/><path d="M390 450C400 270 680 270 690 450C620 370 460 370 390 450Z" fill="#33241c"/></svg>`;
const snap = (W) => {
  const h = Math.max(1920, 1080 / W.aspect), zoom = (W0 / W.aspect) / h;
  const s = W.visible().map((v) => {
    const at = `position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%`;
    if (v.text !== null && v.text !== undefined) return `<div dir="auto" style="${at};display:flex;align-items:center;justify-content:center;font:${(v.size / 0.8) * zoom}px Q;color:#1E2340;white-space:pre">${v.text}</div>`;
    return `<img src="${v.tex.px ? png(v.tex) : "file://" + v.file}" style="${at}">`;
  }).join("");
  const y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + (h - 1920) / 2) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none">${CAM}${s}${y(230)}${y(1440)}</div>`;
};
const wait = (W, s) => { for (let t = 0; t < s - 1e-6; t += 1 / 30) W.step(); };
const start = (name, lang, o) => { const W = boot(build, o); wait(W, 0.5); if (lang !== W.lens.entry.lang) W.lens.entry.switchLang(); for (const c of name) W.lens.entry.type(c); W.lens.showName(); W.step(); return W; };
(async () => {
  const shots = [];
  for (const [name, lang] of [["Samer", "en"], ["سامر", "ar"]]) {
    const W = start(name, lang); shots.push(snap(W)); W.lens.sign(); wait(W, 1.5); shots.push(snap(W)); wait(W, 2); shots.push(snap(W));
    for (const i of [0, 2]) { W.lens.chooseStyle(i); wait(W, 2); shots.push(snap(W)); }
  }
  for (const aspect of [9 / 21, 3 / 4]) { const W = start("عبدالله", "ar", { aspect }); shots.push(snap(W)); W.lens.sign(); wait(W, 3.5); shots.push(snap(W)); }
  const tmp = path.join(os.tmpdir(), "signature-preview.html");
  fs.writeFileSync(tmp, `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(file://${root}/Assets/Fonts/QamoosTajawal-ExtraBold.ttf)}</style><body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:2150px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2180, height: 1000 } });
  await p.goto("file://" + tmp);
  await p.screenshot({ path: path.join(root, "preview/screens.png"), fullPage: true });
  await b.close();
})();
