// Cuts the pictures, writes ../Assets/Scripts/Layout.ts, then rebuilds the screens, the icon and a film with sound FROM those files with the real Rules.ts.
// Run after make_audio.py: node make_assets.cjs
const fs = require("fs"), path = require("path"), os = require("os"), { spawn, execFileSync } = require("child_process"), { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS } = require("./lib.cjs"), S = require("./screens.cjs"), { INK, YEL, NIGHT, F, DOODLES } = S;
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "Assets", "Textures"), PRE = path.join(ROOT, "preview"), AUD = path.join(ROOT, "Assets", "Audio"), JS = fs.mkdtempSync(path.join(os.tmpdir(), "awake"));
execFileSync("npx", ["--no-install", "tsc", "--strict", "--target", "es2019", "--module", "commonjs", "--outDir", JS, path.join(ROOT, "Assets", "Scripts", "Rules.ts")]);
const Q = require(path.join(JS, "Rules.js")), GAP = 140, STEPS = 8, LEVELS = 20, W = [-190, -150, 380, 300];
const sq = (r) => [-r, -r, 2 * r, 2 * r], face = (k) => C(0, 0, 46, YEL, 'stroke="#fff" stroke-width="7" filter="url(#sh)"') + [-1, 1].map((s) => k > .75 ? L(`M${s * 17 - 11} -2q11 9 22 0`, INK, 7) : E(s * 17, -4, 8, 10 - 6 * k, INK)).join("") + E(0, 20, 7 + 3 * k, 5 + 8 * k, INK);
const band = (up) => { const d = up ? "M-660 -420H660V-60Q0 60 -660 -60Z" : "M-660 420H660V60Q0 -60 -660 60Z"; return P(d, NIGHT, 'filter="url(#edge)"'); };
const glass = DOODLES.glasses.match(/d="([^"]+)"/)[1].split("M").filter(Boolean).map((d) => "M" + d);
// name: [x, y, w, h, svg, quality]. The box is relative to the point where the picture is placed. Doodles: that point is the middle of the eyes, at an eye distance of GAP.
const A = {
  moon: [...sq(66), S.moon(0, 0, 44), 1.2], sun: [...sq(80), S.sun(0, 0, 36), 1.2], sun_big: [...sq(160), S.sun(0, 0, 74), 1], sun_glow: [...sq(330), C(0, 0, 330, "url(#sung)"), .4], dot_off: [...sq(8), C(0, 0, 6, "#fff"), 2], dot_on: [...sq(11), C(0, 0, 9, YEL), 2],
  night_top: [-540, -420, 1080, 480, band(1), .3], night_bottom: [-540, -60, 1080, 480, band(0), .3], zed: [-46, -46, 92, 92, S.zed(0, 0, 1, 0), 1.2], spark: [...sq(52), S.spark(0, 0, 46), 1],
  sleepy_1: [...sq(66), face(.1), 1.2], sleepy_2: [...sq(66), face(.6), 1.2], sleepy_3: [...sq(66), face(.9), 1.2], again: [...sq(92), S.again(0).replaceAll("540", "0"), 1.2],
  pen: [-100, -330, 200, 350, S.marker(0, 0, 0, 1), 1], star: [-150, -146, 100, 104, DOODLES.star, 2.2], heart: [38, -138, 92, 82, DOODLES.heart, 2.2],
  white: [...sq(8), R(-8, -8, 16, 16, 0, "#fff"), 1],
  photo_frame: [-420, -500, 840, 1020, `<mask id="hole"><rect x="-420" y="-500" width="840" height="1020" fill="#fff"/><rect x="-340" y="-430" width="680" height="740" fill="#000"/></mask>` + G("", R(-380, -470, 760, 940, 18, "#fff", 'filter="url(#sh)"'), 'mask="url(#hole)"') + G("translate(-10 0)", C(-118, 390, 50, NIGHT) + S.moon(-118, 390, 32) + S.zed(-20, 398, .62, -8) + S.zed(54, 390, .82, 6) + S.zed(144, 382, 1.05, 10)), .9],
};
for (let i = 0; i < 5; i++) A["hint_" + (i + 1)] = [-190, -120, 380, 240, G("translate(-540 0)", S.hint(i / 4, 0)), 1];
for (let i = 0; i <= LEVELS; i++) { const k = i / LEVELS; A["meter_" + i] = [-40, -10, 80, 500, G("translate(-100 -640)", S.meter(k).split('<g transform="translate(100 594)"')[0]).replaceAll("mc", "mc" + i), .7]; }
const PEN = { glasses: [], moustache: [] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); for (const d of [OUT, PRE]) for (const f of fs.readdirSync(d)) if (/\.(png|mp4)$/.test(f)) fs.unlinkSync(path.join(d, f));
  const b = await chromium.launch(), pages = await Promise.all([0, 1, 2, 3].map(() => b.newPage())), p = pages[0];
  // the glasses are drawn along their own line, the moustache from left to right; note where the pen is after each step
  const len = await p.evaluate((ds) => ds.map((d) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); e.setAttribute("d", d); return e.getTotalLength(); }), glass), all = len.reduce((a, c) => a + c, 0);
  for (let i = 1; i <= STEPS; i++) { let left = all * i / STEPS, body = "", tip = [0, 0];
    for (let j = 0; j < glass.length && left > 0; j++) { const n = Math.min(left, len[j]); body += `<path d="${glass[j]}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${n} ${len[j] + 50}"/>`; tip = await p.evaluate(([d, k]) => { const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); e.setAttribute("d", d); const q = e.getPointAtLength(k); return [Math.round(q.x), Math.round(q.y)]; }, [glass[j], n]); left -= n; }
    A["glasses_" + i] = [-170, -56, 340, 116, body, 1.8]; PEN.glasses.push(tip);
    const x = -140 + 280 * i / STEPS; A["moustache_" + i] = [-140, 60, 280, 66, `<clipPath id="cut"><rect x="-140" y="50" width="${280 * i / STEPS}" height="90"/></clipPath>` + G("", DOODLES.moustache, 'clip-path="url(#cut)"'), 1.8]; PEN.moustache.push([Math.round(x), i % 2 ? 84 : 104]); }
  const draw = async (w, h, box, body, file, clear = true, page = p) => { await page.setViewportSize({ width: w, height: h }); await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${DEFS}${S.MORE}${body}</svg>`); await page.screenshot({ path: file, omitBackground: clear }); };
  const jobs = Object.entries(A); await Promise.all(pages.map(async (pg) => { for (let j; (j = jobs.shift());) { const [n, [x, y, w, h, s, k]] = j; await draw(Math.round(w * k), Math.round(h * k), `${x} ${y} ${w} ${h}`, s, path.join(OUT, n + ".png"), true, pg); } }));
  const ZEDS = [[260, -100, .7, 12], [340, -180, 1, 16]], SPARKS = [[-250, -100, .87], [260, -120, 1], [-290, 120, .57], [300, 110, .65]], WIN = [[250, 480, .96], [830, 480, .96], [210, 760, .65], [870, 760, .74], [330, 330, .57], [760, 330, .57]];
  fs.writeFileSync(path.join(ROOT, "Assets", "Scripts", "Layout.ts"), `// Generated by tools/make_assets.cjs. Screen pixels on 1080x1920, origin top left, y down.
/** BOX: [left, top, width, height] of each picture, measured from the point where it is placed.
 *  glasses_*, moustache_*, star, heart: the middle of the eyes; scale = distance between the eyes / GAP; turn with the line between the eyes.
 *  night_top and night_bottom: the middle of the edge nearest the face. pen: its tip. photo_frame: the middle of the frame. meter_*: the top middle. */
export const BOX: { [name: string]: number[] } = {
${Object.entries(A).map(([n, [x, y, w, h]]) => `    ${n}: [${x}, ${y}, ${w}, ${h}],`).join("\n")}
};
export const GAP = ${GAP};
/** Lowest line of the moustache, in the same measures. Move the moustache up when this would be below the top of the upper lip. */
export const MOUSTACHE_LOW = 120;
/** Pen tip after each of the ${STEPS} steps of a drawing, in the same measures */
export const PEN: { [name: string]: number[][] } = ${JSON.stringify(PEN)};
export const STEPS = ${STEPS};
/** Time: the moon goes from u = 0 to the sun at u = 1. Dots at i / 16, i from 1 to 15; hide those nearer than .05 to the moon or after .95. */
export function arcAt(u: number): number[] { const a = Math.PI * (1 - u); return [540 + 370 * Math.cos(a), 440 - 150 * Math.sin(a)]; }
/** Sleepiness: meter_0 to meter_${LEVELS}, with sleepy_1 (below .4), sleepy_2 (below .75) or sleepy_3 above it */
export const METER = [100, 640], METER_FACE = [100, 594], METER_STEPS = ${LEVELS};
/** From the middle of the eyes, at the sample face size (eye distance ${GAP * F.s}): [x, y, scale, degrees] */
export const ZEDS = ${JSON.stringify(ZEDS)}, SPARKS = ${JSON.stringify(SPARKS)}, SAMPLE_GAP = ${GAP * F.s};
/** The photo: middle, turn in degrees, and the middle of its window from the middle of the frame */
export const PHOTO = [540, 780], PHOTO_TURN = -4, PHOTO_WINDOW = [0, -60];
export const HINT = [540, 1330], SUN = [540, 300], WIN_SPARKS = ${JSON.stringify(WIN)};
/** [x, y, touch radius]. The only thing that is tapped. */
export const AGAIN = [540, 1366, 90];
export const SAFE = { top: 230, bottom: 1440 };
`);
  // ---- rebuild from the files ----
  const src = {}; for (const n in A) src[n] = "data:image/png;base64," + fs.readFileSync(path.join(OUT, n + ".png")).toString("base64");
  const im = (n, x, y, k = 1, t = 0, o = 1) => { const [a, c, w, h] = A[n]; return `<image href="${src[n]}" x="${a}" y="${c}" width="${w}" height="${h}" opacity="${o}" transform="translate(${x} ${y}) rotate(${t}) scale(${k})"/>`; };
  const tiltG = (t, x) => G(`rotate(${t} ${F.x} ${F.y + 260})`, x), arcAt = S.arcAt;
  const sky = (u) => Array.from({ length: 15 }, (_, i) => { const v = (i + 1) / 16; return Math.abs(v - u) < .05 || v > .95 ? "" : im(v < u ? "dot_on" : "dot_off", ...arcAt(v)); }).join("") + im("sun", ...arcAt(1), 1, 0, .55 + .45 * u) + im("moon", ...arcAt(u));
  const hud = (sleep, u) => { const n = Q.night(sleep, F.y - 300, F.y + 250); return im("night_top", 540, n.top, 1, 0, n.dark) + im("night_bottom", 540, n.bottom, 1, 0, n.dark) + sky(u) + im("meter_" + Math.round(sleep * LEVELS), 100, 640) + im("sleepy_" + (sleep < .4 ? 1 : sleep < .75 ? 2 : 3), 100, 594) + (sleep > .5 ? ZEDS.map(([x, y, k, t]) => im("zed", F.x + x, F.y + y, k, t)).join("") : ""); };
  const doodle = (t) => { const g = Q.drawn(t, Q.LOST.glasses, STEPS), m = Q.drawn(t, Q.LOST.moustache, STEPS), s = Q.pop(t, Q.LOST.star), h = Q.pop(t, Q.LOST.heart), at = (n, x, y, k) => k ? G(`translate(${F.x + x * F.s} ${F.y + y * F.s}) scale(${k}) translate(${-x * F.s} ${-y * F.s})`, im(n, 0, 0, F.s)) : ""; return (g ? im("glasses_" + g, F.x, F.y, F.s) : "") + (m ? im("moustache_" + m, F.x, F.y, F.s) : "") + at("star", -96, -94, s) + at("heart", 84, -100, h); };
  const penAt = (t) => { for (const n of ["glasses", "moustache"]) { const [a, c] = Q.LOST[n]; if (t >= a - .12 && t <= c + .08) { const q = PEN[n][Math.max(0, Q.drawn(t, Q.LOST[n], STEPS) - 1)]; return im("pen", F.x + q[0] * F.s, F.y + q[1] * F.s, 1.15, 38); } } return ""; };
  const TILT = 7, bg = S.room(), frozen = bg + S.person({ up: 0, lid: 1 }, TILT);
  const lost = (t, live) => { const u = Q.shrink(t), [l, tp, w, h] = Q.photoCrop(F.x, F.y, GAP * F.s), pic = frozen + tiltG(TILT, doodle(t) + penAt(t));
    if (u <= 0) return pic + R(0, 0, 1080, 1920, 0, "none", 'stroke="#fff" stroke-width="56"') + (t < Q.LOST.flash ? R(0, 0, 1080, 1920, 0, "#fff", `opacity="${1 - t / Q.LOST.flash}"`) : "");
    const k = w / 680; return live + R(0, 0, 1080, 1920, 0, NIGHT, `opacity="${.55 * u}"`) + G(`translate(${540 * u + (l + w / 2) * (1 - u)} ${780 * u + (tp + h / 2 + 60 * k) * (1 - u)}) rotate(${-4 * u}) scale(${u + k * (1 - u)})`, `<svg x="-340" y="-430" width="680" height="740" viewBox="${l} ${tp} ${w} ${h}">${pic}</svg>` + im("photo_frame", 0, 0)) + (t > Q.LOST.again ? im("again", 540, 1366, Q.pop(t, Q.LOST.again)) : ""); };
  const sparks = (list, o = 1) => list.map(([x, y, k]) => im("spark", F.x + x, F.y + y, k, 0, o)).join("");
  const screens = [bg + S.person({ up: 0, lid: .15 }) + sky(0) + im("hint_5", 540, 1330), bg + S.person({ up: 0, lid: .45 }, 3) + hud(.65, .42), bg + S.person({ up: 1, lid: 0 }) + hud(.3, .5) + sparks(SPARKS), lost(1.2, ""), lost(9, bg + S.person({ up: 0, lid: 0 })),
    bg + S.person("smile") + im("sun_glow", 540, 300) + im("sun_big", 540, 300) + WIN.map(([x, y, k]) => im("spark", x, y, k)).join("") + im("again", 540, 1366)];
  await draw(1648, 1934, "0 0 3296 3868", R(0, 0, 3296, 3868, 0, "#15151d") + screens.map((x, i) => `<svg x="${(i % 3) * 1108}" y="${Math.floor(i / 3) * 1948}" width="1080" height="1920" viewBox="0 0 1080 1920">${x.replaceAll('id="e', `id="s${i}e`).replaceAll("url(#e0", `url(#s${i}e0`).replaceAll("url(#e2", `url(#s${i}e2`)}</svg>`).join(""), path.join(PRE, "all.png"), false);
  await draw(320, 320, "-270 -270 540 540", R(-270, -270, 540, 540, 0, "#26307A") + C(0, 0, 236, "#3B49A8") + C(0, 30, 176, YEL, 'stroke="#fff" stroke-width="16" filter="url(#sh)"') + G("translate(0 6) scale(1.12)", L("M-90 4q21 20 42 0M48 4q21 20 42 0", INK, 11) + DOODLES.glasses.replace('stroke-width="10"', 'stroke-width="13"') + DOODLES.moustache) + G("translate(178 -176)", S.moon(0, 0, 46)) + S.zed(-196, -150, .8, -10) + S.zed(-130, -212, 1.05, 8), path.join(PRE, "icon.png"), false);
  // ---- the film: raise the brows, play a little, fall asleep, get drawn on ----
  const FPS = 30, dt = 1 / FPS, face = new Q.Face(), round = new Q.Round(), frames = [], cues = []; let raw = .1, eye = .08, wake = 9, lostAt = -1, sleepShown = 0;
  const raise = [1.5, 3.1, 4.3], N = Math.round(12.2 * FPS), hf = (t) => { const u = t % 1.6; return u < .5 ? 1 : u < .7 ? Math.min(5, Math.floor((u - .5) / .05) + 2) : u < 1.25 ? 5 : Math.max(1, 4 - Math.floor((u - 1.25) / .05)); };
  for (let i = 0; i < N; i++) { const t = i * dt, up = raise.some((a) => t > a && t < a + .45), shut = lostAt < 0 && t > 6.4 || (t > 3.8 && t < 3.93); raw += ((up ? .7 : .1) - raw) * .4; eye += ((shut ? .92 : .08) - eye) * .45; wake += dt; face.step(eye, eye, raw, dt);
    for (const e of round.step(face, dt)) { if (e === "start") cues.push([t, "wake"], [t + .1, "lullaby"]); if (e === "wake") { cues.push([t, "wake"]); wake = 0; } if (e === "asleep" || e === "full") { lostAt = t; cues.push([t, "shutter"], [t + .3, "snore"], [t + Q.LOST.glasses[0], "scribble"], [t + Q.LOST.moustache[0], "scribble"], [t + Q.LOST.star, "pop"], [t + Q.LOST.heart, "pop"]); } }
    const lv = Math.max(0, (raw - .1) / .6), k = round.sleep; sleepShown += (k - sleepShown) * .25;
    const person = () => S.person({ up: +lv.toFixed(2), lid: +Math.max(Math.min(1, (eye - .08) / .8), .15 + .4 * sleepShown * (1 - lv)).toFixed(2) }, 4 * sleepShown * (1 - lv));
    frames.push(lostAt >= 0 ? lost(t - lostAt, bg + S.person({ up: 0, lid: 0 })) : bg + person() + (round.state === "wait" ? sky(0) + im("hint_" + hf(t), 540, 1330) : hud(Math.min(1, sleepShown), round.time / Q.ROUND.length) + (wake < .4 ? sparks(SPARKS, 1 - wake / .4) : ""))); }
  const len2 = N / FPS, wav = path.join(JS, "mix.wav"), args = cues.flatMap(([, n]) => ["-i", path.join(AUD, n + ".wav")]);
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args, "-filter_complex", cues.map(([t, n], i) => `[${i}]${n === "lullaby" ? `atrim=end=${(lostAt - t).toFixed(2)},afade=t=out:st=${(lostAt - t - .1).toFixed(2)}:d=0.1,` : ""}adelay=${Math.round(t * 1000)}[a${i}]`).join(";") + ";" + cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,apad=whole_dur=${len2}[o]`, "-map", "[o]", "-t", String(len2), wav]);
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(PRE, "film.mp4")], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((ok, no) => ff.on("close", (c) => c ? no(new Error("ffmpeg " + c)) : ok()));
  for (const pg of pages) { await pg.setViewportSize({ width: 540, height: 960 }); await pg.setContent(`<style>body{margin:0}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg><div id="r"></div>`); }
  for (let i = 0; i < N; i += 4) for (const f of await Promise.all(pages.map(async (pg, j) => { if (i + j >= N) return null; await pg.evaluate(async (h) => { document.getElementById("r").innerHTML = h; await Promise.all([...document.querySelectorAll("image")].map((e) => e.decode ? e.decode().catch(() => 0) : 0)); }, S.svg(frames[i + j], 540)); return pg.screenshot({ type: "jpeg", quality: 92 }); }))) if (f) ff.stdin.write(f);
  ff.stdin.end(); await done; await b.close(); console.log("lost at", lostAt.toFixed(2), "of", len2);
})();
