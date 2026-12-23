// Draws the pictures, the icon and preview/screens.png from Layout.ts.
// usage: tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir <dir>; node tools/make_assets.cjs <dir>
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require("playwright");
const L = require(path.resolve(process.argv[2], "Layout.js"));
const root = path.resolve(__dirname, "..");
const OUT = path.join(root, "Assets/Textures");
const FONT = "data:font/ttf;base64," + fs.readFileSync(path.join(root, "Assets/Fonts/QamoosTajawal-ExtraBold.ttf")).toString("base64");
const C = { ink: "#1E2340", paper: "#FFF6DF", gold: "#E9B949", red: "#D7263D", green: "#1FA774", white: "#FFFFFF" };
const S = 0.75;

const svg = (w, h, body, sw = w, sh = h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}" viewBox="0 0 ${w} ${h}" direction="rtl">${body}</svg>`;
const T = (x, y, s, t, c = C.ink) => `<text x="${x}" y="${y}" font-family="Q" font-size="${s}" text-anchor="middle" dominant-baseline="central" fill="${c}">${t}</text>`;
const R = (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const panel = (w, h, fill, edge, r = 36) => R(5, 5, w - 10, h - 10, r, fill, `stroke="${edge}" stroke-width="8"`);

const P = {}; // name -> [w, h, body]
const I = L.INPUT, K = L.KB, G = L.CONTRACT;
P.title = [I.title.w, I.title.h, panel(600, 140, C.ink, C.gold, 70) + T(300, 70, 80, "عقد الخوّة", C.paper)];
P.field = [435, 130, panel(435, 130, C.paper, "#C9B98F")];
P.field_on = [435, 130, panel(435, 130, C.white, C.gold)];
const o = K.image;
P.kb = [o.w, o.h, R(0, 0, o.w, o.h, 34, C.ink, 'opacity=".9"') +
  L.keyRects().map((k) => R(k.x - o.x, k.y - o.y, k.w, k.h, 18, C.paper) + T(k.x - o.x + k.w / 2, k.y - o.y + k.h / 2, 56, k.key)).join("") +
  R(K.space.x - o.x, K.space.y - o.y, K.space.w, K.space.h, 18, C.paper) + T(K.space.x - o.x + K.space.w / 2, K.space.y - o.y + 54, 44, "مسافة") +
  R(K.backspace.x - o.x, K.backspace.y - o.y, K.backspace.w, K.backspace.h, 18, "#C9CDE0") +
  `<g transform="translate(${K.backspace.x - o.x + 60} ${K.backspace.y - o.y + 24})" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><path d="M35 0H110V60H35L0 30Z"/><path d="M52 16L82 44M82 16L52 44"/></g>`];
P.press = [82, 108, R(0, 0, 82, 108, 18, C.gold, 'opacity=".55"')];
const btn = (w, h, fill, label, c = C.white) => [w, h, panel(w, h, fill, C.paper, h / 2 - 5) + T(w / 2, h / 2, 54, label, c)];
P.btn_next = btn(K.action.w, K.action.h, C.green, "التالي");
P.btn_sign = btn(K.action.w, K.action.h, C.red, "وقّع العقد");
P.btn_again = btn(G.again.w, G.again.h, C.green, "عقد جديد");
P.names = [900, 130, panel(900, 130, C.ink, C.gold, 65)];
const p = G.paper;
P.paper = [p.w, p.h, panel(p.w, p.h, C.paper, C.gold, 30) + R(28, 28, p.w - 56, p.h - 56, 16, "none", `stroke="${C.gold}" stroke-width="3"`) +
  T(p.w / 2, 75, 58, "عقد خوّة رسمي", "#8A6A14") + `<path d="M120 ${G.clauses[0].y - p.y - 6}H780" stroke="${C.gold}" stroke-width="4"/>`];
const STAMPS = [["تحت", "التجربة", "#C46A00"], ["خوّة", "معتمدة", C.red], ["خوّة", "للأبد", C.green]];
STAMPS.forEach(([a, b, c], i) => {
  P["stamp_" + i] = [330, 330, `<g transform="rotate(-14 165 165)"><circle cx="165" cy="165" r="152" fill="${C.paper}" opacity=".92"/>
    <circle cx="165" cy="165" r="150" fill="none" stroke="${c}" stroke-width="16"/><circle cx="165" cy="165" r="124" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="14 10"/>
    ${T(165, 135, 66, a, c)}${T(165, 210, 66, b, c)}</g>`];
});

// icon: two friends' heads over a contract with a red seal, no words
const head = (x, c) => `<circle cx="${x}" cy="108" r="36" fill="${c}" stroke="#fff" stroke-width="7"/><path d="M${x - 55} 205Q${x - 55} 150 ${x} 150Q${x + 55} 150 ${x + 55} 205Z" fill="${c}" stroke="#fff" stroke-width="7"/>`;
const icon = svg(320, 320, R(0, 0, 320, 320, 72, C.ink) + head(108, C.green) + head(212, C.gold) + R(58, 180, 204, 108, 16, C.paper) +
  `<path d="M82 212H190M82 242H165" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/>
  <circle cx="232" cy="248" r="44" fill="${C.red}" stroke="#fff" stroke-width="7"/><path d="M212 248L227 264L254 232" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`);

(async () => {
  const b = await chromium.launch(), page = await b.newPage();
  const tmp = path.join(os.tmpdir(), "aqd.html");
  const shot = async (w, h, body, file) => {
    await page.setViewportSize({ width: w, height: h });
    fs.writeFileSync(tmp, `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(${FONT})}body{margin:0}</style>${body}`);
    await page.goto("file://" + tmp);
    await page.evaluate(() => document.fonts.load("20px Q"));
    await page.screenshot({ path: file, omitBackground: true });
  };
  const uri = {};
  for (const [n, [w, h, body]] of Object.entries(P)) {
    const f = path.join(OUT, n + ".png");
    await shot(Math.round(w * S), Math.round(h * S), svg(w, h, body, w * S, h * S), f);
    uri[n] = "data:image/png;base64," + fs.readFileSync(f).toString("base64");
  }
  await shot(320, 320, icon, path.join(root, "preview/icon.png"));

  const at = (n, bx) => `<image href="${uri[n]}" x="${bx.x}" y="${bx.y}" width="${bx.w}" height="${bx.h}"/>`;
  const mid = (bx, s, t, c) => T(bx.x + bx.w / 2, bx.y + bx.h / 2, s, t, c);
  const input = (two) => at("title", I.title) + at(two ? "field" : "field_on", I.field1) + at(two ? "field_on" : "field", I.field2) +
    mid(I.field1, 56, two ? "فهد" : "اسمك؟", two ? C.ink : "#9A9178") + mid(I.field2, 56, two ? "سع|" : "خويك؟", two ? C.ink : "#9A9178") +
    at("kb", K.image) + at(two ? "btn_sign" : "btn_next", K.action);
  const result = (stamp) => at("names", G.names) + mid(G.names, 60, "فهد  ×  سعد", C.paper) + at("paper", G.paper) +
    mid(G.percent, 76, "نسبة الخوّة ٨٧٪", C.red) +
    ["الحساب دايم على: فهد", "يوصل متأخر: سعد", "يرد على الرسايل بعد ٣ أيام: فهد"].map((t, i) => mid(G.clauses[i], 46, t)).join("") +
    (stamp ? at("stamp_1", G.stamp) + at("btn_again", G.again) : "");
  const face = `<rect width="1080" height="1920" fill="#7d8894"/><ellipse cx="540" cy="620" rx="190" ry="250" fill="#c9a389"/><circle cx="470" cy="560" r="22" fill="#4a352b"/><circle cx="610" cy="560" r="22" fill="#4a352b"/><path d="M475 710Q540 750 605 710" stroke="#8d5050" stroke-width="14" fill="none"/>`;
  const safe = [230, 1440].map((y) => `<path d="M0 ${y}H1080" stroke="red" stroke-width="4" stroke-dasharray="20 14"/>`).join("");
  const screens = [input(false), input(true), result(false), result(true)];
  await shot(2160, 960, `<div style="display:flex">${screens.map((s) => svg(1080, 1920, face + s + safe, 540, 960)).join("")}</div>`, path.join(root, "preview/screens.png"));
  await b.close();
})();
