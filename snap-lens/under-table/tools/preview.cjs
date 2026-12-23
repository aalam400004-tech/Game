// Runs the real SneakyLegs.ts on the fake runtime and draws what it shows.
// node tools/preview.cjs <build dir>  -> preview/screens.png  (dashed red = safe zone; the pale face stands in for the camera)
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const { boot } = require("./fake-lens.cjs");
const build = path.resolve(process.argv[2]);
const C = require(path.join(build, "Assets/Scripts/Chart.js"));
const W0 = 360;
const CAM = `<svg viewBox="0 0 100 100" style="width:100%;height:100%"><rect width="100" height="100" fill="#8fa38a"/><ellipse cx="50" cy="50" rx="33" ry="42" fill="#d9b08c"/><circle cx="37" cy="42" r="3.5" fill="#33241c"/><circle cx="63" cy="42" r="3.5" fill="#33241c"/><path d="M38 68H62" stroke="#8d5050" stroke-width="3"/></svg>`;
const snap = (W) => {
  const s = W.visible().map((v) => {
    const at = `position:absolute;left:${v.l * 100}%;top:${v.t * 100}%;width:${(v.r - v.l) * 100}%;height:${(v.b - v.t) * 100}%;transform:rotate(${v.deg}deg)`;
    if (v.file === "face") return `<div style="${at}">${CAM}</div>`;
    if (v.name === "Timer") return `<div style="${at};background:#FFD23F;border-radius:9px"></div>`;
    const c = v.tint, id = "c" + [c.x, c.y, c.z].join("_").replace(/\./g, "-"); // baseColor multiplies the picture
    const tint = c.x * c.y * c.z === 1 ? "" : `<svg width="0" height="0" style="position:absolute"><filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix values="${c.x} 0 0 0 0 0 ${c.y} 0 0 0 0 0 ${c.z} 0 0 0 0 0 1 0"/></filter></svg>`;
    return `${tint}<img src="file://${v.file}" style="${at};opacity:${c.w}${tint && `;filter:url(#${id})`}">`;
  }).join("");
  const h = Math.max(1920, 1080 / W.aspect), y = (d) => `<div style="position:absolute;left:0;right:0;top:${((d + (h - 1920) / 2) / h) * 100}%;border-top:1px dashed rgba(255,48,48,.7)"></div>`;
  return `<div style="position:relative;overflow:hidden;width:${W0}px;height:${W0 / W.aspect}px;flex:none;background:#0f0">${s}${y(230)}${y(1440)}</div>`;
};
const PAD = [[135, 1325], [945, 1325]];
/** Dances until the song reaches t (or the round ends), skipping the notes in `skip`. */
const until = (W, t, skip = () => false) => {
  if (W.lens.game.phase === "wait") W.step(1 / 60);
  const done = (W.done = W.done || new Set());
  for (let i = 0; i < 2000 && (W.lens.game.phase === "count" || (W.lens.game.phase === "play" && W.lens.song < t)); i++) {
    W.step(1 / 60);
    if (W.lens.game.phase === "play") for (const n of C.CHART) if (!done.has(n) && n.t <= W.lens.song) { done.add(n); if (!skip(n)) (n.lane === 2 ? [0, 1] : [n.lane]).forEach((k) => W.tap(...PAD[k])); }
  }
};
const wait = (W, s) => { for (let t = 0; t < s; t += 1 / 60) W.step(1 / 60); };
let seed = 3; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
(async () => {
  const shots = [];
  let W = boot(build); wait(W, 0.3); shots.push(snap(W)); // no face yet
  W.fire("FaceFoundEvent"); wait(W, 0.3); shots.push(snap(W));
  until(W, 10.08); shots.push(snap(W));
  until(W, 15.6, (n) => n.t === 11); shots.push(snap(W));
  const T = boot(build, { aspect: 9 / 19.5 }); T.fire("FaceFoundEvent"); until(T, 21.1); shots.push(snap(T));
  W = boot(build, { aspect: 9 / 19.5 }); W.fire("FaceFoundEvent"); until(W, 24, (n) => n.t > 12); wait(W, 1); shots.push(snap(W));
  until(T, 24, (n) => n.t > 22.6); wait(T, 0.35); shots.push(snap(T)); wait(T, 2); shots.push(snap(T));
  const D = boot(build, { aspect: 3 / 4 }); D.fire("FaceFoundEvent"); until(D, 15.1); shots.push(snap(D)); // tablet
  const tmp = path.join(os.tmpdir(), "sneaky-preview.html");
  fs.writeFileSync(tmp, `<body style="margin:0;background:#141a22;display:flex;flex-wrap:wrap;gap:12px;padding:12px;width:1476px">${shots.join("")}</body>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1960 } });
  await p.goto("file://" + tmp);
  await p.screenshot({ path: path.resolve(__dirname, "../preview/screens.png") });
  await b.close();
})();
