// The keyboards, titles, buttons and comments. usage: node tools/make_ui.cjs <dir with the compiled Layout.js>
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const L = require(path.resolve(process.argv[2], "Layout.js"));
const root = path.resolve(__dirname, "..");
const FONT = "data:font/ttf;base64," + fs.readFileSync(path.join(root, "Assets/Fonts/QamoosTajawal-ExtraBold.ttf")).toString("base64");
const NAVY = "#1E2340", CREAM = "#FFF6DF", GREY = "#C9CDE0", GREEN = "#1FA774", GOLD = "#C9962E";
const R = (x, y, w, h, r, c, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${e}/>`;
const ar = (t) => /[؀-ۿ]/.test(t);
// fits the text into `max` px, measured in the page
const T = (x, y, s, t, c = "#fff", max = 9999, e = "") => `<text x="${x}" y="${y}" data-max="${max}" font-family="Q, 'Noto Color Emoji'" font-size="${s}" text-anchor="middle" dominant-baseline="central" direction="${ar(t) ? "rtl" : "ltr"}" fill="${c}" ${e}>${t}</text>`;
const pill = (w, h, t, c, s) => R(3, 3, w - 6, h - 6, h / 2 - 3, c, 'stroke="#fff" stroke-width="5"') + T(w / 2, h / 2 + 3, s, t, "#fff", w - 50);
const WORDS = {
  ar: { title: "اكتب اسمك ونسوي لك توقيع", sign: "وقّع لي ✍️", space: "مسافة", del: "مسح", other: "EN", again: "اسم جديد", styles: ["السريع", "الفخم", "العريض"],
    comments: ["توقيع واحد مستعجل وراه دوام 😂", "توقيع مدير ما يرد على الإيميلات 😂", "توقيع فنان ينسأل عنه بالمطار 😂"] },
  en: { title: "Type your name, get your signature", sign: "Sign it ✍️", space: "Space", del: "Delete", other: "ع", again: "New name", styles: ["Quick", "Fancy", "Wide"],
    comments: ["Late for work, signs and runs 😂", "Signs like a CEO, replies to no one 😂", "An artist, famous only at airports 😂"] },
};
const P = {}; // name -> [w, h, svg, scale]
for (const [lang, w] of Object.entries(WORDS)) {
  const o = L.KB.image, last = L.LAST_ROW[lang], at = (b) => [b.x - o.x, b.y - o.y, b.w, b.h], mid = (b, s, t, c, m = 24) => T(b.x - o.x + b.w / 2, b.y - o.y + b.h / 2 + 3, s, t, c, b.w - m);
  P["title_" + lang] = [L.TITLE.w, L.TITLE.h, T(L.TITLE.w / 2, 50, 60, w.title, "#fff", 960, `stroke="${NAVY}" stroke-width="13" paint-order="stroke" stroke-linejoin="round"`), 0.7];
  P["kb_" + lang] = [o.w, o.h, R(0, 0, o.w, o.h, 34, NAVY, 'opacity=".92"') +
    L.keyRects(lang).map((k) => R(...at(k), 16, CREAM) + mid(k, 58, k.key, NAVY, 14)).join("") +
    R(...at(last.del), 18, GREY) + mid(last.del, lang === "ar" ? 56 : 48, w.del, NAVY) + R(...at(last.space), 18, CREAM) + mid(last.space, 48, w.space, NAVY) + R(...at(last.lang), 18, GREY) + mid(last.lang, 50, w.other, NAVY) +
    `<g transform="translate(${last.sign.x - o.x} ${last.sign.y - o.y})">${pill(last.sign.w, last.sign.h, w.sign, GREEN, 52)}</g>`, 0.8];
  w.styles.forEach((s, i) => { P[`style_${lang}_${i}`] = [270, 104, pill(270, 104, s, NAVY, 50), 0.7]; P[`style_${lang}_${i}_on`] = [270, 104, pill(270, 104, s, GOLD, 50), 0.7]; });
  w.comments.forEach((s, i) => { P[`comment_${lang}_${i}`] = [L.COMMENT.w, L.COMMENT.h, R(0, 0, 900, 78, 39, "#14182C", 'opacity=".85"') + T(450, 41, 42, s, "#fff", 850), 0.7]; });
  const A = L.AGAIN;
  P["again_" + lang] = [A.w, A.h, `<g transform="translate(0 17)">${R(3, 3, 186, 60, 30, NAVY, 'stroke="#fff" stroke-width="5"')}${T(96, 35, 36, w.again, "#fff", 160)}</g>` +
    `<circle cx="242" cy="50" r="46" fill="${GREEN}" stroke="#fff" stroke-width="5"/><path d="M262 35A26 26 0 1 0 268 57" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M270 18V42H246Z" fill="#fff"/>`, 0.8];
}
P.field = [L.FIELD.w, L.FIELD.h, R(4, 4, L.FIELD.w - 8, L.FIELD.h - 8, 34, "#fff", 'stroke="#E9B949" stroke-width="8"'), 0.6];
const DROP = '<filter id="drop" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity=".45"/></filter>';
const p = L.PAPER, pi = L.PAPER_IMAGE;
P.paper = [pi.w, pi.h, DROP + `<g transform="translate(${p.x - pi.x} ${p.y - pi.y})"><g filter="url(#drop)">${R(0, 0, p.w, p.h, 30, "#FFF8E7")}</g>${R(24, 24, p.w - 48, p.h - 48, 18, "none", 'stroke="#E5D6AC" stroke-width="4"')}</g>`, 0.7];
P.pen = [L.PEN.w, L.PEN.h, DROP + `<g transform="translate(${L.PEN.nibX} ${L.PEN.nibY}) rotate(38)" filter="url(#drop)"><path d="M0 0L-24 -62H24Z" fill="${GOLD}"/><path d="M0 -10V-52" stroke="#3A2A08" stroke-width="4"/>${R(-28, -320, 56, 260, 18, "#1F2A44")}${R(-28, -96, 56, 26, 0, "#F1CB6A")}${R(-10, -300, 12, 170, 6, "#fff", 'opacity=".35"')}</g>`, 1];
(async () => {
  const b = await chromium.launch(), page = await b.newPage(), tmp = path.join(os.tmpdir(), "signature-ui.html");
  for (const [n, [w, h, body, k]] of Object.entries(P)) {
    await page.setViewportSize({ width: Math.round(w * k), height: Math.round(h * k) });
    fs.writeFileSync(tmp, `<meta charset="utf-8"><style>@font-face{font-family:Q;src:url(${FONT})}body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
    await page.goto("file://" + tmp);
    await page.evaluate(async () => {
      await document.fonts.load("20px Q", "سا Sa");
      for (const t of document.querySelectorAll("text")) { const s = +t.dataset.max / t.getBBox().width; if (s < 1) t.setAttribute("font-size", t.getAttribute("font-size") * s); }
    });
    await page.screenshot({ path: path.join(root, "Assets/Textures", n + ".png"), omitBackground: true });
  }
  await b.close();
})();
