// Cuts every picture of the lens into transparent PNGs and writes ../Assets/Scripts/Layout.ts. Run: node make_assets.cjs
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS } = require("./lib.cjs"), S = require("./screens.cjs");
const OUT = path.join(__dirname, "..", "Assets", "Textures");
const HOT = "translate(540 752) rotate(-4) scale(.86)", ICE = "translate(540 752) scale(.86)";
const WIN = "M-292 -330C-120 -350 120 -318 292 -336C312 -160 288 0 300 118C120 138 -110 108 -298 126C-314 0 -286 -160 -292 -330Z";
const hole = (id, t, body) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="#fff"/><path d="${WIN}" transform="${t}" fill="#000"/></mask><g mask="url(#${id})">${body}</g>`;
const steel = C(540, 1336, 104, "url(#steel)", 'stroke="#7A4A1E" stroke-width="7"') + C(540, 1336, 84, "#2B0B3F") + C(540, 1336, 84, "url(#halo)", 'opacity=".35"');
const X0 = -260, WD = 1600;
const panel = R(X0 - 40, 1240, WD + 80, 720, 40, "url(#panel)") + R(X0 - 40, 1240, WD + 80, 16, 8, "#FFF6E2") + [-200, 60, 1020, 1280].map((x) => C(x, 1296, 14, "url(#steel)", 'stroke="#7A4A1E" stroke-width="4"')).join("") + R(250, 1560, 580, 40, 20, "#3A1E10") + R(270, 1572, 540, 14, 7, "#120804") + steel;
const lamp = (on) => (on ? C(0, 0, 70, "url(#halo)") : "") + C(0, 0, 32, on ? "url(#bulb)" : "#7A5A44", 'stroke="#5A3414" stroke-width="7"');
const valance = P("M-360 0H1440V150" + "q-90 100 -180 0".repeat(10) + "Z", "url(#valance)", 'filter="url(#sh)"') + Array.from({ length: 21 }, (_, i) => C(-260 + i * 80, i % 2 ? 228 : 206, 46, "url(#halo)") + C(-260 + i * 80, i % 2 ? 228 : 206, 17, "url(#bulb)")).join("");
const curtain = R(X0, 0, 270, 1920, 0, "url(#velvet)") + S.curtain(1);
const wide = (g) => R(X0, 0, WD, 1920, 0, g) + S.rays("#fff");
const burst = P(S.splat(150, 13, 1, .5), "#FFF3B0", 'opacity=".95"') + P(S.splat(112, 11, 4, .5), "#FFC629");
// name: [x, y, w, h, svg, quality scale]  box in screen pixels (1080x1920), origin top left
const A = {
  curtain_left: [X0, 0, 500, 1920, curtain, .4], valance: [X0, 0, WD, 280, valance, .6], panel: [X0, 1210, WD, 710, panel, .5],
  ring_ok: [290, 450, 500, 600, S.ring("#4CFF9A", 540, 750), .6], ring_bad: [290, 450, 500, 600, S.ring("#FF4B2B", 540, 750), .6],
  lamp_on: [-72, -72, 144, 144, lamp(1), 1], lamp_off: [-72, -72, 144, 144, lamp(0), 1],
  tube: [915, 370, 140, 670, R(956, 460, 58, 500, 29, "#1B0B2A", 'opacity=".75" stroke="#fff" stroke-width="7"') + S.boom(985, 430, 36) + S.flake(985, 990, 24), .8],
  tube_fill: [0, 0, 40, 40, C(20, 20, 20, "#fff"), 1],
  pigeon: [-190, -210, 450, 370, S.pigeon(), 1], feather: [-50, -80, 100, 180, S.feather(0, 0, 0, 1), 1],
  balloon: [-150, -175, 300, 370, E(0, 0, 138, 164, "url(#ball)") + P("M-18 160h36l12 26h-60Z", "#B80F55") + E(-48, -66, 26, 44, "#fff", 'opacity=".55" transform="rotate(24 -48 -66)"'), .9],
  string: [-50, -10, 100, 270, L("M0 0q-40 80 10 130q40 50 -10 100", "#fff", 7), 1], burst: [-180, -180, 360, 360, burst, .9], shard: [-50, -45, 100, 90, P("M-40 -16Q0 -44 42 -12Q20 6 34 28Q-6 16 -34 26Q-20 4 -40 -16Z", "url(#ball)"), 1], tickle: [-250, -250, 500, 440, S.tickle(), .8], llama: [-170, -310, 390, 1030, S.llama(), .75],
  monster_hot: [60, 220, 960, 1080, hole("mh", HOT, G(HOT, S.monster(true, "", 0), 'filter="url(#sh)"')), .85],
  monster_ice: [60, 220, 960, 1080, hole("mi", ICE, G(ICE, S.monster(false, "", 0).split('<circle cx="-262"')[0], 'filter="url(#sh)"')), .85],
  mark_hot: [-60, -60, 120, 120, P(S.splat(46, 9, 2, .6), "#FF2F4A", 'stroke="#fff" stroke-width="7"') + E(-8, -8, 10, 7, "#fff", 'opacity=".7"'), 1], mark_ice: [-60, -60, 120, 120, S.flake(0, 0, 27), 1],
  badge_hot: [-180, -180, 360, 360, G("rotate(9)", P(S.splat(150, 12, 2, .72), "#7A2BD6", 'stroke="#fff" stroke-width="12"'), 'filter="url(#sh)"'), .8], badge_ice: [-180, -180, 360, 360, G("rotate(-7)", P(S.splat(150, 12, 2, .72), "#1E6FD0", 'stroke="#fff" stroke-width="12"'), 'filter="url(#sh)"'), .8],
  again: [430, 1246, 220, 220, S.again(), 1],
  bg_hot: [X0, 0, WD, 1920, wide("url(#sun)"), .32], bg_ice: [X0, 0, WD, 1920, wide("url(#cold)"), .32],
  confetti: [0, 0, 40, 20, R(2, 2, 36, 16, 5, "#fff"), 1], flash: [0, 0, 8, 8, R(0, 0, 8, 8, 0, "#fff"), 1],
};
for (let d = 0; d < 10; d++) A["n" + d] = [-60, -80, 120, 160, S.num(0, 50, 148, d, 14), 1];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (f.endsWith(".png")) fs.unlinkSync(path.join(OUT, f));
  const font = fs.readFileSync(__dirname + "/Rakkas-Regular.ttf").toString("base64"), b = await chromium.launch(), p = await b.newPage(); let adv = {};
  const draw = async (w, h, box, body, file, clear = true) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<meta charset="utf-8"><style>@font-face{font-family:dg;src:url(data:font/ttf;base64,${font})}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${DEFS}${S.MORE}${body}</svg>`);
    await p.evaluate(() => document.fonts.load("40px dg", "3")); await p.screenshot({ path: file, omitBackground: clear });
  };
  for (const [n, [x, y, w, h, s, k]] of Object.entries(A)) await draw(Math.round(w * k), Math.round(h * k), `${x} ${y} ${w} ${h}`, s, path.join(OUT, n + ".png"));
  adv = await p.evaluate(async (f) => { const ff = new FontFace("dg", `url(data:font/ttf;base64,${f})`); await ff.load(); document.fonts.add(ff); const c = document.createElement("canvas").getContext("2d"); c.font = "148px dg"; return [..."0123456789"].map((d) => Math.round(c.measureText(d).width)); }, font);
  await draw(320, 320, "0 0 1080 1080", R(0, 0, 1080, 1080, 0, "url(#sun)") + G("translate(0 -260)", S.rays("#fff")) + G("translate(540 600) rotate(-5) scale(.98)", S.monster(true, G("translate(0 -58) scale(.84)", require("./screens.cjs").me("shock")), 87)), path.join(__dirname, "..", "preview", "icon.png"), false);
  await b.close();
  const boxes = Object.entries(A).map(([n, [x, y, w, h]]) => `    ${n}: [${x}, ${y}, ${w}, ${h}],`).join("\n");
  fs.writeFileSync(path.join(OUT, "..", "Scripts", "Layout.ts"), `// Generated by tools/make_assets.cjs. Screen pixels on 1080x1920, origin top left, y down.
// BOX: [left, top, width, height]. Boxes with a negative corner are sprites: that corner is relative to the point where the sprite is placed (AT or the face).
export const BOX: { [name: string]: number[] } = {
${boxes}
};
/** Where the sprites go when they are not attached to the face: [x, y] */
export const AT = {
    lamps: [[270, 1336], [360, 1336], [720, 1336], [810, 1336]],
    count: [540, 1336],
    badge: [866, 962],
    marks: [0, 1, 2, 3, 4].map((i) => [-262 + i * 92, 352]), // inside the monster: multiply by .86, turn -4 degrees for the hot one, add monster
    monster: [540, 752],
    photo: [540, 660], // middle of the photo window; the photo lies BEHIND the monster, whose picture has a real hole
    photoSize: [540, 540], // covers the hole on both monsters, hidden under the frame elsewhere
};
/**
 * Sprites that follow the face. Unit = face width (ear to ear); origin = face centre; y down; turn in degrees, clockwise.
 * [x, y] is the middle of the picture, w its width (keep the picture's own proportions). Everything turns with the head except the llama.
 */
export const ON_FACE = {
    pigeon: { x: .12, y: -1.02, w: 1.01, turn: 0 },
    feathers: [[-.8, -.77], [.62, -.99], [.75, .81], [-.84, .73]].map((p) => ({ x: p[0], y: p[1], w: .28, turn: p[0] * 60 })), // starting points; they drift down and swing
    balloon: { x: -.72, y: -.41, w: .83, turn: 0 },
    balloonString: { x: -.72, y: .39, w: .28, turn: 0 },
    burst: { x: -.72, y: -.44, w: .99, turn: 0 },
    popString: { x: -.72, y: .02, w: .28, turn: 0 },
    shards: [[-150, -70, 20], [130, -110, -30], [170, 40, 60], [-120, 96, 200], [40, 150, 120], [-20, -170, 80]].map((p) => ({ x: -.72 + p[0] * .00317, y: -.44 + p[1] * .00317, w: .32, turn: p[2] })), // fly outwards from the burst
    tickle: { x: -.61, y: .33, w: 1.31, turn: 0 },
    llama: { x: 1.0, y: .25, w: 1.12, turn: -8 },
};
/** The rising bar inside the tube: left, bottom, width, full height; colour by value */
export const TUBE = { left: 965, bottom: 954, width: 40, height: 488 };
/** Width of each digit at the size of n0..n9 (148 px); scale the pictures for the countdown (138/148) */
export const DIGIT_WIDTH = [${adv.join(", ")}];
/** The safe area: nothing to tap or read outside it */
export const SAFE = { top: 230, bottom: 1440 };
`);
})();
