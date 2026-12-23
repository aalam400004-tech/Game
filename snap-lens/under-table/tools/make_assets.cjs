// usage: tsc Assets/Scripts/Layout.ts --target es2019 --module commonjs --outDir <dir>; node tools/make_assets.cjs <dir>
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const A = require("./art.cjs");
const Y = require(path.resolve(process.argv[2], "Layout.js"));
const root = path.resolve(__dirname, "..");
const { P, L, C, E, R, G, DEFS, hero, torso, boss, leg, star, confetti, room, floor, table, eye, foot, tapIcon, PINK, CYAN } = A;

const txtless = {}; // name -> [viewBox box, svg body, scale, type]
const add = (n, bx, body, k = 0.5, type = "png") => (txtless[n] = [bx, body, k, type]);
const B = Y.ART, box = Y.box;
// one full-screen background, with extra painting above and below for tall phones
add("bg", box(0, -300, 1080, 2520), R(0, -300, 1080, 302, 0, "#10233F") + room() + floor(0) + R(0, 1918, 1080, 302, 0, "#2B1055"), 0.5, "jpeg");
add("party", box(0, 1000, 1080, 920), P("M120 1000L0 1800L470 1800Z", "url(#beamP)", 'opacity=".7"') + P("M960 1000L610 1800L1080 1800Z", "url(#beamC)", 'opacity=".7"') + confetti(46, 1090, 1900, 61), 0.4);
["read", "sus", "angry"].forEach((m) => add("boss_" + m, B.boss, boss(m, 772, 700)));
// the worker: hair, ears, neck and suit, with a clear oval where the player's face shows through
const H = Y.FACE_HOLE;
add("worker", B.worker, `<mask id="hole" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920"><rect width="1080" height="1920" fill="#fff"/>${E(H.cx, H.cy, H.rx, H.ry, "#000")}</mask><g mask="url(#hole)">${torso(410) + hero(410, 590, "calm", 0.95)}</g>`);
add("worker_face", box(H.cx - H.rx - 12, H.cy - H.ry - 12, H.rx * 2 + 24, H.ry * 2 + 24), hero(410, 590, "calm", 0.95));
add("sweat", box(0, 0, 60, 90), P("M30 8q30 42 0 66q-30 -24 0 -66Z", "#8EDCFF", 'stroke="#fff" stroke-width="5"'), 1);
add("table", box(-40, 970, 1160, 130), G("translate(0 0)", R(-30, 990, 1140, 88, 22, "url(#wood)") + R(-30, 990, 1140, 16, 8, "#F0B477", 'opacity=".8"') + L("M60 1034q200 -12 380 4M620 1050q200 -16 420 2", "#6E3B1C", 5, 'opacity=".5"')));
add("paper", box(140, 935, 210, 80), R(150, 944, 190, 58, 8, "#F4F1EA") + L("M172 964h140M172 982h100", "#9AA4B5", 7));
add("cup", box(740, 850, 140, 160), R(760, 920, 74, 80, 14, "#E5484D") + L("M834 938q34 4 28 28q-6 20 -28 18", "#E5484D", 13) + L("M778 900q-12 -22 4 -40M812 900q-12 -22 4 -40", "#fff", 7, 'opacity=".5"'));
// leg parts, drawn hanging straight down from their pivot (see Layout.LEG)
const seg = (x, y0, y1, w, c) => R(x - w / 2, y0 - w / 2, w, y1 - y0 + w, w / 2, c); // rects: gradients do not paint on straight strokes
add("thigh", box(0, 0, 220, 540), seg(110, 100, 420, 178, "#141B30") + seg(110, 100, 420, 160, "url(#pant)") + seg(110, 375, 420, 188, "#8194BD") + seg(110, 388, 408, 188, "#56688F"));
add("shin", box(0, 0, 220, 470), seg(110, 100, 370, 122, "#6E3F2A") + seg(110, 100, 370, 106, "url(#legskin)") + seg(110, 251, 370, 118, "#3A2200") + seg(110, 251, 370, 106, "url(#sock)") +
  [0.14, 0.4, 0.66].map((t) => `<path d="M110 ${251 + 119 * t}v10" stroke="#7B2FF7" stroke-width="107"/>`).join(""));
const shoe = P("M-66 -18C-70 40 -66 84 -40 92L170 92C224 90 226 30 172 18C110 6 82 -6 62 -34C30 -10 -30 -4 -66 -18Z", "url(#shoe)", 'stroke="#3A0710" stroke-width="9"') + R(-62, 82, 270, 28, 14, "#F7F2E8", 'stroke="#3A0710" stroke-width="7"') + L("M54 -6l44 20M38 12l44 22", "#fff", 10) + E(150, 44, 34, 13, "#fff", 'opacity=".55"');
add("shoeR", box(0, 0, 340, 210), G("translate(90 80)", shoe));
add("shoeL", box(0, 0, 340, 210), G("translate(250 80) scale(-1 1)", shoe));
for (const [n, c] of [["l", PINK], ["r", CYAN]]) {
  add("lane_" + n, box(0, 0, 170, 1145), R(0, 0, 170, 1145, 85, "#0B0620", 'opacity=".38"') + R(3, 3, 164, 1139, 82, "none", `stroke="${c}" stroke-width="6" opacity=".75"`), 0.5);
  add("note_" + n, box(0, 0, 150, 150), foot(75, 75, 70, c, n === "l" ? -1 : 1), 0.8);
  const pad = (hit) => (hit ? E(105, 105, 105, 105, "url(#gold)") : "") + C(105, 105, 96, c, `opacity="${hit ? 0.95 : 0.35}"`) + C(105, 105, 96, "none", 'stroke="#fff" stroke-width="12"') + tapIcon(105, 105, "#fff");
  add("pad_" + n, box(0, 0, 210, 210), pad(0), 0.75);
  add("pad_" + n + "_hit", box(0, 0, 210, 210), pad(1), 0.75);
}
add("note_pair", box(0, 0, 150, 150), foot(75, 75, 70, "#FFB300", 1), 0.8);
add("eye_off", box(0, 0, 76, 76), eye(38, 38, false), 1);
add("eye_on", box(0, 0, 76, 76), eye(38, 38, true), 1);
add("bar", box(0, 0, 600, 30), R(0, 0, 600, 30, 15, "#fff"), 0.5);
add("circle", box(0, 0, 200, 200), C(100, 100, 94, "#0B0620", 'opacity=".88" stroke="#FFD23F" stroke-width="10"'));
add("pill", box(0, 0, 380, 160), R(5, 5, 370, 150, 75, "#0B0620", 'opacity=".9" stroke="#FFD23F" stroke-width="10"'));
add("replay", box(440, 1230, 200, 200), C(540, 1330, 92, "#2FBF80", 'stroke="#fff" stroke-width="11"') + L("M584 1330a44 44 0 1 1 -22 -39", "#fff", 18) + P("M550 1262L600 1293L540 1318Z", "#fff"), 0.75);
add("alert", box(715, 310, 150, 250), G("translate(790 440) rotate(8)", P("M-32 -115h64l-13 158h-38Z", "#FF2F4A", 'stroke="#fff" stroke-width="10" stroke-linejoin="round"') + C(0, 82, 30, "#FF2F4A", 'stroke="#fff" stroke-width="10"')), 0.75);
add("red", box(0, 0, 1080, 1920), R(0, 0, 1080, 1920, 0, "url(#red)"), 0.125);
add("crown", box(235, 170, 370, 170), P("M270 320L245 215L350 270L420 180L490 270L595 215L570 320Z", "#FFC93C", 'stroke="#7A4B00" stroke-width="11" stroke-linejoin="round"') + C(420, 275, 17, "#FF3D6E"));
add("confetti", box(0, 200, 1080, 1720), confetti(90, 230, 1880, 13), 0.4);

// icon: the boss above the table, wild legs below
const icon = R(0, 0, 320, 320, 72, "url(#under)") +
  '<clipPath id="top"><path d="M0 72Q0 0 72 0H248Q320 0 320 72V152H0Z"/></clipPath>' +
  `<g clip-path="url(#top)">${R(0, 0, 320, 160, 0, "url(#wall)")}${G("translate(160 90) scale(.66)", boss("sus", 0, 0))}</g>` +
  G("translate(160 176) scale(.28) translate(-540 -1090)", leg([430, 1090], [230, 1330], [200, 1520], -1, 0.999) + leg([650, 1090], [880, 1290], [890, 1180], 1, 0.999)) +
  R(0, 140, 320, 34, 0, "url(#wood)") + R(0, 140, 320, 7, 0, "#F0B477");

(async () => {
  fs.rmSync(path.join(root, "Assets/Textures"), { recursive: true, force: true });
  fs.mkdirSync(path.join(root, "Assets/Textures"), { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (w, h, vb, body, file, type) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${DEFS}${body}</svg></body>`);
    await p.screenshot(type === "jpeg" ? { path: file, type, quality: 85 } : { path: file, omitBackground: true });
  };
  for (const [n, [bx, body, k, type]] of Object.entries(txtless))
    await shot(Math.round(bx.w * k), Math.round(bx.h * k), `${bx.x} ${bx.y} ${bx.w} ${bx.h}`, body, path.join(root, "Assets/Textures", n + (type === "jpeg" ? ".jpg" : ".png")), type);
  await shot(320, 320, "0 0 320 320", icon, path.join(root, "preview/icon.png"));
  // contact sheet of the pieces, for checking
  const dir = path.join(root, "Assets/Textures");
  const cells = fs.readdirSync(dir).sort().map((f) => `<figure style="margin:4px;width:150px;height:175px;text-align:center;font:12px sans-serif;color:#fff"><img style="max-width:150px;max-height:150px" src="data:image/${f.endsWith("jpg") ? "jpeg" : "png"};base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}"><br>${f}</figure>`).join("");
  await p.setViewportSize({ width: 1270, height: 400 });
  await p.setContent(`<body style="margin:0;background:#667;display:flex;flex-wrap:wrap">${cells}</body>`);
  await p.screenshot({ path: "/tmp/desk/sheet.png", fullPage: true });
  await b.close();
})();
