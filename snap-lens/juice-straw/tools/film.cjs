// Plays the game with the real Round.ts, Rules.ts and Tower.ts and the cut pictures: ../preview/upgrade.png and ../preview/upgrade.mp4. Run: node film.cjs (make_assets.cjs runs it)
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync, spawn } = require("child_process"), { chromium } = require("playwright"), S = require("./screens.cjs"), { DEFS, R } = require("./lib.cjs");
const ROOT = path.join(__dirname, ".."), TEX = path.join(ROOT, "Assets", "Textures"), PRE = path.join(ROOT, "preview"), JS = fs.mkdtempSync(path.join(os.tmpdir(), "juice"));
execFileSync("npx", ["--no-install", "tsc", "--strictPropertyInitialization", "false", "--strictNullChecks", "false", "--target", "es2019", "--module", "commonjs", "--outDir", JS, ...["Round", "Tower"].map((n) => path.join(ROOT, "Assets", "Scripts", n + ".ts"))]);
const Q = require(path.join(JS, "Rules.js")), Y = require(path.join(JS, "Layout.js")), T = require(path.join(JS, "Tower.js")), { onFace } = require(path.join(JS, "Face.js")), { Round } = require(path.join(JS, "Round.js"));
const FPS = 30, dt = 1 / FPS, SPARKS = [[-130, -86, .75], [130, -106, .9], [-160, 34, .5], [190, 14, .6]], DROPS = [[-180, -266, 1, -30], [-120, -336, .8, -14], [140, -296, 1.1, 24], [200, -406, .7, 34], [40, -386, .9, 6]];
const clamp = (v) => Math.max(0, Math.min(1, v)), used = new Set();
const im = (n, x, y, kx = 1, ky = kx, t = 0, o = 1) => { if (o <= 0 || !kx || !ky) return ""; used.add(n); return `<use href="#i_${n}" opacity="${o.toFixed(2)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${t.toFixed(1)}) scale(${kx.toFixed(4)} ${ky.toFixed(4)})"/>`; };
const num = (s, x, y, k) => [...String(s)].map((d, i, a) => im("num_" + d, x + (i - (a.length - 1) / 2) * Y.DIGIT * k, y, k)).join("");
const headAt = (t) => { const lean = 4 * Math.sin(t * 1.1), eyes = [540 + 14 * Math.sin(t * .8), 640], f = { eyes, unit: 116, lean }; return { ...f, mouth: onFace(f, 0, 1), chin: onFace(f, 0, 1.57) }; };
const HITS = 6, BEST = 4;
function record() {
  const g = new Round(), frames = [], cues = [], play = (n, at) => cues.push([at, n]); let t = 0, landed = -9, missAt = -1, wait = 1.1;
  while (missAt < 0 || t - missAt < 3.2) {
    const f = headAt(t), n = g.drinks, was = g.phase; g.flavourName = T.flavour(n);
    if (g.phase === "play") { wait -= dt; const near = Q.sweep(g.way); if (wait <= 0 && (n < HITS ? Math.abs(near) < 12 : Math.abs(near - 105) < 12)) g.tap(); }
    const fast = n > 0 && g.phase !== "play" && missAt < 0 ? T.HURRY : 1;
    for (const s of g.update(dt * fast, f)) { play(s === "drink" && n > 0 ? "drink_fast" : s, t); if (s === "miss") { missAt = t; play("topple", t + .1); play("record", t + Q.TIME.retry); } if (s === "hit" && T.isGold(n)) play("gold", t + .1); }
    if (was === "leave" && g.phase === "next") { landed = t; play("stack", t + T.PILE_TIME.fall); wait = .2; }
    frames.push({ t, f, n: g.drinks, landed, missAt, phase: g.phase, pt: g.t, box: g.box, tip: g.tip, stretch: g.stretch, heading: g.heading, hit: g.hit, tapped: g.tapped, wet: g.wet, retry: g.canRetry }); t += dt; if (t > 60) throw new Error("too long");
  }
  return { frames, cues };
}
function paint(q) {
  const { t, f, phase, pt, box: b, tip: [tx, ty] } = q, n = T.flavour(q.n), lost = q.missAt >= 0 ? t - q.missAt : -1, at = t - q.landed;
  const mood = lost >= 0 ? "dance" : ["cheer", "lift", "drink", "leave"].includes(phase) || at < .5 ? "smile" : "calm";
  // the pile on the head
  let pileArt = ""; const wide = Y.FLAT.wide * f.unit / Y.FLAT.picture, list = T.pile(q.n, f.eyes[1] / f.unit, t, f.lean);
  list.forEach((p, i) => { const last = i === list.length - 1, [up, w, h] = last && lost < 0 ? T.landing(at) : [0, 1, 1], [dx, dy, spin] = lost > .1 ? T.tumble(i, lost - .1) : [0, 0, 0], c = onFace(f, p.x + dx, p.y + dy - up); if (lost < T.PILE_TIME.tumble + .3) pileArt += im("flat_" + T.flavour(p.box), c[0], c[1], wide * p.scale * w, wide * p.scale * h, f.lean + p.turn + spin); });
  const wet = q.wet, size = (i) => Q.splatSize(wet - Q.TIME.splat - i * Q.TIME.splatGap);
  let a = S.room() + G(f, mood) + pileArt; if (wet >= 0) { Y.FACE_SPLATS.forEach(([x, y], i) => { const p = onFace(f, x, y); a += im(`splat_${n}_${i + 1}`, p[0], p[1], size(i), undefined, f.lean); }); Y.SCREEN_SPLATS.forEach(([x, y], i) => { a += im(`splat_${n}_${i + 5}`, x, y, size(i + 4)); }); }
  // the box and the straw, as in JuiceStraw.ts
  const gone = phase === "leave" ? 1 - clamp(pt / Q.TIME.leave) : phase === "next" ? Q.splatSize(pt * .6) : 1, k = b.scale * gone, on = q.hit && ["cheer", "lift", "drink", "leave"].includes(phase), missed = !q.hit && (phase === "bend" || phase === "splash");
  const sq = phase === "drink" ? Q.squeeze(pt) : { frame: phase === "leave" ? 4 : missed ? 1 : 0, wide: 1 }, shiver = phase === "bend" ? -3 : phase === "splash" ? -3 * clamp(1 - pt / Q.TIME.jet) : 0;
  a += im(`box_${n}_${sq.frame}`, b.x, b.y, k * sq.wide, k, shiver); if (on) a += im("hole_open", b.x, b.y, k);
  if (T.isGold(q.n) && ["next", "play"].includes(phase)) SPARKS.forEach(([x, y, s], i) => { a += im("spark", b.x + x * 1.25 * k, b.y + y * k + 60 * k, s * .8 * k * Math.abs(Math.sin(t * 3 + i * 1.6))); });
  if (phase === "splash" && pt < Q.TIME.jet) { const u = pt / Q.TIME.jet, up = Math.sin(Math.PI * Math.pow(u, .7)), far = 1 - (1 - u) ** 2; a += im("jet_" + n, b.x, b.y, k * (.6 + .4 * up), k * up); DROPS.forEach(([x, y, s, r]) => { a += im("drop_" + n, b.x + x * far * k, b.y + y * far * k, s * k, undefined, r, clamp(u / .15) * clamp((1 - u) / .25)); }); }
  if (missed) a += im("straw_bent", tx, ty, k, k, 14); else if (phase !== "next") { const high = ty + (Q.STRAW.body - Q.STRAW.body * q.stretch) * k; a += im("straw_body", tx, ty, k, k * q.stretch) + im("straw_top", tx, high, k); if (phase === "play") a += im(q.heading > 0 ? "whoosh" : "whoosh_right", tx, ty, k); if (phase === "drink" || phase === "leave") a += im("fill_body_" + n, tx, ty, k, k * q.stretch) + im("fill_top_" + n, tx, high, k); }
  if (phase === "cheer") { a += im("mark_ok", ...Y.MARK, Q.splatSize(pt)); SPARKS.forEach(([x, y, s], i) => { a += im("spark", b.x + x * b.scale, b.y + y * b.scale, s * b.scale * Q.splatSize(pt - i * .05)); }); }
  if (q.retry) a += im("mark_no", ...Y.MARK, Q.splatSize(pt - Q.TIME.retry + .01)); if (q.retry || (phase === "play" && !q.tapped)) a += im("hand", ...Y.HAND, .92 + .08 * (.5 + .5 * Math.sin(t * 7)));
  // the points: they jump when a box lands, and grow after a miss
  const land = at - T.PILE_TIME.fall, seen = land >= 0 ? q.n : Math.max(0, q.n - 1), pts = T.points(seen), got = land >= 0 ? pts - T.points(q.n - 1) : 0, big = lost > Q.TIME.retry ? 1.2 : 1 + .3 * Math.max(0, 1 - land / .25) * (land >= 0 ? 1 : 0);
  if (pts) a += num(pts, Y.SCORE[0], Y.SCORE[1], Y.SCORE[2] * big); if (got > 1 && land < .8) a += num("p" + got, f.eyes[0] + 290, 380 - 60 * land, .8 * Q.splatSize(land + .05));
  const best = Math.max(BEST, lost > Q.TIME.retry ? pts : 0), pop = lost > Q.TIME.retry ? Q.splatSize(lost - Q.TIME.retry) : 1, [rx, ry, rk] = Y.RECORD; a += im("crown", rx - 52, ry, rk * pop) + num(best, rx + 22, ry, rk * pop);
  if (lost > Q.TIME.retry) SPARKS.forEach(([x, y, s], i) => { a += im("spark", Y.SCORE[0] + x * .75, Y.SCORE[1] + 30 + y * .9, s * .8 * Q.splatSize(lost - Q.TIME.retry - .1 - i * .06)); });
  return a;
}
const G = (f, mood) => `<g transform="translate(${f.eyes[0] - 540} ${f.eyes[1] - S.FACE}) rotate(${f.lean * .999} 540 ${S.FACE})">${S.person(mood)}</g>`;
(async () => {
  const { frames, cues } = record(), at = (ok) => frames.find(ok), pick = [at((q) => q.t > .4), at((q) => q.n === 1 && q.t - q.landed > .3), at((q) => q.n === 3 && q.phase === "drink" && q.pt > .9), at((q) => q.n === 4 && q.phase === "play"), at((q) => q.n === 5 && q.t - q.landed > .4), at((q) => q.missAt >= 0 && q.t - q.missAt > .5), frames[frames.length - 5]].filter(Boolean).filter((_, i) => i !== 1);
  const arts = frames.map(paint), show = pick.map(paint), b = await chromium.launch(), pages = await Promise.all([0, 1, 2, 3].map(() => b.newPage()));
  const defs = DEFS + S.MORE + "<defs>" + [...used].map((n) => { const m = { whoosh_right: "whoosh", shake_left: "shake" }[n], [x, y, w, h] = Y.BOX[m || n]; return `<image id="i_${n}" href="data:image/png;base64,${fs.readFileSync(path.join(TEX, n + ".png")).toString("base64")}" x="${m ? -x - w : x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`; }).join("") + "</defs>";
  const p = pages[0]; await p.setViewportSize({ width: 1648, height: 1934 }); await p.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="1648" height="1934" viewBox="0 0 3296 3868">${defs}${R(0, 0, 3296, 3868, 0, "#15151d")}${show.map((x, i) => `<svg x="${(i % 3) * 1108}" y="${Math.floor(i / 3) * 1948}" width="1080" height="1920" viewBox="0 0 1080 1920">${x}</svg>`).join("")}</svg>`); await p.waitForTimeout(400); await p.screenshot({ path: path.join(PRE, "upgrade.png") });
  const N = arts.length, secs = N / FPS, wav = path.join(JS, "mix.wav");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...cues.flatMap(([, n]) => ["-i", path.join(ROOT, "Assets", "Audio", n + ".wav")]), "-filter_complex", cues.map(([s], i) => `[${i}]adelay=${Math.round(s * 1000)}[a${i}]`).join(";") + ";" + cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,alimiter=limit=.9,apad=whole_dur=${secs}[o]`, "-map", "[o]", "-ar", "44100", "-t", String(secs), wav]);
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(PRE, "upgrade.mp4")], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((ok, no) => ff.on("close", (c) => c ? no(new Error("ffmpeg " + c)) : ok()));
  for (const pg of pages) { await pg.setViewportSize({ width: 720, height: 1280 }); await pg.setContent(`<style>body{margin:0}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${defs}</svg><div id="r"></div>`); await pg.waitForTimeout(300); }
  for (let i = 0; i < N; i += 4) for (const f of await Promise.all(pages.map(async (pg, j) => { if (i + j >= N) return null; await pg.evaluate((h) => { document.getElementById("r").innerHTML = h; }, S.svg(arts[i + j], 720)); return pg.screenshot({ type: "jpeg", quality: 92 }); }))) if (f) ff.stdin.write(f);
  ff.stdin.end(); await done; await b.close(); console.log("film", secs.toFixed(1), "s, boxes", frames[N - 1].n, "points", T.points(frames[N - 1].n));
})();
