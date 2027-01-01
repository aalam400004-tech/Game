// Draws and cuts the pictures, writes ../Assets/Scripts/Layout.ts, then plays the game with the real Rules.ts and Rig.ts and makes the screens, the icon and a film FROM the cut files.
// First things.py (tools/render has its pictures) and make_audio.py, then: node make_assets.cjs [stills]   (PY = a python with imagequant and pillow)
const fs = require("fs"), path = require("path"), os = require("os"), { spawn, execFileSync } = require("child_process"), { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS, hero, torso } = require("./lib.cjs"), W = require("./walks.cjs"), { INK, PINK, BLUE, GREEN, YEL } = W, PY = process.env.PY || "python3";
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "Assets", "Textures"), PRE = path.join(ROOT, "preview"), AUD = path.join(ROOT, "Assets", "Audio"), JS = fs.mkdtempSync(path.join(os.tmpdir(), "dd"));
execFileSync("npx", ["--no-install", "tsc", "--strict", "--target", "es2019", "--module", "commonjs", "--outDir", JS, ...["Rules", "Rig"].map((n) => path.join(ROOT, "Assets", "Scripts", n + ".ts"))]);
const Q = require(path.join(JS, "Rules.js")), Rig = require(path.join(JS, "Rig.js")), uri = (f, t = "image/png") => `data:${t};base64,` + fs.readFileSync(f).toString("base64"), sq = (r) => [-r, -r, 2 * r, 2 * r], ORANGE = "#FF8A1F";
const CSS = `<style>@font-face{font-family:Q;src:url(${uri(path.join(ROOT, "Assets", "Fonts", "QamoosTajawal-ExtraBold.ttf"), "font/ttf")})}text{font-family:Q}body{margin:0}svg{display:block}</style>`;
const SH = 'filter="url(#sh)"', SHOE = "M-34 -22C-40 6 -38 26 -26 32H70C92 30 90 0 62 -6C34 -10 24 -22 14 -34C2 -20 -22 -16 -34 -22Z", shoe = P(SHOE, "#fff", 'stroke="#fff" stroke-width="16" stroke-linejoin="round"') + P(SHOE, "url(#shoeR)", `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`) + R(-32, 24, 116, 16, 8, "#fff", `stroke="${INK}" stroke-width="6"`) + L("M22 -18l18 -10M36 -8l16 -12", "#fff", 7);
const round = (f, icon) => C(0, 0, 66, f, `stroke="#fff" stroke-width="9" ${SH}`) + icon, CUP = P("M-24 -32H24V-8Q24 16 0 16Q-24 16 -24 -8Z", "#fff") + L("M-26 -24h-14q0 24 18 26M26 -24h14q0 24 -18 26M0 14v14M-18 32h36", "#fff", 8), AGAIN = L("M26 -16A30 30 0 1 0 30 6", "#fff", 12) + P("M34 -36V-6H6Z", "#fff");
const PAGE = [110, 990, 860, 420], DRAW = { x: 120, y: 1010, w: 840, h: 390, pixel: 2 }, MORE = W.MORE + `<defs><linearGradient id="gild" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0A0"/><stop offset=".5" stop-color="#FFC52E"/><stop offset="1" stop-color="#F29A12"/></linearGradient><linearGradient id="pap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F1F4FB"/></linearGradient></defs>`;
const lines = (x, y, w, h) => Array.from({ length: Math.floor(h / 48) }, (_, i) => L(`M${x + 14} ${y + 52 + i * 48}H${x + w - 14}`, "#BFD4F5", 3)).join("") + L(`M${x + 74} ${y + 6}V${y + h - 6}`, "#FFA3B8", 4), rings = (x, y, w, n) => Array.from({ length: n }, (_, i) => { const X = x + 50 + i * (w - 100) / (n - 1); return C(X, y + 20, 9, "#5A6180") + L(`M${X} ${y + 18}V${y - 16}`, "#C9CFDD", 10) + L(`M${X - 2} ${y + 14}V${y - 14}`, "#fff", 3); }).join("");
const sheet = ([x, y, w, h], n) => R(x, y, w, h, 26, "url(#pap)", SH) + lines(x, y, w, h) + rings(x, y, w, n);
const thing = (n, [a, b, c, d], k, x0) => [-(c - a) * k / 2 - 8, -(d - b) * k - 6, (c - a) * k + 16, (d - b) * k + 16, `<image href="${uri(path.join(__dirname, "render", n + ".png"))}" x="${(-(a + c) / 2) * k}" y="${-d * k + 4}" width="${512 * k}" height="${512 * k}"/>`, 1.6];
const crown = P("M-60 40L-72 -36L-32 2L0 -58L32 2L72 -36L60 40Z", "url(#gild)", `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`) + C(0, 18, 11, PINK) + C(-34, 20, 8, BLUE) + C(34, 20, 8, BLUE) + [[-72, -40], [0, -62], [72, -40]].map(([x, y]) => C(x, y, 9, "#FFE88A", `stroke="${INK}" stroke-width="5"`)).join("");
const CARD = [-440, -125, 880, 250];
// name: [x, y, w, h, svg, quality]. The box is relative to the point where the picture is placed.
const A = {
  eye: [-52, -58, 104, 116, E(0, 0, 41, 47, "#fff", `stroke="${INK}" stroke-width="9"`), 1.1], pupil: [-22, -22, 44, 44, C(0, 0, 19, INK) + C(7, -8, 7, "#fff"), 1.1], eye_closed: [-46, -34, 92, 56, L("M-28 4q28 -30 56 0", "#fff", 26) + L("M-28 4q28 -30 56 0", INK, 13), 1.1],
  eye_hurt: [-46, -46, 92, 92, L("M-24 -24L24 24M24 -24L-24 24", "#fff", 30) + L("M-24 -24L24 24M24 -24L-24 24", INK, 14), 1.1],
  limb_edge: [-17, -17, 88, 34, L("M0 0H54", "#fff", 34), 1], limb_ink: [-17, -17, 88, 34, L("M0 0H54", INK, 17), 1], shoe: [-52, -50, 150, 104, shoe, 1.1],
  pencil: thing("pencil", [138, 31, 377, 463], .272), eraser: thing("eraser", [35, 155, 478, 391], .305), pins: thing("pins", [39, 98, 477, 428], .28), versus: [-80, -84, 160, 168, `<image href="${uri(path.join(__dirname, "render", "versus.png"))}" x="-95" y="-102" width="190" height="190"/>`, 1.5],
  page: [PAGE[0] - 24, PAGE[1] - 40, PAGE[2] + 48, PAGE[3] + 76, sheet(PAGE, 12), 1], hand: [-130, -50, 330, 360, W.finger(0, 0), .8],
  spark: [...sq(52), W.spark(0, 0, 46), 1], dust: [...sq(24), C(0, 0, 20, "#fff", 'opacity=".8"'), 1], bang: [...sq(110), W.spark(0, 0, 100, YEL) + G("rotate(45)", W.spark(0, 0, 66, ORANGE)), 1],
  btn_draw: [...sq(86), round(PINK, G("scale(1.15)", W.PEN)), 1.1], btn_again: [...sq(86), round(GREEN, AGAIN), 1.1], btn_board: [...sq(86), round("#8A4DFF", CUP), 1.1],
  card: [CARD[0] - 24, CARD[1] - 44, CARD[2] + 48, CARD[3] + 76, sheet(CARD, 12), .9], who: [-90, -100, 180, 200, L("M-52 86Q-56 20 0 20Q56 20 52 86ZM0 -84A46 46 0 1 1 -1 -84", "#8C95B5", 9, 'stroke-dasharray="20 15"') + `<text x="0" y="74" font-size="0"></text>`, 1.1], crown: [-90, -84, 180, 140, crown, 1],
  mouth: [-180, -110, 360, 220, C(0, 0, 92, "#FFD23F", `stroke="#fff" stroke-width="9" ${SH}`) + [-1, 1].map((s) => C(s * 32, -22, 13, INK) + C(s * 32 + 4, -27, 4, "#fff")).join("") + E(0, 36, 26, 32, "#7A1530") + E(0, 54, 16, 11, "#FF7C93") + [-1, 1].map((s) => G(`translate(${s * 138} 0)`, P("M0 -46L34 -4H14V38H-14V-4H-34Z", "#fff", SH))).join(""), .9],
};
const TRACK = { bands: [PINK, YEL, GREEN, BLUE], band: 11, edge: 7 }, CARD_AT = { y: 1185, me: -300, score: -95, versus: 95, who: 290, size: 190 }, BUTTONS = { draw: [300, 1366, 76], again: [540, 1366, 76], board: [780, 1366, 76] }, SCORE = { y: 1290, size: 170 };
// three ready-made figures, also the ones in the screens: lines on the page from its middle
const READY = [
  ["M-120 120C-190 20 -130 -90 0 -96C130 -90 190 20 120 120C60 152 -60 152 -120 120Z", "M-104 -52L-134 -150L-44 -92M104 -52L134 -150L44 -92", "M134 84C214 90 236 20 196 -24", "M-60 62Q0 110 60 62"],
  ["M-196 6C-150 -104 20 -146 112 -34C132 -8 150 -4 208 -78C222 -22 218 44 200 92C158 40 140 26 114 40C30 134 -140 122 -196 6Z", "M-20 -96C-6 -156 46 -166 74 -116", "M0 -40C30 -8 26 30 -4 58M50 -38C76 -8 74 26 48 50"],
  ["M0 -150L44 -52L160 -44L72 32L102 140L0 84L-102 140L-72 32L-160 -44L-44 -52Z", "M-30 46Q0 74 30 46"]];
const LINE = [PINK, BLUE, ORANGE, GREEN], PEN = { ink: 11, edge: 19 };
(async () => {
  for (const d of [OUT, PRE]) fs.mkdirSync(d, { recursive: true });
  const b = await chromium.launch(), pages = await Promise.all([0, 1, 2, 3].map(() => b.newPage())), p0 = pages[0], defs = DEFS + MORE;
  const cut = async (w, h, box, body, file, clear = true, page = p0) => { await page.setViewportSize({ width: w, height: h }); await page.setContent(`${CSS}<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${defs}${body}</svg>`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(80); await page.screenshot({ path: file, omitBackground: clear }); };
  const jobs = Object.entries(A); await Promise.all(pages.map(async (pg) => { for (let j; (j = jobs.shift());) { const [n, [x, y, w, h, s, k]] = j; await cut(Math.round(w * k), Math.round(h * k), `${x} ${y} ${w} ${h}`, s, path.join(OUT, n + ".png"), true, pg); } }));
  execFileSync(PY, [path.join(__dirname, "pack_art.py"), ...Object.keys(A).map((n) => path.join(OUT, n + ".png"))]);
  const dots = await p0.evaluate((all) => all.map((f) => f.map((d) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); return d.split("M").slice(1).map((s) => { e.setAttribute("d", "M" + s); const n = Math.max(2, Math.ceil(e.getTotalLength() / 22)); return Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength(i * e.getTotalLength() / n); return [Math.round(q.x), Math.round(q.y)]; }); }); })), READY);
  fs.writeFileSync(path.join(ROOT, "Assets", "Scripts", "Layout.ts"), `// Generated by tools/make_assets.cjs. Screen pixels on 1080x1920, origin top left, y down.
/** The pictures: [left, top, width, height] in pixels, from the point where each is placed. page is placed at 0 0. limb_* and shoe: the joint. pencil, eraser, pins: the track. */
export const BOX: { [name: string]: number[] } = {
${Object.entries(A).map(([n, [x, y, w, h]]) => `    ${n}: [${[x, y, w, h].map((v) => +v.toFixed(1)).join(", ")}],`).join("\n")}
};
/** The part of the page that can be drawn on; one pixel of the drawing picture is \`pixel\` screen pixels. The pen: half width of the colour and of its white edge. Every line has the next colour. */
export const DRAW = ${JSON.stringify(DRAW).replace(/"/g, "")}, PEN = ${JSON.stringify(PEN).replace(/"/g, "")}, COLORS = [${LINE.map((c) => `[${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(", ")}]`).join(", ")}];
/** What inside() gives gets the colour of the first line, mixed with this much white */
export const BODY_WHITE = .62;
/** The time of the pen: a bar along the upper edge of the page, [x, y, width, height], it gets shorter; green, then red in the last 1.5 seconds */
export const BAR = [150, 966, 780, 20];
/** Ready-made figures: lines of points [x, y] from the middle of the page. Draw them with Ink within TIME.ready, all lines at the same pace. */
export const READY: number[][][][] = ${JSON.stringify(dots.map((f) => f.flat()))};
/** Two eyes: distance of each from the middle; how far a pupil moves for look = 1 */
export const EYE = { apart: 44, lookX: 15, lookY: 18 };
/** The track, from its outer edge inwards: four bands this thick, and a white edge on both sides. The soles and the things stand on the outer edge. */
export const TRACK = ${JSON.stringify(TRACK)};
/** The points while racing, and the best [x, y, size] with a small crown */
export const SCORE = ${JSON.stringify(SCORE)};
/** The result: card.png at 540, y; on it from its middle: the figure, the points (size, smaller for 3 digits), the crossed pencils, the unknown rival. Buttons [x, y, touch radius]. */
export const CARD = ${JSON.stringify(CARD_AT)}, BUTTONS = ${JSON.stringify(BUTTONS)};
/** The hint for the mouth, until the first jump [x, y, scale] */
export const HINT = [540, 1120, .62];
export const SAFE = { top: 230, bottom: 1440 };
`);
  // ---------- everything from here uses the cut files ----------
  const src = Object.keys(A).map((n) => { const [x, y, w, h] = A[n]; return `<image id="i_${n}" href="${uri(path.join(OUT, n + ".png"))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`; }).join("");
  const im = (n, x = 0, y = 0, k = 1, t = 0, o = 1, kx = k) => !k || o <= .01 ? "" : `<use href="#i_${n}" opacity="${Math.min(1, o).toFixed(2)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${t.toFixed(1)}) scale(${kx.toFixed(4)} ${k.toFixed(4)})"/>`, tx = (s, x, y, z, f = "#fff", e = "") => `<text x="${x}" y="${y + z * .355}" font-size="${z}" fill="${f}" text-anchor="middle" ${e}>${s}</text>`, RIM = `stroke="${INK}" stroke-width="16" stroke-linejoin="round" paint-order="stroke"`;
  const inkOf = (f, part = 1) => { let s = ""; READY[f].forEach((d, i) => { const on = part * READY[f].length - i, e = on >= 1 ? "" : `pathLength="1" stroke-dasharray="${Math.max(0, on)} 2"`; if (on > 0) s += L(d, "#fff", PEN.edge * 2, e) + L(d, LINE[i % 4], PEN.ink * 2, e); }); return s; };
  const fig = []; for (let f = 0; f < READY.length; f++) { const w = DRAW.w / 2, h = DRAW.h / 2, file = path.join(JS, f + ".png"); await cut(w, h, `${-DRAW.w / 2} ${-DRAW.h / 2} ${DRAW.w} ${DRAW.h}`, inkOf(f), file);
    const a = await p0.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, o = []; for (let k = 3; k < d.length; k += 4) o.push(d[k] > 127 ? 1 : 0); return o.join(""); }, uri(file));
    const ink = (x, y) => a[y * w + x] === "1", body = Q.inside(w, h, ink), col = [1, 3, 5].map((i) => Math.round(parseInt(LINE[0].slice(i, i + 2), 16) * .38 + 255 * .62));
    const url = await p0.evaluate(async ([u, m, w, h, col]) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, w, h); for (let k = 0; k < m.length; k++) if (m[k] === "1") { d.data.set([...col, 255], k * 4); } x.putImageData(d, 0, 0); return c.toDataURL(); }, [uri(file), Array.from(body).join(""), w, h, col]);
    const rig = Rig.makeRig(w, h, ink, DRAW.pixel); fig.push({ url, w, h, rig, high: rig.halfH + Rig.standing(rig) }); }
  const deg = (a, c) => Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI, far = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]), figs = fig.map((f, i) => `<image id="f_${i}" href="${f.url}" x="${-f.rig.cx * f.rig.scale}" y="${-f.rig.cy * f.rig.scale}" width="${f.w * f.rig.scale}" height="${f.h * f.rig.scale}"/>`).join("");
  // the soles stand at x, y; the whole figure is `tall` pixels high
  const figure = (f, x, y, q, tall, turn = 0, hurt = false) => { const { rig: r, high } = fig[f], k = tall / high, a = q.turn * Math.PI / 180, hip = r.hips.map(([u, v]) => [u * q.sx * Math.cos(a) - v * q.sy * Math.sin(a), u * q.sx * Math.sin(a) + v * q.sy * Math.cos(a)]), bones = q.grown > .02 ? q.legs.flatMap((l, i) => [[hip[i], l.knee], [l.knee, l.ankle]]) : [], limb = (t) => bones.map(([s, e]) => im(t, s[0], s[1], 1, deg(s, e), 1, far(s, e) / 54)).join(""), e = r.eyes;
    const eye = hurt ? [-1, 1].map((i) => im("eye_hurt", i * 44, 0)).join("") : q.closed ? [-1, 1].map((i) => im("eye_closed", i * 44, 0)).join("") : [-1, 1].map((i) => im("eye", i * 44, 0) + im("pupil", i * 44 + q.look[0] * 15, q.look[1] * 18)).join("");
    return G(`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${k.toFixed(4)}) translate(${q.dx} ${q.dy - Rig.standing(r)})`, limb("limb_edge") + limb("limb_ink") + (q.grown > .02 ? q.legs.map((l) => G(`translate(${l.ankle}) rotate(${l.turn}) scale(${l.dir * Math.min(1, q.grown)} ${Math.min(1, q.grown)})`, im("shoe"))).join("") : "") + G(`rotate(${q.turn}) scale(${q.sx} ${q.sy})`, `<use href="#f_${f}"/>` + G(`translate(${e.x} ${e.y}) scale(${e.s * q.eyeScale})`, eye))); };
  const room = W.room(), person = (m, f) => G(`translate(${f.x - 540} ${f.y - 547}) scale(.98)`, torso(551).replace("M-300 1070C-300 860", "M-430 2400C-430 850").replace("300 860 300 1070Z", "430 850 430 2400Z")) + hero(f.x, f.y, m, 1.08);
  const ribbon = (T, glow) => { const all = TRACK.bands.length * TRACK.band, at = (o) => "M" + T.points.map((_, i) => { const q = T.at(T.points[i][2] / T.length), r = q.turn * Math.PI / 180; return (q.x + Math.sin(r) * o).toFixed(1) + " " + (q.y - Math.cos(r) * o).toFixed(1); }).join("L"); return `<g ${SH}>` + L(at(-all / 2), "#fff", all + TRACK.edge * 2) + "</g>" + TRACK.bands.map((c, i) => L(at(-(i + .5) * TRACK.band), c, TRACK.band + .6)).join(""); };
  const FPS = 30, dt = 1 / FPS, frames = [], cues = [];
  const paint = (q) => {
    const { s, t, f, T, c } = q, F = q.face, fi = fig[f]; let x = room + person(q.mood, F);
    if (["page", "draw", "ready"].includes(s) || (s === "alive" && t < .25)) { x += im("page", 0, 0, 1, 0, s === "alive" ? 1 - t * 4 : 1); const part = s === "ready" ? t / Q.TIME.ready : s === "draw" ? Math.min(1, t / 4.2) : s === "page" ? 0 : 1; x += s === "alive" ? "" : G(`translate(540 1205)`, inkOf(f, part)); if (s === "draw") { const u = 1 - t / Q.TIME.draw; x += R(BARX[0], BARX[1], BARX[2], BARX[3], 10, INK, 'opacity=".55"') + R(BARX[0] + 3, BARX[1] + 3, (BARX[2] - 6) * u, BARX[3] - 6, 7, u < .3 ? "#FF4B3E" : "#3BE07C"); } if (s === "page") { const u = (t / 1.6) % 1; x += im("hand", 400 + 280 * u, 1210 - 90 * Math.sin(u * 6.28)); } return x; }
    if (s === "alive") { const k = t / Q.TIME.alive, pose = Rig.pop(fi.rig, .3 + k * 1.6); return x + figure(f, 540, 1400, pose, fi.high * .95) + [[260, 1060], [820, 1040], [230, 1290], [860, 1280]].map(([a, d], i) => im("spark", a, d, .9 * Math.sin(Math.PI * k), i * 20 + t * 90)).join(""); }
    x += ribbon(T);
    if (s !== "over") for (const o of q.things) { const a = T.at(o.u), k = Q.pop(q.since - .25 * o.u); x += im(Q.THINGS[o.kind].pic, a.x, a.y, k, a.turn); }
    const tall = Q.RUNNER.high;
    if (s === "hop") { const u = t / Q.TIME.hop, a = T.at(Q.START), g = 540 + (a.x - 540) * Q.ease(u), h = 1400 + (a.y - 1400) * u - 260 * Math.sin(Math.PI * u); return x + figure(f, g, h, Rig.leap(fi.rig, .2 + .6 * u), fi.high * .95 + (tall - fi.high * .95) * u, a.turn * u); }
    const a = T.at(q.u, q.high);
    if (s === "run") { if (!q.air) for (let i = 1; i < 4; i++) { const d = T.at(Math.max(0, q.u - i * .018 - .006 * ((c * 12) % 1)), 8); x += im("dust", d.x, d.y, .9 - i * .2, 0, .6 - i * .12); }
      x += figure(f, a.x, a.y, q.air ? { ...Rig.leap(fi.rig, .2 + .8 * q.air), look: [.8, 0] } : Rig.walk(fi.rig, c * 2.5, 1), tall, a.turn * (1 - .35 * Math.sin(Math.PI * q.air))) + tx(q.score, 540, SCORE.y, SCORE.size * (1 + .25 * Math.exp(-q.sincePoint * 9)), "#fff", RIM); if (q.hint) x += im("mouth", 540, 1120, .62 * (1 + .06 * Math.sin(c * 9))); return x; }
    if (s === "fall") { const d = Q.tumble(t); if (t < .25) x += im("bang", a.x, a.y - 60, .6 + 2 * t, t * 200, 1 - t * 3); return x + figure(f, a.x + d.x, a.y + d.y - 60, { ...Rig.leap(fi.rig, .6) }, tall, a.turn + d.turn, true) + tx(q.score, 540, SCORE.y, SCORE.size, "#fff", RIM); }
    // the result
    const k = Q.pop(t), top = T.at(.5), head = Math.min(240, top.y - 250), y = CARD_AT.y + 60 * (1 - Math.min(1, t * 5)), pose = Rig.dance(fi.rig, c % 4);
    const u = T.points.reduce((best, p) => Math.abs(p[0] - F.x) < Math.abs(best[0] - F.x) ? p : best), hd = T.at(u[2] / T.length); x += figure(f, hd.x, hd.y, pose, 200 * k);
    if (q.record) x += G(`translate(${hd.x} ${hd.y}) rotate(${pose.turn * .6})`, im("crown", 0, -200 * k - 26 + pose.dy * .45, .62 * Q.pop(t - .3)));
    x += G(`translate(540 ${y}) scale(${k})`, im("card") + figure(f, CARD_AT.me, 98, { ...Rig.walk(fi.rig, .1, 1), look: [.8, 0] }, 196) + tx(q.score, CARD_AT.score, 12, CARD_AT.size * (q.score > 99 ? .78 : 1), PINK, `stroke="#fff" stroke-width="12" paint-order="stroke"`) + im("versus", CARD_AT.versus, 8, Q.pop(t - .25)) + im("who", CARD_AT.who, 10, 1, 4 * Math.sin(c * 5)) + tx("?", CARD_AT.who, 62, 62, "#8C95B5"));
    return x + ["draw", "again", "board"].map((n, i) => im("btn_" + n, BUTTONS[n][0], BUTTONS[n][1], .9 * Q.pop(t - .4 - i * .08))).join("");
  };
  const BARX = [150, 966, 780, 20];
  let clock = 0; const play = (f, seed, stop, touch, miss, move) => { let sd = seed; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, r = new Q.Race(rnd); r.best = touch ? 12 : 0; let c = 0, hint = true, m = 0, sincePoint = 9, over = 0, planned = new Set(), ready = f; const begin = frames.length;
    while (over < 3.2) { const face = { x: 540 + move * 26 * Math.sin(c * .9), y: 740 + move * 8 * Math.sin(c * 1.3), em: 145 }, T = new Q.Track(face), ev = []; if (touch && c > .5 && r.state === "page") r.pen();
      if (r.state === "run") for (const o of r.things) { const left = (o.u - r.u) * T.length / Q.speedOf(r.lap); if (!planned.has(o) && left <= .5 * Q.airOf(r.lap) && !(r.score >= stop)) { planned.add(o); m = .22; hint = false; } }
      m -= dt; r.step(dt, m > 0 ? .4 : 0, T, ev); for (const e of ev) { cues.push([clock, e]); if (e === "point") sincePoint = 0; } sincePoint += dt; if (r.state === "over") over += dt;
      const o = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, m / .22))));
      frames.push({ s: r.state, t: r.time, f: ready, T, c, face, u: r.u, high: r.high, air: r.air, things: r.things.map((z) => ({ ...z })), since: r.since, score: r.score, record: r.record, hint, sincePoint, lap: r.lap, mood: m > 0 ? { up: .4, lid: 0, open: .25 + .6 * o } : r.state === "over" ? "smile" : r.state === "fall" ? { up: 1, lid: 0, open: .35 } : { up: .15, lid: 0, grin: 1 } }); clock += dt; c += dt; }
    return begin; };
  play(0, 11, 16, true, 0, 1); const second = play(1, 77, 3, false, 0, 1);
  const find = (from, test) => { const q = frames.slice(from).find(test); if (!q) throw new Error("no picture " + test); return q; }, run = (q) => q.s === "run";
  const pick = [find(second, (q) => q.s === "page" && q.t > .9), find(0, (q) => q.s === "draw" && q.t > 3.1), find(0, (q) => q.s === "alive" && q.t > .8), find(0, (q) => run(q) && q.air > .45 && q.u < .45), find(0, (q) => run(q) && q.score > 3 && q.u > .46 && q.u < .56 && q.air > .3), find(0, (q) => run(q) && q.score > 9 && q.u > .6 && q.air > .3), find(0, (q) => q.s === "fall" && q.t > .22), find(0, (q) => q.s === "over" && q.t > 1.6)];
  const bank = `<defs>${src}${figs}</defs>`;
  await cut(2202, 1934, "0 0 4404 3868", bank + R(0, 0, 4404, 3868, 0, "#15151d") + pick.map((q, i) => `<svg x="${(i % 4) * 1108}" y="${Math.floor(i / 4) * 1948}" width="1080" height="1920" viewBox="0 0 1080 1920">${paint(q)}</svg>`).join(""), path.join(PRE, "all.png"), false);
  { const T = new Q.Track({ x: 540, y: 900, em: 190 }); await cut(320, 320, "0 0 540 540", bank + R(0, 0, 540, 540, 0, "#5B3BE0") + C(270, 250, 250, "#7A5CFF") + G("translate(270 560)", [PINK, YEL, GREEN, BLUE].map((c, i) => C(0, 290, 440 - i * 34, c, i ? "" : 'stroke="#fff" stroke-width="12"')).join("") + C(0, 290, 304, "#fff")) + im("pencil", 424, 438, 1.5, 20) + figure(0, 226, 396, { ...Rig.leap(fig[0].rig, .6), look: [.8, .1] }, 330, -6), path.join(PRE, "icon.png"), false); }
  if (process.argv[2] === "stills") { await b.close(); return; }
  const N = frames.length, secs = N / FPS, wav = path.join(JS, "mix.wav"), list = []; let song = null; for (const [t, e] of cues) { if (e === "go") list.push(song = [t, "music"]); else { if (e === "crash" && song) { song[2] = t; song = null; } list.push([t, { alive: "alive", ready: "draw", jump: "jump", land: "land", point: "point", faster: "faster", crash: "crash", result: "result", record: "record" }[e]]); } }
  execFileSync("ffmpeg", ["-v", "error", "-y", ...list.flatMap(([a, n, end]) => [...(end ? ["-stream_loop", "-1", "-t", String(end - a)] : []), "-i", path.join(AUD, n + ".wav")]), "-filter_complex", list.map(([s], i) => `[${i}]adelay=${Math.round(s * 1000)}[a${i}]`).join(";") + ";" + list.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${list.length}:normalize=0,alimiter=limit=.9,apad=whole_dur=${secs}[o]`, "-map", "[o]", "-ar", "44100", "-t", String(secs), wav]);
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(PRE, "film.mp4")], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((ok, no) => ff.on("close", (c) => c ? no(new Error("ffmpeg " + c)) : ok()));
  for (const pg of pages) { await pg.setViewportSize({ width: 720, height: 1280 }); await pg.setContent(`${CSS}<svg width="0" height="0" style="position:absolute">${defs}${bank}</svg><div id="r"></div>`); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400); }
  for (let i = 0; i < N; i += 4) for (const v of await Promise.all(pages.map(async (pg, j) => { if (i + j >= N) return null; await pg.evaluate((h) => { document.getElementById("r").innerHTML = h; }, W.svg(paint(frames[i + j]), 720)); return pg.screenshot({ type: "jpeg", quality: 92 }); }))) if (v) ff.stdin.write(v);
  ff.stdin.end(); await done; await b.close(); console.log("film", secs.toFixed(1), "s, sounds", list.length);
})();
