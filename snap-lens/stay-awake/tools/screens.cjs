// Screen mockups for the stay awake lens: node screens.cjs
const { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview", "mockups"); require("fs").mkdirSync(OUT, { recursive: true });
const INK = "#1B1F3B", YEL = "#FFD93D", NIGHT = "#141A45", SLEEP = "#6E8BFF";
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-opacity=".4"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter><filter id="edge" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="24"/></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient><radialGradient id="sung"><stop offset=".35" stop-color="#FFE27A" stop-opacity=".95"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>`;
const F = { x: 540, y: 740, s: 1.25 };
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(50, 300, 230, 430, 10, "#F6F8F6") + R(72, 322, 186, 386, 4, "#A9D2EA") + R(820, 420, 220, 170, 8, "#7A6350") + R(834, 434, 192, 142, 4, "#E9D8B5") + C(930, 800, 190, "url(#lampg)") + R(-40, 1330, 1160, 760, 70, "#6E8791"), 'filter="url(#soft)"');
const person = (m, tilt = 0) => G(`translate(0 ${F.y - 560 + 20})`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z")) + G(`rotate(${tilt} ${F.x} ${F.y + 260})`, hero(F.x, F.y, m, F.s));
// night closing in like two big eyelids; k = sleepiness. It stops before the face.
const lids = (k) => k <= 0 ? "" : P(`M-60 -80H1140V${150 + 60 * k}Q540 ${170 + 250 * k} -60 ${150 + 60 * k}Z`, NIGHT, `opacity="${.35 + .45 * k}" filter="url(#edge)"`) + P(`M-60 2000H1140V${1790 - 200 * k}Q540 ${1770 - 420 * k} -60 ${1790 - 200 * k}Z`, NIGHT, `opacity="${.35 + .45 * k}" filter="url(#edge)"`);
const moon = (x, y, r) => G(`translate(${x} ${y}) scale(${r / 50})`, P("M14 -50A50 50 0 1 0 46 26A40 40 0 1 1 14 -50Z", "#FFF0B8", 'stroke="#fff" stroke-width="7" stroke-linejoin="round" filter="url(#sh)"'));
const sun = (x, y, r) => G(`translate(${x} ${y}) scale(${r / 50})`, G("", Array.from({ length: 10 }, (_, i) => G(`rotate(${i * 36})`, P("M-13 -56L0 -84L13 -56Z", "#FFB400", 'stroke="#fff" stroke-width="6" stroke-linejoin="round"'))).join("") + C(0, 0, 48, YEL, 'stroke="#fff" stroke-width="7"'), 'filter="url(#sh)"'));
// time: the moon crosses the sky to the sun. u = how much of the round has passed
const arcAt = (u) => { const a = Math.PI * (1 - u); return [540 + 370 * Math.cos(a), 440 - 150 * Math.sin(a)]; };
const sky = (u) => Array.from({ length: 15 }, (_, i) => { const v = (i + 1) / 16, [x, y] = arcAt(v); return Math.abs(v - u) < .05 || v > .95 ? "" : C(x, y, v < u ? 9 : 6, v < u ? YEL : "#fff", `opacity="${v < u ? 1 : .75}"`); }).join("") + G("", sun(...arcAt(1), 36), `opacity="${.55 + .45 * u}"`) + moon(...arcAt(u), 44);
// sleepiness: fills with blue from the bottom, a sleepy face on top
const meter = (k) => { const X = 100, T = 640, H = 480; return G("", R(X - 30, T, 60, H, 30, "#12162E", 'opacity=".6" stroke="#fff" stroke-width="7"') + `<clipPath id="mc"><rect x="${X - 22}" y="${T + 8}" width="44" height="${H - 16}" rx="22"/></clipPath>` + R(X - 22, T + 8 + (H - 16) * (1 - k), 44, (H - 16) * k, 0, k > .75 ? "#FF5C7A" : SLEEP, 'clip-path="url(#mc)"')) +
  G(`translate(${X} ${T - 46})`, C(0, 0, 46, YEL, 'stroke="#fff" stroke-width="7" filter="url(#sh)"') + [-1, 1].map((s) => k > .75 ? L(`M${s * 17 - 11} -2q11 9 22 0`, INK, 7) : E(s * 17, -4, 8, 10 - 6 * k, INK)).join("") + E(0, 20, 7 + 3 * k, 5 + 8 * k, INK)); };
const zed = (x, y, s, t) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, L("M-24 -28H24L-24 28H24", INK, 28) + L("M-24 -28H24L-24 28H24", "#BFD0FF", 14));
const spark = (x, y, r, c = YEL) => P(`M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z`, c, `transform="translate(${x} ${y})" stroke="#fff" stroke-width="5"`);
const hint = (u, y = 1330) => G(`translate(540 ${y})`, C(0, 0, 92, YEL, `stroke="#fff" stroke-width="10" filter="url(#sh)"`) + [-1, 1].map((k) => E(k * 32, 0, 13 + 9 * u, 15 + 11 * u, u > .3 ? "#fff" : INK, `stroke="${INK}" stroke-width="6"`) + C(k * 32, 0, 8, INK) + L(`M${k * 50} ${-30 - 14 * u}Q${k * 32} ${-38 - 26 * u} ${k * 15} ${-30 - 16 * u}`, INK, 10)).join("") + (u > .5 ? E(0, 48, 9, 11, INK) : L("M-22 46H22", INK, 9)) + [-1, 1].map((k) => { const d = `M${k * 146} 4V-56M${k * 146 - 24} -32L${k * 146} -58L${k * 146 + 24} -32`; return L(d, INK, 26, 'opacity=".55"') + L(d, "#fff", 14); }).join(""));
// marker drawings on the photo, in the face's own measures (0,0 = middle of the eyes). Rings go round the eyes, the moustache stays above the lips.
const pen = (d, c = INK, w = 10) => L(d, c, w);
const DOODLES = {
  glasses: pen("M-112 6C-114 -40 -26 -42 -26 4C-26 50 -110 52 -112 6ZM112 6C114 -40 26 -42 26 4C26 50 110 52 112 6ZM-26 -2Q0 -20 26 -2M-112 -2L-158 -18M112 -2L158 -18"),
  moustache: L("M112 74C132 70 134 98 110 100M-112 74C-132 70 -134 98 -110 100", INK, 9) + P("M0 90C-18 74 -52 76 -70 92C-84 102 -100 104 -114 96C-108 118 -70 120 -44 110C-26 102 -12 102 0 104C12 102 26 102 44 110C70 120 108 118 114 96C100 104 84 102 70 92C52 76 18 74 0 90Z", INK),
  star: pen("M-96 -128L-86 -104L-60 -102L-80 -84L-74 -58L-96 -72L-118 -58L-112 -84L-132 -102L-106 -104Z", "#FF3D8B", 8), heart: pen("M84 -112C70 -130 48 -116 60 -96L84 -74L108 -96C120 -116 98 -130 84 -112Z", "#FF3D8B", 8) };
const doodles = (names = Object.keys(DOODLES)) => G(`translate(${F.x} ${F.y}) scale(${F.s})`, names.map((n) => DOODLES[n]).join(""));
const marker = (x, y, t = 0, s = 1) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, P("M0 0L-14 -40H14Z", INK) + R(-24, -92, 48, 54, 8, "#F2F4FA", `stroke="${INK}" stroke-width="8"`) + R(-30, -300, 60, 212, 14, "#FF3D8B", `stroke="${INK}" stroke-width="8"`) + R(-16, -280, 12, 170, 6, "#fff", 'opacity=".6"'), 'filter="url(#sh)"');
const again = (y = 1366) => C(540, y, 66, "#1FC46A", 'stroke="#fff" stroke-width="9" filter="url(#sh)"') + G(`translate(540 ${y})`, L("M26 -16A30 30 0 1 0 30 6", "#fff", 12) + P("M34 -36V-6H6Z", "#fff"));
const asleep = () => room() + person({ up: 0, lid: 1 }, 7);
const S = {
  "1_start": room() + person({ up: 0, lid: .15 }) + sky(0) + hint(1),
  "2_sleepy": room() + person({ up: 0, lid: .5 }, 3) + lids(.65) + sky(.42) + meter(.65) + zed(800, 640, .7, 12) + zed(880, 560, 1, 16),
  "3_awake": room() + person({ up: 1, lid: 0 }) + lids(.2) + sky(.5) + meter(.3) + [[290, 640, 40], [800, 620, 46], [250, 860, 26], [840, 850, 30]].map((a) => spark(...a)).join(""),
  "4_draw": asleep() + G(`rotate(7 ${F.x} ${F.y + 260})`, doodles(["glasses", "moustache"])) + R(0, 0, 1080, 1920, 0, "none", 'stroke="#fff" stroke-width="56"') + marker(700, 806, 38, 1.15),
  "5_photo": room() + person({ up: 0, lid: 0 }) + R(0, 0, 1080, 1920, 0, NIGHT, 'opacity=".55"') + G("translate(540 780) rotate(-4)", R(-380, -470, 760, 940, 18, "#fff", 'filter="url(#sh)"') + `<svg x="-340" y="-430" width="680" height="740" viewBox="200 340 680 740">${asleep()}${G(`rotate(7 ${F.x} ${F.y + 260})`, doodles())}</svg>` + G("translate(-10 0)", C(-118, 390, 50, NIGHT) + moon(-118, 390, 32) + zed(-20, 398, .62, -8) + zed(54, 390, .82, 6) + zed(144, 382, 1.05, 10))) + again(),
  "6_win": room() + person("smile") + C(540, 300, 330, "url(#sung)") + sun(540, 300, 74) + [[250, 480, 44], [830, 480, 44], [210, 760, 30], [870, 760, 34], [330, 330, 26], [760, 330, 26]].map((a) => spark(...a)).join("") + again(),
};
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { S, F, DOODLES, MORE, INK, YEL, NIGHT, room, person, lids, moon, sun, sky, arcAt, meter, zed, spark, hint, marker, again, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;background:#15151d}.r{display:flex;flex-wrap:wrap;gap:14px}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(3 * 540 + 28, 2 * 960 + 14, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await b.close();
})();
