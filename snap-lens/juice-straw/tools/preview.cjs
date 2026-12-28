// Plays the real JuiceStraw.ts (fake runtime) and pictures what it shows: node tools/preview.cjs <build dir> -> preview/screens.png
// (dashed red = safe zone; the drawn player stands in for the camera)
const path = require("path"), fs = require("fs"), os = require("os"), { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs"), { DEFS, hero } = require("./lib.cjs"), S = require("./screens.cjs");
const build = path.resolve(process.argv[2]), root = path.resolve(__dirname, ".."), W0 = 360, R = require(path.join(build, "Assets/Scripts/Rules.js"));
const snap = (W, mood = "calm") => {
  const h = Math.max(1920, 1080 / W.aspect), wide = Math.max(1080, 1920 * W.aspect), band = (h - 1920) / 2;
  const s = W.visible().map((v) => `<img src="file://${v.file}" style="position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%;transform:rotate(${v.deg}deg);opacity:${v.tint.w}">`).join("");
  const y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + band) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`, f = W.f;
  const me = f ? (f.w === 333 && !f.deg ? `<g transform="translate(${f.x - 540} ${f.y - 600})">${S.person(mood)}</g>` : `<g transform="rotate(${f.deg || 0} ${f.x} ${f.y})">${hero(f.x, f.y, mood, (0.92 * f.w) / 333)}</g>`) : "";
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none;background:#c5d2d9"><svg viewBox="${540 - wide / 2} ${-band} ${wide} ${h}" style="position:absolute;inset:0;width:100%;height:100%"><rect x="-900" y="-900" width="3000" height="4000" fill="#c5d2d9"/>${me}</svg>${s}${y(230)}${y(1440)}</div>`;
};
const ME = { x: 540, y: 600, w: 333 };
const go = (W, s) => { for (let i = 0; i < Math.round(s * 60); i++) W.step(1 / 60); return W; };
const make = (f = ME, o = {}) => { const W = boot(build, o); if (f) W.meet(f); return go(W, 0.4); };
const tap = (W, at) => { let last = 999; for (let i = 0; i < 900; i++) { const d = Math.abs(R.sweep(W.lens.round.way) - at); if (d < 8) break; W.step(1 / 60); } W.down(700, 900); W.up(); return W; };
const hit = (W, s) => go(tap(W, 0), s), miss = (W, s, at = 130) => go(tap(W, at), s), D = R.TIME.drop + R.TIME.cheer + R.TIME.lift;
(async () => {
  const shots = [snap(make()), snap(miss(make(), 0.47), "dance"), snap(miss(make(), 1.5), "dance"), snap(hit(make(), 0.45), "smile"), snap(hit(make(), D - 0.15), "smile"), snap(hit(make(), D + 1.45), "smile"), snap(hit(make(), D + 1.7 + 0.15), "smile"), snap(hit(make(), D + 1.7 + 0.3 + 0.35 + 0.35))];
  const big = { x: 540, y: 720, w: 706 }, small = { x: 360, y: 480, w: 217 }, low = { x: 700, y: 960, w: 380, deg: 14 };
  shots.push(snap(make(big)), snap(make({ x: 540, y: 900, w: 600 })));
  for (const f of [big, small, low]) shots.push(snap(miss(make(f), 1.5), "dance"), snap(hit(make(f), D + 1), "smile"));
  shots.push(snap(miss(make(null), 1.5)), snap(miss(make(ME, { aspect: 9 / 19.5 }), 1.5), "dance"), snap(hit(make(ME, { aspect: 9 / 19.5 }), D + 1), "smile"), snap(miss(make(ME, { aspect: 3 / 4 }), 1.5), "dance"));
  const tmp = path.join(os.tmpdir(), "juice-preview.html");
  fs.writeFileSync(tmp, `<meta charset="utf-8"><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg><body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:2220px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2244, height: 1000 } });
  await p.goto("file://" + tmp); await p.screenshot({ path: path.join(root, "preview/screens.png"), fullPage: true }); await b.close();
})();
