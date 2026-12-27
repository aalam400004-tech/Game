// Screen mockups for the cup toss lens: node screens.cjs
const { chromium } = require("playwright"), { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview", "mockups"); require("fs").mkdirSync(OUT, { recursive: true });
const INK = "#1B1F3B", YEL = "#FFD23F", O = `stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const TEAM = { a: ["#3FD0C2", "#1B9E98", "#0F6E72"], b: ["#FF9AC2", "#F0588F", "#A82C62"] };
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-opacity=".38"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>
<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3FB8"/><stop offset="1" stop-color="#3A2488"/></linearGradient><radialGradient id="ballg" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#FFE9A0"/><stop offset=".45" stop-color="#FFB52E"/><stop offset="1" stop-color="#EE7A00"/></radialGradient>
${Object.entries(TEAM).map(([n, c]) => `<linearGradient id="cup_${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[1]}"/><stop offset=".35" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join("")}</defs>`;
const F = { x: 540, y: 560, s: .98 }, BALL = [540, 1330];
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(50, 300, 210, 400, 10, "#F6F8F6") + R(72, 322, 166, 356, 4, "#A9D2EA") + R(850, 380, 190, 160, 8, "#7A6350") + R(864, 394, 162, 132, 4, "#E9D8B5") + C(930, 720, 180, "url(#lampg)"), 'filter="url(#soft)"');
const one = (f, m) => G(`translate(${f.x - 540 * f.s / 1.1} ${f.y - 560 * f.s / 1.1}) scale(${f.s / 1.1})`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z")) + hero(f.x, f.y, m, f.s);
const person = (m, f = F) => one(f, m);
const friend = (m, f = F) => one(f, m).replaceAll("url(#hair)", "#A8562A").replaceAll("#6A4A3A", "#D08A55").replaceAll("url(#suit)", "#E0A93A").replaceAll("url(#tie)", "#7A4DFF").replaceAll("#44557A", "#EDBE5C").replaceAll("#34425F", "#C98F22").replaceAll('"#3B2318" opacity=".42"', '"none"');
// ---- table and cups. Cup: 0,0 = middle of its bottom, about 120 wide and 135 high ----
const table = () => G("", P("M190 985H890L1180 1920H-100Z", "url(#top)", 'stroke="#fff" stroke-width="8"') + L("M540 1000V1920", "#8F78E0", 6, 'opacity=".4"') + L("M150 1190H930", "#fff", 7, 'opacity=".35" stroke-dasharray="2 26"'), 'filter="url(#sh)"');
const cup = (team, x, y, s = 1, mood = "ok", t = 0) => { const c = TEAM[team], ey = -66;
  const eyes = mood === "happy" ? L(`M-27 ${ey}q9 -12 18 0M9 ${ey}q9 -12 18 0`, INK, 7) : [-18, 18].map((k) => E(k, ey, 10, mood === "scared" ? 14 : 12, "#fff", `stroke="${INK}" stroke-width="4"`) + C(k + (mood === "scared" ? 0 : 1), ey + (mood === "scared" ? -5 : 1), 5, INK)).join("");
  const mouth = mood === "happy" ? P("M-15 -46Q0 -42 15 -46Q12 -24 0 -24Q-12 -24 -15 -46Z", "#7A1F33", `stroke="${INK}" stroke-width="4"`) : mood === "scared" ? L("M-13 -36q6 -8 13 0t13 0", INK, 5) : L("M-9 -44q9 9 18 0", INK, 5);
  return G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, E(0, 0, 50, 12, "#1A0F4A", 'opacity=".45"') + [-1, 1].map((k) => E(k * 60, -74, 15, 19, c[1], O) + E(k * 60, -74, 5, 8, c[2])).join("") + P("M-52 -118C-68 -70 -62 -18 -38 -5Q0 9 38 -5C62 -18 68 -70 52 -118Z", `url(#cup_${team})`, O) + L("M-53 -20q9 -9 18 0t18 0t18 0t18 0t18 0t17 0", "#fff", 6, 'opacity=".75"') + L("M-49 -90Q-54 -66 -50 -46", "#fff", 7, 'opacity=".55"') + E(0, -120, 55, 17, "#fff", O) + E(0, -119, 43, 11, c[1]) + P("M-43 -119A43 11 0 0 0 43 -119Q0 -126 -43 -119Z", INK, 'opacity=".55"') + eyes + mouth); };
// six cups, the single one nearest the player: [x, y, scale]
const SPOTS = [[404, 1040, .92], [540, 1040, .92], [676, 1040, .92], [468, 1104, 1], [612, 1104, 1], [540, 1172, 1.08]];
const cups = (team, gone = [], moods = {}, dx = 0) => SPOTS.map(([x, y, s], i) => gone.includes(i) ? "" : cup(team, x + dx, y, s, moods[i] || "ok")).join("");
const ball = (x, y, s = 1, t = 0) => G(`translate(${x} ${y}) rotate(${t}) scale(${s})`, C(0, 0, 46, "url(#ballg)", O) + L("M-42 -14Q0 18 42 -14M-30 32Q0 4 30 32", "#fff", 7, 'opacity=".9"') + E(-16, -24, 10, 6, "#fff", 'transform="rotate(-30 -16 -24)"'), 'filter="url(#sh)"');
const DIG = { 0: "M0 -50Q-28 -50 -28 -2Q-28 48 0 48Q28 48 28 -2Q28 -50 0 -50Z", 1: "M-16 -34L6 -50V48", 2: "M-24 -26Q-22 -50 2 -50Q28 -50 26 -24Q24 -4 -24 46H28", 3: "M-24 -46H24L-2 -8Q28 -8 26 20Q22 48 -4 48Q-20 48 -28 36", 4: "M12 48V-50L-30 20H30", 5: "M24 -48H-18L-22 -6Q28 -20 28 18Q26 50 -4 48Q-20 48 -28 38", 6: "M20 -48Q-28 -30 -28 16Q-28 48 0 48Q28 48 28 18Q26 -10 0 -10Q-20 -10 -27 10", 7: "M-26 -48H28Q4 -8 -6 48", 8: "M0 -4Q-24 -8 -24 -28Q-22 -50 0 -50Q22 -50 24 -28Q24 -8 0 -4Q-28 0 -28 24Q-26 48 0 48Q26 48 28 24Q28 0 0 -4Z", 9: "M-20 48Q28 30 28 -18Q28 -50 0 -50Q-28 -50 -28 -20Q-26 8 0 8Q20 8 27 -10" };
const num = (n, x, y, k = 1, c = YEL) => G(`translate(${x} ${y}) scale(${k})`, [...String(n)].map((d, i, a) => G(`translate(${(i - (a.length - 1) / 2) * 76} 0)`, L(DIG[d], "#fff", 52) + L(DIG[d], INK, 40) + L(DIG[d], c, 24))).join(""), 'filter="url(#sh)"');
const crown = (x, y, k, t = 0) => G(`translate(${x} ${y}) rotate(${t}) scale(${k})`, P("M-62 40L-74 -34L-34 -4L0 -56L34 -4L74 -34L62 40Z", YEL, O) + C(-74, -38, 10, "#FF4F8B", O) + C(0, -60, 11, "#4FC3FF", O) + C(74, -38, 10, "#FF4F8B", O), 'filter="url(#sh)"');
const head = (x, y, k, c) => G(`translate(${x} ${y}) scale(${k})`, C(0, -16, 17, c) + P("M-30 30Q-30 6 0 6Q30 6 30 30Z", c));
// what is left to clear: my side left in teal, the friend right in pink; the bright side is the one throwing
const mini = (team, x, y, left, on) => G(`translate(${x} ${y})`, R(-215, -46, 430, 92, 46, on ? TEAM[team][2] : "#12162E", `opacity="${on ? .92 : .5}" ${on ? 'stroke="#fff" stroke-width="7"' : ""}`) + head(-172, 0, .95, "#fff") + Array.from({ length: 6 }, (_, i) => G(`translate(${-116 + i * 56} 0)`, P("M-15 -24C-25 -4 -22 18 -12 22H12C22 18 25 -4 15 -24Z", i < left ? TEAM[team === "a" ? "b" : "a"][0] : "#fff", i < left ? 'stroke="#fff" stroke-width="4" stroke-linejoin="round"' : 'opacity=".22"'))).join(""));
// your own pill is always on the left, whichever team you are
const versus = (mine, theirs, turn, me = "a") => mini(me, 285, 280, mine, turn === me) + mini(me === "a" ? "b" : "a", 795, 280, theirs, turn !== me);
const throws = (r, y = 1420) => [0, 1, 2].map((i) => r[i] === undefined ? ball(470 + i * 70, y, .5) : C(470 + i * 70, y, 26, r[i] ? "#1FC46A" : "#5A6180", 'stroke="#fff" stroke-width="5"') + L(r[i] ? `M${460 + i * 70} ${y + 1}l7 8l14 -16` : `M${462 + i * 70} ${y - 8}l16 16m0 -16l-16 16`, "#fff", 7)).join("");
const finger = (x, y, t = -18) => G(`translate(${x} ${y}) rotate(${t}) scale(.8)`, P("M-24 20C-30 -26 26 -28 24 18L28 96C70 92 104 108 102 152C100 220 84 262 30 268C-26 272 -64 236 -92 186C-104 160 -76 142 -54 160L-26 184Z", "#fff", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`), 'filter="url(#sh)"');
const dots = (a, b, n, m = n) => Array.from({ length: m }, (_, i) => { const u = (i + 1) / (n + 1); return C(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 1150 * u * (1 - u), 8 + 4 * u, "#fff", 'opacity=".9"'); }).join("");
const spark = (x, y, r, c = YEL) => P(`M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z`, c, `transform="translate(${x} ${y})" stroke="#fff" stroke-width="5"`);
const btn = (x, y, r, c, icon) => C(x, y, r, c, 'stroke="#fff" stroke-width="9" filter="url(#sh)"') + G(`translate(${x} ${y})`, icon);
const again = (x = 540, y = 1366) => btn(x, y, 66, "#1FC46A", L("M26 -16A30 30 0 1 0 30 6", "#fff", 12) + P("M34 -36V-6H6Z", "#fff"));
const send = (x, y, r = 80) => btn(x, y, r, "#2F9BFF", G(`scale(${r / 80})`, P("M-34 -36L46 0L-34 36L-22 6L10 0L-22 -6Z", "#fff", 'stroke="#fff" stroke-width="8" stroke-linejoin="round"')));
const pass = (x, y, r = 80) => btn(x, y, r, "#2F9BFF", G(`scale(${r / 80})`, R(-17, -32, 34, 64, 8, "#fff") + L("M-6 22h12", "#2F9BFF", 5) + L("M-52 14V-14M-52 -14l-9 11m9 -11l9 11M52 -14V14M52 14l-9 -11m9 11l9 -11", "#fff", 8)));
const confetti = () => Array.from({ length: 30 }, (_, i) => G(`translate(${70 + (i * 197) % 940} ${360 + (i * 331) % 620}) rotate(${(i * 47) % 360})`, R(-13, -6, 26, 12, 4, ["#FF4F8B", "#3FD0C2", YEL, "#7A4DFF"][i % 4]))).join("");
const solo = (score, lives) => R(330, 226, 420, 108, 54, "#12162E", 'opacity=".55"') + num(score, 430, 280, .62) + [0, 1, 2].map((i) => i < lives ? ball(560 + i * 66, 280, .56) : C(560 + i * 66, 280, 24, "#fff", 'opacity=".25"')).join("");
const calm = { up: 0, lid: 0, grin: 1 }, wow = { up: .8, lid: 0, open: .8 }, focus = { up: 0, lid: .15 };
const S = {
  "1_choose": room() + person(calm) + table() + cups("b") + btn(330, 1330, 96, "#7A4DFF", head(0, -2, 1.7, "#fff")) + btn(750, 1330, 96, "#FF4F8B", head(-32, -2, 1.4, "#fff") + head(34, -2, 1.4, YEL)),
  "2_aim": room() + person(focus) + table() + cups("b", [], { 5: "scared", 4: "scared", 3: "scared" }) + versus(6, 6, "a") + dots(BALL, [612, 985], 9) + ball(...BALL, 1) + finger(570, 1240),
  "3_in": room() + person(wow) + table() + cups("b", [], { 4: "happy", 3: "scared", 5: "scared" }) + ball(612, 962, .62, 30) + [[530, 900, 34], [700, 900, 40], [612, 850, 28]].map((a) => spark(...a)).join("") + versus(5, 6, "a") + throws([1]),
  "4_send": room() + person("smile") + table() + cups("b", [4, 1]) + versus(4, 6, "b") + throws([1, 0, 1], 1240) + send(540, 1360, 74),
  "5_snap": room() + person("smile") + table() + cups("b", [4, 1], { 0: "scared", 2: "scared", 3: "scared", 5: "scared" }) + versus(4, 6, "b") + ball(540, 1325, 1.75, -12) + L("M400 1290l-34 -14M392 1340h-38M680 1290l34 -14M688 1340h38", "#fff", 12),
  "6_replay": room() + friend(wow) + table() + cups("b", [1], { 4: "scared" }) + versus(6, 5, "a", "b") + dots(BALL, [612, 985], 9) + ball(600, 900, .66, 40) + btn(540, 1366, 60, "#12162E", P("M-26 -26L4 0L-26 26ZM6 -26L36 0L6 26Z", "#fff")),
  "7_friend": room() + friend(focus) + table() + cups("a", [], { 5: "scared", 4: "scared" }) + versus(6, 4, "b", "b") + dots(BALL, [540, 1050], 9, 4) + ball(...BALL, 1) + finger(560, 1260),
  "8_win": room() + person("smile") + table() + crown(540, 300, 1.7) + confetti() + cup("a", 400, 1170, 1.15, "happy", -8) + cup("a", 540, 1150, 1.15, "happy") + cup("a", 680, 1170, 1.15, "happy", 8) + again(),
  "9_solo": room() + person(wow) + table() + cups("b", [0, 3], { 5: "scared" }, 70) + L("M330 1210h-60m0 0l22 -20m-22 20l22 20M750 1210h60m0 0l-22 -20m22 20l-22 20", "#fff", 11) + solo(14, 2) + ball(610, 780, .74, 60),
  "10_record": room() + person("smile") + table() + num(23, 540, 1130, 1.7) + crown(540, 975, .95) + [[350, 1060, 40], [730, 1060, 46], [330, 1200, 28], [760, 1200, 30]].map((a) => spark(...a)).join("") + again(),
};
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { S, F, BALL, SPOTS, TEAM, MORE, INK, YEL, DIG, room, person, friend, calm, wow, focus, table, cup, cups, ball, num, crown, head, mini, versus, throws, finger, spark, btn, again, send, pass, confetti, solo, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>body{margin:0;background:#15151d}.r{display:flex;flex-wrap:wrap;gap:14px}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(2056, 1437, Object.values(S).map((x) => svg(x, 400)).join(""), "all");
  await b.close();
})();
