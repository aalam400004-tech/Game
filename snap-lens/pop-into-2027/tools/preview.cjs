// Plays the real PopInto2027.ts (fake runtime) over the drawn person: node tools/preview.cjs <build dir> [out.png] -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { DEFS } = require("./lib.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 360, A = 9 / 16;
const Real = Date, zero = +new Real(2027, 0, 1);
/** left: seconds to midnight when the picture is taken (below 0: opened after it, and this long ago) */
const shot = (left, { aspect = A, f = {}, mood = S.calm, cut = true } = {}) => {
  let W = null; const run = left > 0 ? 2.5 : -left, from = left > 0 ? zero - (left + run) * 1000 : zero + 1000; global.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(global.Date.now()); } static now() { return from + (W ? W.now * 1000 : 0); } };
  W = boot(build, { aspect, background: cut ? {} : null }); const band = aspect < A ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band, wide = Math.max(1080, 1920 * aspect), off = (1080 - wide) / 2, me = { x: 540, y: 740, em: 145, open: 0, deg: 0, ...f };
  W.meet(me); for (let i = 0; i < Math.round(run * 30); i++) W.step();
  const k = W0 / 1080, X = (u) => u * wide * k, Y = (v) => v * H * k, all = [], cam = (l) => (typeof l === "object" && l ? l.unique : 9);
  for (const v of W.visible()) all.push({ cam: cam(v.layer), tint: [v.color.x, v.color.y, v.color.z], order: v.order, file: path.basename(v.file), x: X((v.l + v.r) / 2), y: Y((v.t + v.b) / 2), w: X(v.r - v.l), h: Y(v.b - v.t), deg: v.deg, alpha: v.color.w });
  for (const m of W.meshes()) all.push({ cam: cam(m.layer), order: m.order, file: path.basename(m.file), alpha: 1, quads: m.tris.filter((_, i) => i % 2 === 0).map((q) => ({ p: q.map(([u, v]) => [X(u), Y(v)]), uv: q.uv })) });
  for (const n of ["Number", ...[...Array(8)].map((_, i) => "Clock" + i)]) { const t = W.text(n); if (t) { const size = (t.size / 0.465) * k; all.push({ cam: 9, order: t.order, alpha: 1, text: t.text, edge: n === "Number", fill: t.text === ":" ? "#FFC52E" : "#fff", x: X((t.l + t.r) / 2), y: Y((t.t + t.b) / 2) - (17 * size) / 92, size }); } }
  const svg = (x) => "data:image/svg+xml;base64," + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide * k * 2}" height="${H * k * 2}" viewBox="${off} ${-band} ${wide} ${H}">${DEFS}${S.MORE}${x}</svg>`).toString("base64");
  return { w: wide * k, h: H * k, k, band, cut, all: all.sort((p, q) => p.cam - q.cam || p.order - q.order), room: svg(`<rect x="${off}" y="${-band}" width="${wide}" height="${H}" fill="#C9D5DA"/>${S.room()}`), person: svg(`<g transform="rotate(${me.deg} ${me.x} ${me.y})">${S.person(mood, { x: me.x, y: me.y, s: (1.08 * me.em) / 145 })}</g>`) };
};
const paint = async ({ shots, files }) => {
  const get = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, pics = {}; for (const n in files) pics[n] = await get(files[n]);
  const list = [...document.querySelectorAll("canvas")];
  for (let n = 0; n < list.length; n++) {
    const s = shots[n], c = list[n], K = 2; c.width = s.w * K; c.height = s.h * K; const g = c.getContext("2d"); g.scale(K, K); const room = await get(s.room), person = await get(s.person); g.drawImage(room, 0, 0, s.w, s.h); if (!s.cut) g.drawImage(person, 0, 0, s.w, s.h); let before = 0;
    const man = () => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const q = o.getContext("2d"); q.drawImage(person, 0, 0, o.width, o.height); q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(0,0,0,.23)"; q.fillRect(0, 0, o.width, o.height); g.drawImage(o, 0, 0, s.w, s.h); };
    for (const o of s.all) {
      if (s.cut && before < 9 && o.cam === 9) man(); before = o.cam; g.save(); g.globalAlpha = o.alpha;
      if (o.quads) for (const { p, uv } of o.quads) { const [a, b, d] = p, im = pics[o.file], W = im.width, H = im.height, sw = (uv[1][0] - uv[0][0]) * W, sh = (uv[1][1] - uv[2][1]) * H; g.save(); g.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (d[0] - b[0]) / sh, (d[1] - b[1]) / sh, a[0], a[1]); g.drawImage(im, uv[0][0] * W, (1 - uv[0][1]) * H, sw, sh, 0, 0, sw, sh); g.restore(); }
      else if (o.text) { g.font = `${o.size}px Q`; g.fillStyle = o.fill; g.textAlign = "center"; if (o.edge) { g.strokeStyle = "#8E0E3A"; g.lineWidth = o.size * 0.12; g.lineJoin = "round"; g.strokeText(o.text, o.x, o.y + o.size * 0.34); } g.fillText(o.text, o.x, o.y + o.size * 0.34); }
      else { g.translate(o.x, o.y); g.rotate((o.deg * Math.PI) / 180); let im = pics[o.file]; if (o.tint.some((v) => v !== 1)) { const q = document.createElement("canvas"); q.width = im.width; q.height = im.height; const e = q.getContext("2d"); e.drawImage(im, 0, 0); e.globalCompositeOperation = "source-in"; e.fillStyle = `rgb(${o.tint.map((v) => v * 255)})`; e.fillRect(0, 0, q.width, q.height); im = q; } g.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.h); }
      g.restore();
    }
    g.strokeStyle = "rgba(255,60,60,.6)"; g.setLineDash([5, 4]); for (const y of [230, 1440]) { g.beginPath(); g.moveTo(0, (y + s.band) * s.k); g.lineTo(s.w, (y + s.band) * s.k); g.stroke(); }
  }
};
(async () => {
  const wow = { mood: S.wow }, smile = { mood: "smile" };
  const shots = [shot(8 * 3600 + 304), shot(47, smile), shot(9.4, wow), shot(2.8, wow), shot(-4.1, wow), shot(-5.4, smile), shot(-9, { ...smile, f: { deg: 10 } }),
    shot(3600 * 3, { cut: false }), shot(-5.2, { ...smile, cut: false }), shot(3600, { ...smile, f: { y: 900, em: 230 } }), shot(3600, { ...smile, aspect: 9 / 20.5, f: { y: 820, em: 120 } }), shot(-6, { ...smile, aspect: 3 / 4 })];
  const files = {}; for (const n of fs.readdirSync(path.join(root, "Assets/Textures"))) files[n] = "data:image/png;base64," + fs.readFileSync(path.join(root, "Assets/Textures", n)).toString("base64");
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 6 * W0 + 480, height: 654 + 834 });
  await p.setContent(`${S.CSS}<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;align-content:flex-start}</style><p style="font-family:Q;position:absolute;opacity:0">OMAR محمد</p>${shots.map((s) => `<canvas style="width:${s.w}px;height:${s.h}px"></canvas>`).join("")}`);
  await p.evaluate(() => document.fonts.ready); await p.evaluate(paint, { shots, files }); await p.screenshot({ path: path.resolve(process.argv[3] || path.join(root, "preview/screens.png")) }); await b.close();
})();
