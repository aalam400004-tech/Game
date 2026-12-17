/* ================= shell: hub, loop, input, duel, chat, shop, matchmaking ================= */
const ROUNDS = 5, WIN_BONUS = 100, TIE_MAX = 20;
// a tie after the 5 rounds goes to sudden death: one more throw each until someone leads (both sides compute the same)
function need(a, b) {
  let n = ROUNDS;
  while (n < ROUNDS + TIE_MAX && a.length >= n && b.length >= n && sum(a.slice(0, n)) === sum(b.slice(0, n))) n++;
  return n;
}
const roundTag = (k) => k > ROUNDS ? 'ترجيح ' + (k - ROUNDS) : k + '/' + ROUNDS;
const stage = $('#stage'), hubEl = $('#hub'), playEl = $('#play');
let GAME = null;
const S = { view: 'hub', mode: 'ready', score: 0, streak: 0, throws: 0, drag: null, resultT: 0, wasTurn: false, lkey: '' };
const UI = { sheet: null, err: '', cloud: null };

/* ---------- duel state (as in the live page) ---------- */
const D = {
  room: NET, nr: null, on: false, menu: false, full: false, busy: false, err: '', code: '', kind: '', invite: false,
  m: 1, rd: false, h: [], t: 0, nick: PREF.nick, draftCode: '', oppId: null, opp: null, oppSeen: 0, first: false, turnAt: 0,
  phase: 'off', bot: null, finalAt: 0, panelKey: '', lastView: '', leaveArm: 0, unsub: null, feedMsg: '', feedUntil: 0, lastG: null
};
const hintOff = () => D.on && (S.bot ? BOT.h.length >= 3 : D.phase === 'play' && D.h.length >= 3);
host.hintOff = hintOff;
host.skin = () => (GAME ? (S.bot ? botSkin() : GAME.skins[wal(GAME.id).use] || null) : null);
host.streak = () => (S.bot ? BOT.streak : S.streak);
host.solo = () => !D.on;
host.mode = () => (!D.on ? 'solo' : D.bot ? 'bot' : 'duel');
host.botLvl = () => D.bot;
host.round = () => D.m;
host.myIdx = () => D.h.length;
host.shotIdx = () => (D.bot ? BOT.h.length : oppH().length);
host.myTurn = () => D.on && myTurn();
host.oppTurn = () => !!(D.on && (D.bot ? botTurn() : oppTurn()));
host.ready = () => S.mode === 'ready';
host.side = (v) => { D.k = v; pushPresence(); };      // a few numbers for the opponent (the keeper's pick)
host.oppSide = () => (D.opp && D.opp.k) || null;

/* ---------- hub ---------- */
function sizeCanvas(c, w, h) {
  const d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.round(w * d); c.height = Math.round(h * d);
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x;
}
function renderLevel() {
  const n = totalPlays(), lv = Math.floor(n / LEVEL_STEP) + 1, r = n % LEVEL_STEP;
  $('#lvl-n').textContent = 'المستوى ' + lv; $('#lvl-t').textContent = r + ' / ' + LEVEL_STEP; $('#lvl-b').style.width = (r / LEVEL_STEP * 100) + '%';
}
function renderHub() {
  const grid = $('#grid'); grid.textContent = '';
  for (const g of GAMES) {
    const w = wal(g.id), cv2 = el('canvas', { 'aria-hidden': 'true' });
    const tile = el('button', { class: 'tile', type: 'button', style: '--tc:' + g.color, 'aria-label': g.name + '، أفضل نتيجة ' + w.best + '، عملات ' + w.coins, on: { click: () => openSheet(g.id) } },
      cv2, el('div', { class: 'chips' }, el('span', { class: 'chip' }, '🏆 ' + w.best), el('span', { class: 'chip' }, '🪙 ' + w.coins)),
      el('div', { class: 'lab' }, el('b', null, g.name), el('span', null, g.tag)));
    tile.dataset.game = g.id;
    grid.append(tile);
  }
  renderLevel(); drawThumbs();
}
function drawThumbs() {
  for (const t of document.querySelectorAll('.tile')) {
    const g = byId(t.dataset.game), c = t.querySelector('canvas'), r = t.getBoundingClientRect();
    if (!g || !r.width) continue;
    const x = sizeCanvas(c, r.width, r.height); try { g.thumb(x, r.width, r.height); } catch (e) {}
  }
}
function openSheet(id) { UI.sheet = id; D.panelKey = ''; renderPanel(); }
function showHub() {
  if (D.on) leaveDuel();
  if (net.q) stopSeek();
  S.view = 'hub'; GAME = null; FX.clear(); D.menu = false; UI.sheet = null; UI.cloud = null;
  playEl.hidden = true; hubEl.hidden = false; $('#shop').hidden = true;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  renderHub(); renderPanel(); lobbySend();
}
function openGame(id, duel) {
  const g = byId(id); if (!g) return;
  GAME = g; S.view = 'game'; S.mode = 'ready'; S.score = 0; S.streak = 0; S.throws = 0; S.drag = null; S.lkey = ''; W.cur = null;
  UI.sheet = null; FX.clear(); if (g.clear) g.clear(); $('#toast').className = '';
  hubEl.hidden = true; playEl.hidden = false;
  $('#g-title').textContent = g.name; $('#hint').textContent = g.hint; $('#hint').classList.remove('dim');
  try { history.replaceState(null, '', location.pathname + '?g=' + g.id); } catch (e) {}
  g.st = null; layout(true);
  setHUD(false); syncButtons(); renderDuelHud();
  if (duel) { D.kind = ''; D.menu = true; D.err = ''; D.full = false; }
  renderPanel(); lobbySend();
}

/* ---------- layout ---------- */
function layout(force) {
  if (!GAME || S.view !== 'game') return;
  const r = stage.getBoundingClientRect();
  View.w = Math.max(200, r.width); View.h = Math.max(200, r.height); View.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const key = [View.w, View.h, View.dpr].join('x');
  if (!force && key === S.lkey) return;
  S.lkey = key;
  cv.width = Math.round(View.w * View.dpr); cv.height = Math.round(View.h * View.dpr);
  View.portrait = View.w / View.h < 0.8;
  const i = View.portrait ? 0 : 1;
  View.LW = GAME.lw[i]; View.scale = Math.min(View.w / View.LW, View.h / GAME.minH[i]);
  View.ox = (View.w - View.LW * View.scale) / 2; View.LH = View.h / View.scale;
  GAME.layout();
  if (!GAME.st || S.mode === 'ready' || S.mode === 'aiming') { S.mode = 'ready'; S.drag = null; GAME.reset(); }
}

/* ---------- HUD + toast ---------- */
function setHUD(bump) {
  if (!GAME) return;
  const w = wal(GAME.id);
  $('#score').textContent = S.score; $('#streak').textContent = S.streak; $('#best').textContent = w.best; $('#coins').textContent = w.coins;
  if (bump) { const e = $('#st-score'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
}
function toast(big, sub, good) {
  const t = $('#toast'); t.className = ''; void t.offsetWidth; t.textContent = '';
  t.append(el('div', { class: 'big' }, big), el('div', { class: 'sub' }, sub || ''));
  t.className = 'show' + (good ? ' good' : '');
}

/* ---------- round flow ---------- */
function finish(res) {
  if (S.bot) return botFinish(res);
  S.mode = 'result'; S.resultT = 2.1;
  const duel = D.on && D.phase === 'play', w = wal(GAME.id);
  let got = 0;
  if (res.ok) {
    const mult = 1 + Math.min(4, Math.floor(S.streak / 3)), pts = clamp(Math.round(res.base * mult), 0, 60);
    const cm = host.coinMult ? host.coinMult() : 1;
    S.streak++; got = pts; w.coins += pts * cm; Cloud.earn(GAME.id, pts * cm);
    if (duel) D.h = D.h.concat([pts]);
    else { S.score += pts; if (S.score > w.best) w.best = S.score; }
    const tail = duel ? '  ·  ' + roundTag(D.h.length) : (S.streak > 1 ? '  ·  ' + S.streak + ' متتالية' : '');
    toast(res.title, '+' + pts + (mult > 1 ? '  ×' + mult : '') + (cm > 1 ? '  🪙×' + cm : '') + (res.sub ? '  ·  ' + res.sub : '') + tail, true);
    FX.confetti(res.x, res.y); sfx.win();
  } else {
    S.streak = 0; sfx.fail();
    if (duel) D.h = D.h.concat([0]);
    toast(res.title, (res.sub || '') + (duel ? '  ·  ' + roundTag(D.h.length) : ''), false);
  }
  saveWallets(); setHUD(res.ok && !duel);
  Prog.throwEv({ g: GAME.id, ok: !!res.ok, pts: got, streak: S.streak, base: res.base, duel, score: S.score });
  if (duel) { pushPresence(); evaluate(); }
}
function aimOf(d) {
  let ax = d.sx - d.cx, ay = d.cy - d.sy; const l = Math.hypot(ax, ay);
  if (l > MAXD) { ax *= MAXD / l; ay *= MAXD / l; }
  return { ax, ay };
}
const canThrow = () => GAME && S.mode === 'ready' && (!D.on || myTurn()) && (!GAME.canShoot || GAME.canShoot());

/* ---------- watching the opponent ---------- */
const W = { cur: null };
function watching() {
  return D.on && D.opp && D.opp.g && S.mode === 'ready' && !myTurn() && (D.phase === 'play' || D.phase === 'done');
}
function smoothWatch(dt) {
  const tg = D.opp && D.opp.g; if (!tg) { W.cur = null; return; }
  if (!W.cur || W.cur.length !== tg.length) { W.cur = tg.slice(); return; }
  const k = 1 - Math.exp(-dt * 16), disc0 = GAME.discrete || [];
  for (let i = 0; i < tg.length; i++) W.cur[i] = disc0.includes(i) ? tg[i] : lerp(W.cur[i], tg[i], k);
}

/* ---------- loop ---------- */
let last = 0;
function frame(now) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
  if (S.view === 'game' && GAME && GAME.st) {
    try { tick(dt, now); } catch (e) { console.error(e); }
  }
  requestAnimationFrame(frame);
}
function tick(dt, now) {
  const mt = D.on && D.phase === 'play' && myTurn();
  if (mt && !S.wasTurn) { if (!D.bot) GAME.turnStart(D.opp && D.opp.g, { first: D.first, n: D.h.length }); if (S.mode === 'ready') GAME.reset(); }
  S.wasTurn = mt;
  if (!S.bot && S.mode === 'ready' && botTurn() && performance.now() > (S.botWait || 0) && (!GAME.botReady || GAME.botReady())) botBegin();
  const res = S.bot ? botStep(dt) : GAME.update(dt, S.mode);
  if (res && S.mode === 'flying') finish(res);
  if (S.mode === 'result') { S.resultT -= dt; if (S.resultT <= 0) { S.mode = 'ready'; if (S.bot) { botEnd(); S.botWait = performance.now() + 400; } GAME.reset(); } }
  FX.update(dt);
  const wv = watching();
  if (wv) smoothWatch(dt); else W.cur = null;
  let st = GAME.st;
  if (wv && W.cur) { try { st = GAME.watchState(W.cur); } catch (e) { st = GAME.st; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  GAME.draw(ctx, st, now, { aiming: (S.mode === 'aiming' && !wv) || !!(S.bot && S.bot.phase === 'aim'), hintOff: hintOff(), watch: !!wv });
  View.world(ctx); FX.draw(ctx);
  View.screen(ctx); drawDrag(now);
  if (D.on && GAME.status && now - (S.hudT || 0) > 250) { S.hudT = now; renderDuelHud(); }
}
function drawDrag(now) {
  const bd = botDrag(), d = bd || S.drag, c = ctx;
  if ((S.mode === 'aiming' || bd) && d) {
    c.save(); c.setLineDash([2, 7]); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(18,40,60,.5)';
    c.beginPath(); c.moveTo(d.sx, d.sy); c.lineTo(d.cx, d.cy); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.strokeStyle = C.ink; c.lineWidth = 2;
    disc(c, d.sx, d.sy, 7); c.fill(); c.stroke(); disc(c, d.cx, d.cy, 13); c.fill(); c.stroke();
    c.restore();
  } else if (S.mode === 'ready' && S.throws === 0 && !reduceMotion && canThrow()) {
    const o = GAME.origin ? GAME.origin() : { x: View.LW * 0.3, y: View.LH * 0.6 }, dir = GAME.demoDir || [-50, 105];
    const x0 = View.ox + o.x * View.scale + (dir[0] ? 70 : 0), y0 = o.y * View.scale - 40 - (dir[0] ? 0 : 60), x1 = x0 + dir[0], y1 = y0 + dir[1];
    const t = (now % 2600) / 2600, e = t < .75 ? t / .75 : 1, ee = e * e * (3 - 2 * e);
    c.save(); c.setLineDash([3, 8]); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(18,40,60,.35)';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    c.globalAlpha = t < .75 ? 1 : 1 - (t - .75) / .25;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = C.ink; c.lineWidth = 2;
    disc(c, x0 + (x1 - x0) * ee, y0 + (y1 - y0) * ee, 14); c.fill(); c.stroke(); c.restore();
  }
}

/* ---------- input ---------- */
function pt(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
cv.addEventListener('pointerdown', (e) => {
  if (!canThrow()) {
    // games with a second role (the penalty keeper) take a tap while the other player is up
    if (GAME && GAME.tap) { const p = pt(e); if (GAME.tap(View.toWorld(p.x, p.y))) { audio(); e.preventDefault(); } }
    return;
  }
  audio();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const p = pt(e);
  S.drag = { id: e.pointerId, sx: p.x, sy: p.y, cx: p.x, cy: p.y };
  S.mode = 'aiming'; GAME.preview(aimOf(S.drag)); e.preventDefault();
});
cv.addEventListener('pointermove', (e) => {
  if (S.mode !== 'aiming' || !S.drag || e.pointerId !== S.drag.id) return;
  const p = pt(e); S.drag.cx = p.x; S.drag.cy = p.y; GAME.preview(aimOf(S.drag));
});
cv.addEventListener('pointerup', (e) => {
  if (S.mode !== 'aiming' || !S.drag || e.pointerId !== S.drag.id) return;
  const a = aimOf(S.drag); S.drag = null;
  if (!GAME.minPower(a)) { S.mode = 'ready'; GAME.st.preview = null; toast('اسحب أطول', 'أفلت بعد ما يظهر مسار الرمية', false); return; }
  GAME.launch(a); S.mode = 'flying'; S.throws++;
  Cloud.played(GAME.id);
  if (S.throws >= 2) $('#hint').classList.add('dim');
  whoosh();
});
cv.addEventListener('pointercancel', () => { if (S.mode === 'aiming') { S.mode = 'ready'; S.drag = null; if (GAME && GAME.st) GAME.st.preview = null; } });

/* ---------- buttons ---------- */
function syncButtons() {
  const a = $('#b-assist'), s = $('#b-sound'), arm = D.leaveArm > performance.now();
  a.textContent = 'التلميح: ' + (PREF.assist ? 'يعمل' : 'متوقف'); a.setAttribute('aria-pressed', String(PREF.assist));
  s.textContent = 'الصوت: ' + (PREF.sound ? 'يعمل' : 'متوقف'); s.setAttribute('aria-pressed', String(PREF.sound));
  $('#b-duel').textContent = !D.on ? 'تحدّي صديق' : (arm && D.armFor === 'duel' ? 'تأكيد الخروج؟' : 'إنهاء التحدي');
  $('#b-back').textContent = arm && D.armFor === 'back' ? 'تأكيد الخروج؟' : '→ الرئيسية';
}
function arm(kind) {
  D.leaveArm = performance.now() + 3000; D.armFor = kind; syncButtons();
  setTimeout(() => { D.leaveArm = 0; syncButtons(); }, 3000);
}
$('#b-assist').addEventListener('click', () => {
  PREF.assist = !PREF.assist; rawSet('bf-assist', PREF.assist ? '1' : '0');
  syncButtons(); if (S.mode === 'aiming' && S.drag) GAME.preview(aimOf(S.drag));
  if (D.on) pushPresence();
});
$('#b-sound').addEventListener('click', () => {
  PREF.sound = !PREF.sound; rawSet('bf-sound', PREF.sound ? '1' : '0');
  syncButtons(); if (PREF.sound) { audio(); tone(880, 0, 0.1, 'triangle', 0.1); }
});
$('#b-duel').addEventListener('click', () => {
  if (!D.on) { D.kind = ''; if (net.q) stopSeek(); D.menu = true; D.err = ''; D.full = false; D.panelKey = ''; renderPanel(); return; }
  if (D.leaveArm > performance.now() && D.armFor === 'duel') { leaveDuel(); return; }
  arm('duel');
});
$('#b-back').addEventListener('click', () => {
  if (D.on && D.phase !== 'lobby' && !(D.leaveArm > performance.now() && D.armFor === 'back')) { arm('back'); return; }
  showHub();
});
$('#b-shop').addEventListener('click', () => openShop());
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#ask').hidden) { People.decline(); return; }
  if (!$('#people').hidden) { closePeople(); return; }
  if (!$('#shop').hidden) { $('#shop').hidden = true; return; }
  if (UI.sheet) { UI.sheet = null; renderPanel(); return; }
  if (D.menu && !D.on) { D.menu = false; renderPanel(); }
});

/* ---------- duel ---------- */
function genCode() {
  const al = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  for (let i = 0; i < 4; i++) s += al[Math.floor(Math.random() * al.length)];
  return s;
}
// what another player's page says about them is untrusted: keep only what we can show
function readPeer(p) {
  const x = p.presence || {};
  const hh = Array.isArray(x.h) ? x.h.slice(0, ROUNDS + TIE_MAX).map((v) => clamp(Math.round(+v) || 0, 0, 60)) : [];
  const g = Array.isArray(x.g) && x.g.length <= 64 && x.g.every(Number.isFinite) ? x.g : null;
  const k = Array.isArray(x.k) && x.k.length <= 8 && x.k.every(Number.isFinite) ? x.k : null;
  return { n: clean(x.n, 14) || 'لاعب', m: clamp(Math.round(+x.m) || 1, 1, 999), rd: x.rd === true, g, k, c: Array.isArray(x.c) ? x.c.slice(-5) : [], h: hh, a: x.a === 1 };
}
function players() {
  return D.nr.peers().filter((p) => p.kind === 'viewer' && (p.sameTab || !p.isMe))
    .sort((a, b) => ((+a.presence.t || 1e15) - (+b.presence.t || 1e15)) || (a.peer < b.peer ? -1 : 1));
}
let sendUntil = 0;
function pushPresence() {
  if (!D.nr || !GAME) return;
  const live = performance.now() < sendUntil && GAME.st;
  if (live) { try { D.lastG = GAME.pose(); } catch (e) {} }
  D.nr.presence({ n: clean(D.nick, 14), m: D.m, rd: D.rd, h: D.h, t: D.t, c: chat.mine, g: D.lastG, k: D.k, a: PREF.assist ? 1 : 0 }).catch(() => {});
}
setInterval(() => {
  if (!D.on || !D.nr) return;
  if (myTurn()) sendUntil = performance.now() + 1200;
  if (performance.now() < sendUntil) pushPresence();
}, 70);
function oppH() { return D.opp && D.opp.m === D.m ? D.opp.h : []; }
const myTurn = () => D.phase === 'play' && performance.now() > (D.turnAt || 0) &&
  (D.first ? D.h.length <= oppH().length : D.h.length < oppH().length);
// the opponent is up (or about to be): their throw count is behind mine by the turn order
const oppTurn = () => (D.phase === 'play' || D.phase === 'done') && !!D.opp && D.opp.m === D.m &&
  oppH().length < need(D.h, oppH()) && (D.first ? oppH().length < D.h.length : oppH().length <= D.h.length);

function feed(msg) { D.feedMsg = msg; D.feedUntil = performance.now() + 3200; renderDuelHud(); setTimeout(renderDuelHud, 3300); }
function pips(sel, arr) {
  const e = $(sel); e.textContent = '';
  const n = D.on ? Math.max(ROUNDS, need(D.h, oppH())) : ROUNDS;
  e.classList.toggle('tie', n > ROUNDS);
  for (let i = 0; i < n; i++) e.append(el('i', { class: 'pip' + (i < arr.length ? (arr[i] > 0 ? ' w' : ' l') : '') }));
}
function statusText() {
  const on = D.opp ? D.opp.n : 'صديقك';
  if (GAME && GAME.status && (D.phase === 'play' || D.phase === 'done')) { const t = GAME.status(); if (t) return t; }
  if (S.bot && S.bot.phase === 'think') return '🤖 الكمبيوتر يفكّر…';
  if (D.phase === 'play' && !myTurn()) return 'دور ' + on + ' 👀';
  if (D.phase === 'play' && D.h.length >= ROUNDS) return 'دورك! ضربة ترجيح ' + (D.h.length - ROUNDS + 1) + ' ⚡ اللي يتقدّم يفوز';
  if (D.phase === 'play') return 'دورك! المرحلة ' + (D.h.length + 1) + ' من ' + ROUNDS + (hintOff() ? ' · بدون تلميح 🔥' : '');
  if (D.phase === 'done') return 'خلّصت رمياتك. بانتظار ' + on + ' (' + roundTag(oppH().length) + ')';
  return '';
}
function renderDuelHud() {
  $('#duelhud').hidden = !D.on; $('#stats').hidden = D.on;
  if (!D.on) return;
  const o = D.opp, oh = oppH();
  $('#d-me-s').textContent = sum(D.h); $('#d-opp-s').textContent = sum(oh);
  $('#d-opp-n').textContent = o ? o.n + (o.a ? ' · بتلميح' : '') : 'بانتظار صديق';
  pips('#d-me-p', D.h); pips('#d-opp-p', oh);
  $('#feed').textContent = performance.now() < D.feedUntil ? D.feedMsg : statusText();
}
function evaluate() {
  if (!D.on || !D.nr) return;
  const ps = players(), idx = ps.findIndex((p) => p.sameTab);
  if (idx > 1) { leaveDuel(); D.menu = true; D.full = true; renderPanel(); return; }
  const oppP = ps.find((p, i) => !p.sameTab && i < 2) || null;
  const id = oppP ? oppP.peer : null;
  if (id !== D.oppId) {
    const had = D.oppId !== null;
    D.oppId = id; D.oppSeen = 0;
    if (had || (id === null && (D.h.length || D.rd))) { D.m = 1; D.rd = false; D.h = []; pushPresence(); }
  }
  const o = oppP ? readPeer(oppP) : null;
  D.first = idx === 0;
  if (o) {
    const raw = o.n;
    if (D.first && raw === clean(D.nick, 14)) o.n = raw + '2';   // same name: the later one shows as «name2»
    for (const m of o.c) {
      if (!Array.isArray(m) || !Number.isFinite(+m[0])) continue;
      const k = raw + ':' + (+m[0]);                              // keyed by name+time, so a reconnect does not repeat old messages
      if (chat.seen.has(k)) continue;
      chat.seen.add(k); if (!chat.muted) chatAdd(o.n, clean(m[1], 80));
    }
  }
  D.opp = o; chatBox.hidden = !o || !!D.bot;
  if (o && o.m > D.m) { D.m = o.m; D.rd = false; D.h = []; D.oppSeen = 0; pushPresence(); }
  if (o && o.m === D.m) {
    while (D.oppSeen < o.h.length) {
      D.turnAt = performance.now() + 1500; setTimeout(renderDuelHud, 1600);
      const v = o.h[D.oppSeen++]; feed(o.n + (v > 0 ? ' جاب +' + v : ' أخطأ'));
    }
  }
  let ph;
  if (!o) ph = 'lobby';
  else if (o.m < D.m) ph = 'waitnew';
  else if (!D.rd) ph = 'ready';
  else if (!o.rd) ph = 'waitready';
  else if (D.h.length < need(D.h, o.h)) ph = 'play';
  else if (o.h.length < need(D.h, o.h)) ph = 'done';
  else ph = 'final';
  const nd = o && o.m === D.m ? need(D.h, o.h) : ROUNDS;
  if (nd > ROUNDS && nd > (D.tieSeen || ROUNDS) && ph !== 'final') {
    D.tieSeen = nd;
    if (nd === ROUNDS + 1) setTimeout(() => { if (D.on) { toast('تعادل! ⚡', 'ضربة ترجيح: كل واحد يرمي لين يتقدّم واحد', true); sfx.win(); } }, 1300);
  }
  if (nd === ROUNDS) D.tieSeen = 0;
  if (ph !== D.phase) { const prev = D.phase; D.phase = ph; onPhase(ph, prev); }
  renderDuelHud(); renderPanel();
}
function onPhase(ph, prev) {
  if (ph === 'play' && prev === 'done') { /* sudden death after a tie: keep the board, streak and turn order */ }
  else if (ph === 'play' && prev !== 'play') {
    S.streak = 0; S.wasTurn = false; if (GAME.clear) GAME.clear();
    toast('ابدأ!', ROUNDS + ' رميات لكل لاعب', true);
    if (S.mode === 'ready') GAME.reset();
  }
  if (ph === 'final' && prev !== 'final') {
    D.finalAt = performance.now();
    const a = sum(D.h), b = sum(oppH());
    if (a > b) { sfx.win(); FX.confetti(View.LW / 2, View.LH * 0.4); { const bonus = (D.bot ? BOT_LV[D.bot].bonus : WIN_BONUS) * Cloud.mult(); wal(GAME.id).coins += bonus; Cloud.earn(GAME.id, bonus); } saveWallets(); setHUD(false); }
    else if (a < b) sfx.fail();
    Prog.duelEv({ g: GAME.id, win: a > b, bot: D.bot, sudden: D.h.length > ROUNDS });
    setTimeout(() => { if (D.on && D.phase === 'final') { D.panelKey = ''; renderPanel(); } }, 1600);
  }
  syncButtons();
}
async function startDuel(code) {
  if (!D.room || !GAME) return;
  if (net.q && !net.found) { net.q = 0; lobbySend(); }
  D.nick = clean(D.nick, 14); PREF.nick = D.nick; rawSet('bf-nick', D.nick); Cloud.nameChanged(D.nick);
  D.busy = true; D.err = ''; renderPanel();
  let nr;
  try { nr = await D.room.join('d-' + GAME.id + '-' + code); }
  catch (e) { D.busy = false; D.err = 'تعذّر الدخول إلى التحدي. تأكد من الإنترنت وجرّب مرة ثانية.'; renderPanel(); return; }
  if (!GAME) { nr.leave(); return; }
  enterDuel(nr, code);
}
function enterDuel(nr, code) {
  D.busy = false; D.nr = nr; D.code = code; D.on = true; D.menu = false; D.full = false; D.invite = false;
  D.m = 1; D.rd = false; D.h = []; D.k = null; D.t = Date.now(); D.oppId = null; D.opp = null; D.oppSeen = 0; D.phase = 'off';
  D.unsub = nr.onPeers(() => evaluate(), () => {
    if (!D.on) return;
    leaveDuel(); D.menu = true; D.err = 'انقطع الاتصال بالتحدي.'; renderPanel();
  });
  pushPresence(); evaluate(); syncButtons(); lobbySend();
}
function leaveDuel() {
  if (S.bot) { botEnd(); S.mode = 'ready'; }
  D.bot = null; BOT.room = null;
  if (D.unsub) { D.unsub(); D.unsub = null; }
  if (D.nr) { const nr = D.nr; D.nr = null; nr.leave().catch(() => {}); }
  D.lastCode = D.code; chatReset(); D.lastG = null; D.turnAt = 0; sendUntil = 0; D.on = false; D.menu = false; D.full = false; D.busy = false; D.phase = 'off'; D.code = '';
  D.m = 1; D.rd = false; D.h = []; D.k = null; D.opp = null; D.oppId = null; D.oppSeen = 0; D.leaveArm = 0; W.cur = null;
  S.streak = 0; if (GAME && GAME.clear) GAME.clear();
  if (GAME && S.mode === 'ready') GAME.reset();
  if (People.pend && People.pend.code === D.lastCode) People.pend = null;
  setHUD(false); renderDuelHud(); renderPanel(); syncButtons(); lobbySend();
}
function joinFromInput() {
  const c = clean(D.draftCode, 8).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (c.length < 4) { D.err = 'اكتب كود صديقك (4 خانات).'; renderPanel(); return; }
  D.err = ''; startDuel(c);
}
function setReady() { D.rd = true; pushPresence(); evaluate(); }
function rematch() { D.m = Math.max(D.m, D.opp ? D.opp.m : 0) + 1; D.rd = true; D.h = []; D.oppSeen = 0; pushPresence(); evaluate(); }
async function copyInvite(b) {
  const txt = 'تعال تحداني في ' + GAME.name + ' على ألعاب عالم ٤٠٤! ' + location.origin + location.pathname + '?g=' + GAME.id + '&room=' + D.code;
  let ok = true;
  try { await navigator.clipboard.writeText(txt); } catch (e) { ok = false; }
  b.textContent = ok ? 'تم النسخ' : 'ما انسخ، أرسل الكود';
  setTimeout(() => { b.textContent = 'نسخ الدعوة'; }, 1800);
}

/* ---------- panels ---------- */
const btn = (label, click, cls, extra) => el('button', Object.assign({ class: 'btn' + (cls ? ' ' + cls : ''), type: 'button', on: { click } }, extra || {}), label);
const netNote = () => D.room === null ? 'تعذّر تحميل خدمة التحدي. تأكد من الإنترنت وحدّث الصفحة.' : '';
const nickInput = (onEnter) => el('input', { id: 'nick', type: 'text', maxlength: '14', autocomplete: 'off', placeholder: 'مثلاً: سلطان', value: D.nick,
  on: { input: (e) => { D.nick = e.target.value; }, keydown: (e) => { e.stopPropagation(); if (e.key === 'Enter' && onEnter) onEnter(); } } });

function viewSheet(title, body) {
  const g = byId(UI.sheet), w = wal(g.id);
  title.textContent = g.name;
  const th = el('canvas', { class: 'sheet-thumb', 'aria-hidden': 'true' });
  body.append(th,
    el('div', { class: 'sheet-meta' }, el('span', { class: 'chip' }, '🏆 أفضل نتيجة ' + w.best), el('span', { class: 'chip' }, '🪙 ' + w.coins), el('span', { class: 'chip' }, '🎯 ' + w.plays + ' رمية')),
    el('p', { class: 'lead' }, g.tag),
    btn('العب فردي', () => openGame(g.id, false), 'primary wide'),
    btn('تحدّى صديق', () => openGame(g.id, true), 'wide'),
    btn('المتجر', () => openShop(g.id), 'wide'),
    el('div', { class: 'acts' }, btn('إغلاق', () => { UI.sheet = null; renderPanel(); })));
  requestAnimationFrame(() => { const r = th.getBoundingClientRect(); if (r.width) { try { g.thumb(sizeCanvas(th, r.width, r.height), r.width, r.height); } catch (e) {} } });
}
function viewInvite(title, body) {
  title.textContent = 'صديقك يتحداك في ' + GAME.name + '!';
  const go = () => { if (!clean(D.nick, 14)) { D.err = 'اكتب اسمك أول.'; D.panelKey = ''; renderPanel(); return; } joinFromInput(); };
  const note = netNote();
  body.append(
    el('label', { for: 'nick' }, 'اكتب اسمك'), nickInput(go),
    btn(D.busy ? 'جارٍ الدخول…' : 'دخول التحدي', go, 'primary wide', { disabled: !D.room || D.busy }),
    D.err ? el('p', { class: 'err', role: 'alert' }, D.err) : null,
    note ? el('p', { class: 'err', role: 'alert' }, note) : null,
    el('div', { class: 'acts' }, btn('إغلاق', () => { D.invite = false; D.menu = false; renderPanel(); })));
}
const botLevels = () => el('div', { class: 'row lvl' },
  btn('🙂 سهل', () => startBot('easy')), btn('😐 وسط', () => startBot('mid')), btn('😈 صعب', () => startBot('hard')));
function viewChoose(title, body) {
  title.textContent = 'العب مع أحد';
  if (net.q) {
    body.append(el('p', { class: 'lead' }, 'ندوّر لك على خصم في ' + GAME.name + '… 🔎 أول ما يدخل أحد يبدأ التحدي على طول.'),
      el('p', { class: 'sep' }, 'ما تبي تنتظر؟ العب مع الكمبيوتر'), botLevels(),
      el('div', { class: 'acts' }, btn('إلغاء البحث', stopSeek)));
    return;
  }
  const note = netNote();
  if (D.kind === 'random') {
    title.textContent = 'شخص عشوائي';
    body.append(
      el('p', { class: 'lead' }, 'الموقع جديد، فممكن ما تلقى أحد على طول. اختر:'),
      el('label', { for: 'nick' }, 'اسمك'), nickInput(seek),
      btn('👥 انتظر لين يدخل لاعب', seek, 'primary wide', { disabled: !D.room }),
      el('p', { class: 'sep' }, 'أو العب مع الكمبيوتر، واختر الصعوبة'), botLevels(),
      D.err ? el('p', { class: 'err', role: 'alert' }, D.err) : null,
      note ? el('p', { class: 'err', role: 'alert' }, note) : null,
      el('div', { class: 'acts' }, btn('رجوع', () => { D.kind = ''; D.err = ''; renderPanel(); }), btn('إغلاق', () => { D.menu = false; renderPanel(); })));
    return;
  }
  body.append(
    el('label', { for: 'nick' }, 'اسمك'), nickInput(null),
    btn('👥 تحدّى أحد من المتصلين الآن', () => { D.nick = clean(D.nick, 14); if (D.nick) { PREF.nick = D.nick; rawSet('bf-nick', D.nick); Cloud.nameChanged(D.nick); } D.menu = false; renderPanel(); openPeople(); }, 'primary wide', { disabled: !D.room }),
    btn('🎲 شخص عشوائي', () => { D.kind = 'random'; D.err = ''; D.panelKey = ''; renderPanel(); }, 'wide'),
    btn('🔒 جلسة خاصة مع صديق', () => { D.kind = 'private'; D.err = ''; D.panelKey = ''; renderPanel(); }, 'wide', { disabled: !D.room }),
    D.err ? el('p', { class: 'err', role: 'alert' }, D.err) : null,
    note ? el('p', { class: 'err', role: 'alert' }, note) : null,
    el('div', { class: 'acts' }, btn('إغلاق', () => { D.menu = false; renderPanel(); })));
}
function viewMenu(title, body) {
  if (D.invite) return viewInvite(title, body);
  if (!D.kind || D.kind === 'random') return viewChoose(title, body);
  title.textContent = 'تحدّي صديق';
  const ok = !!D.room, note = netNote();
  body.append(
    el('p', { class: 'lead' }, 'تلعبون بالأدوار: لكل واحد ' + ROUNDS + ' مراحل، آخر مرحلتين بدون تلميح، والأعلى نقاطاً يفوز. وإذا تعادلتوا تكملون ضربة ضربة لين يفوز واحد.'),
    el('label', { for: 'nick' }, 'اسمك'), nickInput(null),
    btn(D.busy ? 'جارٍ الدخول…' : 'إنشاء تحدٍّ جديد', () => startDuel(genCode()), 'primary wide', { disabled: !ok || D.busy }),
    el('p', { class: 'sep' }, 'أو انضم بكود صديقك'),
    el('div', { class: 'row' },
      el('input', { id: 'code', type: 'text', maxlength: '8', dir: 'ltr', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCD', 'aria-label': 'كود الصديق', value: D.draftCode,
        on: { input: (e) => { D.draftCode = e.target.value; }, keydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') joinFromInput(); } } }),
      btn('انضمام', joinFromInput, '', { disabled: !ok || D.busy })),
    D.err ? el('p', { class: 'err', role: 'alert' }, D.err) : null,
    note ? el('p', { class: 'err', role: 'alert' }, note) : null,
    el('div', { class: 'acts' }, btn('رجوع', () => { D.kind = ''; D.err = ''; renderPanel(); }), btn('إغلاق', () => { D.menu = false; renderPanel(); })));
}
function viewLobby(title, body) {
  title.textContent = 'بانتظار صديقك';
  const copy = btn('نسخ الدعوة', () => copyInvite(copy), 'primary');
  const pd = People.pend && People.pend.code === D.code ? People.pend : null;
  if (pd) {
    title.textContent = 'بانتظار ' + pd.n + '…';
    body.append(el('p', { class: 'lead' }, '📨 أرسلنا الدعوة لـ ' + pd.n + ' في ' + GAME.name + '. أول ما يقبل يبدأ التحدي.'),
      el('div', { class: 'acts' }, btn('إلغاء الدعوة', () => { People.pend = null; leaveDuel(); })));
    return;
  }
  body.append(
    el('p', { class: 'lead' }, 'اضغط «نسخ الدعوة» وأرسل الرابط لصديقك، وبيدخل على طول. أو عطه الكود:'),
    el('div', { class: 'code' }, D.code.toUpperCase()),
    el('div', { class: 'acts' }, copy, btn('إلغاء', () => leaveDuel())));
}
function viewReady(title, body) {
  const name = D.opp ? D.opp.n : 'صديقك';
  title.textContent = D.m > 1 ? 'جولة جديدة مع ' + name : name + ' دخل التحدي!';
  const wait = D.phase === 'waitready' ? 'بانتظار ' + name + '…' : D.phase === 'waitnew' ? 'بانتظار ' + name + ' للجولة الجديدة…' : '';
  body.append(
    el('p', { class: 'lead' }, 'لعبة ' + GAME.name + '. كل واحد عنده ' + ROUNDS + ' رميات. تلعبون بالأدوار، وكل واحد يشوف رمية الثاني. التعادل يكمّل بضربات ترجيح، والفايز ياخذ ' + WIN_BONUS + ' 🪙.'),
    el('div', { class: 'acts' }, btn(wait || 'جاهز!', setReady, 'primary', { disabled: !!wait }), btn('خروج', () => leaveDuel())));
}
function viewFinal(title, body) {
  const name = D.opp ? D.opp.n : 'صديقك', a = sum(D.h), b = sum(oppH());
  title.textContent = a > b ? 'فزت!' : a < b ? 'فاز ' + name : 'تعادل!';
  body.append(
    el('div', { class: 'res' + (a > b ? ' win' : '') }, el('span', { class: 'nm' }, 'أنت'), el('b', null, a)),
    el('div', { class: 'res' + (b > a ? ' win' : '') }, el('span', { class: 'nm' }, name), el('b', null, b)),
    a > b ? el('p', { class: 'note' }, 'بونص الفوز: +' + (D.bot ? BOT_LV[D.bot].bonus : WIN_BONUS) + ' 🪙') : null,
    el('div', { class: 'acts' }, btn('جولة جديدة', rematch, 'primary'), btn('خروج', () => leaveDuel())));
}
function viewFull(title, body) {
  title.textContent = 'الغرفة ممتلئة';
  body.append(el('p', { class: 'lead' }, 'هذا الكود فيه لاعبان بالفعل. اطلب من صديقك كوداً جديداً.'),
    el('div', { class: 'acts' }, btn('رجوع', () => { D.full = false; renderPanel(); })));
}
function viewBadLink(title, body) {
  title.textContent = 'رابط غير صحيح';
  body.append(el('p', { class: 'lead' }, 'اللعبة في رابط الدعوة غير موجودة. اختر لعبة من القائمة.'),
    el('div', { class: 'acts' }, btn('حسناً', () => { UI.err = ''; renderPanel(); }, 'primary')));
}
function renderPanel() {
  const pn = $('#panel'), body = $('#pn-body'), title = $('#pn-title');
  let view = null;
  if (S.view === 'hub') view = UI.err ? 'bad' : UI.cloud ? UI.cloud : UI.sheet && byId(UI.sheet) ? 'sheet' : null;
  else if (D.on) {
    const ph = D.phase;
    if (ph === 'lobby') view = 'lobby';
    else if (ph === 'ready' || ph === 'waitready' || ph === 'waitnew') view = 'ready';
    else if (ph === 'final' && performance.now() - D.finalAt > 1500) view = 'final';
  } else if (D.menu) view = D.full ? 'full' : 'menu';
  if (!view) { pn.hidden = true; D.panelKey = ''; D.lastView = ''; return; }
  const key = [view, UI.cloud, UI.sheet, D.phase, D.busy, D.err, D.kind, D.invite, net.q ? 1 : 0, D.room ? 'y' : 'n',
    D.opp ? D.opp.n : '', sum(D.h), sum(oppH()), D.rd, D.code, D.m].join('|');
  if (key === D.panelKey && !pn.hidden) return;
  D.panelKey = key; pn.hidden = false; body.textContent = '';
  const add = body.append.bind(body); body.append = (...k) => add(...k.filter((x) => x != null && x !== false));
  Object.assign({ sheet: viewSheet, bad: viewBadLink, menu: viewMenu, lobby: viewLobby, ready: viewReady, final: viewFinal, full: viewFull }, CLOUD_VIEWS)[view](title, body);
  if (view !== D.lastView) {
    D.lastView = view;
    const first = body.querySelector('input, button');
    if (first && first.focus) setTimeout(() => first.focus({ preventScroll: true }), 0);
  }
}
$('#panel').addEventListener('click', (e) => {
  if (e.target !== e.currentTarget) return;
  if (S.view === 'hub' && UI.cloud) { UI.cloud = null; renderPanel(); }
  else if (S.view === 'hub' && UI.sheet) { UI.sheet = null; renderPanel(); }
  else if (!D.on && D.menu && !net.q) { D.menu = false; renderPanel(); }
});

/* ---------- chat (key = name+time, with mute) ---------- */
const chat = { mine: [], seen: new Set(), unread: 0, muted: false };
const chatLog = el('div', { class: 'chat-log', 'aria-live': 'polite' });
const chatInput = el('input', { type: 'text', maxlength: '80', placeholder: 'اكتب رسالة…', 'aria-label': 'رسالة' });
const muteBtn = el('button', { type: 'button', on: { click: () => { chat.muted = !chat.muted; muteLabel(); } } });
const chatWin = el('div', { class: 'chat-win' }, el('div', { class: 'chat-top' }, el('span', null, 'الدردشة'), muteBtn), chatLog,
  el('div', { class: 'chat-row' }, chatInput, el('button', { type: 'button', class: 'btn', on: { click: chatSend } }, 'إرسال')));
const chatBtn = el('button', { type: 'button', class: 'btn', 'aria-label': 'الدردشة', on: { click: () => { chatWin.hidden = !chatWin.hidden; chat.unread = 0; chatLabel(); } } });
const chatBox = el('div', { class: 'chat', dir: 'rtl' }, chatWin, chatBtn);
chatWin.hidden = true; chatBox.hidden = true; playEl.append(chatBox);
function muteLabel() { muteBtn.textContent = chat.muted ? 'إلغاء الكتم' : 'كتم الخصم'; muteBtn.setAttribute('aria-pressed', String(chat.muted)); }
function chatLabel() { chatBtn.textContent = '💬' + (chat.unread ? ' ' + chat.unread : '') + (chat.muted ? ' 🔇' : ''); }
function chatAdd(name, text) {
  if (!text) return;
  chatLog.append(el('p', null, el('b', null, name + ': '), text));
  chatLog.scrollTop = chatLog.scrollHeight;
  if (chatWin.hidden && name !== 'أنت') chat.unread++;
  chatLabel();
}
function chatSend() {
  const t = clean(chatInput.value, 80);
  if (!t || !D.on) return;
  chat.mine = chat.mine.concat([[Date.now(), t]]).slice(-5);
  chatInput.value = ''; chatAdd('أنت', t); pushPresence();
}
function chatReset() {
  chat.mine = []; chat.seen = new Set(); chat.unread = 0; chatLog.textContent = '';
  chatWin.hidden = true; chatBox.hidden = true; chatLabel();
}
chatInput.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') chatSend(); });
muteBtn.addEventListener('click', chatLabel);
muteLabel(); chatLabel();

/* ---------- shop (one per game) ---------- */
let shopFor = null;
function openShop(id) { shopFor = id || (GAME && GAME.id); if (!shopFor) return; renderShop(); $('#shop').hidden = false; }
function renderShop() {
  const g = byId(shopFor), w = wal(g.id), shop = $('#shop'); shop.textContent = '';
  const card = el('div', { class: 'card' }, el('h2', null, 'متجر ' + g.name), el('p', { class: 'coinline' }, 'رصيدك في هذه اللعبة: ' + w.coins + ' 🪙'));
  g.skins.forEach((k, i) => {
    const own = w.own.includes(i), price = Cloud.price(g.id, k[1]), sale = price < k[1];
    const b = btn(w.use === i ? 'مستخدم ✓' : own ? 'استخدم' : (sale ? '🏷️ ' : '') + price + ' 🪙', () => {
      if (!own) { if (w.coins < price) return; w.coins -= price; w.own.push(i); }
      w.use = i; saveWallets(); Cloud.spend(g.id, own ? 0 : price, i); renderShop(); setHUD(false);
      if (!own) Prog.count('buy', g.id);
    }, '', { disabled: w.use === i || (!own && w.coins < price) });
    const th = el('canvas', { 'aria-hidden': 'true' });
    const x = sizeCanvas(th, 64, 64); x.fillStyle = '#e3eef3'; x.fillRect(0, 0, 64, 64);
    try { g.skinThumb(x, 64, 64, k); } catch (e) {}
    card.append(el('div', { class: 'shop-item' }, th, el('span', null, k[0]), b));
  });
  card.append(btn('🎁 أهدِ سكن لصديق متصل', () => { shop.hidden = true; openPeople('gift', g.id); }, 'wide'),
    btn('إغلاق', () => { shop.hidden = true; if (S.view === 'hub') renderHub(); }, 'wide'));
  shop.append(card);
}
$('#shop').addEventListener('click', (e) => { if (e.target === e.currentTarget) { e.currentTarget.hidden = true; if (S.view === 'hub') renderHub(); } });

/* ---------- online badge + random match (filtered by game) ---------- */
const net = { room: null, q: 0, w: '', gm: '', last: 0, found: false };
const setBadge = (t) => { $('#badge').lastChild.textContent = t; };
const lobbySend = () => { if (net.room) net.room.presence(Object.assign({ q: net.q, w: net.w, gm: net.gm }, People.me())); };
const reopen = () => { setBadge('جارٍ الاتصال…'); setTimeout(openLobby, 1000 + Math.random() * 3000); };
function openLobby() {
  if (!NET) return setBadge('غير متصل');
  joinRoom('lobby-v2').then((room) => {
    net.room = room; net.last = Date.now();
    room.onPeers(() => { net.last = Date.now(); match(); People.scan(); }, () => { net.room = null; reopen(); if (!$('#people').hidden) renderPeople(); });
    lobbySend();
  }, reopen);
}
function match() {
  if (!net.room) return;
  const list = net.room.peers();
  setBadge('👥 المتواجدين الآن: ' + list.length);
  if (!net.q || net.found) return;
  const queue = list.filter((p) => p.presence && p.presence.q > 0 && p.presence.gm === net.gm)
    .sort((a, b) => a.presence.q - b.presence.q || (a.peer < b.peer ? -1 : 1));
  const i = queue.findIndex((p) => p.isMe), first = queue[i - (i % 2)];
  if (i < 0 || !queue[i - (i % 2) + 1]) return;
  const code = clean(first.presence.w, 8);
  net.found = true;
  // صاحب الدور الأول ينشئ الجلسة، والثاني يدخل بعده بلحظة
  setTimeout(() => { if (net.q && GAME && GAME.id === net.gm) startDuel(code); net.found = false; stopSeek(); }, i % 2 ? 2000 : 0);
}
function stopSeek() { net.q = 0; lobbySend(); D.panelKey = ''; renderPanel(); }
function seek() {
  if (!clean(D.nick, 14)) { D.err = 'اكتب اسمك أول.'; renderPanel(); return; }
  if (!net.room) { D.err = 'لسا نتصل بالسيرفر، جرّب بعد ثواني.'; renderPanel(); return; }
  D.nick = clean(D.nick, 14); PREF.nick = D.nick; rawSet('bf-nick', D.nick); Cloud.nameChanged(D.nick);
  D.err = ''; net.gm = GAME.id; net.q = Date.now(); net.w = 'r' + genCode() + genCode().slice(0, 3); lobbySend(); D.panelKey = ''; renderPanel(); match();
}
setInterval(() => { if (net.room && Date.now() - net.last > 12000) { net.room.leave(); net.room = null; reopen(); } }, 4000);
