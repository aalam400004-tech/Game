// Draws every Face Band picture (Assets/Textures/*.png) with Chromium from SVG. No words anywhere.
// usage: node tools/make_textures.cjs
// White pictures (ring, star, glow, white) are tinted by the script at run time (Image baseColor).
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const OUT = path.resolve(__dirname, "../Assets/Textures");

const C = {
  navy: "#12163A", navy2: "#1E2560", cyan: "#21E6FF", yellow: "#FFE53B", pink: "#FF4FD8",
  lime: "#7CFF4F", orange: "#FF9F1C", violet: "#A970FF", red: "#FF3B5C", white: "#FFFFFF",
};

const glowDefs = (id, dev) =>
  `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${dev}" result="b"/>
   <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

const svg = (w, h, body, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;

function starPath(cx, cy, R, r, n = 5) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    d += (i ? "L" : "M") + (cx + Math.cos(a) * rad).toFixed(1) + " " + (cy + Math.sin(a) * rad).toFixed(1);
  }
  return d + "Z";
}

/** Small face glyph used by the legend chips. `mouth` and `extra` are SVG snippets. */
function faceChip(color, brows, mouth, extra = "") {
  return svg(220, 220, `
    <circle cx="110" cy="110" r="100" fill="${C.navy}" fill-opacity="0.82"/>
    <circle cx="110" cy="110" r="100" fill="none" stroke="${color}" stroke-width="9" filter="url(#g)"/>
    <circle cx="110" cy="118" r="56" fill="none" stroke="${C.white}" stroke-width="8"/>
    <circle cx="90" cy="108" r="7" fill="${C.white}"/><circle cx="130" cy="108" r="7" fill="${C.white}"/>
    ${brows}${mouth}${extra}`, glowDefs("g", 5));
}

const NOTE = (x, y, s, col) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${col}"><ellipse cx="0" cy="22" rx="11" ry="8" transform="rotate(-20 0 22)"/>
   <rect x="8" y="-22" width="5" height="44"/><path d="M13 -22 Q30 -14 26 4 Q22 -8 13 -8Z"/></g>`;

const T = {
  white: [8, 8, svg(8, 8, `<rect width="8" height="8" fill="#fff"/>`)],
  glow: [128, 128, svg(128, 128, `<circle cx="64" cy="64" r="62" fill="url(#rg)"/>`,
    `<radialGradient id="rg"><stop offset="0" stop-color="#fff"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.9"/>
     <stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`)],
  ring: [256, 256, svg(256, 256, `<circle cx="128" cy="128" r="96" fill="none" stroke="#fff" stroke-width="14" filter="url(#g)"/>`, glowDefs("g", 7))],
  star: [256, 256, svg(256, 256, `<path d="${starPath(128, 132, 100, 44)}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round" filter="url(#g)"/>`, glowDefs("g", 6))],
  button: [320, 320, svg(320, 320, `
    <circle cx="160" cy="160" r="138" fill="${C.navy}" fill-opacity="0.92"/>
    <circle cx="160" cy="160" r="138" fill="none" stroke="url(#lg)" stroke-width="14" filter="url(#g)"/>
    <circle cx="160" cy="160" r="118" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="4"/>`,
    glowDefs("g", 7) + `<linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.pink}"/></linearGradient>`)],
  icon_rec: [160, 160, svg(160, 160, `<circle cx="80" cy="80" r="52" fill="${C.red}" filter="url(#g)"/><circle cx="64" cy="62" r="14" fill="#fff" fill-opacity="0.35"/>`, glowDefs("g", 6))],
  icon_loop: [160, 160, svg(160, 160, `<g fill="none" stroke="${C.cyan}" stroke-width="13" stroke-linecap="round" filter="url(#g)">
      <path d="M36 70 A46 46 0 0 1 118 52"/><path d="M124 90 A46 46 0 0 1 42 108"/></g>
    <path d="M108 26 L138 52 L104 66Z" fill="${C.cyan}"/><path d="M52 134 L22 108 L56 94Z" fill="${C.cyan}"/>`, glowDefs("g", 5))],
  flip: [420, 420, svg(420, 420, `
    <circle cx="210" cy="210" r="196" fill="${C.navy}" fill-opacity="0.9"/>
    <circle cx="210" cy="210" r="196" fill="none" stroke="${C.cyan}" stroke-width="10" filter="url(#g)"/>
    <rect x="120" y="150" width="180" height="130" rx="26" fill="none" stroke="#fff" stroke-width="14"/>
    <rect x="170" y="128" width="80" height="30" rx="10" fill="#fff"/>
    <circle cx="210" cy="215" r="36" fill="none" stroke="#fff" stroke-width="12"/>
    <g fill="none" stroke="${C.yellow}" stroke-width="14" stroke-linecap="round" filter="url(#g)">
      <path d="M86 170 A130 130 0 0 1 300 92"/><path d="M334 250 A130 130 0 0 1 120 328"/></g>
    <path d="M288 62 L332 100 L282 118Z" fill="${C.yellow}"/><path d="M132 358 L88 320 L138 302Z" fill="${C.yellow}"/>`, glowDefs("g", 6))],
  face: [420, 420, svg(420, 420, `<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round">
      <ellipse cx="210" cy="215" rx="130" ry="170" stroke-dasharray="26 20" filter="url(#g)"/>
      <circle cx="160" cy="190" r="10" fill="#fff"/><circle cx="260" cy="190" r="10" fill="#fff"/>
      <path d="M160 280 Q210 318 260 280"/></g>`, glowDefs("g", 4))],
  times: [160, 160, svg(160, 160, `<g stroke="#fff" stroke-width="22" stroke-linecap="round" filter="url(#g)">
      <path d="M44 44 L116 116"/><path d="M116 44 L44 116"/></g>`, glowDefs("g", 5))],
  legend_brows: [220, 220, faceChip(C.cyan,
    `<g stroke="${C.cyan}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M74 78 Q90 64 104 76"/><path d="M116 76 Q130 64 146 78"/></g>
     <g fill="${C.cyan}"><path d="M110 22 L124 42 L96 42Z"/></g>`,
    `<path d="M92 142 L128 142" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`)],
  legend_mouth: [220, 220, faceChip(C.yellow, "",
    `<ellipse cx="110" cy="143" rx="17" ry="21" fill="${C.yellow}"/>`)],
  legend_smile: [220, 220, faceChip(C.pink, "",
    `<path d="M84 134 Q110 164 136 134" fill="none" stroke="${C.pink}" stroke-width="10" stroke-linecap="round"/>`,
    NOTE(168, 54, 1.1, C.pink))],
  legend_turn: [220, 220, faceChip(C.lime, "",
    `<path d="M92 142 L128 142" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
    `<path d="M14 118 L40 98 L40 138Z" fill="${C.lime}"/><path d="M206 118 L180 98 L180 138Z" fill="${C.orange}"/>`)],
  legend_kiss: [220, 220, faceChip(C.violet, "",
    `<circle cx="110" cy="142" r="11" fill="none" stroke="${C.violet}" stroke-width="9"/>`,
    `<path d="M168 60 C168 46 188 46 188 60 C188 72 168 82 168 86 C168 82 148 72 148 60 C148 46 168 46 168 60Z" fill="${C.violet}" transform="translate(-4 -6)"/>`)],
};

for (let d = 0; d <= 9; d++) {
  T["d" + d] = [144, 200, svg(144, 200, `
    <text x="72" y="168" text-anchor="middle" font-family="Inter, 'DejaVu Sans', sans-serif" font-weight="800" font-size="190"
      fill="#fff" stroke="${C.pink}" stroke-width="12" paint-order="stroke" filter="url(#g)">${d}</text>`, glowDefs("g", 5))];
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, [w, h, s]] of Object.entries(T)) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:transparent">${s}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, name + ".png"), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  }
  await b.close();
  const total = Object.keys(T).reduce((n, k) => n + fs.statSync(path.join(OUT, k + ".png")).size, 0);
  console.log("wrote", Object.keys(T).length, "textures,", Math.round(total / 1024), "KB");
}

if (require.main === module) main();
module.exports = { C, NAMES: Object.keys(T) };
