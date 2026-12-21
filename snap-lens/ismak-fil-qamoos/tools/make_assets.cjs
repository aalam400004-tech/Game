// Draws the lens pictures (Assets/Textures/*.png) with Chromium, from Layout.ts.
// usage: node tools/make_assets.cjs <tsc build dir>
//   (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
// Exports drawHtml() so tools/preview.cjs can reuse the same drawing.
const path = require("path");
const fs = require("fs");

const root = path.resolve(__dirname, "..");
const FONT = "file://" + path.join(root, "Assets/Fonts/QamoosTajawal-ExtraBold.ttf");
const OUT = path.join(root, "Assets/Textures");
const SCALE = 0.75; // PNGs are 3/4 of design size: sharp on phones, small files

const C = {
  ink: "#2B1B4D", purple: "#4B32C8", lilac: "#C9BDF5", soft: "#EEE9FF", muted: "#8C84A0",
  cream: "#FFFDF6", pill: "#FFF0C2", pillLine: "#F2C65A", orange: "#F5A623",
};

function load(build) {
  const dir = path.resolve(build, "Assets/Scripts");
  return { L: require(path.join(dir, "Layout.js")), D: require(path.join(dir, "DictionaryData.js")) };
}

const BOOK_SVG = `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <path d="M150 80 C115 58 70 54 30 62 L30 232 C70 224 115 228 150 250 Z" fill="#fff" stroke="${C.purple}" stroke-width="12" stroke-linejoin="round"/>
  <path d="M150 80 C185 58 230 54 270 62 L270 232 C230 224 185 228 150 250 Z" fill="#fff" stroke="${C.purple}" stroke-width="12" stroke-linejoin="round"/>
  <g stroke="${C.lilac}" stroke-width="9" stroke-linecap="round">
    <path d="M60 102 L122 110"/><path d="M60 134 L122 142"/><path d="M60 166 L108 172"/>
    <path d="M178 110 L222 104"/><path d="M178 142 L240 134"/><path d="M178 174 L240 166"/>
  </g>
  <path d="M228 58 L254 56 L254 120 L241 108 L228 120 Z" fill="${C.orange}"/>
</svg>`;

const css = `
  @font-face { font-family: Q; src: url(${FONT}); }
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Q, "Noto Color Emoji", sans-serif; direction: rtl; }
  .abs { position: absolute; display: flex; align-items: center; justify-content: center; }
`;

const at = (b, o) => `left:${b.x - o.x}px;top:${b.y - o.y}px;width:${b.w}px;height:${b.h}px;`;

// ---- each picture: its box on the stage + inner html (positions relative to the box) ----
function pictures(L, D) {
  const U = D.UI;
  const P = {};

  P.bg = {
    box: L.box(0, 0, L.STAGE_W, L.STAGE_H), scale: 0.5,
    html: `<div style="position:absolute;inset:0;background:
      radial-gradient(circle, rgba(140,120,220,.16) 3px, transparent 3.5px) 0 0/54px 54px,
      linear-gradient(180deg,#E9E2FF 0%,#F1ECFF 45%,#FBF3EC 100%)"></div>`,
  };

  P.book = { box: L.LOADING.book, html: `<div class="abs" style="inset:0">${BOOK_SVG}</div>` };

  const S = L.START, o = S.image;
  P.start = {
    box: o,
    html: `
      <div class="abs" style="left:${540 - 110 - o.x}px;top:${80 - o.y}px;width:220px;height:220px">${BOOK_SVG}</div>
      <div class="abs" style="left:0;right:0;top:${310 - o.y}px;height:120px;font-size:96px;color:${C.ink}"><span>${U.appTitle}</span></div>
      <div class="abs" style="left:0;right:0;top:${435 - o.y}px;height:60px;font-size:40px;color:${C.muted}"><span>${U.subtitle}</span></div>
      <div class="abs" style="${at(S.field, o)}background:#fff;border:5px solid ${C.lilac};border-radius:40px;box-shadow:0 8px 24px rgba(75,50,200,.10)"></div>
      <div class="abs" style="${at(S.button, o)}background:${C.purple};border-radius:60px;color:#fff;font-size:50px;box-shadow:0 10px 24px rgba(75,50,200,.30)"><span>${U.searchButton}</span></div>`,
  };

  const kb = (rows, toggleLabel) => {
    const o = L.KB.image;
    let h = "";
    for (const k of L.keyRects(rows)) {
      h += `<div class="abs" style="${at(k, o)}background:#fff;border-radius:20px;box-shadow:0 4px 0 #D9D0F2;font-size:54px;color:${C.ink}"><span>${k.key}</span></div>`;
    }
    const side = `background:#DCD3FF;border-radius:20px;box-shadow:0 4px 0 #C2B5F0;color:${C.ink};`;
    h += `<div class="abs" style="${at(L.KB.toggle, o)}${side}font-size:42px;direction:ltr"><span>${toggleLabel}</span></div>`;
    h += `<div class="abs" style="${at(L.KB.space, o)}background:#fff;border-radius:20px;box-shadow:0 4px 0 #D9D0F2;font-size:38px;color:${C.muted}"><span>${U.space}</span></div>`;
    h += `<div class="abs" style="${at(L.KB.backspace, o)}${side}font-size:52px;direction:ltr"><span>⌫</span></div>`;
    return { box: o, html: h };
  };
  P.kb_ar = kb(L.KEYS_AR, "ABC");
  P.kb_en = kb(L.KEYS_EN, "عربي");

  P.press = {
    box: L.box(0, 0, 82, 110),
    html: `<div style="position:absolute;inset:0;background:rgba(75,50,200,.28);border-radius:20px"></div>`,
  };

  P.loading = {
    box: L.LOADING.text,
    html: `<div class="abs" style="inset:0;flex-direction:column;gap:18px">
      <div style="font-size:54px;color:${C.ink}"><span>${U.searching}</span></div>
      <div style="font-size:52px;direction:ltr"><span>✨ 🔎 📚 ✍️ ✨</span></div></div>`,
  };

  const R = L.RESULT, r = R.image, c = R.card;
  const circle = (b, n) => `<div class="abs" style="${at(b, r)}background:${C.purple};border-radius:50%;color:#fff;font-size:34px"><span>${n}</span></div>`;
  const dashed = (b, label) => `<div class="abs" style="${at(b, r)}border:5px dashed ${C.lilac};border-radius:30px;align-items:flex-end;padding-bottom:18px;font-size:34px;color:${C.muted}"><span>${label}</span></div>`;
  P.result = {
    box: r,
    html: `
      <div style="position:absolute;${at(c, r)}background:${C.cream};border-radius:36px;box-shadow:0 18px 50px rgba(60,40,140,.18);overflow:hidden">
        <div style="position:absolute;right:0;top:0;bottom:0;width:22px;background:${C.purple}"></div>
      </div>
      <div class="abs" style="left:${c.x + c.w - 60 - 270 - r.x}px;top:${170 - r.y}px;width:270px;height:66px;background:${C.orange};border-radius:18px;font-size:36px;color:${C.ink}"><span>${U.title}</span></div>
      <div class="abs" style="left:${700 - r.x}px;top:${420 - r.y}px;width:250px;height:56px;justify-content:flex-start;font-size:38px;color:${C.muted}"><span>${U.partOfSpeech}</span></div>
      <div style="position:absolute;left:${130 - r.x}px;top:${492 - r.y}px;width:820px;height:4px;background:#E4DDF8;border-radius:2px"></div>
      ${circle(R.circle1, "1")}${circle(R.circle2, "2")}
      <div style="position:absolute;${at(R.exampleBox, r)}background:${C.soft};border-radius:28px"></div>
      <div class="abs" style="left:${700 - r.x}px;top:${790 - r.y}px;width:220px;height:46px;justify-content:flex-start;font-size:32px;color:${C.muted}"><span>${U.exampleLabel}</span></div>
      <div class="abs" style="left:${700 - r.x}px;top:${985 - r.y}px;width:250px;height:46px;justify-content:flex-start;font-size:34px;color:${C.muted}"><span>${U.synonymsLabel}</span></div>
      ${R.synonyms.map((b) => `<div style="position:absolute;${at(b, r)}background:${C.pill};border:4px solid ${C.pillLine};border-radius:50px"></div>`).join("")}
      ${dashed(R.popularityBox, U.popularityLabel)}${dashed(R.rarityBox, U.rarityLabel)}
      <div class="abs" style="left:${130 - r.x}px;top:${1425 - r.y}px;width:820px;height:80px;font-size:44px;color:${C.ink}"><span>${U.footer}</span></div>
      <div class="abs" style="left:0;right:0;top:${1590 - r.y}px;height:60px;font-size:38px;color:${C.muted}"><span>${U.shareHint}</span></div>
      <div class="abs" style="${at(R.again, r)}background:#fff;border:5px solid ${C.purple};border-radius:60px;font-size:46px;color:${C.purple};box-shadow:0 8px 20px rgba(75,50,200,.18)"><span>${U.againButton}</span></div>`,
  };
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
  const b = await chromium.launch();
  for (const [name, pic] of Object.entries(P)) {
    const s = pic.scale || SCALE;
    const page = await b.newPage({ viewport: { width: pic.box.w, height: pic.box.h }, deviceScaleFactor: s });
    // load from a file (not setContent) so the file:// font is allowed to load
    const tmp = path.join(require("os").tmpdir(), "qamoos-asset-" + name + ".html");
    fs.writeFileSync(tmp, pageFor(pic));
    await page.goto("file://" + tmp);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const file = path.join(OUT, name + ".png");
    await page.screenshot({ path: file, omitBackground: true });
    await page.close();
    console.log(name.padEnd(8), (fs.statSync(file).size / 1024).toFixed(0) + " KB");
  }
  await b.close();
}

module.exports = { pictures, load, css, C };
if (require.main === module) main();
