// Drawn parts of Draw Your Friend, and the person who stands in for the camera. Everything the player draws goes through the real Rules.ts.
const { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs");
const INK = "#1E2140", YEL = "#FFD23F", RED = "#FF3D5A", BLUE = "#2F9BFF";
const TINT = { eyeL: "#1E2140", eyeR: "#1E2140", browL: "#4A2BB8", browR: "#4A2BB8", nose: "#FF8A1F", mouth: "#FF2F55", head: "#1E2140", hair: "#7A3FF2", free: ["#7A3FF2", "#12B886", "#2F9BFF", "#FF4FA3"] };
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#0A1030" flood-opacity=".4"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="wax" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="9" result="n"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -7 4.1" result="h"/><feComposite in="h" in2="SourceAlpha" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
<linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE5EC"/><stop offset="1" stop-color="#9DB4BC"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>
<linearGradient id="sheet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFEF8"/><stop offset="1" stop-color="#F3EBD8"/></linearGradient><linearGradient id="gild" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3A8"/><stop offset=".5" stop-color="#FFCB33"/><stop offset="1" stop-color="#F0920F"/></linearGradient>
<linearGradient id="wood1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE07A"/><stop offset=".35" stop-color="#FFC21F"/><stop offset="1" stop-color="#E88A00"/></linearGradient><linearGradient id="stamp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6A7F"/><stop offset="1" stop-color="#E81E48"/></linearGradient></defs>`;
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(60, 300, 240, 400, 10, "#F6F8F6") + R(84, 324, 192, 352, 4, "#A9D2EA") + R(790, 330, 210, 160, 8, "#7A6350") + R(806, 346, 178, 128, 4, "#E9D8B5") + C(900, 720, 200, "url(#lampg)") + R(-20, 1230, 1120, 720, 40, "#6E878F"), 'filter="url(#soft)"');
const person = (m, f) => G(`rotate(${f.lean || 0} ${f.x} ${f.y + 500})`, G(`translate(${f.x - 540 * f.s / 1.1} ${f.y - 560 * f.s / 1.1}) scale(${f.s / 1.1})`, torso(540).replace("M-300 1070C-300 860", "M-430 2400C-430 850").replace("300 860 300 1070Z", "430 850 430 2400Z"))) + G(`rotate(${f.lean || 0} ${f.x} ${f.y})`, hero(f.x, f.y, m, f.s, f.turn || 0));
const DIG = { 0: "M0 -50Q-28 -50 -28 -2Q-28 48 0 48Q28 48 28 -2Q28 -50 0 -50Z", 1: "M-16 -34L6 -50V48", 2: "M-24 -26Q-22 -50 2 -50Q28 -50 26 -24Q24 -4 -24 46H28", 3: "M-24 -46H24L-2 -8Q28 -8 26 20Q22 48 -4 48Q-20 48 -28 36", 4: "M12 48V-50L-30 20H30", 5: "M24 -48H-18L-22 -6Q28 -20 28 18Q26 50 -4 48Q-20 48 -28 38", 6: "M20 -48Q-28 -30 -28 16Q-28 48 0 48Q28 48 28 18Q26 -10 0 -10Q-20 -10 -27 10", 7: "M-26 -48H28Q4 -8 -6 48", 8: "M0 -4Q-24 -8 -24 -28Q-22 -50 0 -50Q22 -50 24 -28Q24 -8 0 -4Q-28 0 -28 24Q-26 48 0 48Q26 48 28 24Q28 0 0 -4Z", 9: "M-20 48Q28 30 28 -18Q28 -50 0 -50Q-28 -50 -28 -20Q-26 8 0 8Q20 8 27 -10", "%": "M24 -46L-24 46M-22 -46a13 15 0 1 0 .1 0ZM22 18a13 15 0 1 0 .1 0Z" };
const digit = (d) => L(DIG[d], INK, d === "%" ? 32 : 42) + L(DIG[d], "#fff", d === "%" ? 15 : 25);
const number = (x, y, s, text) => G(`translate(${x} ${y}) scale(${s})`, [...text].map((d, i) => G(`translate(${(i - (text.length - 1) / 2) * 66} 0)`, digit(d))).join(""));
const crown = () => P("M-62 40L-74 -34L-34 -4L0 -56L34 -4L74 -34L62 40Z", "url(#gild)", `stroke="${INK}" stroke-width="9" stroke-linejoin="round"`) + [[-74, -38, RED], [0, -60, "#4FC3FF"], [74, -38, RED]].map(([x, y, c]) => C(x, y, 11, c, `stroke="${INK}" stroke-width="6"`)).join("");
const spark = (c) => P("M0 -46Q7.4 -7.4 46 0Q7.4 7.4 0 46Q-7.4 7.4 -46 0Q-7.4 -7.4 0 -46Z", c, 'stroke="#fff" stroke-width="6"');
const stamp = () => P("M" + Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16, r = i % 2 ? 96 : 110; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }).join("L") + "Z", "url(#stamp)", 'stroke="#fff" stroke-width="9" stroke-linejoin="round" filter="url(#sh)"') + C(0, 0, 80, "none", 'stroke="#fff" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" opacity=".8"');
/** The clock is a pencil that gets shorter. left 0 .. 1 */
const pencil = (left) => { const w = 470 * left; return G("", R(-300, -30, 54, 60, 16, "#FF7D9C", `stroke="${INK}" stroke-width="8"`) + R(-250, -31, 34, 62, 4, "#C9D2DC", `stroke="${INK}" stroke-width="8"`) + R(-216, -30, w, 60, 0, "url(#wood1)", `stroke="${INK}" stroke-width="8"`) + R(-212, 2, Math.max(0, w - 8), 9, 0, "#D97C00", 'opacity=".55"') + P(`M${w - 216} -30L${w - 146} 0L${w - 216} 30Z`, "#FFE3BC", `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`) + P(`M${w - 170} -10L${w - 146} 0L${w - 170} 10Z`, INK, `stroke="${INK}" stroke-width="6" stroke-linejoin="round"`), 'filter="url(#sh)"'); };
/** A hand that holds a crayon; the tip of the crayon is at 0 0 */
const hand = () => G("", G("rotate(-38)", P("M-11 24L0 0L11 24Z", RED, `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`) + R(-19, 24, 38, 150, 6, RED, `stroke="${INK}" stroke-width="7"`) + R(-19, 44, 38, 11, 0, INK, 'opacity=".35"')) + P("M52 96Q58 62 92 66Q112 52 132 70Q160 66 168 92Q196 100 192 132Q200 196 156 214Q104 226 78 190Q46 150 52 96Z", "#fff", `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`) + L("M94 92Q90 116 104 128M132 92Q126 112 138 126", INK, 7), 'filter="url(#sh)"');
/** "now they draw you": a phone that goes round */
const swap = () => G("", C(0, 0, 92, BLUE, 'stroke="#fff" stroke-width="9"') + R(-24, -42, 48, 84, 11, "#fff") + R(-16, -32, 32, 58, 4, BLUE) + C(-7, -10, 4, "#fff") + C(7, -10, 4, "#fff") + L("M-9 6Q0 15 9 6", "#fff", 5) + [0, 180].map((a) => G(`rotate(${a})`, L("M-40 -44A60 60 0 0 1 56 -20M56 -20l4 -24M56 -20l-24 -4", "#fff", 10))).join(""), 'filter="url(#sh)"');

let ID = 0;
const path = (l, m) => "M" + l.map(([x, y]) => { const q = m([x, y]); return `${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join("L");
const area = (cols, m) => cols.length < 3 ? "" : path([...cols.map((c) => [c[0], c[1]]), ...cols.slice().reverse().map((c) => [c[0], c[2]])], m) + "Z";
/** The drawing. m: em to pixels, k: pixels in an em, look: where the eyes look */
function doodle(Q, strokes, f, now, m, k, { paper = false, look = [0, 0], pop = {} } = {}) {
  const boost = paper ? Q.PLAY.boost : 1, w = (paper ? .1 : .085) * k; let fills = "", hairs = "", mid = "", lines = "", n = 0;
  strokes.forEach((s, i) => {
    const ls = Q.alive(s, f, now, boost), tint = s.kind === "free" ? TINT.free[n++ % 4] : TINT[s.kind], grow = 1 + (pop[i] || 0) * .6;
    if (Q.filled(s)) {
      const d = area(s.kind === "head" ? Q.skin(s, ls) : s.kind === "hair" ? Q.hair(s) : Q.inside(ls, 36), m);
      if (s.kind === "hair") { if (paper) hairs += P(d, "#A883FF"); } else
      if (s.kind === "head") { if (paper) { fills += P(d, "#FFD9B0"); for (const sx of [-1, 1]) { const c = m([sx * f.cheek * .62, f.mouth * .62]); fills += E(c[0], c[1], .17 * k, .12 * k, "#FF9A9A", 'opacity=".75"'); } } }
      else if (s.kind === "mouth") { mid += P(d, "#5B1030"); const id = "t" + ++ID, b = m([s.mid[0], s.mid[1] + .8 * now.open * boost]); if (now.open > .12) mid += `<clipPath id="${id}"><path d="${d}"/></clipPath>` + G("", E(b[0], b[1] + .05 * k, .2 * k, .17 * k, "#FF6F91"), `clip-path="url(#${id})"`); }
      else { const id = "y" + ++ID; mid += P(d, "#fff"); if (Q.pupil(strokes, s.kind) === s) { const c = m([s.mid[0] + look[0], s.mid[1] + look[1]]), r = Math.min(s.half[0], s.half[1] * 1.3) * .62 * k * (paper ? Q.PLAY.eyes : 1); mid += `<clipPath id="${id}"><path d="${d}"/></clipPath>` + G("", C(c[0], c[1], r, INK) + C(c[0] + r * .3, c[1] - r * .35, r * .3, "#fff"), `clip-path="url(#${id})"`); } }
    }
    for (const l of ls) lines += (paper ? "" : L(path(l, m), "#fff", (w * grow + .055 * k).toFixed(1))) + L(path(l, m), tint, (w * grow * (s.kind.startsWith("eye") ? .75 : 1)).toFixed(1));
  });
  return fills + hairs + mid + lines;
}
/** One living paper: middle at x y, w wide. */
function paper(Q, sheet, f, now, { x, y, w, tilt = 4, look, roll = 0 }) {
  const h = w * Q.PAPER.tall, m = (p) => { const q = Q.onPaper(p); return [q[0] * w, q[1] * w]; };
  return G(`translate(${x} ${y}) rotate(${tilt})`, G("", R(-w / 2, -h / 2, w, h, w * .035, "url(#sheet)"), 'filter="url(#sh)"') + R(-w / 2 + w * .03, -h / 2 + w * .03, w * .94, h - w * .06, w * .02, "none", 'stroke="#E2D6BB" stroke-width="3"') +
    G(`rotate(${roll * .8} 0 ${-.03 * h})`, G(`translate(0 0)`, doodle(Q, sheet.strokes, f, now, m, w * Q.PAPER.em, { paper: true, look }), 'filter="url(#wax)"')) +
    G(`translate(0 ${-h / 2}) rotate(-5)`, R(-w * .16, -w * .045, w * .32, w * .1, 3, "#FFE27A", 'opacity=".85"')));
}
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { INK, YEL, RED, BLUE, TINT, MORE, DEFS, room, person, digit, number, crown, spark, stamp, pencil, hand, swap, doodle, paper, svg, path, P, L, C, E, R, G };
