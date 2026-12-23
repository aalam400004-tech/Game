// Runs the real AqdKhuwa.ts on the fake runtime and draws what it shows, with the real font.
// Also measures every clause with a 12-letter name: nothing may be wider than its box.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (red = Snapchat's own zones)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const build = path.resolve(process.argv[2]);
const L = require(path.join(build, "Assets/Scripts/Layout.js")), T = require(path.join(build, "Assets/Scripts/Texts.js"));
const FONT = "file://" + path.resolve(__dirname, "../Assets/Fonts/QamoosTajawal-ExtraBold.ttf");
const W0 = 360, K = W0 / 1080;
const face = `<svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><rect width="1080" height="1920" fill="#7d8894"/><ellipse cx="540" cy="620" rx="190" ry="250" fill="#c9a389"/><circle cx="470" cy="560" r="22" fill="#4a352b"/><circle cx="610" cy="560" r="22" fill="#4a352b"/></svg>`;
const rgb = (c) => `rgb(${[c.x, c.y, c.z].map((v) => Math.round(v * 255))})`;
const snap = (W, ltr = false) => {
  const s = W.visible().map((v) => {
    const at = `position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%`;
    return v.file ? `<img src="file://${v.file}" style="${at}">`
      : `<div style="${at};display:flex;align-items:center;justify-content:${v.align};color:${rgb(v.color)};font-size:${(v.size / 0.8) * K}px"><span class="t" dir="${ltr ? "ltr" : "auto"}" style="white-space:pre;${ltr ? "unicode-bidi:bidi-override" : ""}">${v.text}</span></div>`;
  }).join("");
  const z = (c) => `<div style="position:absolute;left:0;right:0;${c};background:rgba(229,72,77,.3)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none">${face}${s}${z("top:0;height:12%")}${z("bottom:0;height:25%")}</div>`;
};
const type = (W, s) => { for (const ch of s) W.tapBox(L.keyRects().find((k) => k.key === ch)); };
const sign = (W, a, b, sec) => { type(W, a); W.tapBox(L.KB.action); type(W, b); W.tapBox(L.KB.action); for (let t = 0; t < sec; t += 1 / 30) W.step(); return W; };
(async () => {
  let W = boot(build); W.step(1);
  const shots = [snap(W)];
  type(W, "فهد"); W.tapBox(L.KB.action); type(W, "سع"); W.step(0.05); shots.push(snap(W));
  shots.push(snap(sign(boot(build), "فهد", "سعد", 2)), snap(sign(boot(build), "فهد", "سعد", 5)));
  shots.push(snap(sign(boot(build, { aspect: 9 / 19.5 }), "عبدالرحمن", "عبدالعزيز", 5)));
  shots.push(snap(sign(boot(build, { aspect: 9 / 19.5, arabicFallback: true }), "فهد", "نورة", 5), true));
  const css = `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(${FONT})}body{margin:0;font-family:Q}</style>`;
  const tmp = path.join(os.tmpdir(), "aqd-preview.html");
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2256, height: 804 } });
  const open = async (html) => { fs.writeFileSync(tmp, css + html); await p.goto("file://" + tmp); await p.evaluate(() => document.fonts.load("20px Q")); };

  // widths, with the widest 12-letter names
  let worst = [0, ""];
  for (const n of ["صصصصصصصصصصصص", "ضشسصضشسصضشسص", "عبدالرحمن مم", "كككككككككككك", "بببببببببببب", "محمد العتيبي", "ففففففففففف"]) {
    W = sign(boot(build), "فهد", "سعد", 5);
    const l = W.lens, out = [];
    for (const c of T.CLAUSES) { l.setText(l.clauses[0], c.replace("{ن}", n)); out.push([l.clauses[0].box.w, l.clauses[0].text.size / 0.8, l.clauses[0].text.text]); }
    l.setText(l.names2, n + "  ×  " + n); out.push([l.names2.box.w, l.names2.text.size / 0.8, l.names2.text.text]);
    l.setText(l.fieldText[0], n + "|"); out.push([l.fieldText[0].box.w, l.fieldText[0].text.size / 0.8, l.fieldText[0].text.text]);
    await open(out.map((o) => `<div><span dir="auto" style="white-space:pre;font-size:${o[1]}px">${o[2]}</span></div>`).join(""));
    const w = await p.evaluate(() => [...document.querySelectorAll("span")].map((s) => s.getBoundingClientRect().width));
    w.forEach((v, i) => { if (v / out[i][0] > worst[0]) worst = [v / out[i][0], out[i][2]]; });
  }
  console.log("widest live text fills", Math.round(worst[0] * 100) + "% of its box:", worst[1]);
  await open(`<div style="background:#141a22;display:flex;gap:12px;padding:12px">${shots.join("")}</div>`);
  await p.screenshot({ path: path.resolve(__dirname, "../preview/screens.png") });
  await b.close();
  if (worst[0] > 1) { console.error("text wider than its box"); process.exit(1); }
})();
