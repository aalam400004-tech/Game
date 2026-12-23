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

// ten flower heads, centred on (0,0); petals are shaded with gradients and layered
const COLORS = [["#F9B8CC", "#D1486F"], ["#F0686E", "#8E1F2C"], ["#FFDD7A", "#D9861A"], ["#C3A9F0", "#62429F"], ["#93C2FA", "#2C58A8"], ["#FFFCF0", "#C9AE66"], ["#FFBC8F", "#C9531F"]];
const DEFS = "<defs>" + COLORS.map(([l, d], k) => `<radialGradient id="p${k}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="72"><stop offset="0.1" stop-color="${d}"/><stop offset="0.75" stop-color="${l}"/></radialGradient>` +
  `<linearGradient id="v${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset="1" stop-color="${d}"/></linearGradient>`).join("") +
  `<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9CC78A"/><stop offset="1" stop-color="#3E6B45"/></linearGradient></defs>`;
const edge = (d, w = 1.6) => `stroke="${d}" stroke-width="${w}" stroke-opacity=".55" stroke-linejoin="round"`;
const petal = (len, wid, fill, d, deg) => path_(`M0 0C${-wid} ${-len * 0.25} ${-wid} ${-len * 0.95} ${-wid * 0.25} ${-len}Q0 ${-len * 0.9} ${wid * 0.25} ${-len}C${wid} ${-len * 0.95} ${wid} ${-len * 0.25} 0 0Z`, fill, `transform="rotate(${deg})" ${edge(d)}`) +
  path_(`M0 ${-len * 0.15}Q${wid * 0.12} ${-len * 0.5} 0 ${-len * 0.78}`, "none", `transform="rotate(${deg})" ${edge(d, 1.2)}`);
const layer = (n, len, wid, fill, d, off = 0) => ring(n, (deg) => petal(len, wid, fill, d, deg + off));
const seeds = (r, n, c) => Array.from({ length: n }, (_, i) => el(Math.cos(i * 2.4) * r * Math.sqrt(i / n), Math.sin(i * 2.4) * r * Math.sqrt(i / n), 3, 3, c)).join("");
const cup = (x, y, r, fill, d) => `<g transform="translate(${x} ${y})">` + layer(5, r, r * 0.75, fill, d, x) + el(0, 0, r * 0.22, r * 0.22, "#F6C445") + `</g>`;
const HEADS = {
  daisy: (k, c, d) => layer(16, 68, 13, `url(#p${k})`, d) + layer(13, 50, 11, `url(#p${k})`, d, 11) + el(0, 0, 21, 21, "#C98414") + seeds(20, 40, "#FFD65A"),
  rose: (k, c, d) => layer(5, 70, 52, `url(#p${k})`, d) + layer(5, 52, 40, `url(#p${k})`, d, 36) + layer(5, 36, 30, `url(#v${k})`, d, 12) +
    el(0, 0, 18, 18, `url(#v${k})`) + path_("M-14 -2C-10 -18 16 -14 13 4C9 17 -9 12 -6 1C-3 -7 8 -4 6 3M-24 8C-18 24 14 28 24 6M-20 -14C-4 -30 22 -22 26 -6", "none", edge(d, 3)),
  tulip: (k, c, d) => path_("M-40 -50Q-60 40 0 56Q60 40 40 -50Q22 -34 14 -18Q8 -52 0 -68Q-8 -52 -14 -18Q-22 -34 -40 -50Z", `url(#v${k})`, edge(d, 2.5)) +
    path_("M0 -44C-40 -14 -38 42 0 56C38 42 40 -14 0 -44Z", `url(#v${k})`, edge(d, 2.5)) + path_("M0 -30Q8 10 0 45", "none", edge(d, 2)),
  spike: (k, c, d) => Array.from({ length: 24 }, (_, i) => { const y = -78 + i * 6.6, x = (i % 3 - 1) * (5 + i * 0.75); return `<ellipse cx="${x}" cy="${y}" rx="${6 + i * 0.16}" ry="${11 + i * 0.1}" fill="url(#v${k})" ${edge(d)} transform="rotate(${(i % 3 - 1) * 38} ${x} ${y})"/>`; }).join(""),
  cluster: (k, c, d) => [[-38, -18], [4, -48], [40, -20], [-6, -6], [-44, 26], [30, 26], [-6, 36], [-22, -46], [52, 8]].map(([x, y]) => cup(x, y, 24, `url(#v${k})`, d)).join(""),
  burst: (k, c, d) => [[24, 66, 0], [18, 50, 10], [13, 34, 3], [9, 20, 17]].map(([n, len, off]) => ring(n, (deg) => path_(`M0 0L-9 ${-len * 0.85}L-5 ${-len * 0.8}L-3 ${-len}L1 ${-len * 0.86}L5 ${-len * 0.98}L9 ${-len * 0.82}Z`, `url(#p${k})`, `transform="rotate(${deg + off})" ${edge(d, 1.2)}`))).join(""),
  lily: (k, c, d) => layer(3, 74, 28, `url(#p${k})`, d) + layer(3, 66, 25, `url(#p${k})`, d, 60) + el(0, 0, 20, 20, "#F2A51F", 0) + el(0, 0, 13, 13, "#FFD65A") + seeds(10, 9, "#B8641A"),
  bells: (k, c, d) => path_("M0 60Q-6 -20 -30 -62M0 30Q10 -20 30 -52M-2 10Q18 0 36 -6M-2 40Q-22 20 -34 8", "none", 'stroke="#5E8F58" stroke-width="5" stroke-linecap="round"') +
    [[-30, -44], [30, -36], [36, 10], [-34, 24], [2, -8]].map(([x, y]) => path_(`M${x} ${y - 20}C${x + 18} ${y - 18} ${x + 14} ${y + 12} ${x + 25} ${y + 24}Q${x + 14} ${y + 18} ${x + 9} ${y + 28}Q${x} ${y + 18} ${x - 9} ${y + 28}Q${x - 14} ${y + 18} ${x - 25} ${y + 24}C${x - 14} ${y + 12} ${x - 18} ${y - 18} ${x} ${y - 20}Z`, `url(#v${k})`, edge(d, 2))).join(""),
  poppy: (k, c, d) => layer(4, 68, 60, `url(#p${k})`, d, 45) + layer(3, 52, 46, `url(#p${k})`, d, 10) + el(0, 0, 16, 16, "#2E2338") + ring(14, (deg, r) => el(Math.sin(r) * 24, -Math.cos(r) * 24, 3.5, 3.5, "#2E2338")) + seeds(12, 14, "#8C79A8"),
  pom: (k, c, d) => [[18, 68, 18, 0], [14, 54, 17, 12], [11, 40, 15, 4], [8, 27, 12, 20]].map(([n, len, w, off]) => layer(n, len, w, `url(#p${k})`, d, off)).join("") + el(0, 0, 10, 10, d),
};
const NAMES = Object.keys(HEADS);
// 29 different (shape, colour) pairs
const head = (i) => HEADS[NAMES[i % 10]](i % 7, ...COLORS[i % 7]);
const leaf = (x, y, len, deg) => `<g transform="translate(${x} ${y}) rotate(${deg})">` + path_(`M0 0C${-len * 0.3} ${-len * 0.35} ${-len * 0.2} ${-len * 0.8} 0 ${-len}C${len * 0.2} ${-len * 0.8} ${len * 0.3} ${-len * 0.35} 0 0Z`, "url(#leaf)", edge("#2F5236")) + path_(`M0 0L0 ${-len * 0.85}`, "none", edge("#2F5236", 1.4)) + `</g>`;
const flower = (i) => { const sway = 78 + (i % 3) * 17; return path_(`M95 466Q${sway} 290 95 110`, "none", 'stroke="#3F6B42" stroke-width="10" stroke-linecap="round"') +
  path_(`M93 466Q${sway - 2} 290 93 110`, "none", 'stroke="#86B374" stroke-width="3" stroke-linecap="round"') +
  leaf(91, 305 + (i % 4) * 14, 80, -48) + leaf(93, 385 - (i % 3) * 12, 66, 44) + `<g transform="translate(95 100) scale(1.18)">${head(i)}</g>`; };
// greenery behind the flowers: makes even a short name look like a real bouquet
const filler = () => [-44, -31, -19, -6, 7, 20, 32, 45].map((a, i) => {
  const len = 330 - Math.abs(a) * 2 - (i % 2) * 45;
  let g = path_(`M300 480Q${300 + (i % 2 ? 18 : -18)} ${480 - len / 2} 300 ${480 - len}`, "none", 'stroke="#5E8F58" stroke-width="4"');
  if (i % 2) g += [[0, 0], [-16, 22], [17, 30], [-9, 52], [13, 66], [-22, 74]].map(([x, y]) => `<path d="M300 ${480 - len + y + 24}L${300 + x} ${480 - len + y}" stroke="#5E8F58" stroke-width="2"/>` + el(300 + x, 480 - len + y, 8, 8, "#FFFDF4", 0) + el(300 + x, 480 - len + y, 3, 3, "#E9D48A")).join("");
  else g += [0.45, 0.62, 0.8, 0.96].map((t, j) => leaf(300, 480 - len * t, 58 - j * 6, -46) + leaf(300, 480 - len * t, 58 - j * 6, 46)).join("") ;
  return `<g transform="rotate(${a} 300 480)">${g}</g>`;
}).join("");

const BOWC = [["#FFFFFF", "#D9CFC2"], ["#F6A9C4", "#D9779B"], ["#9ECBF5", "#6A9BD0"], ["#F8D36B", "#D6A72F"], ["#B49AEF", "#8567CC"], ["#D9535F", "#A93340"]];
const bow = ([c, d]) => `<g stroke="${d}" stroke-width="6" stroke-linejoin="round">` +
  path_("M113 100C90 130 80 170 62 200L88 190L100 208C108 170 118 135 130 108Z", c) + path_("M137 100C160 130 170 170 188 200L162 190L150 208C142 170 132 135 120 108Z", c) +
  path_("M125 90C90 30 25 25 18 75C14 125 75 135 125 100Z", c) + path_("M125 90C160 30 225 25 232 75C236 125 175 135 125 100Z", c) + `<rect x="103" y="72" width="44" height="42" rx="15" fill="${c}"/></g>`;

const svg = (w, h, body, sw = w, sh = h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}" viewBox="0 0 ${w} ${h}">${DEFS}${body}</svg>`;
const T = (x, y, s, t, c = "#fff", extra = "") => `<text x="${x}" y="${y}" font-family="Q" font-size="${s}" text-anchor="middle" dominant-baseline="central" direction="${/[؀-ۿ]/.test(t) ? "rtl" : "ltr"}" fill="${c}" ${extra}>${t}</text>`;
const R = (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const delIcon = (x, y, c) => `<path transform="translate(${x - 45} ${y - 28})" d="M30 0H90V56H30L0 28ZM48 15L72 41M72 15L48 41" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`;

const WORDS = { ar: { ok: "تم", space: "مسافة", lang: "EN", ask: "وش الاسم؟", bow: "لون الفيونكة", hint: "لمسة تغيّر الخلفية" },
  en: { ok: "OK", space: "SPACE", lang: "عربي", ask: "TYPE A NAME", bow: "PICK A BOW", hint: "TAP TO CHANGE BACKGROUND" } };

const K = L.KB, o = K.image, P = {};
for (let i = 0; i < 29; i++) P["flower_" + i] = [L.FLOWER.w, L.FLOWER.h, flower(i)];
P.filler = [600, 500, filler()];
BOWC.forEach((c, i) => (P["bow_" + i] = [L.BOW.w, L.BOW.h, bow(c)]));
for (const lang of ["ar", "en"]) {
  const w = WORDS[lang], rows = lang === "ar" ? L.KEYS_AR : L.KEYS_EN;
  const b = (bx, fill, inner) => R(bx.x - o.x, bx.y - o.y, bx.w, bx.h, 22, fill) + inner(bx.x - o.x + bx.w / 2, bx.y - o.y + bx.h / 2);
  P["kb_" + lang] = [o.w, o.h, R(0, 0, o.w, o.h, 34, "#2B2733", 'opacity=".82"') +
    L.keyRects(rows).map((k) => { const x = k.x - o.x, y = k.y - o.y; return R(x, y, k.w, k.h, 16, "#FFF9F1") +
      `<g transform="translate(${x + k.w / 2} ${y + 30}) scale(.36)">${head(L.flowerIndex(k.key))}</g>` + T(x + k.w / 2, y + 74, 40, k.key, "#2B2733"); }).join("") +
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

const icon = svg(320, 320, R(0, 0, 320, 320, 72, "#E9DBF3") + [[3, -22], [0, 22], [1, 0], [6, -11], [4, 11]].map(([i, a]) => `<g transform="translate(160 262) rotate(${a}) scale(.52) translate(-95 -460)">${flower(i)}</g>`).join("") + `<g transform="translate(95 205) scale(.52)">${bow(BOWC[4])}</g>`);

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
  const bouquet = (name, p, b = 0) => (name ? img("filler", p.x - 300, p.y - 480, 600, 500) : "") +
    [...name].filter((c) => c !== " ").map((c, i) => [L.flowerIndex(c), L.ANGLES[i], L.LENGTHS[i]]).sort((u, v) => v[2] - u[2])
    .map(([f, a, k]) => `<g transform="rotate(${a} ${p.x} ${p.y})">${img("flower_" + f, p.x - 95 * k, p.y - 462 * k, 190 * k, 470 * k)}</g>`).join("") +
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
    const cell = (c, i) => `<g transform="translate(${(lang === "ar" ? 5 - (i % 6) : i % 6) * 180} ${Math.floor(i / 6) * 200})">${R(6, 6, 168, 188, 22, "#FFF9F1")}<g transform="translate(90 72) scale(.68)">${head(L.flowerIndex(c))}</g>${T(90, 164, 52, c, "#2B2733")}</g>`;
    const h = Math.ceil(letters.length / 6) * 200;
    await shot(1080, h, `<div style="background:#4a4556">${svg(1080, h, [...letters].map(cell).join(""))}</div>`, path.join(root, `preview/flowers_${lang}.png`));
  };
  await chart(L.ABC_AR, "ar"); await chart(L.ABC_EN, "en");
  await br.close();
})();
