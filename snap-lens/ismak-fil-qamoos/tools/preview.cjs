// Mock of the three lens screens, using the generated PNGs + live text at the
// same boxes DictionaryLens.ts uses. Run make_assets.cjs first.
// node tools/preview.cjs <build dir> <out.png> [name] [--fallback]
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const { load, css, C } = require("./make_assets.cjs");

const root = path.resolve(__dirname, "..");
const build = process.argv[2];
const out = process.argv[3];
const args = process.argv.slice(4);
const fallback = args.includes("--fallback");
const name = args.filter((a) => a !== "--fallback")[0] || "سامر";
const { L, D } = load(build);
const dir = path.resolve(build, "Assets/Scripts");
const G = require(path.join(dir, "CardGenerator.js"));
const A = require(path.join(dir, "ArabicText.js"));

const tex = (n) => "file://" + path.join(root, "Assets/Textures", n + ".png");
const img = (n, b) => `<img src="${tex(n)}" style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px">`;
const txt = (b, s, px, color, align = "right", lineChars = 0) => {
  const v = fallback ? A.toVisual(s, lineChars) : s;
  const dirCss = fallback ? "direction:ltr;unicode-bidi:bidi-override;" : "";
  return `<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;display:flex;align-items:center;justify-content:${align === "center" ? "center" : fallback ? "flex-end" : "flex-start"};${dirCss}">
    <span style="font-size:${px}px;color:${color};text-align:${align};line-height:1.25;${dirCss}">${v.replace(/\n/g, "<br>")}</span></div>`;
};
const phone = (inner) => `<div class="phone">${img("bg", L.box(0, 0, 1080, 1920))}${inner}</div>`;

const c = G.makeCard(name, true);
const R = L.RESULT;
const start = phone(img("start", L.START.image) + img("kb_ar", L.KB.image) +
  img("press", L.keyRects(L.KEYS_AR)[16]) + txt(L.START.fieldText, name + "|", 60, C.ink, "center"));
const loading = phone(img("book", L.box(390, 600, 300, 300)) + img("loading", L.LOADING.text));
const result = phone(img("result", R.image) +
  txt(R.name, c.name, 130, C.ink, "right", 12) +
  txt(R.meaning1, c.meanings[0], 42, C.ink, "right", 34) +
  txt(R.meaning2, c.meanings[1], 42, C.ink, "right", 34) +
  txt(R.exampleText, "«" + c.example + "»", 40, C.ink, "right", 38) +
  R.synonyms.map((b, i) => txt(b, c.synonyms[i], 38, "#5A4300", "center", 10)).join("") +
  txt(R.popularityValue, c.popularity, 92, C.purple, "center") +
  txt(R.rarityValue, c.rarity.label + " " + c.rarity.emoji, 70, c.rarity.color, "center", 12) +
  txt(R.note, c.note, 36, C.muted, "center", 40));

const page = `<html><head><style>${css}
  body{background:#1b1730;padding:30px;display:flex;gap:30px;direction:ltr}
  .phone{position:relative;width:1080px;height:1920px;overflow:hidden;border-radius:60px;flex:none}
  .phone *{direction:rtl}</style></head><body>${start}${loading}${result}</body></html>`;
(async () => {
  const tmp = path.join(require("os").tmpdir(), "qamoos-preview.html");
  fs.writeFileSync(tmp, page);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3 * 1080 + 120, height: 1980 }, deviceScaleFactor: 0.4 });
  await p.goto("file://" + tmp);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
  console.log("wrote", out, JSON.stringify(c.rarity.id));
})();
