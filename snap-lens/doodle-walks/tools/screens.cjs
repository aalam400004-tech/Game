// Screen mockups for "your drawing walks": node screens.cjs
const { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview", "mockups"); require("fs").mkdirSync(OUT, { recursive: true });
const INK = "#1B1F3B", PINK = "#FF3D8B", BLUE = "#1FA2FF", GREEN = "#1FC46A", YEL = "#FFB400";
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-opacity=".38"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter><filter id="g8"><feGaussianBlur stdDeviation="8"/></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>
<linearGradient id="shoeR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B57"/><stop offset="1" stop-color="#D92B2B"/></linearGradient></defs>`;
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(70, 300, 250, 430, 10, "#F6F8F6") + R(92, 322, 206, 386, 4, "#A9D2EA") + R(780, 330, 220, 170, 8, "#7A6350") + R(794, 344, 192, 142, 4, "#E9D8B5") + C(900, 720, 190, "url(#lampg)") + R(-40, 1230, 1160, 760, 70, "#6E8791"), 'filter="url(#soft)"');
const person = (mood = "calm", y = 760) => torsoAt(y) + hero(540, y, mood, .92);
const torsoAt = (y) => G(`translate(0 ${y - 560}) translate(54 60) scale(.9)`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z"));
// a marker line on a white sticker edge: the same thing the pen paints in the lens
const ink = (d, c, w = 24) => L(d, "#fff", w + 20) + L(d, c, w);
const D = { // drawings, about 420 wide, middle at 0,0. foot = where the legs start, eye = middle of the eyes
  fish: { c: PINK, d: "M-196 6C-150 -104 20 -146 112 -34C132 -8 150 -4 208 -78C222 -22 218 44 200 92C158 40 140 26 114 40C30 134 -140 122 -196 6ZM-20 -96C-6 -150 46 -160 70 -128M-6 -52C24 -20 22 28 -10 56M46 -50C74 -18 72 26 44 52", foot: [[-72, 84], [38, 88]], eye: [-104, -14] },
  house: { c: BLUE, d: "M-150 -30L-4 -176L152 -36M-118 -58L-122 150L118 146L114 -66M-26 148L-24 62L34 60L36 146", foot: [[-70, 150], [74, 148]], eye: [0, -26] },
  ice: { c: YEL, d: "M-84 -20C-130 -150 118 -166 88 -22C70 6 40 -8 26 8C6 24 -14 2 -34 10C-60 16 -78 4 -84 -20ZM-72 14L4 196L78 10M-38 86L52 60M-14 146L62 44", foot: [[-20, 150], [28, 148]], eye: [0, -62] },
  star: { c: GREEN, d: "M4 -170L52 -48L178 -44L78 34L118 156L2 86L-108 160L-74 36L-176 -40L-46 -50Z", foot: [[-92, 130], [100, 128]], eye: [2, 0] },
  squig: { c: "#8A4DFF", d: "M-190 60C-220 -60 -110 -120 -96 -10C-86 70 -20 80 -16 -30C-10 -130 80 -120 74 -10C70 90 130 90 150 0C160 -60 204 -70 196 20", foot: [[-120, 40], [100, 58]], eye: [-10, -78] },
  cup: { c: "#FF6A2B", d: "M-124 -90L-96 140L84 138L112 -92ZM106 -50C196 -70 190 74 94 60M-60 -128C-84 -160 -36 -172 -58 -204M22 -128C-2 -160 46 -172 24 -204", foot: [[-54, 140], [44, 138]], eye: [-6, 6] } };
const eyes = (x, y, { s = 1, look = [0, 0], wide = 1, blink = 0 } = {}) => G(`translate(${x} ${y}) scale(${s})`, [-1, 1].map((k) => blink ? L(`M${k * 44 - 28} 4q28 -30 56 0`, "#fff", 26) + L(`M${k * 44 - 28} 4q28 -30 56 0`, INK, 13) : E(k * 44, 0, 41, 47 * wide, "#fff", `stroke="${INK}" stroke-width="9"`) + C(k * 44 + look[0] * 15, look[1] * 18, 19, INK) + C(k * 44 + look[0] * 15 + 7, look[1] * 18 - 8, 7, "#fff")).join(""), 'filter="url(#sh)"');
// a leg: hip, knee, ankle, which way the shoe points and how it is tilted
const leg = (h, k, a, dir = 1, turn = 0) => L(`M${h}Q${k} ${a}`, "#fff", 34) + L(`M${h}Q${k} ${a}`, INK, 17) + G(`translate(${a}) rotate(${turn}) scale(${dir} 1)`, P("M-34 -22C-40 6 -38 26 -26 32H70C92 30 90 0 62 -6C34 -10 24 -22 14 -34C2 -20 -22 -16 -34 -22Z", "url(#shoeR)", `stroke="#fff" stroke-width="16" paint-order="stroke" stroke-linejoin="round"`) + P("M-34 -22C-40 6 -38 26 -26 32H70C92 30 90 0 62 -6C34 -10 24 -22 14 -34C2 -20 -22 -16 -34 -22Z", "url(#shoeR)", `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`) + R(-32, 24, 116, 16, 8, "#fff", `stroke="${INK}" stroke-width="6"`) + L("M22 -18l18 -10M36 -8l16 -12", "#fff", 7));
const POSE = { stand: [[-18, 60, -10, 104, -1, 0], [18, 60, 10, 104, 1, 0]], walk: [[-64, 34, -74, 100, -1, 14], [46, 52, 76, 92, -1, -24]], dance: [[-84, 26, -58, 96, -1, 0], [96, 0, 116, 44, 1, -34]], jump: [[-60, 20, -86, 62, -1, 26], [60, 20, 86, 62, 1, -26]] };
const alive = (n, x, y, { s = 1, turn = 0, pose = "stand", sq = [1, 1], e = {}, es = 1 } = {}) => { const o = D[n];
  return G(`translate(${x} ${y}) scale(${s})`, o.foot.map((f, i) => { const p = POSE[pose][i]; return leg(f, [f[0] + p[0], f[1] + p[1]], [f[0] + p[2], f[1] + p[3]], p[4], p[5]); }).join("") + G(`rotate(${turn}) scale(${sq})`, ink(o.d, o.c) + eyes(...o.eye, { s: es, ...e })), 'filter="url(#sh)"'); };
const spark = (x, y, r, c = "#FFD93D") => P(`M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z`, c, `transform="translate(${x} ${y})" stroke="#fff" stroke-width="5"`);
const note = (x, y, s, c, t = 0) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, ink("M0 40V-50L54 -62V28", c, 12) + E(-14, 42, 20, 15, c, 'stroke="#fff" stroke-width="7"') + E(40, 30, 20, 15, c, 'stroke="#fff" stroke-width="7"'));
const btn = (x, y, r, f, icon) => C(x, y, r, f, 'stroke="#fff" stroke-width="9" filter="url(#sh)"') + G(`translate(${x} ${y})`, icon);
const TICK = L("M-26 2L-7 22L28 -20", "#fff", 15), BIN = L("M-24 -18H24M-9 -18V-28H9V-18M-18 -18L-14 26H14L18 -18M-5 -4V14M6 -4V14", "#fff", 8), PEN = P("M-28 28L-22 4L14 -32L32 -14L-4 22Z", "#fff") + L("M4 -22L22 -4", "#FF3D8B", 6);
// tools: bin, four colours, done. ring = how much of the two quiet seconds has passed
const tools = (sel, { ring = 0, on = 1 } = {}) => { const Y = 1350, a = ring * 2 * Math.PI; return R(110, Y - 76, 860, 152, 76, "#12162E", 'opacity=".62"') + btn(196, Y, 52, "#5A6180", BIN) + [PINK, YEL, GREEN, BLUE].map((c, i) => C(352 + i * 112, Y, i === sel ? 46 : 34, c, `stroke="#fff" stroke-width="${i === sel ? 11 : 6}"`)).join("") + G("", btn(884, Y, 58, on ? "#1FC46A" : "#5A6180", TICK), `opacity="${on ? 1 : .6}"`) + (ring ? L(`M884 ${Y - 58}A58 58 0 ${ring > .5 ? 1 : 0} 1 ${884 + 58 * Math.sin(a)} ${Y - 58 * Math.cos(a)}`, "#FFD93D", 13) : ""); };
const finger = (x, y, t = -18) => G(`translate(${x} ${y}) rotate(${t})`, P("M-24 20C-30 -26 26 -28 24 18L28 96C70 92 104 108 102 152C100 220 84 262 30 268C-26 272 -64 236 -92 186C-104 160 -76 142 -54 160L-26 184Z", "#fff", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`), 'filter="url(#sh)"');
const again = () => btn(540, 1350, 72, PINK, G("scale(1.25)", PEN));
const shadow = (x, y, w) => E(x, y, w, 16, "#000", 'opacity=".3" filter="url(#g8)"');
const steps = (pts) => pts.map(([x, y]) => L(`M${x} ${y}q14 -16 30 -4`, "#fff", 9, 'opacity=".8"')).join("");
const part = D.fish.d.slice(0, D.fish.d.indexOf("ZM"));
const S = {
  "1_start": room() + person() + G("translate(540 1090) scale(1.25)", L("M-150 30C-120 -80 -30 -70 -20 10C-10 80 70 70 90 -30", "#fff", 40, 'opacity=".55"') + L("M-150 30C-120 -80 -30 -70 -20 10C-10 80 70 70 90 -30", PINK, 20, 'stroke-dasharray="2 34"')) + tools(0, { on: 0 }) + finger(655, 1056),
  "2_draw": room() + person() + G("translate(540 1130) scale(1.22)", ink(D.fish.d, PINK, 22)) + tools(0, { ring: .7 }),
  "3_alive": room() + person("dance") + C(540, 1130, 220, "url(#lampg)") + alive("fish", 540, 1100, { s: .92, pose: "jump", sq: [.95, 1.08], e: { wide: 1.12, look: [0, .7] }, es: 1.12 }) + [[250, 960, 40], [850, 950, 46], [270, 1200, 28], [850, 1190, 30], [780, 1030, 22]].map((a) => spark(...a)).join("") + again(),
  "4_walk": room() + person("smile") + steps([[660, 1222], [770, 1232], [880, 1222]]) + shadow(390, 1226, 130) + alive("fish", 390, 1054, { s: .85, turn: -5, pose: "walk", e: { look: [-.7, 0] }, es: 1.1 }) + again(),
  "5_dance": room() + person("smile", 860) + alive("fish", 540, 474, { s: .86, turn: -13, pose: "dance", sq: [1.05, .95], e: { blink: 1 }, es: 1.1 }) + note(230, 500, 1.1, BLUE, -10) + note(850, 420, 1.3, YEL, 12) + note(880, 690, .8, GREEN, -6) + again(),
};
S["6_examples"] = R(0, 0, 1080, 1920, 0, "#E9EEF1") + [["house", "walk", 0], ["ice", "dance", 8], ["star", "jump", -8], ["cup", "walk", 5], ["squig", "dance", -6], ["fish", "stand", 0]].map(([n, p, t], i) => { const x = 290 + (i % 2) * 500, y = 320 + Math.floor(i / 2) * 620; return (p === "jump" ? "" : shadow(x, y + Math.max(...D[n].foot.map((f) => f[1])) + 140, 130)) + alive(n, x, y, { s: 1, turn: t, pose: p, e: n === "ice" ? { blink: 1 } : { look: [p === "walk" ? -.6 : .3, 0] } }); }).join("");
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { S, D, MORE, INK, PINK, BLUE, GREEN, YEL, room, person, ink, spark, note, btn, TICK, BIN, PEN, finger, alive, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;background:#15151d}.r{display:flex;flex-wrap:wrap;gap:14px}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(3 * 540 + 28, 2 * 960 + 14, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await b.close();
})();
