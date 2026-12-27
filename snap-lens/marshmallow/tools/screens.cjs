// Screen mockups for the marshmallow toss lens: node screens.cjs
const { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview", "mockups"); require("fs").mkdirSync(OUT, { recursive: true });
const INK = "#1B1F3B", YEL = "#FFD23F", O = `stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-opacity=".38"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>
<linearGradient id="mal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFD3E2"/><stop offset=".4" stop-color="#FFF7FA"/><stop offset="1" stop-color="#FFB9D0"/></linearGradient></defs>`;
const F = { x: 540, y: 640, s: 1.1 }, HAND = [540, 1300];
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(50, 300, 210, 400, 10, "#F6F8F6") + R(72, 322, 166, 356, 4, "#A9D2EA") + R(850, 420, 190, 160, 8, "#7A6350") + R(864, 434, 162, 132, 4, "#E9D8B5") + C(930, 780, 180, "url(#lampg)") + R(-40, 1230, 1160, 860, 70, "#6E8791"), 'filter="url(#soft)"');
const one = (f, m) => G(`translate(${f.x - 540 * f.s / 1.1} ${f.y - 560 * f.s / 1.1}) scale(${f.s / 1.1})`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z")) + hero(f.x, f.y, m, f.s);
const person = (m, f = F) => one(f, m);
// a second person: other hair, skin and shirt
const friend = (m, f) => one(f, m).replaceAll("url(#hair)", "#A8562A").replaceAll("#6A4A3A", "#D08A55").replaceAll("url(#suit)", "#2F8F83").replaceAll("url(#tie)", "#FFD23F").replaceAll("#44557A", "#3FAA9C").replaceAll("#34425F", "#277A70").replaceAll('"#3B2318" opacity=".42"', '"none"');
const wait = { up: .5, lid: 0, open: 1.1 }, sad = { up: .9, lid: 0, open: .3 }, chew = "smile";
// ---- marshmallow, about 110 wide, middle at 0,0 ----
const mallow = (x, y, s = 1, t = 0) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, P("M-52 -34C-56 -52 56 -52 52 -34L56 34C56 58 -56 58 -56 34Z", "url(#mal)", O) + E(0, -34, 51, 17, "#FFFDFE", O) + L("M-34 -6q-4 18 -2 34", "#fff", 9), 'filter="url(#sh)"');
// stuck on the face: squashed, with a little strand
const stuck = (x, y, s = 1, t = 0) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, P("M-60 -6C-66 -40 -34 -50 -8 -42C16 -56 58 -46 60 -12C74 6 62 34 38 36C34 62 18 64 14 40C-6 48 -20 44 -26 36C-32 54 -46 50 -46 30C-66 26 -70 8 -60 -6Z", "url(#mal)", O) + E(-4, -12, 34, 15, "#FFFDFE", 'opacity=".95"') + L("M-38 -14q6 -14 20 -18", "#fff", 7), 'filter="url(#sh)"');
const DIG = { 0: "M0 -50Q-28 -50 -28 -2Q-28 48 0 48Q28 48 28 -2Q28 -50 0 -50Z", 1: "M-16 -34L6 -50V48", 2: "M-24 -26Q-22 -50 2 -50Q28 -50 26 -24Q24 -4 -24 46H28", 3: "M-24 -46H24L-2 -8Q28 -8 26 20Q22 48 -4 48Q-20 48 -28 36", 4: "M12 48V-50L-30 20H30", 5: "M24 -48H-18L-22 -6Q28 -20 28 18Q26 50 -4 48Q-20 48 -28 38" };
const num = (n, x, y, k = 1, t = 0, c = YEL) => G(`translate(${x} ${y}) rotate(${t}) scale(${k})`, L(DIG[n], "#fff", 52) + L(DIG[n], INK, 40) + L(DIG[n], c, 24) + L(DIG[n], "#fff", 5, 'opacity=".75" transform="translate(-5 -5)"'), 'filter="url(#sh)"');
// the five throws: r = "hit" | "miss" | undefined
const five = (r, y = 280) => R(270, y - 52, 540, 104, 52, "#12162E", 'opacity=".5"') + [0, 1, 2, 3, 4].map((i) => { const x = 340 + i * 100; return r[i] === "hit" ? G(`translate(${x} ${y})`, C(0, 0, 38, "#1FC46A", 'stroke="#fff" stroke-width="6"') + L("M-15 1L-4 13L17 -12", "#fff", 10)) : r[i] === "miss" ? G(`translate(${x} ${y})`, C(0, 0, 38, "#FF7A9C", 'stroke="#fff" stroke-width="6"') + L("M-12 -12L12 12M12 -12L-12 12", "#fff", 10)) : G("", mallow(x, y, .5), 'opacity=".95"'); }).join("");
const finger = (x, y, t = -18) => G(`translate(${x} ${y}) rotate(${t}) scale(.8)`, P("M-24 20C-30 -26 26 -28 24 18L28 96C70 92 104 108 102 152C100 220 84 262 30 268C-26 272 -64 236 -92 186C-104 160 -76 142 -54 160L-26 184Z", "#fff", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`), 'filter="url(#sh)"');
const trail = (pts, r = 9) => pts.map(([x, y], i) => C(x, y, r * (.5 + .5 * i / pts.length), "#fff", `opacity="${.35 + .6 * i / pts.length}"`)).join("");
const spark = (x, y, r, c = YEL) => P(`M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z`, c, `transform="translate(${x} ${y})" stroke="#fff" stroke-width="5"`);
const star = (x, y, r, on, t = 0) => P("M" + Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, k = i % 2 ? r * .5 : r; return `${(k * Math.cos(a)).toFixed(1)} ${(k * Math.sin(a)).toFixed(1)}`; }).join("L") + "Z", on ? YEL : "#5A6180", `transform="translate(${x} ${y}) rotate(${t})" stroke="#fff" stroke-width="10" stroke-linejoin="round" filter="url(#sh)"`);
const again = (y = 1366) => C(540, y, 66, "#1FC46A", 'stroke="#fff" stroke-width="9" filter="url(#sh)"') + G(`translate(540 ${y})`, L("M26 -16A30 30 0 1 0 30 6", "#fff", 12) + P("M34 -36V-6H6Z", "#fff"));
const hintMouth = (x, y) => G(`translate(${x} ${y})`, C(0, 0, 66, YEL, 'stroke="#fff" stroke-width="9" filter="url(#sh)"') + E(-22, -14, 7, 10, INK) + E(22, -14, 7, 10, INK) + E(0, 24, 17, 20, "#7A1F33", `stroke="${INK}" stroke-width="6"`));
const arc = (a, b, n, bend) => Array.from({ length: n }, (_, i) => { const u = (i + 1) / (n + 1); return [a[0] + (b[0] - a[0]) * u + bend * Math.sin(Math.PI * u), a[1] + (b[1] - a[1]) * (1 - (1 - u) * (1 - u))]; });
const MOUTH = [F.x, F.y + 134 * F.s], A = { x: 300, y: 650, s: .82 }, B = { x: 780, y: 600, s: .82 };
const S = {
  "1_start": room() + person({ up: 0, lid: 0, grin: 1 }) + five([]) + trail(arc(HAND, MOUTH, 9, 0)) + mallow(...HAND, 1.15) + finger(600, 1250) + hintMouth(230, 1290),
  "2_throw": room() + person(wait) + five(["hit"]) + trail(arc(HAND, [560, 900], 7, 60), 12) + mallow(570, 890, .74, 32),
  "3_catch": room() + person(chew) + five(["hit", "hit"]) + [[300, 700, 40], [790, 690, 44], [330, 880, 26], [760, 880, 30]].map((a) => spark(...a)).join("") + num(2, 860, 520, 1.15, 10) + mallow(...HAND, 1.15),
  "4_stick": room() + person(sad) + five(["hit", "hit", "miss"]) + stuck(408, 716, 1.08, -12) + mallow(...HAND, 1.15),
  "5_friend": room() + friend(wait, B) + person({ up: 0, lid: 0, grin: 1 }, A) + five(["hit", "hit", "miss", "hit"]) + trail(arc(HAND, [735, 830], 7, 40), 12) + mallow(738, 815, .66, 40),
  "6_result": room() + person("smile") + stuck(408, 716, 1.08, -12) + stuck(576, 474, 1.05, 14) + star(370, 1090, 74, 1, -12) + star(540, 1060, 92, 1) + star(710, 1090, 74, 0, 12) + num(3, 540, 1220, .85) + again(),
};
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { S, F, A, B, HAND, MORE, INK, YEL, DIG, room, person, friend, wait, sad, chew, mallow, stuck, num, five, finger, trail, spark, star, again, hintMouth, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;background:#15151d}.r{display:flex;flex-wrap:wrap;gap:14px}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(3 * 540 + 28, 2 * 960 + 14, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await b.close();
})();
