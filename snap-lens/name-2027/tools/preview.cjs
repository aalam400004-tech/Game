// Plays the real MyName2027.ts (fake runtime) over the drawn person: node tools/preview.cjs <build dir> [out.png] -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { DEFS } = require("./lib.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), L = require(path.join(build, "Assets/Scripts/Layout.js")), W0 = 360, A = 9 / 16;
/** stop: the state to stop in, wait: seconds in it. cut: is the person cut out of the background? open: seconds in the sky when the mouth opens */
const shot = (name, stop, wait, { aspect = A, f = {}, cut = true, open = 0, mood = S.calm } = {}) => {
  const W = boot(build, { aspect, background: cut ? {} : null }), T = W.lens, band = aspect < A ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band, wide = Math.max(1080, 1920 * aspect), off = (1080 - wide) / 2, me = { x: 540, y: 740, em: 145, open: 0, ...f }, step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); };
  W.meet(me); step(1.5); const key = (k) => { const z = T.kb; W.touch("Start", 540 + (k[0] - 540) * z, 1438 + (k[1] - 1438) * z); W.step(); }; if (!/[A-Z]/.test(name)) key(L.KEY_LANG); for (const c of name) { step(0.1); key(c === " " ? L.KEY_SPACE : L.KEYS[T.entry.lang].find((q) => q[0] === c).slice(1)); }
  if (stop !== "type") { step(0.3); key(L.KEY_GO); for (let i = 0; i < 200 && T.show.state !== stop; i++) W.step(); } if (open) { step(open); me.open = 0.5; step(0.2); me.open = 0; step(wait - open - 0.2); } else step(wait);
  const k = W0 / 1080, X = (u) => u * wide * k, Y = (v) => v * H * k, all = [], cam = (l) => (typeof l === "object" && l ? l.unique : 9), t = W.text();
  for (const v of W.visible()) all.push({ cam: cam(v.layer), order: v.order, file: path.basename(v.file), x: X(v.l), y: Y(v.t), w: X(v.r - v.l), h: Y(v.b - v.t), tint: [v.color.x, v.color.y, v.color.z], alpha: v.color.w });
  for (const m of W.meshes()) all.push({ cam: cam(m.layer), order: m.order, quads: m.tris.filter((_, i) => i % 2 === 0).map((q) => ({ p: q.map(([u, v]) => [X(u), Y(v)]), uv: q.uv })) });
  const svg = (x) => "data:image/svg+xml;base64," + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide * k * 2}" height="${H * k * 2}" viewBox="${off} ${-band} ${wide} ${H}">${DEFS}${S.MORE}${x}</svg>`).toString("base64");
  return { w: wide * k, h: H * k, k, band, cut, all: all.sort((p, q) => p.cam - q.cam || p.order - q.order), room: svg(`<rect x="${off}" y="${-band}" width="${wide}" height="${H}" fill="#C9D5DA"/>${S.room()}`), person: svg(S.person(mood, { x: me.x, y: me.y, s: (1.08 * me.em) / 145 })), text: t && { s: t.text, x: X((t.l + t.r) / 2), y: Y((t.t + t.b) / 2) - 13 * k * 0.62, size: (t.size / 0.465) * k } };
};
const paint = async ({ shots, files }) => {
  const get = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, pics = {}; for (const n in files) pics[n] = await get(files[n]);
  const list = [...document.querySelectorAll("canvas")];
  for (let n = 0; n < list.length; n++) {
    const s = shots[n], c = list[n], K = 2; c.width = s.w * K; c.height = s.h * K; const g = c.getContext("2d"), room = await get(s.room), person = await get(s.person);
    g.scale(K, K); g.drawImage(room, 0, 0, s.w, s.h); if (!s.cut) g.drawImage(person, 0, 0, s.w, s.h); let before = 0;
    const man = () => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const q = o.getContext("2d"); q.drawImage(person, 0, 0, o.width, o.height); q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(0,0,0,.23)"; q.fillRect(0, 0, o.width, o.height); g.drawImage(o, 0, 0, s.w, s.h); };
    for (const o of s.all) {
      if (s.cut && before < 9 && o.cam === 9) man(); before = o.cam; g.save();
      if (o.quads) for (const { p, uv } of o.quads) { const [a, b, d] = p, W = 600, H = 600, sw = (uv[1][0] - uv[0][0]) * W, sh = (uv[1][1] - uv[2][1]) * H; g.save(); g.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw, (d[0] - b[0]) / sh, (d[1] - b[1]) / sh, a[0], a[1]); g.drawImage(pics["lights.png"], uv[0][0] * W, (1 - uv[0][1]) * H, sw, sh, 0, 0, sw, sh); g.restore(); }
      else { g.globalAlpha = o.alpha; let im = pics[o.file]; if (o.tint.some((v) => v !== 1)) { const q = document.createElement("canvas"); q.width = im.width; q.height = im.height; const e = q.getContext("2d"); e.drawImage(im, 0, 0); e.globalCompositeOperation = "source-in"; e.fillStyle = `rgb(${o.tint.map((v) => v * 255)})`; e.fillRect(0, 0, q.width, q.height); im = q; } g.drawImage(im, o.x, o.y, o.w, o.h); }
      g.restore();
    }
    if (s.text) { g.font = `${s.text.size}px Q`; g.fillStyle = "#23265F"; g.textAlign = "center"; g.fillText(s.text.s, s.text.x, s.text.y + s.text.size * 0.34); }
    g.strokeStyle = "rgba(255,60,60,.6)"; g.setLineDash([5, 4]); for (const y of [230, 1440]) { g.beginPath(); g.moveTo(0, (y + s.band) * s.k); g.lineTo(s.w, (y + s.band) * s.k); g.stroke(); }
  }
};
(async () => {
  const smile = { mood: "smile" }, shots = [shot("SARA", "type", 0.05), shot("SARA", "aim", 0.3), shot("SARA", "fly", 0.3), shot("SARA", "sky", 0.17, { mood: S.wow }), shot("SARA", "sky", 1.6, smile), shot("SARA", "sky", 2.6, { ...smile, open: 1.7 }),
    shot("محمد", "type", 0.05), shot("محمد", "sky", 1.9, smile), shot("عبد الرحمن", "sky", 2.4, smile), shot("SARA", "sky", 1.6, { ...smile, cut: false }), shot("نورة", "type", 0.05, { cut: false }), shot("LUNA", "sky", 1.6, { ...smile, aspect: 9 / 20.5, f: { y: 860, em: 120 } }), shot("OMAR", "sky", 1.6, { ...smile, aspect: 3 / 4 })];
  const files = {}; for (const n of fs.readdirSync(path.join(root, "Assets/Textures"))) files[n] = "data:image/png;base64," + fs.readFileSync(path.join(root, "Assets/Textures", n)).toString("base64");
  const b = await chromium.launch(), p = await b.newPage(); await p.setViewportSize({ width: 6 * W0 + 70, height: 2 * 654 + 820 });
  await p.setContent(`${S.CSS}<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;align-content:flex-start}</style><p style="font-family:Q;position:absolute;opacity:0">SARA محمد</p>${shots.map((s) => `<canvas style="width:${s.w}px;height:${s.h}px"></canvas>`).join("")}`);
  await p.evaluate(() => document.fonts.ready); await p.evaluate(paint, { shots, files }); await p.screenshot({ path: path.resolve(process.argv[3] || path.join(root, "preview/screens.png")) }); await b.close();
})();
