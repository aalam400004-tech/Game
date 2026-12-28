// Screen mockups for the juice straw lens: node screens.cjs
const { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview", "mockups"); require("fs").mkdirSync(OUT, { recursive: true });
const INK = "#1B1F3B";
const FLAVOURS = {
  orange: { box: ["#FFB52E", "#FF8A00"], side: "#D96A00", top: "#FFD27A", juice: "#FF9A1F", dark: "#D96A00", light: "#FFD27A" },
  berry: { box: ["#FF6FA0", "#F0306E"], side: "#B81650", top: "#FFB3CC", juice: "#F2376F", dark: "#AE1248", light: "#FFA9C4" },
  grape: { box: ["#A877FF", "#7038E0"], side: "#4C1FAE", top: "#D3BBFF", juice: "#8446EA", dark: "#4C1FAE", light: "#CDB2FF" },
  gold: { box: ["#FFF08A", "#F5B800"], side: "#B47A00", top: "#FFF9CF", juice: "#FFD21F", dark: "#B47A00", light: "#FFF6B0" } };
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-opacity=".38"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter><filter id="g8"><feGaussianBlur stdDeviation="8"/></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>
<linearGradient id="tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
${Object.entries(FLAVOURS).map(([n, f]) => `<linearGradient id="box_${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f.box[0]}"/><stop offset="1" stop-color="${f.box[1]}"/></linearGradient>`).join("")}</defs>`;
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(70, 300, 250, 430, 10, "#F6F8F6") + R(92, 322, 206, 386, 4, "#A9D2EA") + R(780, 330, 220, 170, 8, "#7A6350") + R(794, 344, 192, 142, 4, "#E9D8B5") + C(900, 720, 190, "url(#lampg)") + R(-40, 1230, 1160, 760, 70, "#6E8791"), 'filter="url(#soft)"');
const FACE = 600;
const person = (mood = "calm") => G(`translate(0 ${FACE - 560}) translate(54 60) scale(.9)`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z")) + hero(540, FACE, mood, .92);

const FRUIT = {
  orange: () => C(0, 0, 82, "#fff") + C(0, 0, 72, "#FF8A00") + C(0, 0, 60, "#FFE0A3") + Array.from({ length: 8 }, (_, i) => G(`rotate(${i * 45})`, P("M0 -8L-18 -46Q0 -62 18 -46Z", "#FF9D1E"))).join("") + P("M52 -62C60 -104 108 -108 122 -96C112 -66 82 -52 52 -62Z", "#3DBB55", 'stroke="#fff" stroke-width="8" paint-order="stroke"'),
  berry: () => P("M0 88C-60 60 -88 6 -70 -34C-54 -62 -20 -58 0 -46C20 -58 54 -62 70 -34C88 6 60 60 0 88Z", "#E3123F", 'stroke="#fff" stroke-width="20" paint-order="stroke" stroke-linejoin="round"') + [[-36, -10], [0, -4], [36, -10], [-20, 26], [20, 26], [0, 56]].map(([x, y]) => E(x, y, 5, 8, "#FFE28A")).join("") + P("M0 -40C-22 -30 -50 -32 -62 -52C-40 -62 -22 -62 -10 -58L0 -88L10 -58C22 -62 40 -62 62 -52C50 -32 22 -30 0 -40Z", "#3DBB55", 'stroke="#fff" stroke-width="7" paint-order="stroke"'),
  grape: () => G("", [[-48, -30], [0, -34], [48, -30], [-26, 10], [26, 10], [0, 50]].map(([x, y]) => C(x, y, 38, "#fff")).join("") + [[-48, -30], [0, -34], [48, -30], [-26, 10], [26, 10], [0, 50]].map(([x, y]) => C(x, y, 30, "#5A23C8") + E(x - 9, y - 11, 8, 6, "#C9A8FF")).join("") + P("M0 -62C6 -100 52 -104 70 -90C58 -62 28 -52 0 -62Z", "#3DBB55", 'stroke="#fff" stroke-width="7" paint-order="stroke"')),
  gold: () => { const star = (r) => "M" + Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .5 : r; return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q + 6).toFixed(1)}`; }).join("L") + "Z"; return P(star(84), "#FF4F6D", 'stroke="#fff" stroke-width="22" paint-order="stroke" stroke-linejoin="round"') + E(-22, -14, 14, 8, "#fff", 'opacity=".65" transform="rotate(-30 -22 -14)"'); } };
// juice box. 0,0 = middle of the straw hole. q = how squeezed it is (0 full, 1 empty), used = the hole is open
const box = (n, x, y, { s = 1, q = 0, turn = 0, used = 0 } = {}) => { const f = FLAVOURS[n], p = 62 * q, o = `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`, t = 34, d = 26 * q;
  return G(`translate(${x} ${y}) rotate(${turn}) scale(${s})`,
    P(`M120 ${t}L160 ${-t}Q${160 - p * 1.1} 130 160 ${262 - d}L120 ${330 - d}Q${120 - p * 1.3} 170 120 ${t}Z`, f.side, o) +
    P(`M-160 ${t}H120Q${120 - p * 1.3} 170 120 ${330 - d}H-160Q${-160 + p * 1.3} 170 -160 ${t}Z`, `url(#box_${n})`, o) +
    P(`M-160 ${t}H120L160 ${-t}H-120Z`, f.top, o) +
    P(`M-134 ${t + 26}V${t + 70}`, "none") + L(`M-134 ${t + 28}Q${-134 + p * .6} ${t + 60} ${-134 + p * .9} ${t + 92}`, "#fff", 12, 'opacity=".55"') +
    G(`translate(-20 ${190 - d}) scale(${1 - .34 * q} ${1 - .06 * q})`, FRUIT[n]()) +
    (q ? L(`M${-150 + p * .5} 78L${-112 + p * .5} 96M${-150 + p * .7} 262L${-108 + p * .5} 246M${108 - p * .5} 78L${72 - p * .4} 98M${110 - p * .5} 266L${70 - p * .4} 248`, f.dark, 8, `opacity="${.8 * q}"`) : "") +
    E(0, 0, 44, 18, "#fff", `stroke="${INK}" stroke-width="6"`) + (used ? E(0, 0, 25, 10, INK) : E(0, 0, 25, 10, "#C9D2DE", 'stroke="#8C97A8" stroke-width="4"') + E(-6, -3, 10, 3, "#fff")), 'filter="url(#sh)"'); };
// an empty box, trodden flat. 0,0 = the middle of its bottom edge
const flat = (n) => { const f = FLAVOURS[n], o = `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`;
  return G("", P("M112 -62L146 -92L150 -28L118 0Q104 -30 112 -62Z", f.side, o) + P("M-146 -62L112 -62Q98 -46 122 -32Q106 -20 118 0H-138Q-122 -16 -144 -30Q-124 -44 -146 -62Z", `url(#box_${n})`, o) + P("M-146 -62L112 -62L146 -92L-106 -92Z", f.top, o) +
    L("M-112 -46L-84 -34L-104 -16M88 -46L66 -30L84 -14", f.dark, 6, 'opacity=".7"') + G("translate(-14 -30) scale(.34 .25)", FRUIT[n]()) + E(4, -77, 24, 7, INK) + L("M-2 -80L14 -104L40 -108", INK, 24) + L("M-2 -80L14 -104L40 -108", "#fff", 14) + `<path d="M-2 -80L14 -104L40 -108" fill="none" stroke="#FF3B4E" stroke-width="14" stroke-dasharray="11 11"/>`, 'filter="url(#sh)"'); };
const DIG = { 0: "M0 -50Q-28 -50 -28 -2Q-28 48 0 48Q28 48 28 -2Q28 -50 0 -50Z", 1: "M-16 -34L6 -50V48", 2: "M-24 -26Q-22 -50 2 -50Q28 -50 26 -24Q24 -4 -24 46H28", 3: "M-24 -46H24L-2 -8Q28 -8 26 20Q22 48 -4 48Q-20 48 -28 36", 4: "M12 48V-50L-30 20H30", 5: "M24 -48H-18L-22 -6Q28 -20 28 18Q26 50 -4 48Q-20 48 -28 38", 6: "M20 -48Q-28 -30 -28 16Q-28 48 0 48Q28 48 28 18Q26 -10 0 -10Q-20 -10 -27 10", 7: "M-26 -48H28Q4 -8 -6 48", 8: "M0 -4Q-24 -8 -24 -28Q-22 -50 0 -50Q22 -50 24 -28Q24 -8 0 -4Q-28 0 -28 24Q-26 48 0 48Q26 48 28 24Q28 0 0 -4Z", 9: "M-20 48Q28 30 28 -18Q28 -50 0 -50Q-28 -50 -28 -20Q-26 8 0 8Q20 8 27 -10", p: "M0 -26V26M-26 0H26" };
const digit = (d) => L(DIG[d], INK, 44) + L(DIG[d], "#fff", 26);
const crown = () => P("M-62 40L-74 -34L-34 -4L0 -56L34 -4L74 -34L62 40Z", "#FFD21F", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`) + [[-74, -38], [0, -60], [74, -38]].map(([x, y]) => C(x, y, 11, "#FF4F6D", `stroke="${INK}" stroke-width="6"`)).join("");
// striped straw. 0,0 = the tip that goes in the hole
const tube = (d, juice) => L(d, INK, 38) + L(d, "#fff", 24) + `<path d="${d}" fill="none" stroke="#FF3B4E" stroke-width="24" stroke-dasharray="20 20"/>` + (juice ? L(d, juice, 13) : "") + L(d, "#fff", 5, 'opacity=".6" transform="translate(-6 0)"');
const straw = (x, y, { turn = 0, bent = 0, juice = 0, len = 176 } = {}) => G(`translate(${x} ${y}) rotate(${turn})`, bent ? tube("M-34 -14L26 -62L-8 -112L6 -186L60 -212") : tube(`M0 -10V${-len}Q0 ${-len - 28} 26 ${-len - 38}L62 ${-len - 52}`, juice), 'filter="url(#sh)"');
// a cartoon splat with drips
const splat = (n, x, y, r, seed = 1, drip = 1, loose = [0, 1, 2, 3]) => { const f = FLAVOURS[n], N = 8, pts = Array.from({ length: N * 2 }, (_, i) => { const a = i * Math.PI / N, k = i % 2 ? .66 : .92 + .3 * Math.abs(Math.sin(seed * 7.3 + i * 2.1)); return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = `M${mid(pts[2 * N - 1], pts[0])}`; pts.forEach((p, i) => { d += `Q${p} ${mid(p, pts[(i + 1) % (2 * N)])}`; }); d += "Z";
  const dr = drip ? [[-.34, .95], [.12, 1.45], [.44, .8]].map(([a, l], i) => `M${a * r} ${r * .3}V${r * (.45 + l * .62 * drip)}`).join("") : "";
  const dots = loose.map((i) => { const a = seed * 1.7 + i * 1.6; return [Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32, r * (.08 + .05 * (i % 3))]; });
  const draw = (c, w) => P(d, c, `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`) + (dr ? L(dr, c, r * .24 + w) : "") + dots.map(([a, b, q]) => C(a, b, q + w / 2, c)).join("");
  return G(`translate(${x} ${y})`, draw(f.dark, 13) + draw(f.juice, 0) + E(-r * .28, -r * .34, r * .26, r * .13, "#fff", 'opacity=".8" transform="rotate(-24)"') + E(r * .2, -r * .42, r * .08, r * .05, "#fff", 'opacity=".8"')); };
const drop = (n, x, y, s, turn = 0) => G(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, P("M0 -34C14 -10 24 0 24 14A24 24 0 0 1 -24 14C-24 0 -14 -10 0 -34Z", FLAVOURS[n].juice, `stroke="${FLAVOURS[n].dark}" stroke-width="7"`) + E(-8, 12, 5, 9, "#fff", 'opacity=".8"'));
const jet = (n, x, y) => { const f = FLAVOURS[n], d = "M-16 0C-22 -90 -70 -150 -120 -236C-60 -204 -40 -176 -22 -150C-20 -220 -6 -280 10 -340C26 -270 26 -210 26 -152C44 -190 74 -214 126 -250C84 -160 26 -90 16 0Z"; return G(`translate(${x} ${y})`, P(d, f.juice, `stroke="${f.dark}" stroke-width="9" stroke-linejoin="round"`) + L("M0 -30C-2 -110 4 -190 8 -250", f.light, 10)); };
const mark = (ok, x, y, r = 62) => C(x, y, r, ok ? "#1FC46A" : "#FF2F4A", 'stroke="#fff" stroke-width="10" filter="url(#sh)"') + G(`translate(${x} ${y}) scale(${r / 62})`, ok ? L("M-28 2L-8 24L30 -20", "#fff", 16) : L("M-22 -22L22 22M22 -22L-22 22", "#fff", 16));
const finger = (x, y, t = -18, s = .8) => C(x, y, 58, "none", 'stroke="#fff" stroke-width="9" opacity=".85"') + C(x, y, 84, "none", 'stroke="#fff" stroke-width="6" opacity=".45"') + G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, P("M-24 20C-30 -26 26 -28 24 18L28 96C70 92 104 108 102 152C100 220 84 262 30 268C-26 272 -64 236 -92 186C-104 160 -76 142 -54 160L-26 184Z", "#fff", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`), 'filter="url(#sh)"');
const arrows = (y, c = "#fff") => L(`M250 ${y}H340M250 ${y}l26 -22M250 ${y}l26 22M830 ${y}H740M830 ${y}l-26 -22M830 ${y}l-26 22`, INK, 24, 'opacity=".55"') + L(`M250 ${y}H340M250 ${y}l26 -22M250 ${y}l26 22M830 ${y}H740M830 ${y}l-26 -22M830 ${y}l-26 22`, c, 12);
const whoosh = (x, y, k) => [0, 1, 2].map((i) => L(`M${x + k * (46 + i * 12)} ${y - 50 - i * 52}h${k * (74 - i * 14)}`, "#fff", 10, 'opacity=".8"')).join("");
const spark = (x, y, r, c = "#FFD93D") => P(`M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z`, c, `transform="translate(${x} ${y})" stroke="#fff" stroke-width="5"`);
const HX = 560, HY = 1096, UP = 1050; // the hole, and the height the straw tip moves at
// where the juice lands on the face, measured from the middle of the face: x, y, size, shape, drips, loose dots
const FACE_SPLATS = [[-128, 96, 48, 1, .8, [1]], [128, 92, 44, 2.4, .9, []], [22, -138, 62, 3.1, .12, [1, 2]], [2, 196, 26, 6.2, .8, []]];
const S = {
  "1_start": room() + person() + box("orange", HX, HY) + straw(385, UP) + whoosh(385, UP, -1) + finger(850, 1190),
  "2_miss": room() + person("dance") + box("orange", HX, HY, { turn: -3, q: .15 }) + jet("orange", HX, HY) + straw(690, HY - 6, { bent: 1, turn: 10 }) + [[380, 830, 1, -30], [450, 740, .8, -14], [700, 800, 1.1, 24], [760, 690, .7, 34], [600, 710, .9, 6]].map((a) => drop("orange", ...a)).join(""),
  "3_splash": room() + person("dance") + FACE_SPLATS.map((a) => splat("orange", 540 + a[0], FACE + a[1], ...a.slice(2))).join("") + splat("orange", 205, 640, 84, 4.2, 1.2) + splat("orange", 880, 800, 74, 5.3, 1) + box("orange", HX, HY, { q: .3 }) + straw(700, HY - 6, { bent: 1, turn: 16 }) + mark(0, 250, 1200) + finger(850, 1190),
  "4_hit": room() + person("smile") + straw(HX, HY + 6) + G("", box("orange", HX, HY, { used: 1 })) + G("", straw(HX, HY + 4)) + [[430, 1010, 34], [690, 990, 40], [400, 1130, 22], [750, 1110, 26]].map((a) => spark(...a)).join("") + mark(1, 250, 1200),
  "5_drink": room() + person("smile") + box("orange", 478, 960, { q: 1, used: 1, s: .86, turn: 4 }) + straw(478, 962, { juice: "#FF9A1F", len: 180 }) + L("M280 1040q-34 50 -4 104M690 1040q34 50 4 104", "#fff", 11, 'opacity=".85"') + drop("orange", 560, 800, .5) ,
  "6_next": room() + person() + box("berry", HX, HY) + straw(735, UP) + whoosh(735, UP, 1) + G("translate(0 0)", ""),
};
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { flat, DIG, digit, crown, S, FACE_SPLATS, FACE, HX, HY, UP, INK, tube, whoosh, FLAVOURS, MORE, room, person, box, straw, splat, drop, jet, mark, finger, spark, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;background:#15151d}.r{display:flex;flex-wrap:wrap;gap:14px}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(3 * 540 + 28, 2 * 960 + 14, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await b.close();
})();
