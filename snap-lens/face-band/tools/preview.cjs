// Mock of the lens screen, drawn with the real PNGs at the exact spots Layout.ts gives the lens.
// node tools/preview.cjs <build dir>      -> preview/screens.png + preview/safe-zones.png
// The "camera" is an illustrated stand-in face. Snapchat's own buttons are drawn as grey shapes.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const dir = path.resolve(process.argv[2], "Assets/Scripts");
const L = require(path.join(dir, "Layout.js"));
const M = require(path.join(dir, "Music.js"));

const W = 1080, H = 2340; // 9:19.5 phone
const A = W / H;
// data: URIs, because Chromium refuses CSS masks loaded from file://
const texCache = {};
const tex = (n) => (texCache[n] = texCache[n] ||
  "data:image/png;base64," + fs.readFileSync(path.join(root, "Assets/Textures", n + ".png")).toString("base64"));
const rgb = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;

/** Same placement as FaceBand.place(): centre in screen fractions, size in width units. */
function box(x, y, w, h = w, extra = "") {
  return `left:${(x - w / 2) * W}px;top:${y * H - (h * W) / 2}px;width:${w * W}px;height:${h * W}px;${extra}`;
}
const img = (n, x, y, w, h = w, extra = "") => `<img src="${tex(n)}" style="position:absolute;${box(x, y, w, h, extra)}">`;
const tinted = (n, col, a, x, y, w, h = w, extra = "") =>
  `<div style="position:absolute;${box(x, y, w, h, extra ? extra + ";" : "")}background:${rgb(col, a)};-webkit-mask:url(${tex(n)}) center/100% 100% no-repeat"></div>`;

const camera = `
  <div style="position:absolute;inset:0;background:linear-gradient(160deg,#5b6b84 0%,#2e3a52 55%,#1d2436 100%)"></div>
  <div style="position:absolute;left:-80px;top:1240px;width:1240px;height:1300px;border-radius:50% 50% 0 0;background:#3c6fb0"></div>
  <div style="position:absolute;left:430px;top:1150px;width:220px;height:200px;background:#d9a27c;border-radius:0 0 60px 60px"></div>
  <div style="position:absolute;left:${(0.5 - 0.23) * W}px;top:${0.42 * H - 0.31 * W}px;width:${0.46 * W}px;height:${0.62 * W}px;border-radius:48% 48% 46% 46%;background:#e8b48e"></div>
  <div style="position:absolute;left:${(0.5 - 0.25) * W}px;top:${0.42 * H - 0.36 * W}px;width:${0.5 * W}px;height:${0.24 * W}px;border-radius:50% 50% 10% 10%;background:#2a1d18"></div>
  <div style="position:absolute;left:${0.4 * W - 22}px;top:${0.405 * H}px;width:44px;height:30px;border-radius:50%;background:#2a1d18"></div>
  <div style="position:absolute;left:${0.6 * W - 22}px;top:${0.405 * H}px;width:44px;height:30px;border-radius:50%;background:#2a1d18"></div>
  <div style="position:absolute;left:${0.4 * W - 50}px;top:${0.405 * H - 70}px;width:100px;height:22px;border-radius:12px;background:#2a1d18;transform:rotate(-6deg)"></div>
  <div style="position:absolute;left:${0.6 * W - 50}px;top:${0.405 * H - 70}px;width:100px;height:22px;border-radius:12px;background:#2a1d18;transform:rotate(6deg)"></div>`;

const mouthClosed = `<div style="position:absolute;left:${0.5 * W - 70}px;top:${0.505 * H}px;width:140px;height:40px;border-bottom:14px solid #9c3b3b;border-radius:0 0 70px 70px"></div>`;
const mouthOpen = `<div style="position:absolute;left:${0.5 * W - 55}px;top:${0.495 * H}px;width:110px;height:120px;border-radius:50%;background:#5a1f25"></div>`;

// Snapchat's own UI (approximate), to show what the safe zone protects.
const snapUi = `
  <div style="position:absolute;left:40px;top:90px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.35)"></div>
  <div style="position:absolute;left:170px;top:90px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.35)"></div>
  <div style="position:absolute;right:40px;top:90px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.35)"></div>
  <div style="position:absolute;right:50px;top:230px;width:80px;height:400px;border-radius:40px;background:rgba(255,255,255,.22)"></div>
  <div style="position:absolute;left:${W / 2 - 120}px;top:${H - 520}px;width:240px;height:240px;border-radius:50%;border:16px solid rgba(255,255,255,.85);box-sizing:border-box"></div>
  ${[-2, -1, 1, 2].map((i) => `<div style="position:absolute;left:${W / 2 - 75 + i * 200}px;top:${H - 475}px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.3)"></div>`).join("")}
  <div style="position:absolute;left:0;right:0;bottom:0;height:200px;background:rgba(0,0,0,.35)"></div>`;

function loopUi(state, prog, beat) {
  const B = L.BUTTON;
  let s = img("button", B.x, B.y, B.size);
  s += state === "looping" ? img("icon_loop", B.x, B.y, B.size * 0.55) : img("icon_rec", B.x, B.y, B.size * 0.5);
  const col = state === "recording" ? [1, 0.23, 0.36] : M.INST_COLOR[0];
  const lit = Math.floor(prog * L.RING_DOTS);
  for (let i = 0; i < L.RING_DOTS; i++) {
    const o = L.ringDot(i);
    const c = state === "idle" ? [[1, 1, 1], 0.28] : i < lit ? [col, 1] : i === lit ? [[1, 1, 1], 1] : [[1, 1, 1], 0.28];
    s += tinted("glow", c[0], c[1], B.x + o.x, B.y + o.y * A, L.RING_DOT);
  }
  const by = L.beatsY(A);
  for (let i = 0; i < 4; i++) {
    const on = i === beat;
    s += tinted("glow", on ? col : [1, 1, 1], state === "idle" ? 0.3 : on ? 1 : 0.4, B.x + (i - 1.5) * L.BEAT_SPACING, by, L.BEAT_DOT * (on ? 1.35 : 1));
  }
  return s;
}

function legend(flash = []) {
  const names = ["brows", "mouth", "smile", "turn", "kiss"];
  return names.map((n, i) => {
    const f = flash.includes(i) ? 1.3 : 1;
    return `<img src="${tex("legend_" + n)}" style="position:absolute;opacity:${flash.includes(i) ? 1 : 0.75};${box(L.LEGEND_X, L.LEGEND_Y0 + i * L.LEGEND_STEP, L.LEGEND_SIZE * f)}">`;
  }).join("");
}

function combo(n) {
  const str = String(n);
  const h = L.COMBO.size, dw = h * L.COMBO_DIGIT_W;
  let x = L.COMBO.x - (dw * (str.length + 0.8)) / 2 + dw * 0.4;
  let s = img("times", x, L.COMBO.y, dw * 0.8, h * 0.8);
  x += dw * 0.9;
  for (const ch of str) { s += img("d" + ch, x, L.COMBO.y, dw, h); x += dw; }
  return s;
}

const P = L.defaultFacePoints(A, 1);
const w = P.faceW;
const col = M.INST_COLOR;
function bursts(k) {
  let s = "";
  // kick: cyan ring above the brows
  s += tinted("ring", col[0], 0.85, P.brow.x, P.brow.y - 0.03, w * 1.0 * k) + tinted("glow", col[0], 0.5, P.brow.x, P.brow.y - 0.03, w * 0.6 * k);
  // crash: yellow stars from the mouth
  s += tinted("ring", col[1], 0.6, P.mouth.x, P.mouth.y, w * 0.8 * k);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    s += tinted("star", col[1], 0.95, P.mouth.x + Math.cos(a) * 0.17 * k, P.mouth.y + Math.sin(a) * 0.17 * k * A * 1.6, w * 0.16, w * 0.16, `transform:rotate(${i * 40}deg)`);
  }
  // bell: pink star rising from the cheek
  s += tinted("star", col[2], 0.95, P.cheekR.x, P.cheekR.y - 0.06, w * 0.28) + tinted("ring", col[2], 0.6, P.cheekR.x, P.cheekR.y, w * 0.45);
  // snare: lime ring + dots on the left
  s += tinted("ring", col[3], 0.75, P.cheekL.x - 0.08, P.cheekL.y, w * 0.6 * k);
  for (let i = -1; i <= 1; i++) s += tinted("glow", col[3], 0.9, P.cheekL.x - 0.15 - Math.abs(i) * 0.02, P.cheekL.y + i * 0.035, w * 0.12);
  return s;
}

const flip = `<div style="position:absolute;inset:0;background:${rgb([0.07, 0.09, 0.23], 0.6)}"></div>` + img("flip", L.HINT.x, L.HINT.y, L.HINT.size);
const backCam = `<div style="position:absolute;inset:0;background:linear-gradient(#7d8a74,#3f4a3a)"></div>
  <div style="position:absolute;left:180px;top:900px;width:720px;height:560px;background:#8a6d4f;border-radius:30px"></div>`;

const screens = {
  start: camera + mouthClosed + legend() + loopUi("idle", 0, -1),
  playing: camera + mouthOpen + bursts(1) + legend([0, 1, 2, 3]) + combo(7) + loopUi("idle", 0, -1),
  loop: camera + mouthClosed + bursts(0.7) + legend([0, 3]) + combo(12) + loopUi("looping", 0.62, 2),
  backCamera: backCam + flip,
};

const safeBands = (button) => `
  <div style="position:absolute;left:0;right:0;top:0;height:${L.SAFE_TOP * H}px;background:repeating-linear-gradient(45deg,rgba(255,40,60,.45) 0 30px,rgba(255,40,60,.2) 30px 60px);border-bottom:6px solid #ff2a3c"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:${(1 - L.SAFE_BOTTOM) * H}px;background:repeating-linear-gradient(45deg,rgba(255,40,60,.45) 0 30px,rgba(255,40,60,.2) 30px 60px);border-top:6px solid #ff2a3c"></div>
  ${button ? `<div style="position:absolute;${box(L.BUTTON.x, L.BUTTON.y, L.BUTTON_HIT)}border:6px dashed #fff;border-radius:50%;box-sizing:border-box"></div>` : ""}`;

async function shoot(file, withBands) {
  const phones = Object.entries(screens).map(([k, s]) =>
    `<div class="phone">${s}${snapUi}${withBands ? safeBands(k !== "backCamera") : ""}</div>`).join("");
  const page = `<html><head><style>*{margin:0}body{background:#0d1022;padding:40px;display:flex;gap:40px}
    .phone{position:relative;width:${W}px;height:${H}px;overflow:hidden;border-radius:70px;flex:none}</style></head><body>${phones}</body></html>`;
  const tmp = path.join(require("os").tmpdir(), "faceband-preview.html");
  fs.writeFileSync(tmp, page);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 4 * W + 200, height: H + 80 }, deviceScaleFactor: 0.4 });
  await p.goto("file://" + tmp);
  await p.waitForTimeout(300);
  await p.screenshot({ path: file });
  await b.close();
  console.log("wrote", path.relative(root, file));
}

(async () => {
  fs.mkdirSync(path.join(root, "preview"), { recursive: true });
  await shoot(path.join(root, "preview/screens.png"), false);
  await shoot(path.join(root, "preview/safe-zones.png"), true);
})();
