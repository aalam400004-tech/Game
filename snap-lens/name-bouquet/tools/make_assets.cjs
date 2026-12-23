// Draws the pictures, the icon and the approval mockups from Layout.ts.
// usage: tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir <dir>; node tools/make_assets.cjs <dir>
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require("playwright");
const L = require(path.resolve(process.argv[2], "Layout.js"));
const root = path.resolve(__dirname, "..");
const OUT = path.join(root, "Assets/Textures");
const FONT = "data:font/ttf;base64," + fs.readFileSync(path.join(root, "Assets/Fonts/QamoosTajawal-ExtraBold.ttf")).toString("base64");
const S = 0.75;

const el = (x, y, rx, ry, fill, a = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${a} ${x} ${y})"/>`;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i * 360) / n, (i * 2 * Math.PI) / n, i)).join("");
const path_ = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;

// ten flower heads, centred on (0,0), about 140 px wide
const HEADS = {
  daisy: (c, d) => ring(12, (deg, r) => el(Math.sin(r) * 38, -Math.cos(r) * 38, 13, 32, c, deg)) + el(0, 0, 22, 22, "#F5B52E"),
  rose: (c, d) => ring(6, (deg, r) => el(Math.sin(r) * 28, -Math.cos(r) * 28, 32, 32, c)) + el(0, 0, 38, 38, d) +
    path_("M-20 0C-18 -22 18 -22 20 0C20 18 -8 22 -10 4C-10 -8 8 -10 8 2", "none", `stroke="${c}" stroke-width="7" stroke-linecap="round"`),
  tulip: (c, d) => path_("M-45 -40Q-55 45 0 50Q55 45 45 -40L22 -12L0 -55L-22 -12Z", c) + path_("M-22 -12Q-30 35 0 50Q30 35 22 -12L0 -55Z", d),
  spike: (c, d) => Array.from({ length: 13 }, (_, i) => el((i % 2 ? 1 : -1) * (6 + i * 1.6), -70 + i * 11, 14, 17, i % 3 ? c : d, (i % 2 ? 30 : -30))).join(""),
  cluster: (c, d) => [[-40, -10], [0, -45], [38, -18], [-10, 0], [25, 25], [-32, 32], [5, -15]].map(([x, y]) => ring(5, (deg, r) => el(x + Math.sin(r) * 9, y - Math.cos(r) * 9, 9, 9, c)) + el(x, y, 5, 5, d)).join(""),
  burst: (c, d) => ring(14, (deg, r) => path_("M0 0L-11 -52L-4 -46L0 -60L4 -46L11 -52Z", c, `transform="rotate(${deg})"`)) + ring(9, (deg) => path_("M0 0L-7 -32L7 -32Z", d, `transform="rotate(${deg})"`)),
  lily: (c, d) => ring(6, (deg) => path_("M0 0C-28 -20 -18 -55 0 -68C18 -55 28 -20 0 0Z", c, `transform="rotate(${deg})"`)) + ring(6, (deg, r) => el(Math.sin(r + 0.5) * 24, -Math.cos(r + 0.5) * 24, 5, 5, d)),
  bells: (c, d) => [[-30, -35], [22, -55], [30, 0], [-22, 18]].map(([x, y]) => path_(`M${x} ${y - 18}q24 4 22 40q-11 -10 -22 2q-11 -12 -22 -2q-2 -36 22 -40z`, c) + el(x, y + 24, 5, 7, d)).join(""),
  poppy: (c, d) => ring(4, (deg, r) => el(Math.sin(r) * 27, -Math.cos(r) * 27, 40, 34, c, deg)) + el(0, 0, 18, 18, "#3A2D4A") + ring(8, (deg, r) => el(Math.sin(r) * 27, -Math.cos(r) * 27, 4, 4, d)),
  pom: (c, d) => ring(16, (deg, r) => el(Math.sin(r) * 36, -Math.cos(r) * 36, 13, 13, c)) + el(0, 0, 38, 38, c) + ring(10, (deg, r) => el(Math.sin(r) * 22, -Math.cos(r) * 22, 9, 9, d)) + el(0, 0, 9, 9, d),
};
const COLORS = [["#F48FB1", "#D95C8A"], ["#E5575C", "#B8343F"], ["#FFC94D", "#F29B22"], ["#A98AE8", "#7E5CC9"], ["#6FA8F5", "#3F74D1"], ["#F0DFAE", "#D2AE55"], ["#FF9E6D", "#E56E3C"]];
const NAMES = Object.keys(HEADS);
// 29 different (shape, colour) pairs: neighbours never share either
const spec = (i) => ({ shape: NAMES[i % 10], col: COLORS[i % 7] });
const head = (i) => HEADS[spec(i).shape](...spec(i).col);
const flower = (i) => `<g fill="none" stroke="#5E9B62" stroke-width="9" stroke-linecap="round"><path d="M95 466Q${80 + (i % 3) * 15} 290 95 105"/></g>` +
  el(70, 300, 11, 34, "#7DB77A", -40) + el(122, 350, 11, 30, "#6AA96B", 40) + `<g transform="translate(95 90)">${head(i)}</g>`;

const BOWC = [["#FFFFFF", "#D9CFC2"], ["#F6A9C4", "#D9779B"], ["#9ECBF5", "#6A9BD0"], ["#F8D36B", "#D6A72F"], ["#B49AEF", "#8567CC"], ["#D9535F", "#A93340"]];
const bow = ([c, d]) => `<g stroke="${d}" stroke-width="6" stroke-linejoin="round">` +
  path_("M113 100C90 130 80 170 62 200L88 190L100 208C108 170 118 135 130 108Z", c) + path_("M137 100C160 130 170 170 188 200L162 190L150 208C142 170 132 135 120 108Z", c) +
  path_("M125 90C90 30 25 25 18 75C14 125 75 135 125 100Z", c) + path_("M125 90C160 30 225 25 232 75C236 125 175 135 125 100Z", c) + `<rect x="103" y="72" width="44" height="42" rx="15" fill="${c}"/></g>`;

const svg = (w, h, body, sw = w, sh = h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const T = (x, y, s, t, c = "#fff", extra = "") => `<text x="${x}" y="${y}" font-family="Q" font-size="${s}" text-anchor="middle" dominant-baseline="central" direction="${/[؀-ۿ]/.test(t) ? "rtl" : "ltr"}" fill="${c}" ${extra}>${t}</text>`;
const R = (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const delIcon = (x, y, c) => `<path transform="translate(${x - 45} ${y - 28})" d="M30 0H90V56H30L0 28ZM48 15L72 41M72 15L48 41" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`;

const WORDS = { ar: { ok: "تم", space: "مسافة", lang: "EN", ask: "وش الاسم؟", bow: "لون الفيونكة", hint: "لمسة تغيّر الخلفية" },
  en: { ok: "OK", space: "SPACE", lang: "عربي", ask: "TYPE A NAME", bow: "PICK A BOW", hint: "TAP TO CHANGE BACKGROUND" } };

const K = L.KB, o = K.image, P = {};
for (let i = 0; i < 29; i++) P["flower_" + i] = [L.FLOWER.w, L.FLOWER.h, flower(i)];
BOWC.forEach((c, i) => (P["bow_" + i] = [L.BOW.w, L.BOW.h, bow(c)]));
for (const lang of ["ar", "en"]) {
  const w = WORDS[lang], rows = lang === "ar" ? L.KEYS_AR : L.KEYS_EN;
  const b = (bx, fill, inner) => R(bx.x - o.x, bx.y - o.y, bx.w, bx.h, 22, fill) + inner(bx.x - o.x + bx.w / 2, bx.y - o.y + bx.h / 2);
  P["kb_" + lang] = [o.w, o.h, R(0, 0, o.w, o.h, 34, "#2B2733", 'opacity=".82"') +
    L.keyRects(rows).map((k) => { const x = k.x - o.x, y = k.y - o.y; return R(x, y, k.w, k.h, 16, "#FFF9F1") +
      `<g transform="translate(${x + k.w / 2} ${y + 30}) scale(.33)">${head(L.flowerIndex(k.key))}</g>` + T(x + k.w / 2, y + 74, 40, k.key, "#2B2733"); }).join("") +
    b(K.ok, "#7CBF8E", (x, y) => T(x, y, 52, w.ok)) + b(K.space, "#FFF9F1", (x, y) => T(x, y, 40, w.space, "#2B2733")) +
    b(K.del, "#D8D2E4", (x, y) => delIcon(x, y, "#2B2733")) + b(K.lang, "#F6C453", (x, y) => T(x, y, 46, w.lang, "#2B2733"))];
  P["title_" + lang] = [800, 130, T(400, 65, 70, w.ask, "#fff", 'stroke="#2B2733" stroke-width="8" paint-order="stroke"')];
  P["pick_" + lang] = [800, 130, T(400, 65, 58, w.bow, "#fff", 'stroke="#2B2733" stroke-width="8" paint-order="stroke"')];
  P["hint_" + lang] = [700, 90, R(0, 0, 700, 90, 45, "#2B2733", 'opacity=".7"') + T(350, 45, 38, w.hint)];
  P["ok_" + lang] = [300, 120, R(5, 5, 290, 110, 55, "#7CBF8E", 'stroke="#fff" stroke-width="7"') + T(150, 60, 56, w.ok)];
}
P.ribbon = [700, 140, path_("M8 14H692L652 70L692 126H8L48 70Z", "#FBEBDD", 'stroke="#C9A15A" stroke-width="6" stroke-linejoin="round"') +
  path_("M58 32H640M58 108H640", "none", 'stroke="#C9A15A" stroke-width="4" stroke-dasharray="14 10"')];
P.again = [130, 130, `<circle cx="65" cy="65" r="60" fill="#2B2733" opacity=".8"/><path d="M93 65A28 28 0 1 1 79 41" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M71 20L101 43L68 55Z" fill="#fff"/>`];

const icon = svg(320, 320, R(0, 0, 320, 320, 72, "#E9DBF3") + [[3, -28], [0, 28], [1, 0], [2, -13], [4, 14]].map(([i, a]) => `<g transform="translate(160 262) rotate(${a}) scale(.52) translate(-95 -460)">${flower(i)}</g>`).join("") + `<g transform="translate(95 205) scale(.52)">${bow(BOWC[4])}</g>`);

(async () => {
  const br = await chromium.launch(), page = await br.newPage();
  const tmp = path.join(os.tmpdir(), "bq.html");
  const shot = async (w, h, body, file) => {
    await page.setViewportSize({ width: w, height: h });
    fs.writeFileSync(tmp, `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(${FONT})}body{margin:0;font-family:Q,sans-serif}</style>${body}`);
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

  const img = (n, x, y, w, h) => `<image href="${uri[n]}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const at = (n, b) => img(n, b.x, b.y, b.w, b.h);
  const bouquet = (name, p, b = 0) => [...name].filter((c) => c !== " ").map((c, i) => [L.flowerIndex(c), L.ANGLES[i]]).reverse()
    .map(([f, a]) => `<g transform="rotate(${a} ${p.x} ${p.y})">${img("flower_" + f, p.x - 95, p.y - 462, 190, 470)}</g>`).join("") +
    (name ? img("bow_" + b, p.x - 125, p.y - 95, 250, 210) : "");
  const typing = (n) => { const p = L.PIVOT.typing; return `<g transform="translate(${p.x} ${p.y}) scale(${L.TYPING_SCALE}) translate(${-p.x} ${-p.y})">${bouquet(n, p)}</g>`; };
  const label = (n, lang) => { const b = L.FLOWER_LABEL; return R(b.x, b.y, b.w, b.h, 35, "#FFF9F1") + T(540, b.y + 35, 38, (lang === "ar" ? L.FLOWER_NAMES_AR : L.FLOWER_NAMES_EN)[L.flowerIndex(n[n.length - 1]) % 10], "#2B2733"); };
  const title = (t) => T(540, 305, 92, t, "#fff", 'stroke="#2B2733" stroke-width="9" paint-order="stroke"');
  const cam = `<rect width="1080" height="1920" fill="#8a8079"/><ellipse cx="540" cy="560" rx="200" ry="260" fill="#c9a389"/><circle cx="465" cy="510" r="22" fill="#4a352b"/><circle cx="615" cy="510" r="22" fill="#4a352b"/><path d="M475 660Q540 700 605 660" stroke="#8d5050" stroke-width="14" fill="none"/>`;
  const bg = (c) => `<rect width="1080" height="1920" fill="${c}"/>`;
  const snap = (label) => T(540, 1680, 54, label, "#fff");
  for (const [lang, name, part] of [["ar", "سامر", "سا"], ["en", "SAMER", "SA"]]) {
    const w = WORDS[lang], kb = at("kb_" + lang, K.image), rtlName = (n) => n;
    const fin = (back, hint) => back + bouquet(name, L.PIVOT.final, 4) + at("ribbon", L.FINAL.ribbon) + T(540, 1360, 66, name, "#4A3B33") + (hint ? at("hint_" + lang, L.FINAL.hint) : "") + at("again", L.FINAL.again);
    const lab = lang === "ar" ? ["١ البداية", "٢ أثناء الكتابة", "٣ الاسم كامل", "٤ الفيونكة", "٥ الباقة", "٦ خلفية كريمي", "٧ خلفية بنفسجي", "٨ خلفية سماوي"] : ["1 Start", "2 Typing", "3 Full name", "4 Bow", "5 Bouquet", "6 Cream", "7 Lilac", "8 Blue"];
    const screens = [
      cam + at("title_" + lang, L.TITLE) + kb,
      cam + title(part) + typing(part) + label(part, lang) + kb,
      cam + title(name) + typing(name) + label(name, lang) + kb,
      cam + title(name) + img("pick_" + lang, 140, 380, 800, 130) + bouquet(name, L.PIVOT.bow, 4) + L.BOWS.choices.map((b, i) => at("bow_" + i, b)).join("") + at("ok_" + lang, L.BOWS.ok),
      fin(cam, true), fin(bg("#F8EDE0")), fin(bg("#E2D0EC")), fin(bg("#C3CEE2")),
    ];
    const safe = [230, 1440].map((y) => `<path d="M0 ${y}H1080" stroke="#ff3030" stroke-width="3" stroke-dasharray="14 16" opacity=".6"/>`).join("");
    await shot(1728, 1536, `<div style="display:flex;flex-wrap:wrap;width:1728px;background:#1c1a22">${screens.map((s, i) => svg(1080, 1920, s + safe + R(0, 1620, 1080, 300, 0, "#1c1a22") + snap(lab[i]), 432, 768)).join("")}</div>`, path.join(root, `preview/screens_${lang}.png`));
  }
  // letter -> flower charts
  const chart = async (letters, lang) => {
    const cell = (c, i) => `<g transform="translate(${(lang === "ar" ? 5 - (i % 6) : i % 6) * 180} ${Math.floor(i / 6) * 200})">${R(6, 6, 168, 188, 22, "#FFF9F1")}<g transform="translate(90 72) scale(.72)">${head(L.flowerIndex(c))}</g>${T(90, 164, 52, c, "#2B2733")}</g>`;
    const h = Math.ceil(letters.length / 6) * 200;
    await shot(1080, h, `<div style="background:#4a4556">${svg(1080, h, [...letters].map(cell).join(""))}</div>`, path.join(root, `preview/flowers_${lang}.png`));
  };
  await chart(L.ABC_AR, "ar"); await chart(L.ABC_EN, "en");
  await br.close();
})();
