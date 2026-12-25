// Draws with a finger on the real DoodleWalks.ts (fake runtime) and pictures what it shows: node tools/preview.cjs <build dir> -> preview/screens.png
// (dashed red = safe zone; the drawn player stands in for the camera)
const path = require("path"), fs = require("fs"), os = require("os"), zlib = require("zlib"), { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs"), { DEFS } = require("./lib.cjs"), S = require("./screens.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 360;
const png = ({ px, w, h }) => { // rows come from the bottom
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(px.buffer, (h - 1 - y) * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const part = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([n, b, c]); }, head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return "data:image/png;base64," + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", head), part("IDAT", zlib.deflateSync(raw)), part("IEND", Buffer.alloc(0))]).toString("base64");
};
const snap = (W, mood = "calm") => {
  const h = Math.max(1920, 1080 / W.aspect), wide = Math.max(1080, 1920 * W.aspect), band = (h - 1920) / 2;
  const s = W.visible().map((v) => `<img src="${v.file === "art" ? png(v.tex) : "file://" + v.file}" style="position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%;transform:rotate(${v.deg}deg);opacity:${v.tint.w}">`).join("");
  const y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + band) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`;
  const me = W.f ? `<svg viewBox="${540 - wide / 2} ${-band} ${wide} ${h}" style="position:absolute;inset:0;width:100%;height:100%"><rect x="-900" y="-900" width="3000" height="4000" fill="#c5d2d9"/>${S.person(mood, W.f.y)}</svg>` : "";
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none;background:#c5d2d9">${me}${s}${y(230)}${y(1440)}</div>`;
};
// the finger goes along an SVG path of tools/screens.cjs
const FACE = { x: 540, y: 760, w: 365 }, COLOR = { fish: 0, house: 3, star: 2, squig: 1, cup: 1, ice: 1 };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1872, height: 1000 } });
  const trace = {}; for (const [n, o] of Object.entries(S.D)) trace[n] = await p.evaluate((d) => d.match(/M[^M]+/g).map((q, i, all) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); e.setAttribute("d", all.slice(0, i + 1).join("")); const f = document.createElementNS("http://www.w3.org/2000/svg", "path"); f.setAttribute("d", all.slice(0, i).join("") || "M0 0"); const a = i ? f.getTotalLength() : 0, z = e.getTotalLength(), pts = []; for (let s = a + 0.5; s < z; s += 22) { const c = e.getPointAtLength(s); pts.push([c.x, c.y]); } const c = e.getPointAtLength(z - 0.1); pts.push([c.x, c.y]); return pts; }), o.d);
  const make = (n, { o = {}, face = FACE, k = 1.2, mid = [540, 900] } = {}) => { const W = boot(build, o); W.step(); if (face) W.meet(face); const c = require(path.join(build, "Assets/Scripts/Layout.js")).TOOLS.colors[COLOR[n]]; W.down(c[0], c[1]); W.up(); for (const s of trace[n]) { const q = s.map(([x, y]) => [mid[0] + x * k, mid[1] + y * k]); W.down(...q[0]); for (const v of q) { W.move(...v); W.step(); } W.up(); } W.step(); return W; };
  const wait = (W, s) => { for (let i = 0; i < s * 30; i++) W.step(); return W; }, wake = (W, s) => { W.down(884, 1350); W.up(); return wait(W, s); };
  const shots = []; { const W = boot(build); W.meet(FACE); wait(W, 1.1); shots.push(snap(W)); }
  shots.push(snap(wait(make("fish"), 1.4)), snap(wake(make("fish"), 0.12)), snap(wake(make("fish"), 0.25 + 1.4), "dance"), snap(wake(make("fish"), 2.9), "smile"), snap(wake(make("fish"), 4.6), "smile"), snap(wake(make("fish"), 5.65), "smile"), snap(wake(make("fish", { face: { ...FACE, y: 860 } }), 8.3), "smile"), snap(wake(make("house"), 1.6)), snap(wake(make("house"), 3), "smile"), snap(wake(make("star"), 8.8), "smile"), snap(wake(make("cup", { face: null }), 8.5)), snap(wake(make("squig", { face: { ...FACE, y: 540 } }), 8.3)), snap(wake(make("ice", { o: { aspect: 9 / 19.5 }, face: { ...FACE, y: 540 } }), 9.2), "smile"), snap(wake(make("house", { o: { aspect: 3 / 4 } }), 8.3), "smile"));
  const tmp = path.join(os.tmpdir(), "doodle-preview.html");
  fs.writeFileSync(tmp, `<meta charset="utf-8"><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg><body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:1848px">${shots.join("")}</body>`);
  await p.goto("file://" + tmp); await p.screenshot({ path: path.join(root, "preview/screens.png"), fullPage: true }); await b.close();
})();
