// Draws the lens pictures (Assets/Textures/*.png) with Chromium, from Layout.ts + RiddleData.ts.
// usage: node tools/make_assets.cjs <tsc build dir>
//   (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
// Exports pictures()/load()/css so tools/preview.cjs reuses the same drawing.
// Nothing is downloaded: shapes are CSS/SVG, text uses the bundled font, emoji the system Noto Color Emoji.
const path = require("path");
const fs = require("fs");

const root = path.resolve(__dirname, "..");
const FONT = "file://" + path.join(root, "Assets/Fonts/HazzirTajawal-ExtraBold.ttf");
const OUT = path.join(root, "Assets/Textures");
const SCALE = 0.75; // PNGs are 3/4 of design size: sharp on phones, small files

const C = {
  ink: "#1D2B3A", teal: "#0F5257", tealDeep: "#0B3B40", yellow: "#FFC93C", yellowDeep: "#E9A90E",
  cream: "#FFF8E7", line: "#F1E3BC", muted: "#7A8590", green: "#22B573", greenDeep: "#178A56",
  red: "#E5484D", redDeep: "#B8343A", orange: "#F28C28",
};

function load(build) {
  const dir = path.resolve(build, "Assets/Scripts");
  return { L: require(path.join(dir, "Layout.js")), D: require(path.join(dir, "RiddleData.js")) };
}

const BULB = `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">
  <g stroke="${C.yellow}" stroke-width="12" stroke-linecap="round">
    <path d="M100 8 V30"/><path d="M22 40 L38 56"/><path d="M178 40 L162 56"/><path d="M4 112 H26"/><path d="M196 112 H174"/>
  </g>
  <path d="M100 44 C58 44 34 74 34 108 C34 136 50 150 64 166 C72 176 74 186 74 196 H126 C126 186 128 176 136 166 C150 150 166 136 166 108 C166 74 142 44 100 44 Z"
    fill="${C.yellow}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>
  <rect x="74" y="200" width="52" height="14" rx="6" fill="${C.ink}"/><rect x="80" y="218" width="40" height="14" rx="6" fill="${C.ink}"/>
  <text x="100" y="150" text-anchor="middle" font-family="Q" font-size="96" fill="${C.ink}">؟</text>
</svg>`;

const css = `
  @font-face { font-family: Q; src: url(${FONT}); }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Q, "Noto Color Emoji", sans-serif; direction: rtl; }
  .abs { position: absolute; display: flex; align-items: center; justify-content: center; }
  .emoji { font-family: "Noto Color Emoji"; direction: ltr; }
`;

const at = (b, o) => `left:${b.x - o.x}px;top:${b.y - o.y}px;width:${b.w}px;height:${b.h}px;`;
const cardStyle = (r) => `background:${C.cream};border-radius:${r}px;border:6px solid ${C.line};box-shadow:0 14px 36px rgba(0,0,0,.28)`;

// a solid button with a darker "3D" edge underneath (shadow sits inside the picture)
const button = (w, h, fill, edge, label, color, px) => ({
  box: { x: 0, y: 0, w, h },
  html: `<div class="abs" style="left:6px;right:6px;top:6px;bottom:18px;background:${fill};border-radius:${(h - 24) / 2}px;
    box-shadow:0 12px 0 ${edge};color:${color};font-size:${px}px"><span>${label || ""}</span></div>`,
});

function pictures(L, D) {
  const U = D.UI;
  const P = {};

  P.white = { box: { x: 0, y: 0, w: 16, h: 16 }, scale: 1, html: `<div style="position:absolute;inset:0;background:#fff"></div>` };

  // ---- start ----
  const S = L.START.card;
  P.start = {
    box: S,
    html: `
      <div style="position:absolute;inset:0;${cardStyle(48)}"></div>
      <div class="abs" style="left:${S.w / 2 - 105}px;top:40px;width:210px;height:252px">${BULB}</div>
      <div class="abs" style="left:0;right:0;top:300px;height:170px;font-size:150px;color:${C.teal}"><span>${U.title}</span></div>
      <div class="abs" style="left:0;right:0;top:480px;height:80px;font-size:50px;color:${C.muted}"><span>${U.subtitle}</span></div>`,
  };
  P.start_btn = button(L.START.button.w, L.START.button.h, C.yellow, C.yellowDeep, U.startButton, C.ink, 64);
  P.again_btn = button(L.RESULT.button.w, L.RESULT.button.h, C.yellow, C.yellowDeep, U.againButton, C.ink, 58);

  // ---- question ----
  const G = L.GAME, h = G.hud;
  const pill = (b) => `<div style="position:absolute;${at(b, h)}background:${C.cream};border-radius:50px;box-shadow:0 8px 20px rgba(0,0,0,.25)"></div>`;
  P.hud = {
    box: h,
    html: `
      ${pill({ x: G.progress.x - 10, y: h.y, w: G.progress.w + 30, h: h.h })}
      ${pill({ x: h.x + 20, y: h.y, w: G.score.x + G.score.w - h.x - 10, h: h.h })}
      <div class="abs emoji" style="left:40px;top:12px;width:76px;height:76px;font-size:56px"><span>⭐</span></div>`,
  };
  const cb = G.card;
  P.card = {
    box: cb,
    html: `<div style="position:absolute;inset:0;${cardStyle(44)}"></div>
      <div style="position:absolute;left:${cb.w / 2 - 60}px;bottom:26px;width:120px;height:10px;border-radius:5px;background:${C.yellow}"></div>`,
  };
  const ab = G.answers[0];
  const ans = (fill, edge) => ({
    box: { x: 0, y: 0, w: ab.w, h: ab.h },
    html: `<div style="position:absolute;left:4px;right:4px;top:4px;bottom:16px;background:${fill};border-radius:34px;box-shadow:0 10px 0 ${edge}"></div>`,
  });
  P.ans = ans(C.cream, "#D8C89E");
  P.ans_ok = ans(C.green, C.greenDeep);
  P.ans_bad = ans(C.red, C.redDeep);

  const fb = G.feedback;
  const badge = (fill, icon, label) => ({
    box: { x: 0, y: 0, w: fb.w, h: fb.h },
    html: `<div class="abs" style="left:8px;right:8px;top:8px;bottom:8px;background:${fill};border-radius:70px;border:8px solid #fff;
      box-shadow:0 10px 26px rgba(0,0,0,.3);gap:22px;color:#fff;font-size:66px">
      <span>${label}</span><span class="emoji" style="font-size:62px">${icon}</span></div>`,
  });
  P.fb_ok = badge(C.green, "✅", "صح!");
  P.fb_bad = badge(C.red, "❌", "غلط");
  P.fb_time = badge(C.orange, "⏰", U.timeUp);

  // ---- result ----
  const R = L.RESULT, rc = R.card;
  P.result = {
    box: rc,
    html: `<div style="position:absolute;inset:0;${cardStyle(48)}"></div>
      <div style="position:absolute;left:60px;right:60px;top:${R.score.y + R.score.h - rc.y}px;height:5px;background:${C.line};border-radius:3px"></div>
      <div class="abs" style="left:0;right:0;top:${R.rank.y + R.rank.h - rc.y + 8}px;bottom:24px;font-size:44px;color:${C.muted};gap:14px">
        <span>${U.shareHint}</span><span class="emoji" style="font-size:44px">📸</span></div>`,
  };
  const rb = R.rank;
  D.RANKS.forEach((r) => {
    P["rank_" + r.id] = {
      box: { x: 0, y: 0, w: rb.w, h: rb.h },
      html: `<div class="abs emoji" style="left:0;right:0;top:0;height:150px;font-size:120px"><span>${r.icon}</span></div>
        <div class="abs" style="left:0;right:0;top:150px;height:100px;font-size:84px;color:${r.color};-webkit-text-stroke:3px ${C.ink};paint-order:stroke fill"><span>${r.title}</span></div>
        <div class="abs" style="left:0;right:0;top:252px;height:70px;font-size:44px;color:${C.ink}"><span>${r.line}</span></div>`,
    };
  });
  return P;
}

function pageFor(pic) {
  return `<html><head><style>${css} html,body{width:${pic.box.w}px;height:${pic.box.h}px;background:transparent;overflow:hidden}</style></head>
    <body><div style="position:relative;width:${pic.box.w}px;height:${pic.box.h}px">${pic.html}</div></body></html>`;
}

async function main() {
  const { chromium } = require("playwright");
  const { L, D } = load(process.argv[2]);
  const P = pictures(L, D);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  let total = 0;
  for (const [name, pic] of Object.entries(P)) {
    const s = pic.scale || SCALE;
    const page = await b.newPage({ viewport: { width: pic.box.w, height: pic.box.h }, deviceScaleFactor: s });
    // load from a file (not setContent) so the file:// font is allowed to load
    const tmp = path.join(require("os").tmpdir(), "hazzir-asset-" + name + ".html");
    fs.writeFileSync(tmp, pageFor(pic));
    await page.goto("file://" + tmp);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    const file = path.join(OUT, name + ".png");
    await page.screenshot({ path: file, omitBackground: true });
    await page.close();
    const kb = fs.statSync(file).size / 1024;
    total += kb;
    console.log(name.padEnd(10), kb.toFixed(0) + " KB");
  }
  await b.close();
  console.log("textures total", total.toFixed(0) + " KB");
}

module.exports = { pictures, load, css, C, FONT };
if (require.main === module) main();
