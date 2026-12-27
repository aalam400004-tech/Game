// Cuts the pictures, writes ../Assets/Scripts/Layout.ts, then rebuilds the screens, the icon and a film with sound FROM those files with the real Rules.ts.
// Run after make_audio.py: node make_assets.cjs
const fs = require("fs"), path = require("path"), os = require("os"), { spawn, execFileSync } = require("child_process"), { chromium } = require("playwright");
const { P, L, C, E, R, G, DEFS } = require("./lib.cjs"), S = require("./screens.cjs"), { INK, YEL, TEAM } = S;
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "Assets", "Textures"), PRE = path.join(ROOT, "preview"), AUD = path.join(ROOT, "Assets", "Audio"), JS = fs.mkdtempSync(path.join(os.tmpdir(), "cups"));
execFileSync("npx", ["--no-install", "tsc", "--strict", "--target", "es2019", "--module", "commonjs", "--outDir", JS, path.join(ROOT, "Assets", "Scripts", "Rules.ts")]);
const Q = require(path.join(JS, "Rules.js")), sq = (r) => [-r, -r, 2 * r, 2 * r], LINE = 'stroke="#fff" stroke-width="7"';
const POTBOX = [-90, -152, 180, 176], small = "M-15 -24C-25 -4 -22 18 -12 22H12C22 18 25 -4 15 -24Z", mark = (ok) => C(0, 0, 26, ok ? "#1FC46A" : "#5A6180", 'stroke="#fff" stroke-width="5"') + L(ok ? "M-10 1l7 8l14 -16" : "M-8 -8l16 16m0 -16l-16 16", "#fff", 7);
// name: [x, y, w, h, svg, quality]. The box is relative to the point where the picture is placed.
const A = {
  // the table goes on below and beside 1080x1920, for longer and wider screens
  table: [-740, -40, 1480, 1300, `<defs><linearGradient id="long" gradientUnits="userSpaceOnUse" x1="0" y1="985" x2="0" y2="1920"><stop offset="0" stop-color="#5A3FB8"/><stop offset="1" stop-color="#3A2488"/></linearGradient></defs>` + G("translate(-540 -985)", S.table().replace("M190 985H890L1180 1920H-100Z", "M190 985H890L1328.9 2400H-248.9Z").replace("url(#top)", "url(#long)").replace("M540 1000V1920", "M540 1000V2400")), .55], ball: [...sq(66), S.ball(0, 0), 1.5], dot: [...sq(14), C(0, 0, 12, "#fff"), 1.5], spark: [...sq(52), S.spark(0, 0, 46), 1],
  side_a: [-222, -54, 444, 108, R(-215, -46, 430, 92, 46, TEAM.a[2], LINE + ' opacity=".94"'), 1], side_b: [-222, -54, 444, 108, R(-215, -46, 430, 92, 46, TEAM.b[2], LINE + ' opacity=".94"'), 1], side_off: [-222, -54, 444, 108, R(-215, -46, 430, 92, 46, "#12162E", 'opacity=".5"'), .7],
  person: [-32, -36, 64, 70, S.head(0, 0, .95, "#fff"), 1.2], small_a: [-27, -30, 54, 58, P(small, TEAM.a[0], 'stroke="#fff" stroke-width="4" stroke-linejoin="round"'), 1.4], small_b: [-27, -30, 54, 58, P(small, TEAM.b[0], 'stroke="#fff" stroke-width="4" stroke-linejoin="round"'), 1.4], small_gone: [-27, -30, 54, 58, P(small, "#fff", 'opacity=".22"'), 1],
  mark_hit: [...sq(32), mark(1), 1.4], mark_miss: [...sq(32), mark(0), 1.4], finger: [-130, -60, 260, 320, S.finger(0, 0), 1], crown: [-104, -100, 208, 170, S.crown(0, 0, 1), 1.6], rays: [-190, -70, 380, 110, L("M-140 -35l-34 -14M-148 15h-38M140 -35l34 -14M148 15h38", "#fff", 12), 1],
  alone: [...sq(126), S.btn(0, 0, 96, "#7A4DFF", S.head(0, -2, 1.7, "#fff")), 1], friends: [...sq(126), S.btn(0, 0, 96, "#FF4F8B", S.head(-32, -2, 1.4, "#fff") + S.head(34, -2, 1.4, YEL)), 1],
  send: [...sq(104), S.send(0, 0, 74), 1.2], pass: [...sq(104), S.pass(0, 0, 74), 1.2], again: [...sq(92), S.again(0, 0), 1.2], skip: [...sq(90), S.btn(0, 0, 60, "#12162E", P("M-26 -26L4 0L-26 26ZM6 -26L36 0L6 26Z", "#fff")), 1.2],
  solo_bar: [-214, -58, 428, 116, R(-210, -54, 420, 108, 54, "#12162E", 'opacity=".5"'), .7], life_gone: [...sq(30), C(0, 0, 24, "#fff", 'opacity=".25"'), 1], arrow: [-40, -30, 80, 60, L("M-30 0H30l-22 -20m22 20l-22 20", "#fff", 11), 1],
};
for (const t of "ab") for (const m of ["ok", "happy", "scared"]) A[`pot_${t}_${m}`] = [...POTBOX, S.cup(t, 0, 0, 1, m), 1.3];
for (let i = 0; i <= 9; i++) A["num_" + i] = [-66, -96, 132, 196, S.num(i, 0, 0), 1.1];
["#FF4F8B", "#3FD0C2", YEL, "#7A4DFF"].forEach((c, i) => A["paper_" + (i + 1)] = [-15, -8, 30, 16, R(-13, -6, 26, 12, 4, c), 1.5]);
const HUD = [285, 795, 280], SLOT = [0, 1, 2, 3, 4, 5].map((i) => -116 + i * 56), BTN = [540, 1360], MARKS = [470, 540, 610], TOP = [[400, 1170, 1.15, -8], [540, 1150, 1.15, 0], [680, 1170, 1.15, 8]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); for (const d of [OUT, PRE]) for (const f of fs.readdirSync(d)) if (/\.(png|mp4)$/.test(f)) fs.unlinkSync(path.join(d, f));
  const b = await chromium.launch(), pages = await Promise.all([0, 1, 2, 3].map(() => b.newPage())), p = pages[0];
  const draw = async (w, h, box, body, file, clear = true, page = p) => { await page.setViewportSize({ width: w, height: h }); await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${DEFS}${S.MORE}${body}</svg>`); await page.screenshot({ path: file, omitBackground: clear }); };
  const jobs = Object.entries(A); await Promise.all(pages.map(async (pg) => { for (let j; (j = jobs.shift());) { const [n, [x, y, w, h, s, k]] = j; await draw(Math.round(w * k), Math.round(h * k), `${x} ${y} ${w} ${h}`, s, path.join(OUT, n + ".png"), true, pg); } }));
  fs.writeFileSync(path.join(ROOT, "Assets", "Scripts", "Layout.ts"), `// Generated by tools/make_assets.cjs. Screen pixels on 1080x1920, origin top left, y down.
/** BOX: [left, top, width, height] of each picture, measured from the point where it is placed. pot: the middle of its bottom. finger: its tip. */
export const BOX: { [name: string]: number[] } = {
${Object.entries(A).map(([n, [x, y, w, h]]) => `    ${n}: [${x}, ${y}, ${w}, ${h}],`).join("\n")}
};
export const TABLE = [540, 985];
/** Top row, two players: x of your own side (always left), x of the other side, y. Then the person and the six small pots, from the middle of a side. */
export const HUD = ${JSON.stringify(HUD)}, PERSON_X = -172, SMALL_X = ${JSON.stringify(SLOT)};
/** The three throws of a turn: x of each, y. A throw still to come shows ball at MARK_BALL. */
export const MARKS = ${JSON.stringify(MARKS)}, MARKS_Y = 1420, MARKS_Y_END = 1240, MARK_BALL = .5;
/** The button of the moment (send, pass, skip, again), and the two at the beginning */
export const BUTTON = ${JSON.stringify(BTN)}, ALONE = [330, 1330], FRIENDS = [750, 1330], TOUCH = 100;
/** The picture that is sent: a big ball [x, y, scale, degrees] with rays at the same point */
export const CALL = [540, 1325, 1.75, -12];
/** Alone, top row: the bar, the score [x, y, scale], x of each ball; the arrows [x, y] */
export const SOLO_BAR = [540, 280], SOLO_SCORE = [430, 280, .62], LIVES_X = [560, 626, 692], LIFE_BALL = .56, ARROWS = [[300, 1210], [780, 1210]];
/** The end: three happy pots [x, y, scale, degrees]; the crown above the head (in face widths above the eyes); the record */
export const PARTY = ${JSON.stringify(TOP)}, CROWN = { up: 1.05, width: .85 }, RECORD = [540, 1130, 1.7], RECORD_CROWN = [540, 975, .95];
/** Digits of a number stand this far apart, times its scale */
export const DIGIT = 76;
/** Teaching: the finger drags from HAND by HINT_DRAG in 0.8 s, waits 0.5 s, and starts over */
export const HINT_DRAG = [0, -175];
export const SAFE = { top: 230, bottom: 1440 };
`);
  const src = {}; for (const n in A) src[n] = "data:image/png;base64," + fs.readFileSync(path.join(OUT, n + ".png")).toString("base64");
  const im = (n, x, y, k = 1, t = 0, o = 1) => { const [a, c, w, h] = A[n]; return k <= 0 || o <= 0 ? "" : `<image href="${src[n]}" x="${a}" y="${c}" width="${w}" height="${h}" opacity="${o}" transform="translate(${x} ${y}) rotate(${t}) scale(${k})"/>`; };
  const H = Q.HAND, table = im("table", 540, 985), other = (t) => t === "a" ? "b" : "a", finger = (x, y) => im("finger", x + 30, y - 40), has = (bits, i) => bits >> i & 1;
  const pots = (team, bits, mood = () => "ok", dx = 0, extra = {}) => Q.SPOTS.map(([x, y, s], i) => { const e = extra[i]; return has(bits, i) ? im(`pot_${team}_${mood(i)}`, x + dx, y, s) : e !== undefined ? im(`pot_${team}_happy`, x + dx, y - Q.caught(e)[0], s * Q.caught(e)[1]) : ""; }).join("");
  const side = (me, x, left, on) => im(on ? "side_" + me : "side_off", x, HUD[2]) + im("person", x - 172, HUD[2]) + SLOT.map((d, i) => im(i < Q.count(left) ? "small_" + other(me) : "small_gone", x + d, HUD[2])).join("");
  const hud = (me, mine, theirs, myTurn) => side(me, HUD[0], mine, myTurn) + side(other(me), HUD[1], theirs, !myTurn);
  const marks = (r, y = 1420) => MARKS.map((x, i) => r[i] === undefined ? im("ball", x, y, .5) : im(r[i] ? "mark_hit" : "mark_miss", x, y)).join("");
  const dots = (g, n) => Q.dots(n).map((u) => { const q = Q.flight(g, u); return im("dot", q.x, q.y, .65 + .35 * u, 0, .9); }).join(""), fly = (g, u) => { const q = Q.flight(g, u); return im("ball", q.x, q.y, q.scale, q.turn); };
  const sparks = (g, o) => [[-82, -44, .72], [88, -40, .85], [0, -96, .6]].map(([x, y, k]) => im("spark", g.x + x, g.y + y, k, 0, o)).join(""), number = (n, x, y, k) => [...String(n)].map((d, i, a) => im("num_" + d, x + (i - (a.length - 1) / 2) * 76 * k, y, k)).join("");
  const soloBar = (n, l) => im("solo_bar", 540, 280) + number(n, 430, 280, .62) + [560, 626, 692].map((x, i) => i < l ? im("ball", x, 280, .56) : im("life_gone", x, 280)).join(""), arrows = im("arrow", 300, 1210, 1, 180) + im("arrow", 780, 1210);
  const paper = (t) => Array.from({ length: 34 }, (_, i) => { const y = 180 + ((i * 331) % 700) + t * (110 + (i * 37) % 90); return im("paper_" + (i % 4 + 1), 60 + (i * 197) % 960 + 24 * Math.sin(t * 3 + i), y, 1, (i * 47) % 360 + t * 160, Math.max(0, Math.min(1, (1150 - y) / 200))); }).join("");
  const party = (team, t = 9) => TOP.map(([x, y, k, r], i) => im(`pot_${team}_happy`, x, y - 40 * Math.abs(Math.sin(t * 6 + i)) * (t < 8), k * Q.pop(t - .1 * i), r)).join(""), call = (t = 0) => im("rays", 540, 1325, 1 + .06 * Math.sin(t * 9)) + im("ball", 540, 1325, 1.75, -12);
  const base = (who) => S.room() + who + table, me = (m) => S.person(m), fr = (m) => S.friend(m), o4 = Q.opening(4), scared = () => "scared", some = (i) => i > 2 ? "scared" : "ok", M41 = Q.ALL & ~18;
  const screens = [base(me(S.calm)) + pots("b", Q.ALL) + im("alone", 330, 1330) + im("friends", 750, 1330), base(me(S.focus)) + pots("b", Q.ALL, some) + hud("a", Q.ALL, Q.ALL, true) + dots(o4, 0) + im("ball", H.x, H.y) + finger(576, 1245),
    base(me(S.wow)) + pots("b", Q.ALL & ~16, some, 0, { 4: .1 }) + sparks(o4, 1) + hud("a", Q.ALL & ~16, Q.ALL, true) + marks([1]), base(me("smile")) + pots("b", M41) + hud("a", M41, Q.ALL, false) + marks([1, 0, 1], 1240) + im("send", ...BTN),
    base(me("smile")) + pots("b", M41, scared) + hud("a", M41, Q.ALL, false) + call(), base(fr(S.wow)) + pots("b", Q.ALL, some) + hud("b", Q.ALL, Q.ALL, false) + fly(o4, .8) + im("skip", ...BTN),
    base(fr(S.focus)) + pots("a", Q.ALL, some) + hud("b", Q.ALL, M41, true) + dots(Q.opening(5), 5) + im("ball", H.x, H.y) + finger(560, 1260), base(me("smile")) + party("a") + im("crown", 540, 300, 1.7) + paper(.6) + im("send", ...BTN),
    base(me(S.wow)) + pots("b", Q.ALL & ~9, some, 70) + arrows + soloBar(14, 2) + im("ball", 610, 780, .74, 60), base(me("smile")) + number(23, 540, 1130, 1.7) + im("crown", 540, 975, .95) + sparks({ x: 540, y: 1140 }, 0) + im("again", ...BTN)];
  await draw(2056, 1437, "0 0 5551 3880", R(0, 0, 5560, 3880, 0, "#15151d") + screens.map((x, i) => `<svg x="${(i % 5) * 1118}" y="${Math.floor(i / 5) * 1958}" width="1080" height="1920" viewBox="0 0 1080 1920">${x.replaceAll('id="e', `id="s${i}e`).replaceAll("url(#e", `url(#s${i}e`)}</svg>`).join(""), path.join(PRE, "all.png"), false);
  await draw(320, 320, "-270 -270 540 540", R(-270, -270, 540, 540, 0, "#5A3FB8") + C(0, 0, 238, "#7455DB") + im("pot_b_happy", 0, 214, 2.75) + im("ball", 26, -168, 1.75, -14) + L("M-118 -214q16 -26 44 -34M-150 -160q2 -14 8 -26", "#fff", 13) + im("spark", 176, -112, 1.1) + im("spark", -182, -72, .8), path.join(PRE, "icon.png"), false);
  // ---- the film: choose, my turn, the snap, my friend's turn with the replay, the winning throw, then alone ----
  const FPS = 30, frames = [], cues = []; let T = 0; const ez = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, cue = (n, at = 0) => cues.push([T + at, n]);
  const clip = (secs, f) => { const n = Math.round(secs * FPS); for (let i = 0; i < n; i++) frames.push(f(i / FPS)); T += n / FPS; };
  const nod = (m, w = me) => w(m), HX = (g) => ({ x: H.x + (g.x - H.x) / Q.DRAG.gain, y: H.y + (g.y - H.y) / Q.DRAG.gain });
  // one throw: drag, fly, land. scene(mood, pots standing, extra, over) paints the rest
  const toss = (scene, g, thrown, standing, land, streak, hand = true, speed = 1) => {
    if (hand) clip(.6, (t) => { const q = HX(g), k = ez(t / .5), now = { x: H.x + (q.x - H.x) * k, y: H.y + (q.y - H.y) * k }, a = Q.aim(H, now); return scene(S.focus, standing, {}, (a ? dots(a, thrown) : "") + im("ball", H.x, H.y) + finger(now.x, now.y), t); });
    cue("throw"); clip(Q.TIME.flight / speed, (t) => scene(S.wow, standing, {}, fly(g, t * speed / Q.TIME.flight), t));
    const hit = land.kind === "hit", after = hit ? standing & ~(1 << land.pot) : standing; cue(hit ? "hit_" + streak : land.kind);
    clip((hit ? Q.TIME.afterHit : Q.TIME.afterMiss) / speed, (t) => { const z = Q.bounce(g, t); return scene(hit ? "smile" : S.wow, after, hit ? { [land.pot]: t } : {}, (hit ? sparks(g, 1 - t / .7) : im("ball", z.x, z.y, z.scale, z.turn, 1 - z.gone)) + (hand && t > .4 ? im("ball", H.x, H.y, Q.pop(t - .4)) : ""), t, true); });
    return after; };
  clip(1.5, (t) => base(me(S.calm)) + pots("b", Q.ALL) + im("alone", 330, 1330) + im("friends", 750, 1330, t > 1.2 ? .9 : 1) + (t > .6 ? finger(750 + 120 * (1 - ez((t - .6) / .5)), 1350 + 90 * (1 - ez((t - .6) / .5))) : "")); cue("tap");
  const m = new Q.Match(), log = []; m.begin(); const aims = [o4, { x: Q.opening(0).x - 60, y: Q.opening(0).y + 6 }, { x: Q.opening(1).x + 8, y: Q.opening(1).y - 4 }];
  let streak = 0; aims.forEach((g, n) => { const was = m.left[0], r = m.toss(g); streak = r.kind === "hit" ? streak + 1 : 0; const shown = [...log]; log.push(r.kind === "hit");
    toss((mood, st, ex, over, t, done) => base(me(mood)) + pots("b", st, some, 0, ex) + hud("a", st, Q.ALL, true) + marks(done ? log.slice(0, n + 1) : shown) + over, r.kind === "rim" ? g : g, n, was, r, Math.max(1, streak)); });
  const left = m.left[0]; m.end(); clip(1.1, (t) => base(me("smile")) + pots("b", left) + hud("a", left, Q.ALL, false) + marks(log, 1240) + im("send", BTN[0], BTN[1], Q.pop(t) * (t > .9 ? .9 : 1)) + (t > .4 ? finger(560 + 90 * (1 - ez((t - .4) / .4)), 1370 + 60 * (1 - ez((t - .4) / .4))) : "")); cue("send");
  clip(1.5, (t) => base(me("smile")) + pots("b", left, scared) + hud("a", left, Q.ALL, false) + call(t) + R(0, 0, 1080, 1920, 0, "#fff", `opacity="${Math.max(0, 1 - t / .3)}"`));
  const slide = (t, a) => t < .3 ? G(`translate(${1080 * (1 - ez(t / .3))} 0)`, a) : a, shared = Q.Match.from(JSON.parse(JSON.stringify(m.data)));
  let first = true; for (const r of shared.replay()) { const f0 = first; first = false; toss((mood, st, ex, over, t, done) => { const x = base(fr(mood === "smile" ? S.wow : mood)) + pots("b", st, some, 0, ex) + hud("b", Q.ALL, st, false) + im("skip", ...BTN) + over; return f0 && !done ? slide(t, x) : x; }, r.target, 9, r.standing, r.landing, 1, false, 1.35); }
  shared.begin(); { const g = Q.opening(5), was = shared.left[1], r = shared.toss(g); toss((mood, st, ex, over, t, done) => base(fr(mood)) + pots("a", st, some, 0, ex) + hud("b", st, left, true) + marks(done ? [1] : []) + over, g, 0, was, r, 1); }
  { const one = 1 << 3, g = Q.opening(3); toss((mood, st, ex, over, t, done) => base(me(mood)) + pots("b", st, scared, 0, ex) + hud("a", st, 5, true) + marks(done ? [1] : []) + over, g, 9, one, Q.land(g, one), 3); }
  cue("win"); clip(2.4, (t) => base(me("smile")) + party("a", Math.min(t, 7)) + im("crown", 540, 300 - 260 * (1 - ez(t / .4)), 1.7) + paper(t) + (t > 1 ? im("send", BTN[0], BTN[1], Q.pop(t - 1)) : ""));
  // alone: aimed ahead of the moving pots
  const s = new Q.Solo(); s.score = 21; s.lives = 2; for (let n = 0; n < 2; n++) { const id = [5, 3][n], live = s.left; let g = null, rel = 0; const F1 = Math.round(.75 * FPS), F2 = Math.round(Q.TIME.flight * FPS); const ahead = Object.assign(new Q.Solo(), s); for (let i = 0; i < F1 + F2; i++) ahead.step(1 / FPS); g = Q.opening(id, ahead.dx);
    const shot = (mood, st, ex, over) => base(me(mood)) + pots("b", st, some, s.dx, ex) + arrows + soloBar(s.score, s.lives) + over;
    clip(F1 / FPS, (t) => { s.step(1 / FPS); const q = HX(g), k = ez(t / .6), now = { x: H.x + (q.x - H.x) * k, y: H.y + (q.y - H.y) * k }, a = Q.aim(H, now); return shot(S.focus, live, {}, (a ? dots(a, 9) : "") + im("ball", H.x, H.y) + finger(now.x, now.y)); }); cue("throw");
    clip(F2 / FPS, (t) => { s.step(1 / FPS); return shot(S.wow, live, {}, fly(g, t / Q.TIME.flight)); }); const r = s.toss(g); if (r.kind !== "hit") throw new Error("film: the throw alone missed"); cue("hit_" + (n + 1));
    clip(.8, (t) => { s.step(1 / FPS); return shot("smile", s.left, { [r.pot]: t }, sparks(Q.opening(r.pot, s.dx), 1 - t / .7) + im("ball", H.x, H.y, Q.pop(t - .4))); }); }
  cue("record"); clip(2, (t) => base(me("smile")) + number(23, 540, 1130, 1.7 * Q.pop(t)) + im("crown", 540, 975, .95 * Q.pop(t - .35)) + im("again", BTN[0], BTN[1], Q.pop(t - .8)));
  const N = frames.length, secs = N / FPS, wav = path.join(JS, "mix.wav");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...cues.flatMap(([, n]) => ["-i", path.join(AUD, n + ".wav")]), "-filter_complex", cues.map(([s], i) => `[${i}]adelay=${Math.round(s * 1000)}[a${i}]`).join(";") + ";" + cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${cues.length}:normalize=0,apad=whole_dur=${secs}[o]`, "-map", "[o]", "-t", String(secs), wav]);
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(PRE, "film.mp4")], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((ok, no) => ff.on("close", (c) => c ? no(new Error("ffmpeg " + c)) : ok()));
  for (const pg of pages) { await pg.setViewportSize({ width: 540, height: 960 }); await pg.setContent(`<style>body{margin:0}svg{display:block}</style><svg width="0" height="0" style="position:absolute">${DEFS}${S.MORE}</svg><div id="r"></div>`); }
  for (let i = 0; i < N; i += 4) for (const f of await Promise.all(pages.map(async (pg, j) => { if (i + j >= N) return null; await pg.evaluate(async (h) => { document.getElementById("r").innerHTML = h; await Promise.all([...document.querySelectorAll("image")].map((e) => e.decode ? e.decode().catch(() => 0) : 0)); }, S.svg(frames[i + j], 540)); return pg.screenshot({ type: "jpeg", quality: 92 }); }))) if (f) ff.stdin.write(f);
  ff.stdin.end(); await done; await b.close(); console.log("film", secs.toFixed(1), "s:", cues.map(([s, n]) => s.toFixed(1) + " " + n).join(", "));
})();
