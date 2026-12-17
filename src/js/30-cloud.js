/* ================= cloud: Firebase (anonymous players, wallets, codes, gifts, bans, leaderboard) =================
   Without FB_CONFIG everything stays local (localStorage) exactly as before.
   Wallet writes use increments, checked by firestore.rules (op: play | spend | code | gift). */
const GAME_IDS = ['bottle', 'basket', 'paper', 'puck', 'cans', 'penalty'];
// games added after the first rules: if the project still runs older rules, their wallet can't be created,
// and they stay local-only (Cloud.skip) instead of breaking the cloud for the other games
const NEW_IDS = ['penalty'];
const nameKey = (s) => clean(s, 16).toLowerCase().replace(/[\s\u0640\u064b-\u065f]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\/.#$\[\]~*`]/g, '').slice(0, 24);
const jget = (k, d) => { try { return JSON.parse(rawGet(k) || 'null') || d; } catch (e) { return d; } };
const fmtDate = (ts) => { try { return (ts && ts.toDate ? ts.toDate() : new Date(ts)).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return ''; } };

const Cloud = {
  on: false, ready: false, uid: null, db: null, name: '', banned: null,
  skip: {}, ev: null, shop: null, ann: null, inbox: [], lb: {}, lbGame: 'bottle', msg: '', busy: false, codeGame: '',
  pend: jget('bf2-pend', {}),           // gid -> {dp, earn}: progress not yet written to the cloud
  lastAt: 0, q: Promise.resolve(),

  mult() { const e = this.ev; return e && e.mult > 1 && e.until && e.until.toMillis() > Date.now() ? Math.min(5, e.mult | 0) : 1; },
  sale(gid) { const s = this.shop && this.shop.sale; return s ? clamp(+s[gid] || 0, 0, 90) : 0; },
  price(gid, p) { return Math.round(p * (1 - this.sale(gid) / 100)); },
  pd(gid) { return this.pend[gid] || (this.pend[gid] = { dp: 0, earn: 0 }); },
  savePend() { rawSet('bf2-pend', JSON.stringify(this.pend)); },
  earn(gid, n) { if (!this.on || this.skip[gid]) return; this.pd(gid).earn += n; this.savePend(); },
  played(gid) {
    const w = wal(gid); w.plays++; saveWallets();
    if (!this.on || this.skip[gid]) return;
    this.pd(gid).dp++; this.savePend();
    if (this.pend[gid].dp >= 5) this.flush(gid);
  },
  run(fn) { const p = this.q.then(fn); this.q = p.catch(() => {}); return p; },
  F() { return window.FBX; },

  /* ---------- writes ---------- */
  flush(gid) {
    if (!this.ready || this.banned || this.skip[gid]) return;
    return this.run(async () => {
      const p = this.pend[gid]; if (!p || p.dp < 1) return;
      const dp = Math.min(p.dp, 50);
      if (Date.now() - this.lastAt < dp * 1000 + 800) return;   // rules: at most one throw per second
      const earn = Math.min(p.earn, (dp * 60 + 20) * this.mult()), w = wal(gid), F = this.F();
      p.dp -= dp; p.earn -= earn; this.savePend();   // over the rules' cap (e.g. a win bonus): carried to the next write
      const b = F.writeBatch(this.db);
      b.update(F.doc(this.db, 'wallets', this.uid, 'games', gid), { plays: F.increment(dp), coins: F.increment(earn), best: Math.min(100000, w.best), op: 'play', ref: '', at: F.serverTimestamp() });
      b.update(F.doc(this.db, 'players', this.uid), { plays: F.increment(dp), ['b_' + gid]: Math.min(100000, w.best), seen: F.serverTimestamp() });
      try { await b.commit(); this.lastAt = Date.now(); }
      catch (e) { p.dp += dp; p.earn += earn; this.savePend(); this.lastAt = Date.now(); this.checkBan(); }
    });
  },
  flushAll() { for (const g of GAME_IDS) if (this.pend[g] && this.pend[g].dp > 0) this.flush(g); },
  spend(gid, cost, item) {
    if (!this.ready || this.skip[gid]) return;
    const F = this.F(), patch = { use: item, op: 'spend', ref: '', at: F.serverTimestamp() };
    if (cost > 0) { patch.coins = F.increment(-cost); patch.own = F.arrayUnion(item); }
    return this.run(async () => {
      try { await F.updateDoc(F.doc(this.db, 'wallets', this.uid, 'games', gid), patch); this.lastAt = Date.now(); }
      catch (e) { await this.reloadWallet(gid); }
    });
  },
  async reloadWallet(gid) {
    const F = this.F();
    try {
      const s = await F.getDoc(F.doc(this.db, 'wallets', this.uid, 'games', gid));
      if (s.exists()) this.applyWallet(gid, s.data());
      saveWallets(); refreshAll();
    } catch (e) {}
  },
  applyWallet(gid, d) {
    const w = wal(gid), p = this.pd(gid);
    w.coins = (d.coins | 0) + p.earn; w.plays = (d.plays | 0) + p.dp; w.own = Array.isArray(d.own) && d.own.length ? d.own.slice() : [0];
    w.use = w.own.includes(d.use) ? d.use : 0; w.best = p.dp > 0 ? Math.max(w.best, d.best | 0) : (d.best | 0);
  },

  /* ---------- start ---------- */
  async init() {
    if (typeof FB_CONFIG === 'undefined' || !FB_CONFIG || !window.FBX) return;
    this.on = true; renderCloud();
    const F = this.F();
    try {
      const app = F.initializeApp(FB_CONFIG), auth = F.getAuth(app);
      this.db = F.getFirestore(app);
      if (window.__FB_EMU) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(this.db, '127.0.0.1', 8080); }
      await auth.authStateReady();
      if (auth.currentUser && !auth.currentUser.isAnonymous) await this.dropAdminSession(auth);
      if (!auth.currentUser) await F.signInAnonymously(auth);
      this.uid = auth.currentUser.uid;
      await this.start();
    } catch (e) { this.on = false; this.err = String(e && e.code || e); renderCloud(); }
  },
  async start() {
    const F = this.F(), db = this.db, uid = this.uid, D0 = (p) => F.doc(db, ...p.split('/'));
    const cfg = (id) => F.getDoc(D0('config/' + id)).then((s) => (s.exists() ? s.data() : null), () => null);
    const [ban, me, ws, ev, shop, ann] = await Promise.all([
      F.getDoc(D0('bans/' + uid)), F.getDoc(D0('players/' + uid)), F.getDocs(F.collection(db, 'wallets', uid, 'games')), cfg('event'), cfg('shop'), cfg('announce')]);
    this.ev = ev; this.shop = shop; this.ann = ann;
    if (ban.exists()) { this.banned = ban.data(); renderCloud(); return; }
    const have = {}; ws.forEach((s) => { have[s.id] = s.data(); });
    const b = F.writeBatch(db); let n = 0; const late = [];
    const fresh = (g) => {
      const w = wal(g);
      w.coins = Math.min(5000, w.coins); w.best = Math.min(100000, w.best); w.own = w.own.filter((i) => i >= 0 && i < 40).slice(0, 40); if (!w.own.length) w.own = [0];
      if (!w.own.includes(w.use)) w.use = w.own[0];
      return { coins: w.coins, own: w.own, use: w.use, best: w.best, plays: w.plays, op: 'new', ref: '', at: F.serverTimestamp() };
    };
    for (const g of GAME_IDS) {
      if (have[g]) this.applyWallet(g, have[g]);
      else if (NEW_IDS.includes(g)) late.push(g);
      else { this.pend[g] = { dp: 0, earn: 0 }; b.set(F.doc(db, 'wallets', uid, 'games', g), fresh(g)); n++; }
    }
    if (n) { await b.commit(); this.lastAt = Date.now(); }
    else this.lastAt = Date.now() - 60000;
    for (const g of late) {
      this.pend[g] = { dp: 0, earn: 0 };
      try { await F.setDoc(F.doc(db, 'wallets', uid, 'games', g), fresh(g)); this.lastAt = Date.now(); }
      catch (e) { this.skip[g] = true; }
    }
    this.savePend(); saveWallets();
    if (me.exists()) this.useName(me.data().name);
    else await this.setName(clean(PREF.nick, 14) || ('لاعب' + Math.floor(1000 + Math.random() * 9000)));
    this.ready = true;
    refreshAll(); this.loadInbox(); this.loadGifts(); this.flushAll();
  },
  /* older admin pages shared this sign-in: the admin's Google account must not play as a player.
     Free its name and profile (the admin may delete them), sign out, and continue as an anonymous player. */
  async dropAdminSession(auth) {
    const F = this.F(), db = this.db, uid = auth.currentUser.uid;
    try {
      const s = await F.getDoc(F.doc(db, 'players', uid));
      if (s.exists()) {
        const b = F.writeBatch(db);
        if (s.data().nameKey) b.delete(F.doc(db, 'names', s.data().nameKey));
        b.delete(F.doc(db, 'players', uid)); await b.commit();
      }
    } catch (e) {}
    await F.signOut(auth);
  },
  /* light polling while the page is open: newest message, announcement, event (3 reads) */
  async poll() {
    if (!this.ready || this.banned || document.visibilityState !== 'visible') return;
    const F = this.F(), db = this.db;
    try {
      const [h, ann, ev, ban] = await Promise.all([
        F.getDocs(F.query(F.collection(db, 'inbox', this.uid, 'msgs'), F.orderBy('at', 'desc'), F.limit(1))),
        F.getDoc(F.doc(db, 'config', 'announce')), F.getDoc(F.doc(db, 'config', 'event')), F.getDoc(F.doc(db, 'bans', this.uid))]);
      this.ann = ann.exists() ? ann.data() : null; this.ev = ev.exists() ? ev.data() : null;
      if (ban.exists()) { this.banned = ban.data(); renderCloud(); return; }
      this.loadGifts();
      const top = h.docs[0];
      if (top && !this.inbox.some((m) => m.id === top.id)) await this.loadInbox();
      else renderCloud();
    } catch (e) {}
  },
  async checkBan() {
    try { const s = await this.F().getDoc(this.F().doc(this.db, 'bans', this.uid)); if (s.exists()) { this.banned = s.data(); renderCloud(); } } catch (e) {}
  },

  /* ---------- names: unique, a taken name gets a number (سلطان2) ---------- */
  useName(n) { this.name = n; PREF.nick = n; D.nick = n; rawSet('bf-nick', n); renderCloud(); lobbySend(); },
  async setName(want) {
    want = clean(want, 14); const base = nameKey(want);
    if (!base || !this.uid) return { err: 'اكتب اسم صحيح.' };
    const F = this.F(), db = this.db, meRef = F.doc(db, 'players', this.uid);
    let old = null; try { const s = await F.getDoc(meRef); if (s.exists()) old = s.data(); } catch (e) {}
    if (old && old.nameKey === base) { this.useName(old.name); return { name: old.name }; }
    for (let i = 1; i <= 40; i++) {
      const k = i === 1 ? base : base + i, show = i === 1 ? want : want + i;
      const s = await F.getDoc(F.doc(db, 'names', k));
      if (s.exists()) { if (s.data().uid === this.uid) { await this.writeName(old, k, show); return { name: show }; } continue; }
      try { await this.writeName(old, k, show); return { name: show }; } catch (e) { /* taken meanwhile: try the next number */ }
    }
    return { err: 'ما قدرنا نحجز الاسم، جرّب اسم ثاني.' };
  },
  async writeName(old, k, show) {
    const F = this.F(), db = this.db, b = F.writeBatch(db);
    if (old && old.nameKey && old.nameKey !== k) b.delete(F.doc(db, 'names', old.nameKey));
    b.set(F.doc(db, 'names', k), { uid: this.uid });
    const prof = { name: show, nameKey: k, seen: F.serverTimestamp(), plays: old ? old.plays | 0 : totalPlays() };
    for (const g of GAME_IDS) if (!this.skip[g]) prof['b_' + g] = old && Number.isFinite(old['b_' + g]) ? old['b_' + g] : Math.min(100000, wal(g).best);
    b.set(F.doc(db, 'players', this.uid), prof);
    await b.commit(); this.useName(show);
  },
  nameChanged(n) {
    if (!this.ready || !n || n === this.name) return;
    this.setName(n).then((r) => { if (r && r.name && r.name !== n && GAME) toast('اسمك صار: ' + r.name, 'الاسم «' + n + '» مأخوذ', true); });
  },

  /* ---------- codes, inbox, leaderboard ---------- */
  async redeem(raw, pick) {
    const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9\u0600-\u06ff_-]/g, '').slice(0, 30);
    if (!code) return 'اكتب الكود.';
    const F = this.F(), db = this.db, cref = F.doc(db, 'codes', code);
    let c; try { const s = await F.getDoc(cref); if (!s.exists()) return 'الكود غير صحيح.'; c = s.data(); } catch (e) { return 'الكود غير صحيح.'; }
    if (!c.active || c.uses >= c.max || (c.until && c.until.toMillis() < Date.now())) return 'انتهت صلاحية الكود.';
    try { if ((await F.getDoc(F.doc(db, 'codes', code, 'claims', this.uid))).exists()) return 'استخدمت هذا الكود من قبل.'; } catch (e) {}
    const gid = c.game === '*' ? pick : c.game;
    if (!byId(gid)) { this.codeGame = '*'; return 'اختر اللعبة اللي تبي العملات فيها.'; }
    const b = F.writeBatch(db);
    b.update(cref, { uses: F.increment(1) });
    b.set(F.doc(db, 'codes', code, 'claims', this.uid), { at: F.serverTimestamp(), game: gid });
    b.update(F.doc(db, 'wallets', this.uid, 'games', gid), { coins: F.increment(c.amount), op: 'code', ref: code, at: F.serverTimestamp() });
    try { await this.run(() => b.commit()); } catch (e) { return 'ما نفع الكود، جرّب مرة ثانية.'; }
    wal(gid).coins += c.amount; saveWallets(); this.codeGame = ''; refreshAll();
    return { ok: '🎉 أخذت ' + c.amount + ' 🪙 في ' + byId(gid).name };
  },
  async loadInbox() {
    const F = this.F();
    try {
      const s = await F.getDocs(F.query(F.collection(this.db, 'inbox', this.uid, 'msgs'), F.orderBy('at', 'desc'), F.limit(30)));
      this.inbox = []; s.forEach((d) => this.inbox.push(Object.assign({ id: d.id }, d.data())));
    } catch (e) {}
    renderCloud();
  },
  unread() { return this.inbox.filter((m) => !m.read || (m.coins > 0 && !m.claimed)).length; },
  async claim(m, pick) {
    const F = this.F(), db = this.db, gid = m.game === '*' ? pick : m.game;
    if (!byId(gid)) return 'اختر اللعبة.';
    const b = F.writeBatch(db);
    b.update(F.doc(db, 'inbox', this.uid, 'msgs', m.id), { claimed: true, read: true });
    b.update(F.doc(db, 'wallets', this.uid, 'games', gid), { coins: F.increment(m.coins), op: 'gift', ref: m.id, at: F.serverTimestamp() });
    try { await this.run(() => b.commit()); } catch (e) { return 'ما نفع الاستلام، جرّب مرة ثانية.'; }
    m.claimed = true; m.read = true; wal(gid).coins += m.coins; saveWallets(); refreshAll();
    return null;
  },
  markRead() {
    const F = this.F();
    for (const m of this.inbox) if (!m.read && !(m.coins > 0)) { m.read = true; F.updateDoc(F.doc(this.db, 'inbox', this.uid, 'msgs', m.id), { read: true }).catch(() => {}); }
    renderCloud();
  },
  /* ---------- gifts between players (pgifts): the sender pays, the receiver claims on arrival ---------- */
  async sendGift(to, gid, item, price) {
    if (!this.ready || this.banned) return 'الهدايا تحتاج اتصال بالسحابة.';
    if (this.skip[gid]) return 'الهدايا في هذي اللعبة ما تشتغل للحين.';
    const w = wal(gid), p = this.pd(gid);
    if (w.coins < price) return 'رصيدك ما يكفي.';
    if (w.coins - p.earn < price) return 'جزء من عملاتك ما وصل السحابة للحين. العب كم رمية وجرّب بعد دقيقة.';
    const F = this.F(), db = this.db, ref = F.doc(F.collection(db, 'pgifts')), b = F.writeBatch(db);
    b.set(ref, { from: this.uid, fromName: clean(this.name, 16) || 'لاعب', to, game: gid, item, price, at: F.serverTimestamp(), claimed: false });
    b.update(F.doc(db, 'wallets', this.uid, 'games', gid), { coins: F.increment(-price), op: 'pgsend', ref: ref.id, at: F.serverTimestamp() });
    try { await this.run(() => b.commit()); this.lastAt = Date.now(); }
    catch (e) { this.reloadWallet(gid); return 'ما انرسلت الهدية، جرّب مرة ثانية.'; }
    w.coins -= price; saveWallets(); refreshAll();
    return null;
  },
  async loadGifts() {
    if (!this.ready || this.banned || this.giftBusy) return;
    this.giftBusy = true;
    const F = this.F(), db = this.db;
    try {
      const s = await F.getDocs(F.query(F.collection(db, 'pgifts'), F.where('to', '==', this.uid), F.where('claimed', '==', false), F.limit(10)));
      for (const d of s.docs) await this.claimGift(d.id, d.data());
    } catch (e) {}
    this.giftBusy = false;
  },
  async claimGift(id, m) {
    if (!byId(m.game) || !Number.isInteger(m.item) || !Number.isInteger(m.price)) return;
    const F = this.F(), db = this.db, g = byId(m.game), w = wal(m.game), has = w.own.includes(m.item), b = F.writeBatch(db);
    b.update(F.doc(db, 'pgifts', id), { claimed: true });
    b.update(F.doc(db, 'wallets', this.uid, 'games', m.game), Object.assign(has ? { coins: F.increment(m.price) } : { own: F.arrayUnion(m.item) }, { op: 'pgift', ref: id, at: F.serverTimestamp() }));
    try { await this.run(() => b.commit()); this.lastAt = Date.now(); } catch (e) { return this.reloadWallet(m.game); }
    if (has) w.coins += m.price; else w.own.push(m.item);
    saveWallets(); refreshAll(); sfx.win();
    const from = clean(m.fromName, 16) || 'لاعب', sk = g.skins[m.item];
    notice(has ? '🎁 ' + from + ' أهداك سكن عندك، فأخذت ' + m.price + ' 🪙 في ' + g.name
      : '🎁 ' + from + ' أهداك «' + (sk ? sk[0] : 'سكن') + '» في ' + g.name + '! تلقاه في المتجر');
  },
  async loadLb(gid) {
    const F = this.F(); this.lbBusy = true;
    try {
      const s = await F.getDocs(F.query(F.collection(this.db, 'players'), F.orderBy('b_' + gid, 'desc'), F.limit(20)));
      const rows = []; s.forEach((d) => { const v = d.data(); if (v['b_' + gid] > 0) rows.push({ me: d.id === this.uid, name: v.name, best: v['b_' + gid] }); });
      this.lb[gid] = rows;
    } catch (e) { this.lb[gid] = 'err'; }
    this.lbBusy = false; cloudPanel();
  }
};
host.coinMult = () => Cloud.mult();

/* ---------- hub UI: profile / inbox / leaderboard, announcement, ban screen ---------- */
function refreshAll() { renderCloud(); if (S.view === 'hub') renderHub(); else setHUD(false); if (!$('#shop').hidden) renderShop(); cloudPanel(); }
function cloudPanel() { if (UI.cloud) { D.panelKey = ''; renderPanel(); } }
function openCloud(v) { if (!Cloud.ready) return; UI.cloud = v; Cloud.msg = ''; Cloud.codeGame = ''; D.panelKey = ''; renderPanel(); }
function renderCloud() {
  const box = $('#cloud'), ban = $('#banned');
  box.hidden = !Cloud.on;
  if (Cloud.banned) {
    ban.hidden = false; $('#ban-why').textContent = Cloud.banned.reason ? 'السبب: ' + Cloud.banned.reason : '';
    if (S.view === 'game') showHub();
    return;
  }
  ban.hidden = true;
  if (!Cloud.on) return;
  $('#c-name').textContent = Cloud.ready ? Cloud.name : 'جارٍ التحميل…';
  const n = Cloud.unread(), nb = $('#c-n'); nb.hidden = !n; nb.textContent = n;
  const ann = $('#ann'); ann.textContent = '';
  if (Cloud.ann && Cloud.ann.on && Cloud.ann.text) ann.append(el('p', null, '📢 ' + Cloud.ann.text));
  const m = Cloud.mult();
  if (m > 1) ann.append(el('p', { class: 'ev' }, '🎉 ' + (Cloud.ev.title || 'فعالية') + ': العملات ×' + m + ' حتى ' + fmtDate(Cloud.ev.until)));
  const sales = GAMES.filter((g) => Cloud.sale(g.id) > 0).map((g) => g.name + ' −' + Cloud.sale(g.id) + '%');
  if (sales.length) ann.append(el('p', { class: 'ev' }, '🏷️ تخفيضات المتجر: ' + sales.join('، ')));
  ann.hidden = !ann.childNodes.length;
}
function gamePicker(val, set) {
  return el('div', { class: 'gpick' }, GAMES.filter((g) => !Cloud.skip[g.id]).map((g) => el('button', { type: 'button', class: 'btn' + (val === g.id ? ' primary' : ''), 'aria-pressed': String(val === g.id), on: { click: () => set(g.id) } }, g.name)));
}
const closeCloud = () => { UI.cloud = null; renderPanel(); };
function viewMe(title, body) {
  title.textContent = 'ملفي';
  let draft = Cloud.name;
  const save = async () => {
    if (Cloud.busy) return;
    Cloud.busy = true; Cloud.msg = ''; cloudPanel();
    const r = await Cloud.setName(draft); Cloud.busy = false;
    Cloud.msg = r.err ? r.err : (r.name !== clean(draft, 14) ? 'الاسم مأخوذ، صار اسمك: ' + r.name : '✓ تم حفظ اسمك'); cloudPanel();
  };
  body.append(
    el('p', { class: 'lead' }, 'اسمك يظهر في المتصدرين والتحدي. إذا الاسم مأخوذ ينضاف له رقم.'),
    el('label', { for: 'pname' }, 'اسمك'),
    el('div', { class: 'row' },
      el('input', { id: 'pname', type: 'text', maxlength: '14', autocomplete: 'off', value: Cloud.name, on: { input: (e) => { draft = e.target.value; }, keydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') save(); } } }),
      btn(Cloud.busy ? '…' : 'حفظ', save, 'primary', { disabled: Cloud.busy })),
    Cloud.msg ? el('p', { class: 'note', role: 'status' }, Cloud.msg) : null,
    el('p', { class: 'note' }, '🎯 كل رمياتك: ' + totalPlays() + '  ·  المستوى ' + (Math.floor(totalPlays() / LEVEL_STEP) + 1)),
    el('div', { class: 'acts' }, btn('إغلاق', closeCloud)));
}
function viewInbox(title, body) {
  title.textContent = 'الرسائل';
  let code = '';
  const go = async () => {
    if (Cloud.busy) return;
    Cloud.busy = true; Cloud.msg = ''; cloudPanel();
    const r = await Cloud.redeem(code || Cloud.lastCode, Cloud.codeGame && Cloud.codeGame !== '*' ? Cloud.codeGame : '');
    Cloud.busy = false; Cloud.lastCode = code || Cloud.lastCode;
    Cloud.msg = typeof r === 'string' ? r : r.ok; cloudPanel();
  };
  const list = el('div', { class: 'msgs' });
  if (!Cloud.inbox.length) list.append(el('p', { class: 'note' }, 'ما عندك رسائل.'));
  for (const m of Cloud.inbox) {
    const row = el('div', { class: 'msg' + (m.read ? '' : ' new') }, el('p', null, m.text || ''), el('small', null, fmtDate(m.at)));
    if (m.coins > 0) {
      if (m.claimed) row.append(el('span', { class: 'chip' }, '✓ استلمت ' + m.coins + ' 🪙'));
      else {
        if (m.game === '*') row.append(el('p', { class: 'note' }, 'اختر اللعبة:'), gamePicker(m.pick, (g) => { m.pick = g; cloudPanel(); }));
        row.append(btn('استلم ' + m.coins + ' 🪙' + (m.game !== '*' && byId(m.game) ? ' في ' + byId(m.game).name : ''), async () => {
          if (Cloud.busy) return; Cloud.busy = true; const e = await Cloud.claim(m, m.pick); Cloud.busy = false; Cloud.msg = e || ''; cloudPanel();
        }, 'primary', { disabled: Cloud.busy || (m.game === '*' && !m.pick) }));
      }
    }
    list.append(row);
  }
  body.append(list,
    el('p', { class: 'sep' }, 'عندك كود عملات؟'),
    el('div', { class: 'row' },
      el('input', { id: 'rcode', type: 'text', maxlength: '30', dir: 'ltr', autocomplete: 'off', autocapitalize: 'characters', placeholder: 'CODE', 'aria-label': 'كود العملات', value: Cloud.lastCode || '',
        on: { input: (e) => { code = e.target.value; Cloud.lastCode = code; }, keydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); } } }),
      btn(Cloud.busy ? '…' : 'استخدم', go, 'primary', { disabled: Cloud.busy })),
    Cloud.codeGame === '*' || (Cloud.codeGame && byId(Cloud.codeGame)) ? gamePicker(Cloud.codeGame, (g) => { Cloud.codeGame = g; cloudPanel(); }) : null,
    Cloud.msg ? el('p', { class: 'note', role: 'status' }, Cloud.msg) : null,
    el('div', { class: 'acts' }, btn('إغلاق', closeCloud)));
  setTimeout(() => Cloud.markRead(), 400);
}
function viewLb(title, body) {
  title.textContent = 'المتصدرين';
  const gid = Cloud.lbGame, rows = Cloud.lb[gid];
  body.append(gamePicker(gid, (g) => { Cloud.lbGame = g; if (!Cloud.lb[g]) Cloud.loadLb(g); cloudPanel(); }));
  if (!rows) { body.append(el('p', { class: 'note' }, 'جارٍ التحميل…')); if (!Cloud.lbBusy) Cloud.loadLb(gid); }
  else if (rows === 'err') body.append(el('p', { class: 'err' }, 'تعذّر التحميل.'));
  else if (!rows.length) body.append(el('p', { class: 'note' }, 'ما فيه نتائج للحين. كن الأول!'));
  else body.append(el('ol', { class: 'lb' }, rows.map((r, i) => el('li', { class: r.me ? 'me' : '' }, el('b', null, (['🥇', '🥈', '🥉'][i] || (i + 1) + '.')), el('span', null, r.name), el('i', null, r.best)))));
  body.append(el('div', { class: 'acts' }, btn('تحديث', () => { Cloud.lb[gid] = null; cloudPanel(); }), btn('إغلاق', closeCloud)));
}
const CLOUD_VIEWS = { me: viewMe, inbox: viewInbox, lb: viewLb };
$('#c-me').addEventListener('click', () => openCloud('me'));
$('#c-inbox').addEventListener('click', () => { openCloud('inbox'); });
$('#c-lb').addEventListener('click', () => openCloud('lb'));
setInterval(() => Cloud.flushAll(), 15000);
setInterval(() => Cloud.poll(), 120000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Cloud.poll(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Cloud.flushAll(); });
