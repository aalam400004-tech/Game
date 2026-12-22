// Draws every picture + the icon + preview/screens.png from Layout.ts.
// usage: tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir <dir>
//        node tools/make_assets.cjs <dir>
const fs = require("fs"), path = require("path");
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
  const uri = {};
  for (const [name, [w, h, body, vb, s = 1]] of Object.entries(P)) {
    const f = path.join(OUT, name + ".png");
    await shot(Math.round(w * s), Math.round(h * s), svg(w * s, h * s, body, vb || `0 0 ${w} ${h}`), f);
    uri[name] = "data:image/png;base64," + fs.readFileSync(f).toString("base64");
  }
  await shot(320, 320, icon, path.join(root, "preview/icon.png"));

  // mock screens with a stand-in face, safe lines in red
  const img = (n, x, y, w, h) => `<image href="${uri[n]}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const at = (n, bx) => img(n, bx.x, bx.y, bx.w, bx.h);
  const txt = (x, y, s, t, c = "#fff") => `<text x="${x}" y="${y}" font-family="sans-serif" font-weight="900" font-size="${s}" text-anchor="middle" fill="${c}">${t}</text>`;
  const hud = (cur) => L.HUD.progress.map((bx, i) => `<g opacity="${i === cur ? 1 : 0.4}">${at("shape_" + L.SHAPES[i], bx)}</g>`).join("");
  const trail = (id, n) => L.shapePoints(id).slice(0, n).map((p, i) => img("dot", p.x - 17 + 14 * Math.sin(i / 3), p.y - 17 + 12 * Math.cos(i / 4), 34, 34)).join("");
  const cur = (p) => img("cursor", p.x - 45, p.y - 45, 90, 90);
  const H = L.HUD, R = L.RESULT;
  const screens = [
    at("face", H.findFace),
    hud(0) + at("guide_circle", H.guide) + txt(540, 885, 300, "3") + cur(L.shapePoints("circle")[0]),
    hud(1) + at("guide_heart", H.guide) + trail("heart", 62) + cur(L.shapePoints("heart")[62]) + `<g opacity=".9">${img("bar", H.timeTrack.x, H.timeTrack.y, 380, 26)}</g>`,
    hud(2) + at("guide_star", H.guide) + trail("star", 96) + at("pill", H.scorePill) + txt(540, 1340, 120, "73%"),
    hud(3) + at("guide_moon", H.guide) + trail("moon", 40) + cur(L.shapePoints("moon")[40]),
    at("result_top", R.top) + at("medal_1", R.medal) + txt(540, 548, 160, "73%") + at("result_bottom", R.bottom) +
      R.rows.map((r, i) => img("shape_" + L.SHAPES[i], r.x + 30, r.y, 100, 100) + txt(r.x + 80, r.y + 158, 52, [81, 74, 62, 75][i] + "%")).join("") + at("replay", R.replay),
  ];
  const face = `<rect width="1080" height="1920" fill="#7d8894"/><ellipse cx="540" cy="820" rx="270" ry="360" fill="#c9a389"/>
    <circle cx="440" cy="730" r="28" fill="#4a352b"/><circle cx="640" cy="730" r="28" fill="#4a352b"/><path d="M540 760 L510 880 H560" stroke="#8d6a55" stroke-width="14" fill="none"/><path d="M460 990 Q540 1040 620 990" stroke="#8d5050" stroke-width="18" fill="none"/>`;
  const safe = [230, 1440].map((y) => `<path d="M0 ${y}H1080" stroke="red" stroke-width="4" stroke-dasharray="20 14"/>`).join("");
  await shot(1620, 1920, `<div style="display:flex;flex-wrap:wrap;width:1620px">${screens.map((s) => svg(540, 960, face + s + safe, "0 0 1080 1920")).join("")}</div>`, path.join(root, "preview/screens.png"));
  await b.close();
})();
