// Draws the Snapchat lens icon (no words): preview/icon.png, 320x320.
// usage: node tools/make_icon.cjs
const path = require("path");
const fs = require("fs");
const { C, FONT } = require("./make_assets.cjs");

const html = `<html><head><style>
  @font-face { font-family: Q; src: url(${FONT}); }
  html,body{margin:0;width:320px;height:320px;background:transparent}
</style></head><body>
<svg width="320" height="320" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="g" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#1A7A80"/><stop offset="1" stop-color="${C.tealDeep}"/></radialGradient></defs>
  <rect width="320" height="320" rx="72" fill="url(#g)"/>
  <g stroke="${C.yellow}" stroke-width="14" stroke-linecap="round" opacity=".9">
    <path d="M160 34 V58"/><path d="M78 66 L96 84"/><path d="M242 66 L224 84"/><path d="M48 148 H72"/><path d="M272 148 H248"/>
  </g>
  <path d="M160 82 C112 82 86 116 86 154 C86 186 104 202 120 220 C129 231 131 242 131 252 H189 C189 242 191 231 200 220 C216 202 234 186 234 154 C234 116 208 82 160 82 Z"
    fill="${C.yellow}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>
  <rect x="131" y="256" width="58" height="14" rx="7" fill="${C.cream}"/><rect x="138" y="275" width="44" height="13" rx="6" fill="${C.cream}"/>
  <text x="160" y="205" text-anchor="middle" font-family="Q" font-size="120" fill="${C.ink}">؟</text>
</svg></body></html>`;

(async () => {
  const { chromium } = require("playwright");
  const tmp = path.join(require("os").tmpdir(), "hazzir-icon.html");
  fs.writeFileSync(tmp, html);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 320, height: 320 } });
  await p.goto("file://" + tmp);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  const out = path.resolve(__dirname, "../preview/icon.png");
  await p.screenshot({ path: out, omitBackground: true });
  await b.close();
  console.log("wrote", out);
})();
