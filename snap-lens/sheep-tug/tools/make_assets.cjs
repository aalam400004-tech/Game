// Draws the pictures and the icon. (Screens: tools/preview.cjs) No words anywhere.
// usage: node tools/make_assets.cjs
const path = require("path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const OUT = path.join(root, "Assets/Textures");
const C = { ink: "#232447", wool: "#FFF9F0", skin: "#3D3550", rope: "#D89B4A", ropeDark: "#8F5E22", red: "#FF4D5E", green: "#2FD184", gold: "#FFC93C" };
const S = 0.75;

const svg = (w, h, body, sw = w, sh = h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// sheep, 300x300, faces right
function sheep(mood) {
  const puffs = [[90, 170, 58], [140, 140, 66], [195, 165, 58], [170, 210, 62], [110, 215, 60], [62, 205, 40]];
  let s = [95, 130, 170, 205].map((x) => line(`M${x} 235L${x - 18} 286`, C.skin, 22)).join("");
  s += puffs.map(([x, y, r]) => circle(x, y, r + 7, C.ink)).join("") + puffs.map(([x, y, r]) => circle(x, y, r, C.wool)).join("");
  s += `<ellipse cx="206" cy="92" rx="16" ry="34" fill="${C.skin}" transform="rotate(-50 206 92)"/><ellipse cx="222" cy="135" rx="58" ry="66" fill="${C.skin}" stroke="${C.ink}" stroke-width="7"/>`;
  s += circle(196, 82, 24, C.wool) + circle(226, 72, 28, C.wool) + circle(254, 86, 22, C.wool);
  if (mood === "lose") s += [200, 246].map((x) => line(`M${x - 11} 112l22 22M${x + 11} 112l-22 22`, "#fff", 7)).join("") + line("M200 172q11 -12 22 0t22 0", "#fff", 7);
  else {
    s += [202, 246].map((x) => circle(x, 124, 17, "#fff") + circle(x + 4, 126, 8, C.ink)).join("");
    if (mood === "pull") s += line("M184 100L214 110M266 100L236 110", "#fff", 8) + `<rect x="200" y="158" width="48" height="20" rx="8" fill="#fff"/>` + line("M216 160v16M232 160v16", C.ink, 3);
    else s += `<path d="M196 156Q224 204 254 156Z" fill="${C.red}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`;
  }
  return s;
}
const lips = (open) => open
  ? `<ellipse cx="100" cy="100" rx="72" ry="66" fill="${C.ink}" stroke="${C.red}" stroke-width="24"/><ellipse cx="100" cy="134" rx="34" ry="18" fill="#FF8A95"/>`
  : `<path d="M22 100Q60 55 100 82Q140 55 178 100Q140 145 100 145Q60 145 22 100Z" fill="${C.red}" stroke="#fff" stroke-width="8"/>` + line("M26 100Q100 118 174 100", C.ink, 8);
const grip = (c) => `<rect x="8" y="8" width="234" height="154" rx="77" fill="${c}" stroke="#fff" stroke-width="10"/><g transform="translate(65 25) scale(.6)">${lips(true)}</g>`;
const crown = `<path d="M30 150L18 45L80 90L130 18L180 90L242 45L230 150Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>` +
  circle(18, 42, 16, C.red) + circle(130, 18, 16, C.red) + circle(242, 42, 16, C.red);
const rope = `<rect y="8" width="1400" height="34" rx="17" fill="${C.rope}" stroke="${C.ropeDark}" stroke-width="6"/>` +
  Array.from({ length: 38 }, (_, i) => line(`M${20 + i * 36} 40L${44 + i * 36} 10`, C.ropeDark, 6)).join("");

const P = { // name -> [w, h, body]
  rope: [1400, 50, rope],
  knot: [100, 150, `<path d="M50 55L84 145L50 122L16 145Z" fill="${C.red}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>` + circle(50, 40, 32, C.red, 'stroke="#fff" stroke-width="7"')],
  goal: [16, 120, `<rect width="16" height="120" rx="8" fill="#fff" opacity=".8"/>`],
  sheep_pull: [300, 300, sheep("pull")], sheep_win: [300, 300, sheep("win")], sheep_lose: [300, 300, sheep("lose")],
  grip_me: [250, 170, grip(C.green)], grip_friend: [250, 170, grip("#8B6CFF")],
  hint_0: [200, 200, lips(false)], hint_1: [200, 200, lips(true)],
  crown: [260, 180, crown],
  bar: [600, 30, `<rect width="600" height="30" rx="15" fill="#fff"/>`],
  pill: [500, 150, `<rect x="6" y="6" width="488" height="138" rx="69" fill="${C.ink}" opacity=".9" stroke="#fff" stroke-width="8"/><g transform="translate(40 25) scale(.5)">${lips(true)}</g>`],
  replay: [150, 150, circle(75, 75, 68, C.green, 'stroke="#fff" stroke-width="9"') + line("M108 75A33 33 0 1 1 92 47", C.ink, 15) + `<path d="M82 24L116 49L78 63Z" fill="${C.ink}"/>`],
};

// digits as pictures: no font slot needed in Lens Studio
for (let c = 0; c < 10; c++) P["d" + c] = [120, 160, `<text x="60" y="137" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="175"
  text-anchor="middle" fill="#fff" stroke="${C.ink}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">${c}</text>`];

const icon = svg(320, 320, `<rect width="320" height="320" rx="72" fill="#4AB8E8"/><g transform="translate(-8 12) scale(.86)">${sheep("pull")}</g>` +
  `<g transform="translate(150 168) scale(.13 1)">${rope}</g><g transform="translate(212 118) scale(.52)">${lips(true)}</g>`);

(async () => {
  const b = await chromium.launch(), page = await b.newPage();
  const shot = async (w, h, body, file) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<body style="margin:0">${body}</body>`);
    await page.screenshot({ path: file, omitBackground: true });
  };
  for (const [n, [w, h, body]] of Object.entries(P)) {
    const f = path.join(OUT, n + ".png");
    await shot(Math.round(w * S), Math.round(h * S), svg(w, h, body, w * S, h * S), f);
  }
  await shot(320, 320, icon, path.join(root, "preview/icon.png"));

  await b.close();
})();
