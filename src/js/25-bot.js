/* ================= bot: play the computer (easy / medium / hard) =================
   الكمبيوتر خصم وهمي داخل نظام التحدي نفسه: غرفة وهمية تعطي evaluate() لاعباً ثانياً.
   في دوره يجرّب رميات مخفية على نفس الفيزياء (بعشوائية مزروعة حتى تتكرر النتيجة نفسها)،
   ثم يختار رمية حسب الصعوبة ويرميها قدامك بخطوات ثابتة. */
const BOT_LV = {
  easy: { name: 'سهل', n: 14, p: 0.35, bonus: 25 },
  mid: { name: 'وسط', n: 26, p: 0.6, bonus: 50 },
  hard: { name: 'صعب', n: 44, p: 0.88, bonus: 100 }
};
// [axMin, axMax, ayMin, ayMax] of the drag the bot samples, per game
const BOT_BOX = { bottle: [-10, 200, 40, 260], basket: [0, 230, 20, 260], paper: [0, 230, 20, 260], puck: [-55, 55, 140, 245], cans: [0, 230, 20, 260], penalty: [-140, 140, 50, 210] };
const BOT_DT = 1 / 60, BOT_AIM = 48, BOT_MAXSTEPS = 60 * 10;
const BOT = { lvl: null, h: [], m: 1, streak: 0, room: null };
const botName = () => 'كمبيوتر · ' + BOT_LV[BOT.lvl].name;
const botSkin = () => GAME.botSkin || GAME.skins[wal(GAME.id).use === 1 ? 0 : 1] || GAME.skins[0];

function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function withRng(r, fn) { const o = Math.random; Math.random = r; try { return fn(); } finally { Math.random = o; } }

/* a fake room: me + the computer, shaped like joinRoom()'s api */
function botRoom() {
  let mine = {}, cb = null, tmr = 0;
  const emit = () => { if (!tmr) tmr = setTimeout(() => { tmr = 0; if (cb) cb(); }, 0); };
  return {
    emit,
    peers: () => [
      { kind: 'viewer', peer: 'me', presence: mine, isMe: true, sameTab: true },
      { kind: 'viewer', peer: 'bot', presence: { n: botName(), m: BOT.m, rd: true, h: BOT.h.slice(), t: (+mine.t || Date.now()) + 1, c: [], g: null, k: null, a: 0 }, isMe: false, sameTab: false }
    ],
    presence: (p) => { mine = p; if (p.m > BOT.m) { BOT.m = p.m; BOT.h = []; BOT.streak = 0; } emit(); return Promise.resolve(); },
    onPeers: (c) => { cb = c; return () => { cb = null; }; },
    leave: () => { cb = null; return Promise.resolve(); }
  };
}
function startBot(lvl) {
  if (!GAME || !BOT_LV[lvl]) return;
  if (net.q) stopSeek();
  D.nick = clean(D.nick, 14); if (D.nick) { PREF.nick = D.nick; rawSet('bf-nick', D.nick); }
  BOT.lvl = lvl; BOT.h = []; BOT.m = 1; BOT.streak = 0; BOT.room = botRoom();
  D.bot = lvl; S.bot = null;
  enterDuel(BOT.room, '');
  D.rd = true; pushPresence(); evaluate();   // no ready screen against the computer
}

/* ---------- the bot's turn ---------- */
const botTurn = () => D.bot && (D.phase === 'play' || D.phase === 'done') && BOT.h.length < need(D.h, BOT.h) && BOT.h.length < D.h.length;
function botSnap() { return { st: GAME.st, acc: GAME.acc, x: GAME.botSnap ? GAME.botSnap() : null }; }
function botRestore(s) { GAME.st = s.st; GAME.acc = s.acc; if (GAME.botRestore) GAME.botRestore(s.x); }
function botBegin() {
  if (GAME.botSide) GAME.botSide(true);
  S.bot = { phase: 'think', t: 0, seed: (Math.random() * 2 ** 31) | 0, snap: null, trials: [], aim: null, step: 0, acc: 0, rng: null, sided: !!GAME.botSide };
  S.bot.snap = botSnap();
}
function botSample(best, rad) {
  const b = BOT_BOX[GAME.id] || [-60, 220, 15, 260];
  for (let k = 0; k < 60; k++) {
    let a;
    if (best) a = { ax: best.ax + rnd(-rad, rad), ay: best.ay + rnd(-rad, rad) };
    else a = { ax: rnd(b[0], b[1]), ay: rnd(b[2], b[3]) };
    const l = Math.hypot(a.ax, a.ay); if (l > MAXD) { a.ax *= MAXD / l; a.ay *= MAXD / l; }
    if (GAME.minPower(a)) return a;
  }
  return { ax: (b[0] + b[1]) / 2, ay: b[3] * 0.7 };
}
// run one hidden throw: same seed => same layout and same physics as the visible one
function botRun(aim, seed) {
  const r = mulberry(seed); let res = null;
  withRng(r, () => { GAME.reset(); });
  for (let i = 0; i < BOT_AIM; i++) withRng(r, () => GAME.update(BOT_DT, 'ready'));
  withRng(r, () => GAME.launch(aim));
  for (let i = 0; i < BOT_MAXSTEPS && !res; i++) res = withRng(r, () => GAME.update(BOT_DT, 'flying'));
  return res;
}
function botTrials(budgetMs) {
  const b = S.bot, lv = BOT_LV[BOT.lvl], t0 = performance.now();
  const fxN = FX.parts.length, sh = FX.shakeV, snd = PREF.sound; PREF.sound = false; GAME.trial = true;
  try {
    while (b.trials.length < lv.n && performance.now() - t0 < budgetMs) {
      const okT = b.trials.filter((x) => x.pts > 0).sort((p, q) => q.pts - p.pts);
      const aim = botSample(b.trials.length >= lv.n / 2 && okT.length ? okT[0].aim : null, 14 - 9 * b.trials.length / lv.n);
      botRestore(b.snap);
      let res = null; try { res = botRun(aim, b.seed); } catch (e) { console.error(e); }
      b.trials.push({ aim, pts: res && res.ok ? res.base : 0 });
    }
  } finally { botRestore(b.snap); FX.parts.length = Math.min(FX.parts.length, fxN); FX.shakeV = sh; PREF.sound = snd; GAME.trial = false; }
  return b.trials.length >= lv.n;
}
function botPick() {
  const lv = BOT_LV[BOT.lvl], T = S.bot.trials, ok = T.filter((x) => x.pts > 0), bad = T.filter((x) => x.pts <= 0);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (ok.length && (Math.random() < lv.p || !bad.length)) {
    ok.sort((p, q) => q.pts - p.pts);
    if (BOT.lvl === 'hard') return pick(ok.filter((x) => x.pts === ok[0].pts)).aim;
    if (BOT.lvl === 'mid') return pick(ok.slice(0, Math.max(1, Math.ceil(ok.length / 2)))).aim;
    return pick(ok).aim;
  }
  if (!bad.length) return T[0].aim;
  if (!ok.length) return pick(bad).aim;
  // a near miss looks more human: the failed throw closest to a good one
  const g = ok[0].aim;
  return bad.slice().sort((p, q) => Math.hypot(p.aim.ax - g.ax, p.aim.ay - g.ay) - Math.hypot(q.aim.ax - g.ax, q.aim.ay - g.ay))[0].aim;
}
// called from tick() while S.bot is set; returns the throw's result once
function botStep(dt) {
  const b = S.bot;
  if (b.phase === 'think') {
    b.t += dt;
    if (botTrials(7) && b.t > 0.7) {
      b.aim = botPick(); b.exp = (b.trials.find((x) => x.aim === b.aim) || {}).pts; botRestore(b.snap);
      b.rng = mulberry(b.seed); withRng(b.rng, () => GAME.reset());
      b.phase = 'aim'; b.step = 0; b.acc = 0; S.mode = 'flying';
    }
    return null;
  }
  if (b.phase === 'done') { GAME.update(dt, S.mode); return null; }
  b.acc += Math.min(dt, 0.1);
  while (b.acc >= BOT_DT) {
    b.acc -= BOT_DT;
    if (b.phase === 'aim') {
      withRng(b.rng, () => GAME.update(BOT_DT, 'ready'));
      b.step++;
      if (b.step >= BOT_AIM) { withRng(b.rng, () => GAME.launch(b.aim)); b.phase = 'fly'; b.step = 0; whoosh(); }
      else { const a = botAimNow(); if (GAME.minPower(a)) GAME.preview(a); else GAME.st.preview = { weak: true }; }
    } else {
      const res = withRng(b.rng, () => GAME.update(BOT_DT, 'flying'));
      if (res || ++b.step > BOT_MAXSTEPS) { b.phase = 'done'; return res || { ok: false, title: 'ما ضبطت', sub: '' }; }
    }
  }
  return null;
}
function botAimNow() {
  const k = clamp(S.bot.step / (BOT_AIM * 0.75), 0, 1), e = k * k * (3 - 2 * k);
  return { ax: S.bot.aim.ax * e, ay: S.bot.aim.ay * e };
}
function botFinish(res) {
  if (TEST && S.bot) (window.__botLog = window.__botLog || []).push([S.bot.exp, res.ok ? res.base : 0]);
  S.mode = 'result'; S.resultT = 2.1;
  if (res.ok) {
    const mult = 1 + Math.min(4, Math.floor(BOT.streak / 3)), pts = clamp(Math.round(res.base * mult), 0, 60);
    BOT.streak++; BOT.h = BOT.h.concat([pts]);
    toast('🤖 ' + res.title, '+' + pts + (mult > 1 ? '  ×' + mult : '') + '  ·  ' + roundTag(BOT.h.length), false);
  } else {
    BOT.streak = 0; BOT.h = BOT.h.concat([0]);
    toast('🤖 ' + res.title, 'الكمبيوتر  ·  ' + roundTag(BOT.h.length), true);
  }
  if (BOT.room) BOT.room.emit();
}
function botEnd() {
  if (!S.bot) return;
  if (S.bot.phase === 'think') botRestore(S.bot.snap);
  if (S.bot.sided && GAME && GAME.botSide) GAME.botSide(false);
  S.bot = null;
}
// the ghost drag the bot draws while aiming (screen coords, like a player's drag)
function botDrag() {
  if (!S.bot || S.bot.phase !== 'aim') return null;
  const o = GAME.origin ? GAME.origin() : { x: View.LW * 0.3, y: View.LH * 0.6 }, a = botAimNow();
  const A = S.bot.aim, m = 26;   // keep the whole drag on screen
  const sx = clamp(View.ox + o.x * View.scale, m + Math.max(0, A.ax), View.w - m + Math.min(0, A.ax));
  const sy = clamp(o.y * View.scale - 30, m, View.h - m - Math.max(0, A.ay));
  return { sx, sy, cx: sx - a.ax, cy: sy + a.ay };
}
