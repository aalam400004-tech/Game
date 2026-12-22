// Draws every picture + the icon from Layout.ts. (Screens: tools/preview.cjs)
// usage: tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir <dir>
//        node tools/make_assets.cjs <dir>
const path = require("path");
const { chromium } = require("playwright");
const L = require(path.resolve(process.argv[2], "Layout.js"));
const root = path.resolve(__dirname, "..");
const OUT = path.join(root, "Assets/Textures");
const C = { dark: "#141B34", neon: "#29E6A7", pink: "#FF4D6D", gold: "#FFC93C", white: "#FFFFFF" };

const svg = (w, h, body, vb) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb || `0 0 ${w} ${h}`}">${body}</svg>`;
const d = (id) => "M" + L.shapePoints(id).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L") + "Z";
const g = L.HUD.guide;
const gvb = `${g.x} ${g.y} ${g.w} ${g.h}`;
const stroke = (id, c, w, extra = "") => `<path d="${d(id)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const starPath = (cx, cy, r) => "M" + Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.46 : r;
  return `${cx + k * Math.cos(a)} ${cy + k * Math.sin(a)}`;
}).join("L") + "Z";

const P = {}; // name -> [w, h, svg body, viewBox, scale]
for (const id of L.SHAPES) {
  P["guide_" + id] = [g.w, g.h, stroke(id, C.dark, 30, 'opacity=".35"') + stroke(id, C.white, 16, 'stroke-dasharray="6 34"'), gvb, 0.75];
  P["shape_" + id] = [160, 160, stroke(id, C.white, 62), gvb, 1]; // small icon, tinted by code
}
P.cursor = [90, 90, `<circle cx="45" cy="45" r="36" fill="${C.pink}" stroke="#fff" stroke-width="9"/><circle cx="33" cy="33" r="8" fill="#fff" opacity=".7"/>`];
P.dot = [34, 34, `<circle cx="17" cy="17" r="15" fill="${C.neon}"/>`];
P.bar = [600, 26, `<rect width="600" height="26" rx="13" fill="#fff"/>`];
P.pill = [500, 200, `<rect x="6" y="6" width="488" height="188" rx="94" fill="${C.dark}" opacity=".85" stroke="${C.neon}" stroke-width="10"/>`];
// face outline + arrows left/right: "show your face, move your head"
P.face = [500, 500, `<g fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="250" cy="250" rx="130" ry="170" stroke-dasharray="40 34"/>
  <path d="M250 215 L232 285 H262"/><circle cx="268" cy="285" r="24" fill="${C.pink}" stroke-width="7"/><path d="M80 250 H20 M45 222 L17 250 L45 278"/><path d="M420 250 H480 M455 222 L483 250 L455 278"/></g>`];
const panel = (w, h) => `<rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="60" fill="${C.dark}" opacity=".85" stroke="${C.neon}" stroke-width="10"/>`;
P.result_top = [700, 360, panel(700, 360)];
P.result_bottom = [860, 200, panel(860, 200)];
[0, 1, 2].forEach((m) => {
  P["medal_" + m] = [600, 230, [0, 1, 2].map((i) => {
    const on = i <= m, cx = 120 + i * 180, cy = i === 1 ? 100 : 130;
    return `<path d="${starPath(cx, cy, i === 1 ? 95 : 76)}" fill="${on ? C.gold : "#3A4468"}" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`;
  }).join("")];
});
P.replay = [180, 180, `<circle cx="90" cy="90" r="82" fill="${C.neon}" stroke="#fff" stroke-width="10"/>
  <path d="M128 90 A38 38 0 1 1 112 59" fill="none" stroke="${C.dark}" stroke-width="18" stroke-linecap="round"/>
  <path d="M100 32 L136 62 L94 78 Z" fill="${C.dark}"/>`];

// digits as pictures: no font slot needed in Lens Studio
"0123456789%".split("").forEach((c) => {
  const w = c === "%" ? 170 : 120;
  P[c === "%" ? "pct" : "d" + c] = [w, 160, `<text x="${w / 2}" y="137" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="${c === "%" ? 165 : 175}"
    text-anchor="middle" fill="#fff" stroke="${C.dark}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">${c}</text>`];
});

const icon = svg(320, 320, `<rect width="320" height="320" rx="72" fill="${C.dark}"/>
  <circle cx="160" cy="160" r="112" fill="none" stroke="#fff" stroke-width="12" stroke-dasharray="4 26" stroke-linecap="round" opacity=".55"/>
  <path d="M160 48 A112 112 0 1 1 52 190" fill="none" stroke="${C.neon}" stroke-width="24" stroke-linecap="round"/>
  <path d="M168 98 C166 140 130 182 128 196 C128 216 150 212 162 220 C176 230 196 218 198 204" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="52" cy="190" r="27" fill="${C.pink}" stroke="#fff" stroke-width="8"/>`);

(async () => {
  const b = await chromium.launch(), page = await b.newPage();
  const shot = async (w, h, html, file) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<body style="margin:0">${html}</body>`);
    await page.screenshot({ path: file, omitBackground: true });
  };
  for (const [name, [w, h, body, vb, s = 1]] of Object.entries(P)) {
    const f = path.join(OUT, name + ".png");
    await shot(Math.round(w * s), Math.round(h * s), svg(w * s, h * s, body, vb || `0 0 ${w} ${h}`), f);
  }
  await shot(320, 320, icon, path.join(root, "preview/icon.png"));

  await b.close();
})();
