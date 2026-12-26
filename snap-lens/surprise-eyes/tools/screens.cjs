// Screens and preview film for the surprised eyes lens. The face is bent pixel by pixel, the way Liquify does it in Lens Studio (measured there). Run: node screens.cjs
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process"), { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs"), ROOT = path.join(__dirname, ".."), PRE = path.join(ROOT, "preview"), TMP = fs.mkdtempSync(path.join(os.tmpdir(), "eyes"));
execFileSync("npx", ["--no-install", "tsc", "--strict", "--target", "es2019", "--module", "commonjs", "--outDir", TMP, path.join(ROOT, "Assets", "Scripts", "Rules.ts")]);
const Q = require(path.join(TMP, "Rules.js")), INK = "#1B1F3B", YEL = "#FFD93D";
const MORE = `<defs><filter id="sh" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-opacity=".4"/></filter><filter id="soft"><feGaussianBlur stdDeviation="10"/></filter><linearGradient id="roomw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE6EA"/><stop offset="1" stop-color="#AEBFC6"/></linearGradient><radialGradient id="lampg"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient></defs>`;
const room = () => R(0, 0, 1080, 1920, 0, "url(#roomw)") + G("", R(50, 260, 230, 430, 10, "#F6F8F6") + R(72, 282, 186, 386, 4, "#A9D2EA") + R(820, 290, 220, 170, 8, "#7A6350") + R(834, 304, 192, 142, 4, "#E9D8B5") + C(930, 720, 190, "url(#lampg)") + R(-40, 1330, 1160, 760, 70, "#6E8791"), 'filter="url(#soft)"');
// the sample face: middle of the eyes, half the distance between them, mouth
const F = { x: 540, y: 760, s: 1.5 }, EYE = 70 * F.s, GAPX = 2 * EYE, MOUTH = F.y + 128 * F.s;
const person = (up) => G(`translate(0 ${F.y - 560 + 40}) translate(-54 -60) scale(1.1)`, torso(540).replace("M-300 1070C-300 860", "M-340 2400C-340 900").replace("300 860 300 1070Z", "340 900 340 2400Z")) + hero(F.x, F.y, { up }, F.s);
const bends = (k) => [[F.x - EYE, F.y - Q.REACH.eyeUp * GAPX, Q.REACH.eye * GAPX, k.left], [F.x + EYE, F.y - Q.REACH.eyeUp * GAPX, Q.REACH.eye * GAPX, k.right], [F.x, MOUTH, Q.REACH.mouth * GAPX, k.mouth], [F.x, F.y - Q.REACH.topUp * GAPX, Q.REACH.top * GAPX, k.top]];
// eyes and mouth first, then the whole upper half over them
const rays = (o) => o <= 0 ? "" : Array.from({ length: 9 }, (_, i) => { const a = (-160 + i * 17.5) * Math.PI / 180, r = 430 + 26 * o, l = i % 2 ? 60 : 88, c = Math.cos(a), s = Math.sin(a); const d = `M${F.x + c * r * .98} ${F.y - 30 + s * r * 1.02}L${F.x + c * (r + l)} ${F.y - 30 + s * (r + l) * 1.02}`; return L(d, INK, 26) + L(d, i % 2 ? "#fff" : YEL, 15); }).join("").replace(/^/, `<g opacity="${o}">`) + "</g>";
// the hint: a small face that raises its brows, no words
const hint = (u, y = 1330) => G(`translate(540 ${y})`, C(0, 0, 92, YEL, `stroke="#fff" stroke-width="10" filter="url(#sh)"`) + [-1, 1].map((k) => E(k * 32, 0, 13 + 9 * u, 15 + 11 * u, u > .3 ? "#fff" : INK, `stroke="${INK}" stroke-width="6"`) + C(k * 32, 0, 8, INK) + L(`M${k * 50} ${-30 - 14 * u}Q${k * 32} ${-38 - 26 * u} ${k * 15} ${-30 - 16 * u}`, INK, 10)).join("") + (u > .5 ? E(0, 48, 9, 11, INK) : L("M-22 46H22", INK, 9)) +
  [-1, 1].map((k) => { const d = `M${k * 146} ${26 - 22 * u}V${-34 - 22 * u}M${k * 146 - 24} ${-10 - 22 * u}L${k * 146} ${-36 - 22 * u}L${k * 146 + 24} ${-10 - 22 * u}`; return L(d, INK, 26, 'opacity=".55"') + L(d, "#fff", 14); }).join(""));
const S = [ // level = how far the face changed, up = the person's own brows
  { n: "1_start", up: 0, level: 0, over: hint(.9) }, { n: "2_half", up: .5, level: .5 }, { n: "3_full", up: 1, level: 1 },
  { n: "4_hold", up: 1, level: 1, held: 1.32 }, { n: "5_back", up: 0, level: -.12 },
];
module.exports = { bench, MORE, room, person, bends, rays, hint, F, EYE, GAPX, MOUTH, Q, INK, YEL };
// a page that draws the room and person, bends the face, then puts the flat pictures on top
async function bench(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<style>body{margin:0;background:#15151d}</style><canvas id="c"></canvas>`);
  await p.evaluate(() => { window.pic = async (svg) => { const i = new Image(); i.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); await i.decode(); return i; };
    window.shot = async ({ under, over, bends, w, type }) => { const h = Math.round(w * 16 / 9), k = w / 1080, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(await pic(under), 0, 0, w, h);
      for (const [X, Y, Rr, m] of bends) { if (Math.abs(m - 1) < .005) continue; const r = Rr * k, x0 = Math.floor(X * k - r), y0 = Math.floor(Y * k - r), n = Math.ceil(2 * r) + 1, s = g.getImageData(x0, y0, n, n), o = g.createImageData(n, n), q = (m - 1) / 2;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + x0 - X * k, dy = y + y0 - Y * k, t = (dx * dx + dy * dy) / (r * r), f = t < 1 ? Math.pow(Math.max(t, 1e-6), q) : 1, sx = Math.max(0, Math.min(n - 1.001, X * k + dx * f - x0)), sy = Math.max(0, Math.min(n - 1.001, Y * k + dy * f - y0)), ix = sx | 0, iy = sy | 0, u = sx - ix, v = sy - iy, a = 4 * (iy * n + ix), z = 4 * (y * n + x);
          for (let j = 0; j < 4; j++) o.data[z + j] = (s.data[a + j] * (1 - u) + s.data[a + 4 + j] * u) * (1 - v) + (s.data[a + 4 * n + j] * (1 - u) + s.data[a + 4 * n + 4 + j] * u) * v; }
        g.putImageData(o, x0, y0); }
      if (over) g.drawImage(await pic(over), 0, 0, w, h); return c.toDataURL(type || "image/png", .92).split(",")[1]; }; });
  const wrap = (x, w = 1080) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w * 16 / 9}" viewBox="0 0 1080 1920">${DEFS}${MORE}${x}</svg>`;
  const make = async (s, w, type) => { const k = Q.look(s.level, s.held || 0); return Buffer.from(await p.evaluate((a) => shot(a), { under: wrap(room() + person(s.up), w), over: wrap(s.top !== undefined ? s.top : rays(k.rays) + (s.over || ""), w), bends: bends(k), w, type }), "base64"); };
  return { p, make };
}
if (require.main === module) (async () => {
  const b = await chromium.launch(), { p, make } = await bench(b);
  fs.mkdirSync(path.join(PRE, "mockups"), { recursive: true });
  const urls = []; for (const s of S) { const f = await make(s, 1080); fs.writeFileSync(path.join(PRE, "mockups", s.n + ".png"), f); urls.push("data:image/png;base64," + f.toString("base64")); }
  await p.setViewportSize({ width: 5 * 432 + 56, height: 768 }); await p.setContent(`<style>body{margin:0;background:#15151d;display:flex;gap:14px}img{width:432px;height:768px}</style>${urls.map((u) => `<img src="${u}">`).join("")}`); await p.screenshot({ path: path.join(PRE, "mockups", "all.png") });
  await b.close();
})();
