// Drawing functions shared by make_assets.cjs (generated art, nothing from the internet).
const P = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`;
const L = (d, c, w, e = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const C = (x, y, r, f, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E = (x, y, a, b, f, e = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const R = (x, y, w, h, r, f, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const G = (t, body, e = "") => `<g transform="${t}" ${e}>${body}</g>`;
const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rg = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const DEFS = "<defs>" +
  lg("wall", [[0, "#10233F"], [1, "#24486B"]]) + lg("under", [[0, "#140B2E"], [1, "#2B1055"]]) + lg("wood", [[0, "#C9854A"], [0.25, "#9A5A2C"], [1, "#4E2A14"]]) +
  lg("suit", [[0, "#3B4A66"], [1, "#182238"]], 1, 1) + lg("bsuit", [[0, "#6A4F63"], [1, "#2E2030"]], 1, 1) + lg("tie", [[0, "#FF5A5F"], [1, "#B5172F"]]) +
  rg("skin", [[0, "#F4C7A1"], [0.7, "#E0A57A"], [1, "#B9774F"]], 0.42, 0.38, 0.68) + rg("bskin", [[0, "#E9B48F"], [0.75, "#CC8C66"], [1, "#9C6042"]], 0.4, 0.38, 0.68) +
  lg("hair", [[0, "#3B2A22"], [1, "#140D0A"]]) + lg("pant", [[0, "#2F3D5C"], [0.45, "#56688F"], [1, "#1B2540"]], 1, 0) + lg("sock", [[0, "#FFD23F"], [1, "#F08A00"]], 1, 0) +
  lg("shoe", [[0, "#FF7A7E"], [0.5, "#D7263D"], [1, "#7A0F22"]]) + lg("legskin", [[0, "#C98A62"], [0.45, "#F2C29C"], [1, "#A9684A"]], 1, 0) +
  lg("beamP", [[0, "#FF3DCB", 0.75], [1, "#FF3DCB", 0]]) + lg("beamC", [[0, "#22E3FF", 0.75], [1, "#22E3FF", 0]]) +
  rg("glow", [[0, "#FFE9A8", 0.9], [1, "#FFE9A8", 0]]) + rg("red", [[0.45, "#FF1F3D", 0], [1, "#FF1F3D", 0.75]], 0.5, 0.5, 0.72) + rg("gold", [[0, "#FFF3B0"], [0.5, "#FFC93C", 0.55], [1, "#FFC93C", 0]]) +
  `<filter id="blur"><feGaussianBlur stdDeviation="14"/></filter><filter id="drop" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity=".45"/></filter></defs>`;

// ---------- the player (stands in for the camera face) ----------
function hero(x, y, mood, s = 1, turn = 0) { // turn: how far the features have moved to the side, in pixels at s = 1
  const ink = "#2A1712";
  let f = P("M-62 140h124v90q-62 46 -124 0Z", "url(#skin)") + E(0, 190, 62, 20, "#8A4F33", 'opacity=".35"');
  f += E(-170, 6, 30, 48, "url(#skin)") + E(170, 6, 30, 48, "url(#skin)") + L("M-176 -10q-12 18 6 36M176 -10q12 18 -6 36", "#A8674A", 6);
  f += P("M-168 -40C-176 -215 176 -215 168 -40C172 80 104 196 0 198C-104 196 -172 80 -168 -40Z", "url(#skin)");
  f += P("M-148 52C-120 170 -50 192 0 192C50 192 120 170 148 52C130 116 80 112 46 96Q0 84 -46 96C-80 112 -130 116 -148 52Z", "#3B2318", 'opacity=".42"');
  f += P("M-176 -30C-200 -190 -90 -246 20 -236C130 -240 200 -160 176 -28C160 -92 140 -120 112 -136C40 -108 -70 -118 -118 -150C-150 -120 -166 -90 -176 -30Z", "url(#hair)") + L("M-110 -190Q-10 -232 100 -196M-60 -160Q30 -150 90 -172", "#6A4A3A", 9, 'opacity=".7"');
  const v = mood.up, up = mood === "dance" ? -26 : 0, brow = (sx) => v !== undefined ? L(`M${sx * 114} ${-50 - 14 * v}Q${sx * 78} ${-54 - 52 * v} ${sx * 34} ${-46 - 22 * v}`, ink, 20) : mood === "smile" ? L(`M${sx * 112} -44q${-sx * 36} -26 ${-sx * 76} -4`, ink, 19) : mood === "dance" ? L(`M${sx * 116} ${-52 + up}q${-sx * 40} -34 ${-sx * 82} -8`, ink, 20) : L(`M${sx * 114} -50L${sx * 34} -46`, ink, 20);
  const skull = f; f = brow(-1) + brow(1);
  for (const sx of [-1, 1]) {
    const ex = sx * 70;
    if (mood === "smile") f += L(`M${ex - 30} 6q30 -34 60 0`, ink, 12);
    else if (mood.lid !== undefined) { // eyelids: 0 open .. 1 shut
      const top = (-20 - 22 * v) * (1 - mood.lid) + 15 * mood.lid, low = 20 + 14 * v - 4 * mood.lid, id = `e${sx + 1}_${Math.round(v * 99)}_${Math.round(mood.lid * 99)}`;
      f += mood.lid > .95 ? L(`M${ex - 36} 2Q${ex} 32 ${ex + 36} 2`, ink, 11) + L(`M${ex - 24} 15l-7 11M${ex} 19v13M${ex + 24} 15l7 11`, ink, 6) :
        P(`M${ex - 38} 2Q${ex} ${-34 - 22 * v} ${ex + 38} 2Q${ex} ${top} ${ex - 38} 2Z`, "#C98D66", `opacity="${Math.min(1, mood.lid * 2)}"`) + `<clipPath id="${id}"><path d="M${ex - 34} 2Q${ex} ${top} ${ex + 34} 2Q${ex} ${low} ${ex - 34} 2Z"/></clipPath>` +
        P(`M${ex - 34} 2Q${ex} ${top} ${ex + 34} 2Q${ex} ${low} ${ex - 34} 2Z`, "#fff") + G("", C(ex, 3 + 3 * mood.lid, 16, "#5A3825") + C(ex, 3 + 3 * mood.lid, 8, "#140B07") + C(ex + 6, -4 + 3 * mood.lid, 5, "#fff"), `clip-path="url(#${id})"`) + L(`M${ex - 36} 2Q${ex} ${top - 3} ${ex + 36} 2`, ink, 8);
    }
    else f += P(`M${ex - 34} 2Q${ex} ${v !== undefined ? -20 - 22 * v : mood === "dance" ? -34 : -20} ${ex + 34} 2Q${ex} ${v !== undefined ? 20 + 14 * v : mood === "dance" ? 30 : 20} ${ex - 34} 2Z`, "#fff") + C(ex, 1, 16, "#5A3825") + C(ex, 1, 8, "#140B07") + C(ex + 6, -6, 5, "#fff") + L(`M${ex - 36} 2Q${ex} ${v !== undefined ? -24 - 22 * v : mood === "dance" ? -38 : -24} ${ex + 36} 2`, ink, 8);
  }
  f += P("M-4 -6C-6 30 -34 58 -26 72Q0 90 28 72C34 58 8 40 6 -6Z", "#C07F58", 'opacity=".55"') + L("M-24 74q24 14 50 0", "#9C5B3E", 6) + E(-4, 44, 9, 22, "#FFE0C4", 'opacity=".55"');
  if (mood === "smile") f += P("M-74 106Q0 136 74 106Q52 172 0 172Q-52 172 -74 106Z", "#5A1B20") + P("M-62 112Q0 132 62 112L54 130Q0 144 -54 130Z", "#fff") + E(-104, 66, 28, 18, "#FF7A6B", 'opacity=".45"') + E(104, 66, 28, 18, "#FF7A6B", 'opacity=".45"');
  else if (mood === "dance") f += L("M-36 128q18 -10 36 0q18 10 36 -2", "#8A3F38", 13) + P("M150 -92q26 38 0 52q-26 -14 0 -52Z", "#8EDCFF", 'stroke="#fff" stroke-width="4"') + P("M-158 -58q22 32 0 44q-22 -12 0 -44Z", "#8EDCFF", 'stroke="#fff" stroke-width="4"');
  else if (mood.open) f += E(0, 134, 34 + 8 * mood.open, 40 * mood.open, "#5A1B20", 'stroke="#8A3F38" stroke-width="9"') + E(0, 134 + 22 * mood.open, 22, 12 * mood.open, "#E8707A");
  else if (mood.grin) f += L("M-52 116Q0 158 52 116", "#8A3F38", 13);
  else f += L("M-42 126Q0 120 42 126", "#8A3F38", 13) + L("M-24 146q24 8 48 0", "#B9774F", 6);
  f = skull + G(`translate(${turn} 0)`, f);
  return G(`translate(${x} ${y}) scale(${s})`, f, 'filter="url(#drop)"');
}
function torso(x) {
  return G(`translate(${x} 0)`, P("M-300 1070C-300 860 -220 780 -90 752L0 800L90 752C220 780 300 860 300 1070Z", "url(#suit)") +
    P("M-90 750L0 800L90 750L56 900L0 850L-56 900Z", "#F4F6FA") + P("M-22 830h44l-10 34l30 150l-42 54l-42 -54l30 -150Z", "url(#tie)") +
    P("M-92 752L-150 800L-104 830L-140 862L-40 990L-52 870Z", "#44557A") + P("M92 752L150 800L104 830L140 862L40 990L52 870Z", "#34425F") + C(0, 1030, 0, "none"), 'filter="url(#drop)"');
}
function boss(mood, x = 880, y = 640) {
  const ink = "#2A1712";
  let f = P("M-230 440C-230 220 -150 150 -60 130L0 175L60 130C150 150 230 220 230 440Z", "url(#bsuit)") + P("M-62 130L0 178L62 130L36 262L0 214L-36 262Z", "#EFE7DA") + P("M-16 196h32l18 130l-34 40l-34 -40Z", "#2F7D6D");
  f += E(-124, 0, 22, 34, "url(#bskin)") + E(124, 0, 22, 34, "url(#bskin)") + P("M-122 -40C-126 -176 126 -176 122 -40C126 70 76 148 0 150C-76 148 -126 70 -122 -40Z", "url(#bskin)");
  f += P("M-124 -26C-150 -90 -124 -128 -96 -124C-104 -84 -108 -50 -110 -12Z", "#C9C4BD") + P("M124 -26C150 -90 124 -128 96 -124C104 -84 108 -50 110 -12Z", "#C9C4BD") + E(-30, -110, 46, 20, "#fff", 'opacity=".25"');
  const angry = mood === "angry";
  f += L(angry ? "M-92 -66L-22 -34M92 -66L22 -34" : mood === "sus" ? "M-88 -44L-26 -38M28 -62q34 -20 64 -4" : "M-88 -50q30 -14 62 -2M26 -52q32 -12 62 2", "#8D867D", 18);
  const lookx = mood === "sus" ? -13 : angry ? -10 : 0, looky = mood === "read" ? 12 : 0;
  for (const sx of [-48, 48]) f += E(sx, -6, 25, angry ? 22 : mood === "read" ? 9 : 17, "#fff") + C(sx + lookx, -6 + looky * 0.4, angry ? 9 : 8, ink) + R(sx - 40, -36, 80, 62, 24, "#BFE6FF", 'fill-opacity=".16" stroke="#1D1A22" stroke-width="9"');
  f += L("M-8 -12q8 -8 16 0", "#1D1A22", 8) + P("M-2 2C-6 30 -26 44 -16 56Q2 68 22 54C26 40 8 30 6 2Z", "#A8694A", 'opacity=".65"') + P("M0 66C-30 52 -66 62 -78 92C-48 82 -20 92 0 80C20 92 48 82 78 92C66 62 30 52 0 66Z", "#9B948A");
  f += angry ? E(0, 112, 40, 30, "#4A1018", 'stroke="#8A3F38" stroke-width="9"') + R(-24, 86, 48, 12, 4, "#fff") + L("M82 -128l20 20m0 -20l-20 20", "#FF2F4A", 10) : L("M-26 112q26 -6 52 0", "#8A3F38", 9);
  return G(`translate(${x} ${y})`, f, 'filter="url(#drop)"');
}
// ---------- giant legs ----------
// hip -> knee -> ankle; rolled suit trousers, bare shin, loud striped sock, shiny shoe
function leg(h, k, a, dir, ghost = 1) {
  const cap = (p, q, w, c) => L(`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`, c, w);
  const mid = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const ang = (Math.atan2(a[1] - k[1], a[0] - k[0]) * 180) / Math.PI - 90;
  let s = cap(h, k, 178, "#141B30") + cap(h, k, 160, "url(#pant)") + cap(k, a, 122, "#6E3F2A") + cap(k, a, 106, "url(#legskin)");
  s += cap(mid(h, k, 0.86), mid(h, k, 1.0), 188, "#8194BD") + cap(mid(h, k, 0.9), mid(h, k, 0.96), 188, "#56688F");
  const s0 = mid(k, a, 0.56);
  s += cap(s0, a, 118, "#3A2200") + cap(s0, a, 106, "url(#sock)");
  for (const t of [0.14, 0.4, 0.66]) s += L(`M${mid(s0, a, t)[0]} ${mid(s0, a, t)[1]}L${mid(s0, a, t + 0.08)[0]} ${mid(s0, a, t + 0.08)[1]}`, "#7B2FF7", 107, 'stroke-linecap="butt"');
  s += G(`translate(${a[0]} ${a[1]}) rotate(${ang}) scale(${dir} 1)`, P("M-66 -18C-70 40 -66 84 -40 92L170 92C224 90 226 30 172 18C110 6 82 -6 62 -34C30 -10 -30 -4 -66 -18Z", "url(#shoe)", 'stroke="#3A0710" stroke-width="9"') + R(-62, 82, 270, 28, 14, "#F7F2E8", 'stroke="#3A0710" stroke-width="7"') + L("M54 -6l44 20M38 12l44 22", "#fff", 10) + E(150, 44, 34, 13, "#fff", 'opacity=".55"'));
  return ghost < 1 ? G("translate(0 0)", s, `opacity="${ghost}"`) : G("translate(0 0)", s, 'filter="url(#drop)"');
}
const star = (x, y, r, f) => P("M" + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, k = i % 2 ? r * 0.28 : r; return `${x + k * Math.cos(a)} ${y + k * Math.sin(a)}`; }).join("L") + "Z", f);
const confetti = (n, y0, y1, seed) => Array.from({ length: n }, (_, i) => { const x = ((i * 197 + seed) % 1060) + 10, y = y0 + ((i * 331 + seed * 7) % (y1 - y0)); return G(`translate(${x} ${y}) rotate(${(i * 47) % 360})`, R(-14, -6, 28, 12, 4, ["#FF3DCB", "#22E3FF", "#FFD23F", "#7CFF6B"][i % 4])); }).join("");
// ---------- rooms ----------
function room(dim = 0) {
  let s = R(0, 0, 1080, 1100, 0, "url(#wall)");
  s += R(70, 250, 420, 400, 18, "#0A1830") + [0, 1, 2, 3, 4, 5].map((i) => R(90 + i * 66, 420 + ((i * 53) % 110), 50, 210 - ((i * 53) % 110), 4, "#132B4D") + [0, 1, 2].map((j) => R(100 + i * 66, 450 + ((i * 53) % 110) + j * 44, 12, 16, 2, "#FFD98A", 'opacity=".8"')).join("")).join("") + C(400, 330, 34, "#FFF0C2") + L("M280 250V650M70 450H490", "#35597F", 10) + R(70, 250, 420, 400, 18, "none", 'stroke="#4A7099" stroke-width="14"');
  s += R(640, 270, 350, 250, 12, "#E9EEF5", 'opacity=".92"') + L("M680 470l70 -60l60 30l90 -110l50 30", "#E5484D", 13) + [0, 1, 2].map((i) => R(690 + i * 60, 300 + i * 14, 36, 70 - i * 14, 4, "#3F74D1")).join("");
  s += E(540, 190, 420, 250, "url(#glow)", 'opacity=".35"');
  return s + (dim ? R(0, 0, 1080, 1100, 0, "#000", `opacity="${dim}"`) : "");
}
const floor = (party) => R(0, 1000, 1080, 920, 0, "url(#under)") +
  (party ? P("M120 1000L0 1800L470 1800Z", "url(#beamP)", 'opacity=".7"') + P("M960 1000L610 1800L1080 1800Z", "url(#beamC)", 'opacity=".7"') + E(540, 1720, 520, 150, "url(#glow)", 'opacity=".35"') : E(540, 1720, 470, 120, "#000", 'opacity=".35"')) +
  [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => L(`M${540 + (i - 4) * 90} 1540L${540 + (i - 4) * 300} 1920`, "#6B3FD1", 4, 'opacity=".55"')).join("") + L("M0 1620H1080M0 1760H1080", "#6B3FD1", 4, 'opacity=".55"');
const table = (y = 1000) => G(`translate(0 ${y - 1000})`, R(-30, 990, 1140, 88, 22, "url(#wood)") + R(-30, 990, 1140, 16, 8, "#F0B477", 'opacity=".8"') + L("M60 1034q200 -12 380 4M620 1050q200 -16 420 2", "#6E3B1C", 5, 'opacity=".5"') +
  R(150, 944, 190, 58, 8, "#F4F1EA") + L("M172 964h140M172 982h100", "#9AA4B5", 7) + R(760, 920, 74, 80, 14, "#E5484D") + L("M834 938q34 4 28 28q-6 20 -28 18", "#E5484D", 13) + L("M778 900q-12 -22 4 -40M812 900q-12 -22 4 -40", "#fff", 7, 'opacity=".5"'), 'filter="url(#drop)"');
// ---------- interface (inside the safe area, no words) ----------
const PINK = "#FF3DCB", CYAN = "#22E3FF", LX = 135, RX = 945, HY = 1325;
const foot = (x, y, r, f, m) => C(x, y, r, f, 'stroke="#fff" stroke-width="9"') + G(`translate(${x} ${y}) scale(${(m * r) / 70} ${r / 70}) rotate(-12)`, P("M-22 -38h30v36q34 4 36 22q2 16 -20 16h-46Z", "#fff") + R(-24, 36, 70, 10, 5, "#2A1712"));
const tapIcon = (x, y, f) => G(`translate(${x} ${y})`, P("M-10 6V-34q0 -14 13 -14t13 14V-4q34 2 38 18q2 26 -14 40h-44q-18 -14 -28 -36q6 -12 22 2Z", "#fff") + L("M-24 -48q27 -28 54 0", f, 8));
// two falling lanes + two thumb pads, everything inside y 230..1440
function lanes(notes, hit = [], faded = 1) {
  let s = "";
  for (const [x, c] of [[LX, PINK], [RX, CYAN]]) {
    s += R(x - 85, 290, 170, 1145, 85, "#0B0620", `opacity="${0.38 * faded}"`) + R(x - 85, 290, 170, 1145, 85, "none", `stroke="${c}" stroke-width="6" opacity="${0.75 * faded}"`);
    if (hit.includes(x)) s += E(x, HY, 190, 170, "url(#gold)") + R(x - 85, 700, 170, 620, 0, c, 'opacity=".22" filter="url(#blur)"');
    s += C(x, HY, 100, c, `opacity="${hit.includes(x) ? 0.9 : 0.3}"`) + C(x, HY, 100, "none", 'stroke="#fff" stroke-width="12"') + tapIcon(x, HY, "#fff");
  }
  for (const [side, y, pair] of notes) {
    if (pair) s += L(`M${LX + 70} ${y}H${RX - 70}`, "#FFD23F", 7, 'stroke-dasharray="4 26" opacity=".8"') + foot(LX, y, 70, "#FFB300", -1) + foot(RX, y, 70, "#FFB300", 1);
    else s += foot(side ? RX : LX, y, 70, side ? CYAN : PINK, side ? 1 : -1);
  }
  return s;
}
const eye = (x, y, open) => C(x, y, 34, open ? "#FF2F4A" : "#0B0620", 'stroke="#fff" stroke-width="6" opacity=".95"') + P(`M${x - 22} ${y}Q${x} ${y - 24} ${x + 22} ${y}Q${x} ${y + 24} ${x - 22} ${y}Z`, "#fff") + C(x, y, 8, "#2A1712");
const misses = (n) => [0, 1, 2].map((i) => eye(450 + i * 90, 320, i < n)).join("");
const timer = (w) => R(240, 238, 600, 30, 15, "#000", 'opacity=".45" stroke="#fff" stroke-width="4"') + R(246, 244, w, 18, 9, "#FFD23F");

module.exports = { P,L,C,E,R,G,DEFS,hero,torso,boss,leg,star,confetti,room,floor,table,lanes,misses,eye,foot,tapIcon,PINK,CYAN,LX,RX,HY };
