// Mock of the lens screens over a plain grey "camera" with a face shape, using the
// generated PNGs + live text at the same boxes HazzirFazzir.ts uses. Run make_assets.cjs first.
// node tools/preview.cjs <build dir> <preview dir> [--fallback]
//   -> <preview dir>/screens.png and <preview dir>/safe-zones.png
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const { load, css, C } = require("./make_assets.cjs");

const root = path.resolve(__dirname, "..");
const build = process.argv[2];
const outDir = process.argv[3];
const fallback = process.argv.includes("--fallback");
const { L, D } = load(build);
const dir = path.resolve(build, "Assets/Scripts");
const Q = require(path.join(dir, "Quiz.js"));
const A = require(path.join(dir, "ArabicText.js"));

const tex = (n) => "file://" + path.join(root, "Assets/Textures", n + ".png");
const img = (n, b) => `<img src="${tex(n)}" style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">`;
const txt = (b, s, px, color, lineChars = 0) => {
  const v = fallback ? A.toVisual(s, lineChars) : s;
  const dirCss = fallback ? "direction:ltr;unicode-bidi:bidi-override;" : "";
  return `<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;display:flex;align-items:center;justify-content:center;${dirCss}">
    <span style="font-size:${px}px;color:${color};text-align:center;line-height:1.3;${dirCss}">${v.replace(/\n/g, "<br>")}</span></div>`;
};
const FACE = `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#8d949c 0%,#5d636b 60%,#3d4248 100%)">
  <div style="position:absolute;left:330px;top:560px;width:420px;height:560px;border-radius:50%;background:#b9bfc6"></div>
  <div style="position:absolute;left:230px;top:1150px;width:620px;height:900px;border-radius:300px 300px 0 0;background:#9aa1a8"></div></div>`;
const phone = (inner, w = 1080, h = 1920) => `<div class="phone" style="width:${w}px;height:${h}px">
  <div style="position:absolute;left:0;top:${(h - 1920) / 2}px;width:1080px;height:1920px">${FACE}${inner}</div></div>`;

// a fixed demo question
const q = { q: D.RIDDLES[0].q, options: [D.RIDDLES[0].a[1], D.RIDDLES[0].a[0], D.RIDDLES[0].a[2], D.RIDDLES[0].a[3]], correct: 1 };
const G = L.GAME, R = L.RESULT;
const hud = (i, score) => img("hud", G.hud) + txt(G.progress, Q.progressLabel(i), 40, C.ink) + txt(G.score, Q.arNum(score), 50, C.ink);
const timer = (f, color) => `<div style="position:absolute;left:${G.timerTrack.x}px;top:${G.timerTrack.y}px;width:${G.timerTrack.w}px;height:${G.timerTrack.h}px;background:rgba(255,255,255,.45)"></div>
  <div style="position:absolute;left:${G.timerTrack.x + G.timerTrack.w * (1 - f)}px;top:${G.timerTrack.y}px;width:${G.timerTrack.w * f}px;height:${G.timerTrack.h}px;background:${color}"></div>`;
const answers = (state) => G.answers.map((b, i) => img(state[i] || "ans", b) +
  txt(G.answerText(b), q.options[i], 54, state[i] ? "#fff" : C.ink, 12)).join("");
const question = (i, score, f, color, state, fb) => hud(i, score) + timer(f, color) + img("card", G.card) +
  txt(G.question, q.q, 68, C.ink, 20) + answers(state) + (fb ? img(fb, G.feedback) : "");

const start = phone(img("start", L.START.card) + img("start_btn", L.START.button));
const ask = phone(question(2, 2, 0.62, C.yellow, {}, null));
const right = phone(question(2, 3, 0.62, C.yellow, { 1: "ans_ok" }, "fb_ok"));
const wrong = phone(question(5, 4, 0.25, C.red, { 1: "ans_ok", 3: "ans_bad" }, "fb_bad"));
const result = phone(img("result", R.card) + txt(R.score, Q.scoreLabel(7), 150, C.ink) + img("rank_r2", R.rank) + img("again_btn", R.button));

// safe zones on a 16:9 phone and on a tall 19.5:9 phone (stage centred, bands top & bottom)
const zones = (h) => {
  const top = h * 0.12, bottom = h * 0.75, off = (h - 1920) / 2;
  const taps = L.GAME.answers.map((b) => `<div style="position:absolute;left:${b.x}px;top:${b.y + off}px;width:${b.w}px;height:${b.h}px;border:6px solid #00E5FF"></div>`).join("");
  return `<div style="position:absolute;left:0;right:0;top:0;height:${top}px;background:rgba(229,72,77,.45)"></div>
    <div style="position:absolute;left:0;right:0;top:${bottom}px;bottom:0;background:rgba(229,72,77,.45)"></div>${taps}`;
};
const safe = (h) => `<div class="phone" style="width:1080px;height:${h}px">
  <div style="position:absolute;left:0;top:${(h - 1920) / 2}px;width:1080px;height:1920px">${FACE}${question(0, 0, 1, C.yellow, {}, null)}</div>${zones(h)}</div>`;

async function shot(html, file, w, h) {
  const page = `<html><head><style>${css}
    body{background:#141a22;padding:30px;display:flex;gap:30px;direction:ltr;align-items:flex-start}
    .phone{position:relative;overflow:hidden;border-radius:60px;flex:none;background:#000}
    .phone *{direction:rtl}</style></head><body>${html}</body></html>`;
  const tmp = path.join(require("os").tmpdir(), "hazzir-preview.html");
  fs.writeFileSync(tmp, page);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 0.35 });
  await p.goto("file://" + tmp);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: file });
  await b.close();
  console.log("wrote", file);
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await shot(start + ask + right + wrong + result, path.join(outDir, "screens.png"), 5 * 1080 + 180, 1980);
  await shot(safe(1920) + safe(2340), path.join(outDir, "safe-zones.png"), 2 * 1080 + 90, 2400);
})();
