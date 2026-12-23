// usage: node tools/make_assets.cjs   (numbers mirror Assets/Scripts/Layout.ts)
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const A = require("./art.cjs");
const { P, L, C, E, R, G, DEFS, hero, star, confetti } = A;
const root = path.resolve(__dirname, "..");
const lg = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const MORE = "<defs>" + lg("mwall", [[0, "#5A1F2E"], [1, "#8A3A3A"]]) + lg("rug", [[0, "#A8324A"], [1, "#5E1530"]]) + lg("cush", [[0, "#E2574C"], [1, "#8E2430"]]) + lg("pil", [[0, "#FFFFFF"], [1, "#B9CBE8"]]) +
  lg("dusk", [[0, "#1B1750"], [0.5, "#8A3D8F"], [0.8, "#FF7A59"], [1, "#FFC46B"]]) + lg("sand", [[0, "#F2B766"], [1, "#A8602F"]]) + lg("pj", [[0, "#35C6B4"], [1, "#17706E"]]) + lg("eve", [[0, "#2B4C8C"], [0.6, "#F29E6D"], [1, "#FFD59A"]]) + "</defs>";
const pillow = (x, y, s, rot = 0) => G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, P("M-170 -110Q0 -70 170 -110Q135 0 170 110Q0 70 -170 110Q-135 0 -170 -110Z", "url(#pil)", 'stroke="#41528A" stroke-width="9" stroke-linejoin="round"') + L("M-100 -40Q0 -10 100 -40M-90 50Q0 25 90 50", "#8FA5CF", 9) + [-60, 0, 60].map((i) => C(i, 0, 13, "#FF7A59")).join(""), 'filter="url(#drop)"');
const feather = (x, y, r) => G(`translate(${x} ${y}) rotate(${r})`, E(0, 0, 36, 12, "#fff") + L("M-42 0H36", "#A9B8D6", 4));
// cartoon body in pyjamas, neck at (0,0)
function body(x, y, s, pose, rot = 0) {
  const limb = (d, w = 74) => L(d, "#0F4F50", w + 14) + L(d, "url(#none)", 0) + L(d, "#27A99C", w);
  const hand = (hx, hy) => C(hx, hy, 40, "url(#skin)", 'stroke="#8A4F33" stroke-width="6"');
  const foot = (fx, fy, r) => G(`translate(${fx} ${fy}) rotate(${r})`, E(0, 0, 68, 38, "#FFD23F", 'stroke="#7A4B00" stroke-width="7"') + C(20, -12, 10, "#fff"));
  const k = pose === "sit"
    ? limb("M-80 260Q-260 330 -60 370") + limb("M80 260Q260 330 60 370") + foot(-20, 378, 8) + foot(40, 390, -10) + limb("M-110 80Q-220 170 -150 260", 58) + limb("M110 80Q220 170 150 260", 58) + hand(-150, 262) + hand(150, 262)
    : limb("M-70 240Q-230 320 -200 450") + limb("M70 240Q250 250 280 400") + foot(-200, 462, -35) + foot(292, 408, 50) + limb("M-110 80Q-260 40 -290 -110", 58) + limb("M110 80Q280 100 340 -30", 58) + hand(-292, -122) + hand(348, -40);
  const torso = P("M-120 20Q0 -30 120 20Q165 180 110 290Q0 330 -110 290Q-165 180 -120 20Z", "url(#pj)", 'stroke="#0F4F50" stroke-width="10"') +
    [[-60, 80], [40, 60], [-20, 160], [70, 190], [-70, 230], [20, 250]].map(([a, b]) => star(a, b, 24, "#FFD23F")).join("") + P("M-50 0L0 70L50 0Z", "#F4F6FA");
  return G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, k + torso, 'filter="url(#drop)"');
}
// the friend's photographed face (drawn stand-in). mood: calm | smile | dance
const head = (x, y, s, mood, rot = 0, sx = 1, sy = 1) => G(`translate(${x} ${y}) rotate(${rot}) scale(${sx * s} ${sy * s})`, hero(0, 0, mood) + E(0, 0, 186, 232, "none", 'stroke="#fff" stroke-width="12" opacity=".9"'));
const palm = (x, y, s, c = "#1F5B46") => G(`translate(${x} ${y}) scale(${s})`, L("M0 0Q-20 -180 20 -340", "#6A3E22", 36) + [-160, -115, -60, 0, 55, 110, 160].map((a) => G(`translate(20 -340) rotate(${a})`, P("M0 0Q70 -70 200 -20Q90 -20 0 14Z", c))).join("") + C(10, -318, 18, "#B5651D") + C(40, -322, 18, "#B5651D"));
const camel = (x, y, s) => G(`translate(${x} ${y}) scale(${s})`, L("M-70 0V-90M-30 0V-90M60 0V-90M100 0V-90", "#7A4A24", 24) + P("M-110 -110C-100 -170 -60 -160 -40 -160C-10 -230 50 -225 75 -160C130 -165 140 -90 90 -80L-70 -75C-110 -75 -120 -90 -110 -110Z", "#B97C42") + L("M95 -125C160 -110 165 -180 150 -230", "#B97C42", 42) + E(170, -245, 52, 30, "#B97C42") + C(180, -255, 13, "#fff") + C(183, -260, 7, "#222") + E(205, -225, 16, 20, "#5A1B20") + L("M140 -270l-8 -28", "#B97C42", 14));
const roofs = (y, c, win, k = 0) => Array.from({ length: 8 }, (_, i) => { const x = i * 150 - 40 + k, h = 130 + ((i * 71) % 150); return R(x, y - h, 140, h + 500, 6, c) + R(x - 6, y - h - 16, 152, 22, 6, c) + [0, 1].map((j) => R(x + 26 + j * 56, y - h + 34, 30, 42, 14, win, 'opacity=".85"')).join(""); }).join("");
const num = (v, y, s) => `<text x="540" y="${y}" font-family="sans-serif" font-weight="900" font-size="${s}" text-anchor="middle" fill="#fff" stroke="#2A1240" stroke-width="${s / 9}" paint-order="stroke">${v}<tspan font-size="${s * 0.55}" dx="14">m</tspan></text>`;
const majlis = () => R(0, 0, 1080, 1920, 0, "url(#mwall)") + E(540, 300, 560, 330, "url(#glow)", 'opacity=".35"') +
  [120, 700].map((x) => P(`M${x} 760V420Q${x + 130} 230 ${x + 260} 420V760Z`, "url(#eve)", 'stroke="#E9B949" stroke-width="16"')).join("") + palm(230, 760, 0.62) + camel(790, 750, 0.55) +
  R(0, 760, 1080, 40, 0, "#E9B949") + Array.from({ length: 14 }, (_, i) => P(`M${i * 80} 800l40 46l40 -46Z`, "#C98A2E")).join("") +
  R(-20, 940, 1120, 240, 60, "url(#cush)") + Array.from({ length: 6 }, (_, i) => R(20 + i * 180, 900, 160, 200, 50, "url(#cush)", 'stroke="#E9B949" stroke-width="8"') + star(100 + i * 180, 1000, 34, "#E9B949")).join("") +
  R(0, 1150, 1080, 770, 0, "url(#rug)") + [40, 120].map((m) => R(m, 1150 + m, 1080 - m * 2, 770 - m * 2, 10, "none", 'stroke="#E9B949" stroke-width="10" stroke-dasharray="40 18"')).join("") +
  G("translate(930 1250)", P("M-40 -90H30L50 20Q60 90 -5 90Q-70 90 -60 20Z", "#E9B949", 'stroke="#7A4B00" stroke-width="7"') + L("M36 -60L100 -100M-52 -50Q-100 -20 -56 30", "#E9B949", 16) + C(-5, -106, 16, "#E9B949"));
const finger = (x, y) => G(`translate(${x} ${y}) scale(2.2)`, P("M-10 6V-34q0 -14 13 -14t13 14V-4q34 2 38 18q2 26 -14 40h-44q-18 -14 -28 -36q6 -12 22 2Z", "#fff", 'stroke="#2A1712" stroke-width="3"'), 'filter="url(#drop)"');
const pieces = {}; // name -> [x, y, w, h, body, scale, type]
const add = (n, x, y, w, h, body, k = 0.5, type = "png") => (pieces[n] = [x, y, w, h, body, k, type]);
const hole = (id, cx, cy, rx, ry, b) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5000" height="5000"><rect x="-2000" y="-2000" width="5000" height="5000" fill="#fff"/>${E(cx, cy, rx, ry, "#000")}</mask><g mask="url(#${id})">${b}</g>`;
// backgrounds go 300 past the stage for tall phones and 260 past its sides for tablets; `sides` paints the flat parts there
const BG = [-260, -300, 1600, 2520];
const tall = (fillTop, fillBot, sides, b) => R(-260, -300, 1600, 302, 0, fillTop) + R(-260, 1918, 1600, 302, 0, fillBot) + sides + b;
// the whole head is a photo in an oval with a white ring, as in the approved pictures
const OV = [187, 233], SIT = [540, 603, 1.17]; // Layout.OVAL, Layout.SIT.head + its scale
const majlisAll = tall("#5A1F2E", "#5E1530", R(-260, 0, 1600, 1920, 0, "url(#mwall)") + R(-260, 760, 1600, 40, 0, "#E9B949") + Array.from({ length: 20 }, (_, i) => P(`M${i * 80 - 260 + 20} 800l40 46l40 -46Z`, "#C98A2E")).join("") +
  R(-280, 940, 1640, 240, 60, "url(#cush)") + [-160, 1100].map((x) => R(x, 900, 160, 200, 50, "url(#cush)", 'stroke="#E9B949" stroke-width="8"')).join("") + R(-260, 1150, 1600, 770, 0, "url(#rug)"), majlis());
add("majlis", ...BG, hole("m", SIT[0], SIT[1], OV[0] * SIT[2], OV[1] * SIT[2], majlisAll), 0.45);
add("majlis_patch", 300, 310, 480, 590, majlisAll, 0.45); // behind the hole when nobody is in it
add("sky", ...BG, tall("#1B1750", "#FFC46B", R(-260, 0, 1600, 1920, 0, "url(#dusk)"), "" + Array.from({ length: 40 }, (_, i) => C(((i * 617) % 1580) - 250, (i * i * 37 + i * 61) % 640, 3 + (i % 3), "#fff", 'opacity=".8"')).join("") + C(860, 1050, 150, "#FFE08A", 'opacity=".95"')), 0.4, "jpeg");
// tiles that repeat sideways every 1080 px
add("city", 0, 1200, 1080, 1040, Array.from({ length: 8 }, (_, i) => { const x = i * 135 + 5, h = 130 + ((i * 71) % 150); return R(x, 1520 - h, 125, h + 760, 6, "#4A2A66") + R(x - 5, 1504 - h, 135, 22, 6, "#4A2A66") + [0, 1].map((j) => R(x + 20 + j * 52, 1554 - h, 28, 42, 13, "#FFD98A", 'opacity=".85"')).join(""); }).join(""), 0.5);
add("ground", 0, 1180, 1080, 1060, palm(290, 1790, 1.1, "#14332C") + palm(850, 1810, 0.9, "#14332C") + R(-10, 1700, 1100, 560, 0, "url(#sand)") + camel(540, 1800, 1.1), 0.5);
add("land", ...BG, tall("#2B4C8C", "#A8602F", R(-260, 0, 1600, 1920, 0, "url(#eve)") + R(-260, 900, 1600, 300, 0, "#7A4A7E") + R(-260, 1085, 1600, 835, 0, "url(#sand)"), R(0, 0, 1080, 1920, 0, "url(#eve)") + C(850, 620, 120, "#FFE9A8") + `<clipPath id="far"><rect x="-260" y="700" width="1600" height="386"/></clipPath><g clip-path="url(#far)">${roofs(1040, "#7A4A7E", "#FFE6B0", 30)}</g>` + palm(130, 1330, 1.35) + P("M0 1080Q270 990 560 1090T1080 1050V1920H0Z", "url(#sand)") + camel(900, 1150, 0.95) + P("M120 1190Q330 1000 560 1085Q800 1010 960 1200Q700 1290 540 1250Q300 1300 120 1190Z", "#C9783A")), 0.5, "jpeg");
add("sand_front", 220, 1080, 640, 220, P("M250 1170Q400 1100 540 1190Q700 1100 840 1175Q700 1270 540 1245Q360 1270 250 1170Z", "url(#sand)"), 0.75);
// around the oval centre
add("ring", -210, -256, 420, 512, E(0, 0, OV[0] + 2, OV[1] + 2, "none", 'stroke="#fff" stroke-width="13"'), 0.75);
add("head_default", -210, -256, 420, 512, `<clipPath id="ov"><ellipse rx="${OV[0]}" ry="${OV[1]}"/></clipPath><g clip-path="url(#ov)">${hero(0, 0, "calm")}</g>`, 0.75);
// the sitting body leaves the oval free: his chin is there
add("body_sit", -380, -40, 760, 560, hole("b", 0, (SIT[1] - 760) / 1.05, (OV[0] * SIT[2]) / 1.05, (OV[1] * SIT[2]) / 1.05, body(0, 0, 1, "sit")), 0.6);
add("body_fly", -430, -180, 860, 720, body(0, 0, 1, "fly"), 0.6);
add("pillow", -200, -140, 400, 280, pillow(0, 0, 1), 0.7);
add("feather", -50, -20, 100, 40, feather(0, 0, 0), 1);
add("star", 0, 0, 100, 100, star(50, 50, 48, "#FFD23F"), 1);
add("burst", 100, 200, 880, 880, E(540, 640, 440, 440, "url(#gold)", 'opacity=".75"') + Array.from({ length: 16 }, (_, i) => G(`translate(540 640) rotate(${i * 22.5})`, P("M-14 -250L0 -430L14 -250Z", "#fff", 'opacity=".85"'))).join(""), 0.35);
add("speed", 0, 0, 300, 40, L("M20 20H280", "#fff", 16, 'opacity=".75"'), 0.5);
add("finger", -110, -140, 240, 290, finger(0, 0), 0.75);
add("arrow", 490, 940, 100, 270, L("M540 1190L540 1000", "#FFD23F", 20, 'stroke-dasharray="4 36"') + P("M500 1012L540 950L580 1012Z", "#FFD23F"), 0.75);
add("confetti", 0, 200, 1080, 800, confetti(40, 240, 900, 7), 0.4);
add("replay", 440, 1240, 200, 200, C(540, 1340, 92, "#2FBF80", 'stroke="#fff" stroke-width="11"') + L("M582 1340a42 42 0 1 1 -21 -37", "#fff", 18) + P("M550 1274L598 1304L540 1328Z", "#fff"), 0.75);
const glyph = (t, w) => `<text x="${w / 2}" y="165" font-family="sans-serif" font-weight="900" font-size="180" text-anchor="middle" fill="#fff" stroke="#2A1240" stroke-width="22" paint-order="stroke">${t}</text>`;
for (let i = 0; i < 10; i++) add("digit_" + i, 0, 0, 140, 200, glyph(i, 140), 0.6);
add("digit_m", 0, 0, 170, 200, glyph("m", 170), 0.6);

const icon = R(0, 0, 320, 320, 72, "url(#dusk)") + G("translate(150 135) rotate(20) scale(.6)", hero(0, 0, "smile")) + pillow(75, 245, 0.42, -28) + feather(250, 260, 30) + feather(285, 210, -40) + L("M14 70H70M10 120H50", "#fff", 11);
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, vb, body_, file, type) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${DEFS}${MORE}${body_}</svg></body>`);
    await p.screenshot(type === "jpeg" ? { path: file, type, quality: 85 } : { path: file, omitBackground: true });
  };
  const dir = path.join(root, "Assets/Textures");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const [n, [x, y, w, h, body_, k, type]] of Object.entries(pieces))
    await shot(Math.round(w * k), Math.round(h * k), `${x} ${y} ${w} ${h}`, body_, path.join(dir, n + (type === "jpeg" ? ".jpg" : ".png")), type);
  await shot(320, 320, "0 0 320 320", icon, path.join(root, "preview/icon.png"));
  await b.close();
})();
