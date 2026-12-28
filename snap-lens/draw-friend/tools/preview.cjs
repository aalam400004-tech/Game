// Plays the real DrawFriend.ts (fake runtime) over the drawn person: node tools/preview.cjs <build dir> [out.png] -> preview/screens.png (dashed red = safe zone)
const path = require("path"), fs = require("fs"), { chromium } = require("playwright"), { boot } = require("./fake-lens.cjs"), S = require("./screens.cjs"), { draw } = require("./people.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), F = require(path.join(build, "Assets/Scripts/Face.js")), R = require(path.join(build, "Assets/Scripts/Rules.js")), W0 = 360, A = 9 / 16;
/** parts: how many lines they drew. now: what the face does then. end: seconds after the time is over. pair: somebody was drawn before */
const shot = (aspect, mood, f, parts, { now = {}, end = 0, pair = 0, left = 0, rest = 0.6 } = {}) => {
  const W = boot(build, { aspect }), L = W.lens, band = aspect < A ? (1080 / aspect - 1920) / 2 : 0, H = 1920 + 2 * band, wide = Math.max(1080, 1920 * aspect), off = (1080 - wide) / 2, me = { deg: 0, mirror: true, ...f }, go = (s) => { for (let i = 0; i < s * 30; i++) W.step(); };
  const lines = (seed, skill, n) => { for (const l of draw(R, seed, skill).slice(0, n)) { const p = l.map((q) => F.onScreen({ x: me.x, y: me.y, em: me.em, lean: me.deg }, q)); W.touch("Start", ...p[0]); for (const q of p) W.touch("Move", ...q); W.step(); W.touch("End", ...p[p.length - 1]); W.step(); } };
  W.meet(me); go(1); if (pair) { lines(pair, 0.8, 9); L.round.left = 0.01; go(4); W.touch("Start", 540, 900); W.touch("End", 540, 900); go(0.5); }
  lines(pair ? 9 : 4, pair ? 0.3 : 0.8, parts); if (left) L.round.left = left; Object.assign(me, now); go(rest); if (end) { L.round.left = 0.01; go(end); }
  const X = (u) => ((u * wide) * W0) / 1080, Y = (v) => ((v * H) * W0) / 1080, all = [];
  for (const v of W.visible()) all.push({ order: v.order, file: path.basename(v.file), x: X((v.l + v.r) / 2), y: Y((v.t + v.b) / 2), w: X(v.r - v.l), h: Y(v.b - v.t), a: (v.deg * Math.PI) / 180, alpha: v.color.w });
  for (const m of W.meshes()) all.push({ order: m.order, alpha: m.color.w, tris: m.tris.map((t) => t.map(([u, v], k) => [X(u), Y(v), ...t.uv[k]])) });
  const line = (y) => `<path d="M${off} ${y}H${off + wide}" stroke="#f33" stroke-width="3" stroke-dasharray="14 10" opacity=".6"/>`, w = (W0 * wide) / 1080, h = (W0 * H) / 1080;
  return { w, h, all: all.sort((p, q) => p.order - q.order), svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${off} ${-band} ${wide} ${H}"><rect x="${off}" y="${-band}" width="${wide}" height="${H}" fill="#A9BFCC"/>${S.room()}${S.person(mood, { x: me.x, y: me.y, s: me.em / 134, lean: me.deg })}${line(230)}${line(1440)}</svg>` };
};
/** In the browser: the pictures and the triangles of one screen, back to front. The triangles take their colours from palette.png like in Lens Studio. */
const paint = async ({ shots, files }) => {
  const pics = {}, K = 2; for (const n in files) { pics[n] = new Image(); pics[n].src = files[n]; await pics[n].decode(); }
  const pal = pics["palette.png"], pc = document.createElement("canvas"); pc.width = pal.width; pc.height = pal.height; const pg = pc.getContext("2d"); pg.drawImage(pal, 0, 0); const src = pg.getImageData(0, 0, pal.width, pal.height).data;
  document.querySelectorAll("canvas").forEach((c, n) => {
    const s = shots[n], SS = 2 * K; c.width = s.w * K; c.height = s.h * K; const g = c.getContext("2d"); g.scale(K, K);
    for (const o of s.all) {
      g.save(); g.globalAlpha = o.alpha;
      if (o.file) { g.translate(o.x, o.y); g.rotate(o.a); g.drawImage(pics[o.file], -o.w / 2, -o.h / 2, o.w, o.h); g.restore(); continue; }
      const b = document.createElement("canvas"); b.width = s.w * SS; b.height = s.h * SS; const bg = b.getContext("2d"), im = bg.createImageData(b.width, b.height), d = im.data;
      for (const t of o.tris) {
        const [p, q, r] = t.map(([x, y]) => [x * SS, y * SS]), D = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (!D) continue;
        for (let y = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))); y <= Math.min(b.height - 1, Math.max(p[1], q[1], r[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))); x <= Math.min(b.width - 1, Math.max(p[0], q[0], r[0])); x++) {
          const i = ((x + 0.5 - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y + 0.5 - p[1])) / D, j = ((q[0] - p[0]) * (y + 0.5 - p[1]) - (x + 0.5 - p[0]) * (q[1] - p[1])) / D; if (i < 0 || j < 0 || i + j > 1) continue;
          const u = t[0][2] * (1 - i - j) + t[1][2] * i + t[2][2] * j, v = t[0][3] * (1 - i - j) + t[1][3] * i + t[2][3] * j, z = 4 * (Math.min(pal.width - 1, (u * pal.width) | 0) + pal.width * Math.min(pal.height - 1, (v * pal.height) | 0)), e = 4 * (x + y * b.width), a = src[z + 3] / 255, a0 = d[e + 3] / 255, a1 = a + a0 * (1 - a); if (!a) continue;
          for (let k = 0; k < 3; k++) d[e + k] = (src[z + k] * a + d[e + k] * a0 * (1 - a)) / a1; d[e + 3] = a1 * 255;
        }
      }
      bg.putImageData(im, 0, 0); g.drawImage(b, 0, 0, s.w, s.h); g.restore();
    }
  });
};
(async () => {
  const him = { x: 495, y: 640, em: 140 }, calm = { up: 0, lid: 0, grin: 1 }, shut = { up: 0, lid: 1, grin: 1 }, talk = { up: 0.4, lid: 0, open: 0.8 }, T = { open: 0.45, brow: 1 };
  const shots = [shot(A, calm, him, 0), shot(A, shut, him, 2, { now: { blinkL: 1, blinkR: 1 }, left: 9 }), shot(A, talk, him, 5, { now: T, left: 6 }), shot(A, calm, him, 9, { end: 0.3 }), shot(A, talk, him, 9, { now: { open: 0.4 }, end: 4.4 }),
    shot(A, talk, him, 9, { now: { open: 0.4 }, end: 4.2, pair: 4 }), shot(9 / 20.5, talk, { x: 700, y: 620, em: 130 }, 7, { now: { open: 0.4, deg: 12 }, left: 2 }), shot(A, calm, { ...him, x: 620 }, 9, { end: 2.6 }), shot(3 / 4, calm, him, 9, { end: 3.6, pair: 4 })];
  const files = {}; for (const n of fs.readdirSync(path.join(root, "Assets/Textures"))) files[n] = "data:image/png;base64," + fs.readFileSync(path.join(root, "Assets/Textures", n)).toString("base64");
  const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 }); await p.setViewportSize({ width: 5 * W0 + 90, height: 640 + 834 });
  await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;align-content:flex-start}div{position:relative}svg{display:block}canvas{position:absolute;left:0;top:0;width:100%;height:100%}</style><svg width="0" height="0" style="position:absolute">${S.DEFS}${S.MORE}</svg>${shots.map((s) => `<div style="width:${s.w}px;height:${s.h}px">${s.svg}<canvas></canvas></div>`).join("")}`);
  await p.evaluate(paint, { shots, files }); await p.screenshot({ path: path.resolve(process.argv[3] || path.join(root, "preview/screens.png")) }); await b.close();
})();
