// Runs the real BloomName.ts on the fake runtime and draws what it shows, with the real font.
// Also measures wide names and all flower names: nothing may be wider than its box.
// node tools/preview.cjs <build dir>  -> preview/screens.png (English), preview/screens_ar.png  (dashed red = safe zone)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const build = path.resolve(process.argv[2]);
const L = require(path.join(build, "Assets/Scripts/Layout.js"));
const FONT = "file://" + path.resolve(__dirname, "../Assets/Fonts/QamoosTajawal-ExtraBold.ttf");
const W0 = 360, K = W0 / 1080;
const face = (h) => `<svg viewBox="0 ${(1920 - h) / 2} 1080 ${h}" style="position:absolute;inset:0;width:100%;height:100%"><rect y="-500" width="1080" height="3000" fill="#8a8079"/><ellipse cx="540" cy="560" rx="200" ry="260" fill="#c9a389"/><circle cx="465" cy="510" r="22" fill="#4a352b"/><circle cx="615" cy="510" r="22" fill="#4a352b"/><path d="M475 660Q540 700 605 660" stroke="#8d5050" stroke-width="14" fill="none"/></svg>`;
const rgb = (c) => `rgb(${[c.x, c.y, c.z].map((v) => Math.round(v * 255))})`;
const snap = (W, ltr) => {
  const s = W.visible().map((v) => {
    const at = `position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%;transform:rotate(${v.deg}deg)`;
    if (v.name === "Background") return `<div style="${at};background:${rgb(v.tint)}"></div>`;
    if (v.file) return `<img src="file://${v.file}" style="${at};opacity:${v.tint.w}">`;
    const px = (v.size / 0.8) * K, line = v.outline.enabled ? `-webkit-text-stroke:${px * 0.1}px ${rgb(v.outline.fill.color)};paint-order:stroke;` : "";
    return `<div style="${at};display:flex;align-items:center;justify-content:center;color:${rgb(v.color)};font-size:${px}px"><span dir="${ltr ? "ltr" : "auto"}" style="white-space:pre;${line}${ltr ? "unicode-bidi:bidi-override" : ""}">${v.text}</span></div>`;
  }).join("");
  const h = 1080 / W.aspect, y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + (h - 1920) / 2) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none">${face(h)}${s}${y(230)}${y(1440)}</div>`;
};
const wait = (W, s) => { for (let t = 0; t < s; t += 1 / 30) W.step(); };
const type = (W, s) => { for (const ch of s) { W.tapBox(ch === " " ? L.KB.space : L.keyRects(W.lens.entry.lang === "ar" ? L.KEYS_AR : L.KEYS_EN).find((k) => k.key === ch)); W.step(); } };
const open = (lang, o) => { const W = boot(build, o); W.step(); if (lang === "ar") { W.tapBox(L.KB.lang); W.step(); } return W; };
(async () => {
  const css = `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(${FONT})}body{margin:0;font-family:Q}</style>`;
  const tmp = path.join(os.tmpdir(), "bloom-preview.html");
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1448 } });
  const load = async (html) => { fs.writeFileSync(tmp, css + html); await p.goto("file://" + tmp); await p.evaluate(() => document.fonts.load("20px Q")); };
  for (const [lang, name, part, long] of [["en", "SAMER", "SA", "ALEXANDRIA"], ["ar", "سامر", "سا", "عبد الرحمن"]]) {
    const shots = [], add = (W, ltr) => shots.push(snap(W, ltr));
    let W = open(lang); add(W);
    type(W, part); wait(W, 0.5); add(W);
    type(W, name.slice(part.length)); wait(W, 0.5); add(W);
    W.tapBox(L.KB.ok); wait(W, 1); W.tapBox(L.BOWS.choices[4]); wait(W, 0.5); add(W);
    W.tapBox(L.BOWS.ok); wait(W, 1); add(W);
    wait(W, 2); W.tap(540, 600); wait(W, 0.1); add(W);
    W = open(lang, { aspect: 9 / 19.5 }); type(W, long); wait(W, 0.5); const typed = snap(W);
    W.tapBox(L.KB.ok); wait(W, 0.5); W.tapBox(L.BOWS.ok); wait(W, 1); W.tap(540, 600); W.tap(540, 600); W.step();
    shots.splice(4, 0); shots.push(typed, snap(W));
    const row = (a) => `<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px">${a.join("")}</div>`;
    await load(`<div style="background:#141a22;padding:12px">${row(shots.slice(0, 4))}${row(shots.slice(4))}</div>`);
    await p.screenshot({ path: path.resolve(__dirname, `../preview/screens${lang === "en" ? "" : "_ar"}.png`) });
  }
  // widths
  const W = open("en"), l = W.lens, out = [];
  const measure = (lab, t) => { l.setText(lab, t); out.push([lab.box.w, lab.text.size / 0.8, lab.text.text]); };
  for (const n of ["WWWWWWWWWW", "MWMWMWMWMW", "W W W W W W W W W W", "GOQDGOQDGO", "ضضضضضضضضضض", "شسصضشسصضشس", "كككككككككك", "بببببببببب", "عبد الرحمن"]) for (const lab of [l.nameText, l.ribbonName]) measure(lab, n);
  for (const n of [...L.FLOWER_NAMES_AR, ...L.FLOWER_NAMES_EN]) measure(l.labelText, n);
  await load(out.map((o) => `<div><span dir="auto" style="white-space:pre;font-size:${o[1]}px">${o[2]}</span></div>`).join(""));
  const w = await p.evaluate(() => [...document.querySelectorAll("span")].map((s) => s.getBoundingClientRect().width));
  const worst = w.map((v, i) => [v / out[i][0], out[i][2]]).sort((x, y) => y[0] - x[0])[0];
  console.log("widest live text fills", Math.round(worst[0] * 100) + "% of its box:", worst[1]);
  await b.close();
  if (worst[0] > 1) { console.error("text wider than its box"); process.exit(1); }
})();
