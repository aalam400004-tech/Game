// Renders a mock of the card in Chromium using the same SLOTS as DictionaryLens.ts.
// node tools/preview.cjs <build dir> <out.png> [name...]
// Left of each pair: native shaping (what Lens Studio should show).
// Right: Arabic Fallback output drawn by a forced left-to-right, no-bidi engine.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const dir = path.resolve(process.argv[2], "Assets/Scripts");
const G = require(path.join(dir, "CardGenerator.js"));
const D = require(path.join(dir, "DictionaryData.js"));
const A = require(path.join(dir, "ArabicText.js"));
const src = fs.readFileSync(path.join(root, "Assets/Scripts/DictionaryLens.ts"), "utf8");
const slots = eval("[" + src.split("const SLOTS: Slot[] = [")[1].split("];")[0]
  .replace(/\bL\b/g, "-0.84").replace(/\bR\b/g, "0.80")
  .replace(/STRIPE/g, '"#4A2A86"').replace(/INK/g, '"#2B1B4D"').replace(/BODY/g, '"#3C3450"').replace(/MUTED/g, '"#8C84A0"') + "]");

function texts(c) {
  return {
    title: D.UI.title, name: c.name, pos: D.UI.partOfSpeech,
    m1: "1. " + c.meanings[0], m2: "2. " + c.meanings[1],
    example: D.UI.exampleLabel + " «" + c.example + "»", synLabel: D.UI.synonymsLabel,
    syn0: c.synonyms[0], syn1: c.synonyms[1], syn2: c.synonyms[2],
    popularity: D.UI.popularityLabel + " " + c.popularity,
    rarity: D.UI.rarityLabel + " " + c.rarity.label + " " + c.rarity.emoji + " – " + c.rarityText,
    footer: D.UI.footer,
  };
}
const W = 360, H = 540;
function cardHtml(c, fallback) {
  const t = texts(c);
  let html = `<div class="card ${fallback ? "fb" : ""}">`;
  for (const s of slots) {
    let v = t[s.key];
    if (fallback) v = A.toVisual(v, s.lineChars);
    const left = (s.l + 1) / 2 * W, right = (1 - s.r) / 2 * W, top = (1 - s.t) / 2 * H, bottom = (1 + s.b) / 2 * H;
    const pill = /^syn\d/.test(s.key) ? "background:#FFE993;border-radius:999px;padding:2px 8px;" :
      s.key === "rarity" ? `background:${c.rarity.color}24;border-radius:999px;padding:2px 8px;color:${c.rarity.color};` : "";
    const align = s.align || "right";
    html += `<div class="slot" style="left:${left}px;right:${right}px;top:${top}px;bottom:${bottom}px;justify-content:${align === "center" ? "center" : fallback ? "flex-end" : "flex-start"}">` +
      `<span style="font-size:${s.size * 0.5}px;color:${s.color};${pill}text-align:${align}">${v.replace(/\n/g, "<br>")}</span></div>`;
  }
  return html + "</div>";
}
(async () => {
  const names = process.argv.slice(4).length ? process.argv.slice(4) : ["شهد", "محمد", "Turki"];
  const font = "file://" + path.join(root, "Assets/Fonts/QamoosTajawal-ExtraBold.ttf");
  let body = "";
  for (const n of names) {
    const c = G.makeCard(n, true);
    body += `<div class="pair">${cardHtml(c, false)}${cardHtml(c, true)}</div>`;
  }
  const page = `<html><head><style>
    @font-face{font-family:Q;src:url(${font})}
    body{margin:0;padding:16px;background:#cfc3e6;font-family:Q,sans-serif}
    .pair{display:flex;gap:16px;margin-bottom:16px}
    .card{position:relative;width:${W}px;height:${H}px;background:url(file://${path.join(root, "Assets/Textures/card.png")}) center/100% 100%;direction:rtl}
    .card.fb{direction:ltr;unicode-bidi:bidi-override}
    .card.fb *{direction:ltr;unicode-bidi:bidi-override}
    .slot{position:absolute;display:flex;align-items:center;overflow:hidden;line-height:1.25}
  </style></head><body>${body}</body></html>`;
  const tmp = path.join(path.dirname(process.argv[3]), "preview.html");
  fs.writeFileSync(tmp, page);
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 2 * W + 48, height: 100 } });
  await p.goto("file://" + tmp);
  await p.waitForTimeout(300);
  await p.screenshot({ path: process.argv[3], fullPage: true });
  await b.close();
  console.log("wrote", process.argv[3]);
})();
