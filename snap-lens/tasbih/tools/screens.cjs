// Screen mockups for the tasbih counter: node screens.cjs
const fs = require("fs"), { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview");
const lg = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rg = (id, s, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
// Eleven phrases, a new one with every press: three rounds make 33. Sources are in ADHKAR.md
const DHIKR = ["سُبْحَانَ اللَّهِ", "الْـحَـمْدُ لِلَّهِ", "لَا إِلَهَ إِلَّا اللَّهُ", "اللَّهُ أَكْبَرُ", "سُبْحَانَ اللَّهِ وَبِـحَـمْدِهِ", "سُبْحَانَ اللَّهِ الْعَظِيمِ", "أَسْتَغْفِرُ اللَّهَ", "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", "اللَّهُمَّ صَلِّ عَلَى مُـحَـمَّدٍ"], DONE = "تَقَبَّلَ اللَّهُ";
const EN = ["Glory be to Allah", "Praise be to Allah", "There is no god but Allah", "Allah is the Greatest", "Glory and praise be to Allah", "Glory be to Allah, the Magnificent", "I seek Allah’s forgiveness", "I seek Allah’s forgiveness and repent to Him", "There is no might nor power except with Allah", "Allah is sufficient for us, and He is the best Protector", "O Allah, send blessings upon Muhammad"], DONE_EN = "May Allah accept";
const said = (n) => DHIKR[(Math.max(n, 1) - 1) % DHIKR.length];
const BODY = "M360 8C520 8 640 60 690 190C716 262 712 330 690 400C672 460 668 500 672 560C676 610 684 650 672 706C644 830 510 892 360 892C210 892 76 830 48 706C36 650 44 610 48 560C52 500 48 460 30 400C8 330 4 262 30 190C80 60 200 8 360 8Z";
const MORE = "<defs>" + lg("shade", [[0, "#fff", .34], [.22, "#fff", 0], [.7, "#002a30", 0], [1, "#00181c", .62]]) + lg("side", [[0, "#00181c", .5], [.12, "#00181c", 0], [.86, "#00181c", 0], [1, "#00181c", .55]], 1, 0) + lg("glass", [[0, "#4a4d52"], [.2, "#17181b"], [1, "#000"]]) + lg("lcd", [[0, "#87938A"], [.16, "#A9B5AA"], [1, "#B9C4B8"]]) +
  lg("rim", [[0, "#FDFEFF"], [.3, "#9DA5AE"], [.52, "#3D4248"], [.74, "#B7BEC6"], [1, "#FFFFFF"]], .7, 1) + lg("well", [[0, "#7E858D"], [1, "#121417"]]) + rg("cap", [[0, "#FFFFFF"], [.5, "#DDE1E6"], [.85, "#A9B0B8"], [1, "#828A93"]], .4, .3, .8) + rg("capd", [[0, "#D9DEE4"], [.6, "#B2B9C1"], [1, "#6F7780"]], .5, .6, .75) +
  rg("bead", [[0, "#FFF4CF"], [.35, "#F2C04E"], [1, "#8E5A10"]], .35, .3, .75) + rg("bead0", [[0, "#8FA6AA"], [.4, "#4C656B"], [1, "#1D3035"]], .35, .3, .75) + lg("goldt", [[0, "#FFF3C4"], [.5, "#F0BE4B"], [1, "#B97B1B"]]) + lg("plate", [[0, "#0F3D44", .92], [1, "#072229", .94]]) + lg("plateg", [[0, "#1B5A50", .95], [1, "#0A2F2C", .96]]) +
  rg("aura", [[0, "#FFE9A8", .75], [1, "#FFE9A8", 0]]) + lg("floor", [[0, "#CBB899"], [1, "#A8926F"]]) + lg("wool", [[0, "#8C2433"], [1, "#6A1826"]]) + lg("niche", [[0, "#17545A"], [1, "#0D383E"]]) + rg("sun", [[0, "#FFE9B8", .22], [.5, "#FFE9B8", 0], [1, "#0A0508", .42]], .5, .32, .78) + `<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1H6M0 4H6" stroke="#000" stroke-width="1.3" opacity=".2"/><path d="M1.5 0V6" stroke="#fff" stroke-width=".8" opacity=".09"/></pattern><filter id="g18"><feGaussianBlur stdDeviation="18"/></filter><filter id="g8"><feGaussianBlur stdDeviation="8"/></filter><filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-opacity=".5"/></filter><clipPath id="bodyc"><path d="${BODY}"/></clipPath></defs>`;
const mosaic = fs.readFileSync(__dirname + "/mosaic.png").toString("base64");
const ar = (x, y, s, t, f = "#FFF9E8", e = "") => `<text data-fit="575" x="${x}" y="${y}" direction="rtl" text-anchor="middle" font-family="amiri" font-weight="700" font-size="${s}" fill="${f}" ${e}>${t}</text>`;
const en = (x, y, s, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Liberation Sans, Arial" font-size="${s}" letter-spacing="2" fill="#F1F3F5">${t}</text>`;
// seven-segment digits
const SEG = { a: "M14 0H86L70 16H30Z", b: "M92 6V86L82 94L74 84V24Z", c: "M92 114V194L74 176V116L82 106Z", d: "M14 200H86L70 184H30Z", e: "M8 114V194L26 176V116L18 106Z", f: "M8 6V86L18 94L26 84V24Z", g: "M28 92H72L80 100L72 108H28L20 100Z" };
const ON = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
const digits = (n, op = 1) => { const s = n === null ? "" : String(n); return [0, 1, 2, 3].map((i) => { const c = s[i - 4 + s.length], on = c === undefined ? "" : ON[+c]; return G(`translate(${i * 122} 0) skewX(-5)`, Object.entries(SEG).map(([k, d]) => P(d, "#1B221E", `opacity="${on.includes(k) ? .93 * op : .055}"`)).join("")); }).join(""); };
// the counter, drawn on a 720x900 board, in the same pieces the lens moves
const shell = (labels = 1) => P(BODY, "#0A4A50", 'filter="url(#sh)"') + `<g clip-path="url(#bodyc)"><image href="data:image/png;base64,${mosaic}" width="720" height="900"/>` + P(BODY, "url(#shade)") + P(BODY, "url(#side)") + L("M70 220C120 90 230 46 360 46C490 46 600 90 650 220", "#fff", 10, 'opacity=".28" filter="url(#g8)"') + "</g>" + P(BODY, "none", 'stroke="#083B40" stroke-width="5"') +
  R(66, 92, 588, 340, 150, "url(#glass)", 'stroke="#6C7278" stroke-width="5"') + P("M130 118H590C620 132 636 160 642 200C500 150 260 160 78 214C84 168 100 134 130 118Z", "#fff", 'opacity=".13"') + R(112, 156, 496, 198, 20, "url(#lcd)", 'stroke="#EEF1F2" stroke-width="9"') + R(118, 162, 484, 26, 10, "#000", 'opacity=".22"') + G("translate(142 186) scale(.93 .7)", digits(null)) + (labels ? en(236, 402, 32, "COUNT") + en(484, 402, 32, "RESET") : "") +
  C(544, 508, 46, "#04282c", 'opacity=".55"') + C(544, 504, 43, "url(#rim)") + C(350, 668, 164, "#04282c", 'opacity=".5" filter="url(#g8)"') + C(350, 656, 154, "url(#rim)", 'stroke="#2B3035" stroke-width="3"') + C(350, 656, 126, "url(#well)");
const resetCap = (down) => C(544, 504, 32, down ? "url(#capd)" : "url(#cap)");
const resetRing = (k) => { const a = k * 2 * Math.PI, x = 544 + 66 * Math.sin(a), y = 504 - 66 * Math.cos(a); return C(544, 504, 66, "none", 'stroke="#04282c" stroke-width="16" opacity=".6"') + (k >= 1 ? C(544, 504, 66, "none", 'stroke="#FFC94A" stroke-width="14"') : L(`M544 438A66 66 0 ${k > .5 ? 1 : 0} 1 ${x} ${y}`, "#FFC94A", 14)); };
const pressRing = () => C(350, 656, 184, "none", 'stroke="#FFF3C4" stroke-width="6" opacity=".75"') + C(350, 656, 170, "none", 'stroke="#FFE9A8" stroke-width="26" opacity=".35" filter="url(#g8)"');
const cap = (down) => down ? C(350, 660, 107, "url(#capd)") + C(350, 660, 107, "none", 'stroke="#000" stroke-width="12" opacity=".35"') : C(350, 652, 113, "url(#cap)") + E(318, 606, 62, 34, "#fff", 'opacity=".7" filter="url(#g8)"');
const litDigit = (d, i, op = 1) => G("translate(142 186) scale(.93 .7)", G(`translate(${i * 122} 0) skewX(-5)`, [...ON[d]].map((k) => P(SEG[k], "#1B221E", `opacity="${.92 * op}"`)).join("")));
const counter = (n, { down = 0, hold = 0, fade = 1, labels = 1 } = {}) => shell(labels) + [...String(n)].reverse().map((d, i) => litDigit(+d, 3 - i, fade)).join("") + resetCap(hold) + (hold ? resetRing(hold) : "") + (down ? pressRing() : "") + cap(down);
// 33 beads around the words: one lights up with every press
const CX = 540, PY = 362, PW = 700, PH = 214;
const BEADS = (() => { const r = PH / 2, st = PW - 2 * r, T = 2 * st + 2 * Math.PI * r, o = [];
  for (let i = 0; i < 33; i++) { let d = (T - (i / 33) * T + st / 2) % T, x, y; // starts at the top middle and runs right to left, like the writing
    if (d < st) { x = -st / 2 + d; y = -r; } else if (d < st + Math.PI * r) { const a = (d - st) / r; x = st / 2 + r * Math.sin(a); y = -r * Math.cos(a); } else if (d < 2 * st + Math.PI * r) { x = st / 2 - (d - st - Math.PI * r); y = r; } else { const a = (d - 2 * st - Math.PI * r) / r; x = -st / 2 - r * Math.sin(a); y = r * Math.cos(a); }
    o.push([CX + x, PY + y]); }
  return o; })();
const bead = (x, y, on, r = 13.5) => C(x, y, r, on ? "url(#bead)" : "url(#bead0)", `stroke="#10262A" stroke-width="${r * .148}"`);
const plate = (gold) => G("", R(CX - PW / 2, PY - PH / 2, PW, PH, PH / 2, gold ? "url(#plateg)" : "url(#plate)"), 'filter="url(#sh)"') + R(CX - PW / 2, PY - PH / 2, PW, PH, PH / 2, "none", 'stroke="#D9B25A" stroke-width="3" opacity=".7"');
const beads = (n) => BEADS.map(([x, y], i) => (i === n - 1 ? C(x, y, 34, "url(#aura)") : "") + bead(x, y, i < n, i ? 13.5 : 17)).join("");
const phrase = (t, gold) => ar(CX, PY - 8, 63, t, gold ? "url(#goldt)" : "#FFF9E8") + `<text data-fit="584" x="${CX}" y="${PY + 73}" text-anchor="middle" font-family="amiri" font-weight="700" font-size="39" fill="${gold ? "#FFE7A6" : "#F3D58C"}">${t === DONE ? DONE_EN : EN[DHIKR.indexOf(t)]}</text>`;
const phraseGlow = (t) => ar(CX, PY - 8, 63, t, "#FFE08A", 'filter="url(#g8)" opacity=".9"');
const words = (t, n, { gold = 0, glow = 0 } = {}) => (gold ? E(CX, PY, 470, 190, "url(#aura)") : "") + plate(gold) + beads(n) + (glow ? phraseGlow(t) : "") + phrase(t, gold);
// the prayer rug seen from above; "lit" (0..1) is how bright its lamp is
const LAMP = [540, 693];
const star8 = (x, y, r, f, o = 1) => G(`translate(${x} ${y})`, [0, 45].map((a) => R(-r * .7, -r * .7, r * 1.4, r * 1.4, 1, "none", `stroke="${f}" stroke-width="${r * .13}" transform="rotate(${a})"`)).join("") + C(0, 0, r * .26, f), `opacity="${o}"`);
const FIELD = "M290 520H790V574H844V1586H790V1640H290V1586H236V574H290Z"; // stepped corners on purpose: never an arch, a face shows inside
const frame = (i, w, c, o = 1) => R(80 + i, 110 + i, 920 - 2 * i, 1700 - 2 * i, 4, "none", `stroke="${c}" stroke-width="${w}" opacity="${o}"`);
const flower = (x, y, r, a = "#D8AE5A", b = "#F0DDB0") => G(`translate(${x} ${y})`, [...Array(8)].map((_, i) => E(0, -r * .62, r * .2, r * .38, i % 2 ? a : b, `transform="rotate(${i * 45})"`)).join("") + C(0, 0, r * .24, "#7A1E2B") + C(0, 0, r * .12, b));
const corner = (x, y) => flower(x, y, 15) + star8(x, y, 24, "#E2BC6A", .8);
const border = () => { let o = ""; const x0 = 80 + 62, x1 = 1000 - 62, y0 = 110 + 62, y1 = 1810 - 62, nx = 10, ny = 20;
  for (let i = 0; i <= nx; i++) for (const y of [y0, y1]) o += i % 2 ? star8(x0 + ((x1 - x0) * i) / nx, y, 21, "#E2BC6A") : flower(x0 + ((x1 - x0) * i) / nx, y, 27);
  for (let i = 1; i < ny; i++) for (const x of [x0, x1]) o += i % 2 ? star8(x, y0 + ((y1 - y0) * i) / ny, 21, "#E2BC6A") : flower(x, y0 + ((y1 - y0) * i) / ny, 27);
  return o; };
const fringe = () => { let o = ""; for (let x = 84; x < 1000; x += 9) { const k = ((x * 37) % 11) - 5; o += L(`M${x} 112Q${x + k * .4} 90 ${x + k} ${66 + (x * 13) % 9}M${x} 1808Q${x + k * .4} 1830 ${x + k} ${1852 - (x * 13) % 9}`, "#EADBB8", 4.2); } return o; };
// the camera sits in an eight-pointed star that hangs where a rug's lamp would be; it lights up with the count
const CAM = 128, STAR = (k) => "M" + [...Array(16)].map((_, i) => { const a = (i * Math.PI) / 8, q = i % 2 ? CAM * k * Math.SQRT1_2 / Math.cos(Math.PI / 8) : CAM * k; return `${(q * Math.sin(a)).toFixed(1)} ${(-q * Math.cos(a)).toFixed(1)}`; }).join("L") + "Z";
const selfie = () => R(-200, -200, 400, 400, 0, "#D9CBB5") + R(-130, -120, 70, 110, 4, "#BFD8E6") + C(95, -60, 60, "#F3E2B8", 'filter="url(#g18)"') + G("translate(0 6) scale(.4) translate(-540 -540)", G("translate(76 16) scale(.86)", torso(540)) + hero(540, 540, "calm", .7).replace("M-42 126Q0 120 42 126", "M-46 122Q0 142 46 122"));
const lamp = (lit) => { const [x, y] = LAMP; return (lit ? C(x, y, 250, "url(#aura)", `opacity="${lit}"`) : "") + L(`M${x} 530V${y - CAM}`, "#D8AE5A", 5); };
const starGlow = (lit) => P(STAR(1), "none", `stroke="#FFDF8E" stroke-width="22" opacity="${lit}" filter="url(#g8)"`);
const starBack = () => P(STAR(1), "#123F43", 'stroke="#123F43" stroke-width="14" filter="url(#sh)"');
const starRim = () => P(STAR(.98), "none", 'stroke="url(#goldt)" stroke-width="9" stroke-linejoin="miter"') + P(STAR(.9), "none", 'stroke="#FFF1C4" stroke-width="2" opacity=".7"');
const camera = (lit) => G(`translate(${LAMP[0]} ${LAMP[1]})`, (lit ? starGlow(lit) : "") + starBack() + `<clipPath id="starc"><path d="${STAR(.95)}"/></clipPath><g clip-path="url(#starc)">${selfie()}</g>` + starRim());
const rug = (lit) => R(-300, -40, 1680, 2000, 0, "url(#floor)") + [...Array(9)].map((_, i) => L(`M-260 ${i * 240 + 30}H1340`, "#8D7A62", 3, 'opacity=".28"')).join("") + R(80, 112, 920, 1700, 6, "#000", 'opacity=".55" filter="url(#g18)" transform="translate(10 20)"') + fringe() +
  R(80, 110, 920, 1700, 4, "url(#wool)") + frame(9, 6, "#E2BC6A") + frame(24, 14, "#123F43") + border() + frame(100, 14, "#123F43") + frame(114, 5, "#E2BC6A") +
  R(204, 234, 672, 256, 0, "#5E1522") + R(200, 488, 680, 5, 0, "#E2BC6A") + [[263, 547], [817, 547], [263, 1613], [817, 1613]].map(([x, y]) => corner(x, y)).join("") +
  P(FIELD, "url(#niche)", 'stroke="#E2BC6A" stroke-width="9"') + G("translate(540 1080) scale(.94 .966) translate(-540 -1080)", P(FIELD, "none", 'stroke="#C99A48" stroke-width="4" opacity=".75"')) + lamp(lit) +
  [[336, 640], [744, 640]].map(([x, y]) => flower(x, y, 40)).join("") + [[336, 730], [744, 730]].map(([x, y]) => star8(x, y, 15, "#E2BC6A")).join("") + [[336, 1520], [744, 1520], [540, 1512]].map(([x, y], i) => flower(x, y, i === 2 ? 62 : 42)).join("") + L("M378 1520H478M602 1520H702", "#C99A48", 5) + star8(428, 1520, 15, "#E2BC6A") + star8(652, 1520, 15, "#E2BC6A") +
  R(80, 110, 920, 1700, 4, "url(#weave)") + R(-300, -40, 1680, 2000, 0, "url(#sun)");
const sparks = () => C(0, 0, 21, "url(#aura)") + C(0, 0, 6, "#FFF0BF");
const screen = (n, w, c, more = "") => rug(n / 33) + more + camera(n / 33) + w + G("translate(300 836) scale(.667)", c);
const rugFlash = () => frame(16, 20, "#FFE39A", 1).replace("/>", ' filter="url(#g8)"/>') + frame(107, 18, "#FFE39A", 1).replace("/>", ' filter="url(#g8)"/>') + frame(114, 4, "#FFF6D8");
const press = (n) => screen(n, words(said(n), n, { glow: 1 }), counter(n, { down: 1 }));
const S = {
  "1_start": screen(0, words(said(0), 0), counter(0)), "2_press_14": press(14), "3_press_15": press(15), "4_press_16": press(16),
  "5_done_33": screen(33, words(DONE, 33, { gold: 1 }), counter(33), rugFlash()),
  "6_reset": screen(16, words(said(16), 16), counter(16, { hold: .7, fade: .55 })),
};
const svg = (x, w, vb = "0 0 1080 1920", h = (w * 16) / 9) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${x}</svg>`;
const HEAD = () => `<meta charset="utf-8"><style>@font-face{font-family:amiri;font-weight:700;src:url(data:font/ttf;base64,${fs.readFileSync(__dirname + "/Amiri-Bold.ttf").toString("base64")})}body{margin:0}.r{display:flex;flex-wrap:wrap;gap:14px;background:#15151d}svg{display:block}</style>`;
// loads the font, then shrinks every line that is wider than its data-fit
const settle = async (p) => { await p.evaluate(() => document.fonts.load("700 40px amiri", "سبحان الله Allah")); await p.evaluate(() => document.querySelectorAll("[data-fit]").forEach((t) => { const w = t.getComputedTextLength(), m = +t.dataset.fit; if (w > m) { const s = +t.getAttribute("font-size"), k = m / w; t.setAttribute("font-size", s * k); t.setAttribute("y", +t.getAttribute("y") - s * (1 - k) * .3); } })); };
module.exports = { MORE, DHIKR, DONE, S, shell, resetCap, resetRing, pressRing, cap, litDigit, counter, BEADS, bead, plate, phrase, phraseGlow, rug, LAMP, STAR, starGlow, starBack, starRim, rugFlash, sparks, selfie, svg, HEAD, settle };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`${HEAD()}<svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await settle(p); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(3 * 540 + 28, 2 * 960 + 14, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await shot(1494, 1732, [...DHIKR.map((t) => [t, 12, {}]), [DONE, 33, { gold: 1 }]].map((a) => svg(R(140, 210, 800, 300, 0, "#33464A") + words(...a), 740, "140 210 800 300", 277)).join(""), "words");
  await b.close();
})();
