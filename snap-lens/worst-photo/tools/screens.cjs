// Screen mockups for "worst photo": node screens.cjs  (everything is drawn here, nothing from the internet, no words)
const { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS, confetti } = require("./lib.cjs");
const OUT = require("path").join(__dirname, "..", "preview");
const lg = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rg = (id, s, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const MORE = "<defs>" + lg("velvet", [[0, "#5E0A22"], [.18, "#D3264F"], [.38, "#7D0F2D"], [.6, "#E23A62"], [.8, "#8A1233"], [1, "#4A061A"]], 1, 0) + lg("valance", [[0, "#7D0F2D"], [1, "#D3264F"]]) + lg("panel", [[0, "#FFE9C7"], [.12, "#F6C98B"], [1, "#B8703A"]]) + lg("steel", [[0, "#F7FAFF"], [.5, "#A9B4C8"], [1, "#E6ECF6"]], 1, 1) +
  lg("wallc", [[0, "#C9D6DF"], [1, "#8FA3B3"]]) + lg("hood", [[0, "#FFC84A"], [1, "#E08A12"]]) + rg("skn", [[0, "#F0BE97"], [.65, "#D99A6E"], [1, "#A9683F"]], .42, .36, .7) + rg("curl", [[0, "#6A4330"], [1, "#24120B"]], .4, .3, .7) +
  rg("bird", [[0, "#C7D0DF"], [.7, "#8491AA"], [1, "#56627C"]], .4, .3, .75) + lg("neck", [[0, "#37B98A"], [.5, "#5A66C9"], [1, "#9A4FB8"]]) + rg("ball", [[0, "#FF9BC4"], [.5, "#FF3B86"], [1, "#B80F55"]], .35, .3, .75) + rg("llama", [[0, "#FFF6E4"], [.7, "#EBD3AE"], [1, "#C39B68"]], .4, .3, .75) +
  rg("bulb", [[0, "#FFFFFF"], [.4, "#FFE680"], [1, "#FFB300"]]) + rg("halo", [[0, "#FFE28A", .85], [1, "#FFE28A", 0]]) + rg("vig", [[.55, "#000", 0], [1, "#000", .55]], .5, .42, .75) +
  rg("mhot", [[0, "#FFB13D"], [.55, "#FF5A2C"], [1, "#B91D1D"]], .4, .25, .85) + rg("mice", [[0, "#D9F8FF"], [.55, "#6CCBF5"], [1, "#2C78C9"]], .4, .25, .85) + rg("sun", [[0, "#7A2BD6"], [1, "#2A0B5E"]], .5, .42, .75) + rg("cold", [[0, "#2E7BD1"], [1, "#0B2A66"]], .5, .42, .75) + lg("dig", [[0, "#FFF9D6"], [1, "#FFC629"]]) +
  `<filter id="soft"><feGaussianBlur stdDeviation="9"/></filter><filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-opacity=".45"/></filter></defs>`;
const INK = "#2A1712";
const num = (x, y, s, t, w = 16) => `<text x="${x}" y="${y}" font-family="dg" font-size="${s}" text-anchor="middle" fill="url(#dig)" stroke="#3A0B2B" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
const splat = (r, n, seed, k = .62) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = r * (i % 2 ? k : .86 + .28 * Math.abs(Math.sin(seed + i * 2.3))); p.push([q * Math.cos(a), q * Math.sin(a)]); } let d = ""; p.forEach((c, i) => { const n1 = p[(i + 1) % p.length], m = [(c[0] + n1[0]) / 2, (c[1] + n1[1]) / 2]; d += i ? `Q${c[0]} ${c[1]} ${m[0]} ${m[1]}` : `M${(c[0] + p.at(-1)[0]) / 2} ${(c[1] + p.at(-1)[1]) / 2}Q${c[0]} ${c[1]} ${m[0]} ${m[1]}`; }); return d + "Z"; };

// ---------- the player: a stand-in for the camera picture ----------
function me(mood) {
  let f = P("M-330 640C-330 400 -230 320 -96 290L0 350L96 290C230 320 330 400 330 640Z", "url(#hood)") + P("M-120 282C-70 380 70 380 120 282L150 330C80 430 -80 430 -150 330Z", "#C9740A") + L("M-44 392v90M44 392v90", "#FFF3D6", 11);
  f += P("M-62 150h124v130q-62 60 -124 0Z", "url(#skn)") + E(0, 200, 66, 26, "#7E4526", 'opacity=".4"');
  for (const [x, y, r] of [[-150, -120, 62], [-182, -40, 50], [-120, -190, 66], [-50, -226, 70], [30, -232, 70], [104, -198, 66], [154, -130, 60], [182, -44, 50], [-10, -190, 80]]) f += C(x, y, r, "url(#curl)");
  f += E(-170, 14, 28, 44, "url(#skn)") + E(170, 14, 28, 44, "url(#skn)") + P("M-164 -40C-170 -196 170 -196 164 -40C168 88 100 196 0 200C-100 196 -168 88 -164 -40Z", "url(#skn)");
  for (const [x, y, r] of [[-112, -150, 46], [-52, -172, 50], [16, -176, 48], [78, -160, 46], [128, -122, 36], [-142, -104, 34]]) f += C(x, y, r, "url(#curl)") + L(`M${x - r * .5} ${y - r * .1}q${r * .4} ${-r * .6} ${r * .9} ${-r * .1}`, "#8E5F46", 6, 'opacity=".7"');
  const sh = mood === "shock", la = mood === "laugh";
  for (const s of [-1, 1]) {
    const x = s * 70;
    f += sh ? L(`M${x - 40} ${-86 + s * 4}q40 -34 80 0`, INK, 17) : la ? L(`M${x - 38} -62q38 -26 76 0`, INK, 17) : L(`M${x - 36} -46h72`, INK, 17);
    if (la) f += L(`M${x - 32} 0q32 -36 64 0`, INK, 13);
    else { const o = sh ? 42 : 19; f += E(x, 0, sh ? 40 : 34, o, "#fff", `stroke="${INK}" stroke-width="7"`) + C(x + (sh ? 0 : 0), sh ? -8 : 0, sh ? 14 : 16, "#4B2C1A") + C(x + 5, sh ? -14 : -5, 5, "#fff"); }
    f += E(s * 108, 66, 30, 20, "#F0705E", `opacity="${mood === "calm" ? .22 : .5}"`) + [0, 1, 2].map((i) => C(s * (84 + i * 17), 54 + (i % 2) * 14, 3.4, "#9C5B33", 'opacity=".6"')).join("");
  }
  f += L("M-16 60q16 16 34 0", "#96552F", 8) + E(-3, 34, 9, 20, "#FFE0C4", 'opacity=".5"');
  if (sh) f += E(0, 132, 46, 54, "#4A0F18", `stroke="#9C4038" stroke-width="10"`) + P("M-32 98Q0 84 32 98L28 112Q0 102 -28 112Z", "#fff") + E(0, 164, 28, 18, "#E8606A");
  else if (la) f += P("M-78 96Q0 122 78 96Q62 182 0 184Q-62 182 -78 96Z", "#4A0F18", 'stroke="#9C4038" stroke-width="8"') + P("M-64 104Q0 124 64 104L56 124Q0 140 -56 124Z", "#fff") + E(0, 166, 34, 14, "#E8606A") + P("M-116 6q-26 34 0 44q24 -10 0 -44Z", "#7FD6FF");
  else f += L("M-40 122q40 -5 80 0", "#8A3F38", 12);
  return f;
}
// ---------- the four surprises ----------
const pigeon = () => { let f = P("M96 40L230 6L236 40L222 72L110 86Z", "#5A6681") + L("M140 44L228 28M140 62L224 58", "#3C465E", 7);
  f += E(20, 40, 126, 82, "url(#bird)") + P("M-86 10C-126 -30 -122 -96 -84 -122C-40 -140 -8 -110 -8 -70C-6 -30 10 -10 20 10Z", "url(#neck)") + C(-66, -112, 50, "url(#bird)") + P("M-110 -112L-166 -92L-108 -84Z", "#F2A65A") + E(-108, -104, 11, 9, "#fff");
  f += C(-76, -122, 19, "#fff", `stroke="#FF7A1A" stroke-width="8"`) + C(-80, -120, 7, "#000") + C(-34, -124, 14, "#fff", `stroke="#FF7A1A" stroke-width="7"`) + C(-31, -128, 5, "#000");
  f += P("M-20 20C40 -40 60 -170 180 -190C176 -150 196 -140 178 -112C196 -96 178 -74 160 -66C168 -44 140 -26 120 -26C110 20 60 60 -20 20Z", "url(#bird)", `stroke="#46526C" stroke-width="6"`) + L("M70 -30Q110 -90 160 -112M60 -8Q110 -40 146 -62", "#46526C", 8);
  return f + L("M-14 118v28m0 0l-22 10m22 -10l4 14m-4 -14l22 8M44 116v28m0 0l-22 10m22 -10l4 14m-4 -14l22 8", "#F0648C", 11); };
const feather = (x, y, r, s, c = "#AEB9CC") => G(`translate(${x} ${y}) rotate(${r}) scale(${s})`, P("M0 -60C34 -30 30 30 0 60C-30 30 -34 -30 0 -60Z", c) + L("M0 -52V84", "#6C7891", 5));
const pop = () => G("scale(1.15)", P(splat(150, 13, 1, .5), "#FFF3B0", 'opacity=".95"') + P(splat(112, 11, 4, .5), "#FFC629") + [[-150, -70, 20], [130, -110, -30], [170, 40, 60], [-120, 96, 200], [40, 150, 120], [-20, -170, 80]].map(([x, y, a]) => G(`translate(${x} ${y}) rotate(${a})`, P("M-40 -16Q0 -44 42 -12Q20 6 34 28Q-6 16 -34 26Q-20 4 -40 -16Z", "url(#ball)"))).join("") + L("M0 40q-40 80 10 130q40 50 -10 100", "#fff", 6));
const balloon = () => L("M0 176q-30 70 8 130q30 60 -6 120", "#fff", 6) + E(0, 0, 138, 164, "url(#ball)") + P("M-18 160h36l12 26h-60Z", "#B80F55") + E(-48, -66, 26, 44, "#fff", 'opacity=".55" transform="rotate(24 -48 -66)"');
const tickle = () => G("rotate(58)", P("M0 -190C70 -120 74 30 0 130C-74 30 -70 -120 0 -190Z", "#4FE0C8", 'stroke="#14907C" stroke-width="7"') + [-120, -80, -40, 0, 40, 80].map((y) => L(`M0 ${y + 26}L44 ${y - 14}M0 ${y + 26}L-44 ${y - 14}`, "#14907C", 6)).join("") + L("M0 -170V220", "#fff", 11));
const llama = () => { let f = P("M-120 700C-140 420 -110 260 -90 160L110 160C130 300 170 460 190 700Z", "url(#llama)") + [0, 1, 2, 3, 4].map((i) => L(`M${-90 + i * 8} ${270 + i * 70}q50 34 100 0t100 0`, "#C39B68", 9, 'opacity=".7"')).join("");
  f += P("M-96 -110C-130 -210 -104 -270 -74 -280C-46 -240 -40 -170 -44 -110Z", "url(#llama)", 'stroke="#B58A55" stroke-width="6"') + P("M96 -110C130 -210 104 -270 74 -280C46 -240 40 -170 44 -110Z", "url(#llama)", 'stroke="#B58A55" stroke-width="6"') + P("M-84 -150C-100 -200 -92 -232 -76 -244C-62 -210 -62 -170 -62 -140ZM84 -150C100 -200 92 -232 76 -244C62 -210 62 -170 62 -140Z", "#F2A7A0");
  f += P("M-130 -20C-140 -150 140 -150 130 -20C134 80 120 190 0 200C-120 190 -134 80 -130 -20Z", "url(#llama)"); for (const [x, y, r] of [[-70, -120, 48], [-20, -146, 54], [40, -140, 52], [82, -110, 42], [0, -104, 46]]) f += C(x, y, r, "#FFF6E4") + L(`M${x - 18} ${y}q18 -22 36 0`, "#D9BB8C", 7);
  for (const s of [-1, 1]) f += E(s * 76, -18, 30, 32, "#fff", `stroke="${INK}" stroke-width="7"`) + C(s * 76 - 12, -10, 15, "#1B0F0A") + C(s * 76 - 8, -16, 5, "#fff") + L(`M${s * 76 - 34} -46q34 -22 68 0`, "#8B6233", 14);
  return f + E(0, 104, 92, 72, "#FFF9EE") + E(-24, 70, 10, 7, "#7A4A3A") + E(24, 70, 10, 7, "#7A4A3A") + L("M0 82v26", "#7A4A3A", 7) + P("M-64 116Q0 150 64 116Q54 162 0 164Q-54 162 -64 116Z", "#5A1B20") + [-36, -8, 20].map((x) => R(x, 126, 22, 22, 5, "#FFFBE6")).join("") + P("M-54 142C-76 220 -120 220 -112 168C-106 146 -80 140 -54 142Z", "#FF7D92"); };

// ---------- booth ----------
const cameraRoom = () => R(0, 0, 1080, 1920, 0, "url(#wallc)") + G("translate(0 0)", R(610, 300, 280, 400, 8, "#EAF4FB") + R(640, 330, 100, 340, 0, "#BFE0F5") + R(760, 330, 100, 340, 0, "#CBE8F8") + R(180, 620, 260, 700, 10, "#8B6B52") + [700, 820, 940].map((y) => R(200, y, 220, 12, 0, "#6C5140") + [0, 1, 2, 3].map((i) => R(208 + i * 46, y - 84, 34, 84, 3, ["#D86B5B", "#4E8FB8", "#E0B252", "#6DA07C"][(i + y) % 4])).join("")).join(""), 'filter="url(#soft)"');
const bulbs = () => Array.from({ length: 13 }, (_, i) => { const x = 60 + i * 80, y = 206 + 26 * Math.sin((i * Math.PI) / 1 + .5) * 0 + (i % 2 ? 22 : 0); return C(x, y, 46, "url(#halo)") + C(x, y, 17, "url(#bulb)"); }).join("");
const curtain = (m, open = 0) => G(m > 0 ? "" : "translate(1080 0) scale(-1 1)", P(`M0 0H${190 - open}C${206 - open} 500 ${120 - open} 760 ${96 - open} 900C${150 - open} 1100 ${170 - open} 1500 ${176 - open} 1920H0Z`, "url(#velvet)") + R(-10, 872, 118 - open, 46, 20, "#FFC629", 'stroke="#A86A00" stroke-width="6"'), 'filter="url(#sh)"');
const booth = (body, panel) => cameraRoom() + body + R(0, 0, 1080, 1920, 0, "url(#vig)") + curtain(1) + curtain(-1) + P("M0 0H1080V150" + Array.from({ length: 6 }, (_, i) => `q-90 100 -180 0`).join("") + "Z", "url(#valance)", 'filter="url(#sh)"') + bulbs() +
  G("", R(-20, 1240, 1120, 720, 40, "url(#panel)") + R(-20, 1240, 1120, 16, 8, "#FFF6E2") + [60, 1020].map((x) => C(x, 1296, 14, "url(#steel)", 'stroke="#7A4A1E" stroke-width="4"')).join("") + R(250, 1560, 580, 40, 20, "#3A1E10") + R(270, 1572, 540, 14, 7, "#120804"), 'filter="url(#sh)"') + panel;
const display = (t) => C(540, 1336, 104, "url(#steel)", 'stroke="#7A4A1E" stroke-width="7"') + C(540, 1336, 84, "#2B0B3F") + C(540, 1336, 84, "url(#halo)", 'opacity=".35"') + num(540, 1384, 138, t, 10);
const lamps = (n) => [[270, 0], [360, 1], [720, 1], [810, 0]].map(([x], i) => { const on = [n >= 1, n >= 2, n >= 2, n >= 1][i]; return (on ? C(x, 1336, 70, "url(#halo)") : "") + C(x, 1336, 32, on ? "url(#bulb)" : "#7A5A44", 'stroke="#5A3414" stroke-width="7"'); }).join("");
const ring = (c, x, y, k = 1) => E(x, y, 232 * k, 282 * k, "none", `stroke="${c}" stroke-width="14" stroke-dasharray="46 26" stroke-linecap="round" opacity=".95"`);
// how much the face moved: a glass tube that fills up; snowflake at the bottom, explosion at the top
const flake = (x, y, r) => C(x, y, r + 14, "#fff") + G(`translate(${x} ${y})`, [0, 60, 120].map((a) => G(`rotate(${a})`, L(`M0 ${-r}V${r}M${-r * .3} ${-r * .75}L0 ${-r * .45}L${r * .3} ${-r * .75}M${-r * .3} ${r * .75}L0 ${r * .45}L${r * .3} ${r * .75}`, "#2C9BE8", 6))).join(""));
const boom = (x, y, r) => G(`translate(${x} ${y})`, P(splat(r * 1.35, 9, 1, .55), "#FF4B2B", 'stroke="#fff" stroke-width="7"') + P(splat(r * .75, 8, 3, .55), "#FFD23F"));
const tube = (v) => { const H = 500, h = H * v; return R(956, 460, 58, H, 29, "#1B0B2A", 'opacity=".75" stroke="#fff" stroke-width="7"') + R(965, 460 + H - h + 6, 40, h - 12, 20, v > .6 ? "#FF5A2C" : v > .3 ? "#FFC629" : "#5AD1FF") + R(972, 480, 9, H - 40, 5, "#fff", 'opacity=".4"') + boom(985, 430, 36) + flake(985, 990, 24); };
const jolt = (x, y) => [[-300, -120, 200], [-310, 20, 180], [300, -120, -20], [312, 20, 0]].map(([a, b, r]) => G(`translate(${x + a} ${y + b}) rotate(${r})`, L("M0 0h62", "#fff", 15) + L("M0 0h62", "#FFC629", 7))).join("");
const actor = (mood, x, y, r = 0, k = 1.15) => G(`translate(${x} ${y}) rotate(${r}) scale(${k})`, me(mood), 'filter="url(#sh)"');

// ---------- result: a goofy monster that IS the card ----------
const cracks = "M-330 -250l60 40l-20 50l56 30M330 250l-70 -30l14 -50l-60 -24";
function monster(hot, face, score) {
  const f = hot ? "url(#mhot)" : "url(#mice)", d = hot ? "#7A0F0F" : "#17508F";
  let s = [-150, 150].map((x) => P(`M${x - 34} 440v96q-46 6 -46 44h118q4 -30 -8 -44v-96Z`, f, `stroke="${d}" stroke-width="10"`)).join("");
  s += hot ? P("M-372 60C-470 20 -500 -100 -470 -170M0 0", "none", `stroke="${d}" stroke-width="64" stroke-linecap="round"`) + L("M-372 60C-470 20 -500 -100 -470 -170", "#FF6A33", 46) + L("M372 60C470 20 500 -100 470 -170", d, 64) + L("M372 60C470 20 500 -100 470 -170", "#FF6A33", 46) : L("M-360 40C-440 90 -440 200 -400 250M360 40C440 90 440 200 400 250", d, 64) + L("M-360 40C-440 90 -440 200 -400 250M360 40C440 90 440 200 400 250", "#6CCBF5", 46);
  s += P("M-250 -430C-330 -440 -390 -380 -384 -290C-410 -120 -372 40 -392 220C-400 380 -330 462 -200 452C-60 474 80 446 214 458C340 458 404 372 388 230C404 60 372 -100 390 -280C394 -390 330 -446 230 -430C80 -452 -90 -418 -250 -430Z", f, `stroke="${d}" stroke-width="14"`);
  s += hot ? [-250, -120, 120, 250].map((x, i) => P(`M${x - 46} -424Q${x - 20 + (i % 2) * 20} -540 ${x + (i % 2 ? 26 : -22)} -560Q${x + 20} -500 ${x + 48} -424Z`, "#FFD23F", `stroke="${d}" stroke-width="10"`)).join("") : [-270, -150, 140, 260].map((x, i) => P(`M${x - 34} -426L${x} ${-520 - (i % 2) * 34}L${x + 34} -426Z`, "#EFFCFF", `stroke="${d}" stroke-width="9"`)).join("");
  for (const e of [-1, 1]) { const x = e * 98; s += C(x, -452, 78, "#fff", `stroke="${d}" stroke-width="12"`) + C(x + (hot ? e * -26 : 0), -452 + (hot ? (e > 0 ? 22 : -20) : 14), 28, "#1B0F1F") + C(x + (hot ? e * -26 : 0) + 9, -462 + (hot ? (e > 0 ? 22 : -20) : 14), 9, "#fff"); if (!hot) s += P(`M${x - 78} -452A78 78 0 0 1 ${x + 78} -452Z`, "#4FB4E8", `stroke="${d}" stroke-width="10"`); }
  // photo in a wobbly window
  const win = "M-292 -330C-120 -350 120 -318 292 -336C312 -160 288 0 300 118C120 138 -110 108 -298 126C-314 0 -286 -160 -292 -330Z";
  s += P(win, "#fff", `stroke="#fff" stroke-width="34" stroke-linejoin="round"`) + `<clipPath id="w${hot}"><path d="${win}"/></clipPath><g clip-path="url(#w${hot})">${P(win, hot ? "url(#sun)" : "url(#cold)")}${face}</g>` + P(win, "none", `stroke="${d}" stroke-width="10"`);
  s += hot ? P("M-250 178Q0 150 250 178Q230 262 0 270Q-230 262 -250 178Z", "#4A0B12", `stroke="${d}" stroke-width="10"`) + [-190, -110, -30, 50, 130].map((x, i) => P(`M${x} ${170 + (i === 0 ? 4 : 0)}h52l-26 48Z`, "#fff")).join("") : L("M-180 206q30 -26 60 0t60 0t60 0t60 0t60 0t60 0", d, 16);
  for (let i = 0; i < 5; i++) { const x = -262 + i * 92, on = i < Math.round(score / 20); s += hot || on ? G(`translate(${x} 352)`, on ? P(splat(46, 9, i, .6), "#FF2F4A", 'stroke="#fff" stroke-width="7"') + E(-8, -8, 10, 7, "#fff", 'opacity=".7"') : C(0, 0, 26, "#fff", 'opacity=".25"')) : flake(x, 352, 27); }
  return s;
}
const badge = (x, y, t, hot) => G(`translate(${x} ${y}) rotate(${hot ? 9 : -7})`, P(splat(150, 12, 2, .72), hot ? "#7A2BD6" : "#1E6FD0", 'stroke="#fff" stroke-width="12"') + num(0, 50, 148, t, 14), 'filter="url(#sh)"');
const again = () => G("translate(540 1356)", C(0, 0, 76, "#1FA774", 'stroke="#fff" stroke-width="9"') + L("M30 -22A37 37 0 1 0 37 10", "#fff", 13) + P("M44 -48V-8H4Z", "#fff"), 'filter="url(#sh)"');
const rays = (c) => Array.from({ length: 16 }, (_, i) => P("M540 800L" + [i * 22.5, i * 22.5 + 11].map((a) => `${540 + 1500 * Math.cos((a * Math.PI) / 180)} ${800 + 1500 * Math.sin((a * Math.PI) / 180)}`).join("L") + "Z", c, 'opacity=".16"')).join("");
const result = (hot, face, score) => R(0, 0, 1080, 1920, 0, hot ? "url(#sun)" : "url(#cold)") + rays("#fff") + (hot ? confetti(46, 60, 1880, 5) : Array.from({ length: 26 }, (_, i) => C((i * 211) % 1080, (i * 347) % 1900, 6 + (i % 4) * 4, "#fff", 'opacity=".6"')).join("")) + G("translate(540 752) rotate(" + (hot ? -4 : 0) + ") scale(.86)", monster(hot, face, score), 'filter="url(#sh)"') + badge(866, 962, score, hot) + again();

const F = (mood, r, extra, k = .72, y = -20) => G(`translate(0 ${y}) rotate(${r}) scale(${k})`, me(mood) + extra);
const onHead = G("translate(14 -318) scale(.74)", pigeon());
const feathers = feather(250, 480, 40, 1) + feather(800, 400, -60, .9) + feather(850, 1120, 120, .8, "#C7D0DF") + feather(236, 1090, -30, .8, "#C7D0DF");
const cell = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="620" viewBox="130 280 820 980">${booth(body, "")}</svg>`;
const S = {
  "1_hold_still": booth(actor("calm", 540, 760) + ring("#4CFF9A", 540, 750), display("3") + lamps(2) + tube(.06)),
  "2_surprise": booth(G("translate(556 800) rotate(-9) scale(1.12)", me("shock") + onHead, 'filter="url(#sh)"') + ring("#FF4B2B", 540, 750) + jolt(550, 780) + feathers, display("1") + lamps(0) + tube(.72)),
  "3_ruined": result(true, F("shock", -12, onHead, .65, -30), 87),
  "4_stone_face": result(false, F("calm", 0, onHead, .65, -30), 6),
};
const FOUR = [
  G("translate(540 800) rotate(-7) scale(1.1)", me("shock") + onHead) + feathers,
  G("translate(560 800) rotate(8) scale(1.1)", me("shock")) + G("translate(300 640)", pop()),
  G("translate(550 800) rotate(-5) scale(1.1)", me("laugh")) + G("translate(330 950) scale(.95)", tickle()),
  G("translate(740 700) rotate(-8) scale(1.0)", llama()) + G("translate(420 820) rotate(-10) scale(1.05)", me("shock")),
];
const svg = (x, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${(w * 16) / 9}" viewBox="0 0 1080 1920">${x}</svg>`;
module.exports = { me, MORE, num, splat, pigeon, feather, pop, balloon, tickle, llama, curtain, bulbs, flake, boom, monster, badge, again, rays, ring };
if (require.main === module) (async () => {
  const font = require("fs").readFileSync(__dirname + "/Rakkas-Regular.ttf").toString("base64"), b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, body, f) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<meta charset="utf-8"><style>@font-face{font-family:dg;src:url(data:font/ttf;base64,${font})}body{margin:0;background:#15151d}.r{display:flex;gap:16px}</style><svg width="0" height="0" style="position:absolute">${DEFS}${MORE}</svg><div class="r">${body}</div>`); await p.evaluate(() => document.fonts.load("40px dg", "3")); await p.screenshot({ path: `${OUT}/${f}.png` }); };
  for (const [n, x] of Object.entries(S)) await shot(1080, 1920, svg(x, 1080), n);
  await shot(4 * 520 + 48, 620, FOUR.map((x) => cell("", x)).join(""), "surprises");
  await shot(4 * 540 + 48, 960, Object.values(S).map((x) => svg(x, 540)).join(""), "all");
  await b.close();
})();
