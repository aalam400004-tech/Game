'use strict';
/* ================= admin page: stats, players (ban / message / coins), codes, announcement, events, shop ================= */
const $ = (s, r) => (r || document).querySelector(s);
const GAMES = [['bottle', 'تقليب القارورة'], ['basket', 'كرة السلة'], ['paper', 'رمي الورقة'], ['puck', 'دفع القرص'], ['cans', 'إسقاط العلب'], ['penalty', 'ضربة جزاء']];
const gname = (id) => (id === '*' ? 'أي لعبة (يختار اللاعب)' : (GAMES.find((g) => g[0] === id) || [0, id])[1]);
const F = window.FBX;
let db = null, auth = null, user = null, tab = 'stats';
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim().slice(0, n);
const nameKey = (s) => clean(s, 16).toLowerCase().replace(/[\s\u0640\u064b-\u065f]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\/.#$\[\]~*`]/g, '').slice(0, 24);
const fmt = (ts) => { try { return ts ? (ts.toDate ? ts.toDate() : new Date(ts)).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; } catch (e) { return '—'; } };
const ref = (...p) => F.doc(db, ...p);
const col = (...p) => F.collection(db, ...p);

function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'on') { for (const ev in v) e.addEventListener(ev, v[ev]); }
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
const btn = (label, click, cls, extra) => el('button', Object.assign({ type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), on: { click } }, extra || {}), label);
const field = (label, input) => el('label', { class: 'fld' }, el('span', null, label), input);
const gameSelect = (any, val) => el('select', null, (any ? [['*', gname('*')]] : []).concat(GAMES).map(([id, n]) => el('option', { value: id, selected: id === val }, n)));
function say(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(say.t); say.t = setTimeout(() => { t.className = ''; }, 3200);
}
async function act(fn, okMsg) {
  try { await fn(); if (okMsg) say(okMsg); return true; }
  catch (e) { console.error(e); say('صار خطأ: ' + (e.code || e.message || e), true); return false; }
}
/* run an async action from a button, disabling it meanwhile */
const busy = (fn) => async (e) => { const b = e && e.currentTarget; if (b) b.disabled = true; try { await fn(); } finally { if (b) b.disabled = false; } };

/* ---------- start / sign-in ---------- */
function boot() {
  if (typeof FB_CONFIG === 'undefined' || !FB_CONFIG) { renderNoConfig(); return; }
  const app = F.initializeApp(FB_CONFIG, 'admin');   // own sign-in, separate from the player's anonymous account
  auth = F.getAuth(app); db = F.getFirestore(app);
  if (window.__FB_EMU) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  F.getRedirectResult(auth).catch(() => {});
  F.onAuthStateChanged(auth, (u) => { user = u; render(); });
}
async function signIn() {
  if (window.__FB_EMU_ADMIN) return F.signInWithCredential(auth, F.GoogleAuthProvider.credential(JSON.stringify(window.__FB_EMU_ADMIN)));
  const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { await F.signInWithPopup(auth, p); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return F.signInWithRedirect(auth, p);
    if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') say('ما نفع الدخول: ' + (e.code || e.message), true);
  }
}
const isAdmin = () => user && !user.isAnonymous && ((ADMIN_UID && user.uid === ADMIN_UID) || (ADMIN_EMAIL && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && user.emailVerified));

function render() {
  const main = $('#main'), who = $('#who'); main.textContent = ''; who.textContent = '';
  if (!user || user.isAnonymous) {
    main.append(el('div', { class: 'card center' },
      el('h2', null, 'دخول الأدمن'),
      el('p', { class: 'lead' }, 'ادخل بحساب Google حق الأدمن.'),
      btn('الدخول بحساب Google', signIn, 'primary big')),
      setupCard());
    return;
  }
  who.append(el('span', null, user.email || ''), btn('خروج', () => F.signOut(auth), 'ghost'));
  if (!isAdmin()) {
    main.append(el('div', { class: 'card center' }, el('h2', null, 'هذا الحساب مو أدمن (للحين)'),
      el('p', { class: 'lead' }, ADMIN_UID ? 'هذا مو حساب الأدمن.' : 'لو هذا حسابك: انسخ رقم حسابك وأرسله لـ Claude عشان يخليك الأدمن.'),
      el('p', { class: 'uid', dir: 'ltr' }, user.uid),
      el('div', { class: 'acts', style: 'justify-content:center' },
        btn('📋 نسخ رقم حسابي', () => navigator.clipboard.writeText(user.uid).then(() => say('✓ انسخ'), () => say('حدّد الرقم وانسخه يدوياً', true)), 'primary'),
        btn('خروج', () => F.signOut(auth), ''))));
    return;
  }
  const tabs = [['stats', '📊 الإحصائيات'], ['players', '👥 اللاعبين'], ['codes', '🎟️ الأكواد'], ['news', '📢 الإعلان والفعاليات'], ['shop', '🏷️ المتجر'], ['setup', '⚙️ الإعداد']];
  main.append(el('nav', { class: 'tabs', role: 'tablist' }, tabs.map(([id, label]) =>
    el('button', { type: 'button', role: 'tab', class: 'tab' + (tab === id ? ' on' : ''), 'aria-selected': String(tab === id), on: { click: () => { tab = id; render(); } } }, label))));
  const box = el('section', { class: 'pane' }); main.append(box);
  ({ stats: paneStats, players: panePlayers, codes: paneCodes, news: paneNews, shop: paneShop, setup: (b) => b.append(setupCard()) })[tab](box);
}
function renderNoConfig() {
  $('#main').append(el('div', { class: 'card center' }, el('h2', null, 'Firebase مو مربوط للحين'),
    el('p', { class: 'lead' }, 'لازم تُلصق إعدادات Firebase (firebaseConfig) في الملف src/firebase-config.js ثم يُعاد بناء الصفحة. اطلب من Claude يسويها لك.')), setupCard());
}
function setupCard() {
  const rules = $('#rules-src').textContent;
  return el('div', { class: 'card' },
    el('h2', null, 'قواعد الحماية (Rules)'),
    el('p', { class: 'lead' }, 'انسخ القواعد والصقها في: Firebase Console ← Firestore Database ← Rules ← Publish. لازم تعيد لصقها كل ما تغيّرت.'),
    btn('📋 نسخ القواعد', async (e) => {
      try { await navigator.clipboard.writeText(rules); say('✓ انسخت القواعد'); }
      catch (er) { const t = e.currentTarget.nextSibling; t.hidden = false; t.select(); say('حدّد النص وانسخه يدوياً', true); }
    }, 'primary'),
    el('textarea', { class: 'rules', readonly: true, hidden: true, dir: 'ltr', rows: '10' }, rules));
}

/* ---------- stats ---------- */
async function paneStats(box) {
  box.append(el('p', { class: 'muted' }, 'جارٍ الحساب…'));
  const P = col('players'), day = new Date(); day.setHours(0, 0, 0, 0);
  const cnt = (q) => F.getCount(q).then((s) => s.data().count, () => '—');
  try {
    const [all, today, week, plays, bans, codes] = await Promise.all([
      cnt(P), cnt(F.query(P, F.where('seen', '>=', F.Timestamp.fromDate(day)))),
      cnt(F.query(P, F.where('seen', '>=', F.Timestamp.fromMillis(Date.now() - 7 * 864e5)))),
      F.getAggregate(P, { s: F.sum('plays') }).then((s) => s.data().s, () => '—'), cnt(col('bans')), cnt(col('codes'))]);
    box.textContent = '';
    const tile = (n, l) => el('div', { class: 'stat' }, el('b', null, String(n)), el('span', null, l));
    box.append(el('div', { class: 'stats' }, tile(all, 'كل اللاعبين'), tile(today, 'لعبوا اليوم'), tile(week, 'آخر 7 أيام'), tile(plays, 'كل الرميات'), tile(bans, 'محظورين'), tile(codes, 'أكواد')));
    const lb = el('div', { class: 'card' }, el('h3', null, 'المتصدرين'));
    const pick = gameSelect(false, 'bottle'), list = el('ol', { class: 'lb' });
    const load = async () => {
      list.textContent = '…';
      const s = await F.getDocs(F.query(P, F.orderBy('b_' + pick.value, 'desc'), F.limit(10)));
      list.textContent = ''; s.forEach((d) => { const v = d.data(); list.append(el('li', null, el('span', null, v.name), el('b', null, v['b_' + pick.value] || 0))); });
      if (!list.childNodes.length) list.textContent = 'ما فيه نتائج.';
    };
    pick.addEventListener('change', load);
    lb.append(pick, list); box.append(lb); load();
    box.append(el('p', { class: 'muted' }, 'ملاحظة: كل إحصائية تكلّف قراءة واحدة تقريباً من حصة Firebase اليومية.'));
  } catch (e) { box.textContent = 'تعذّر التحميل: ' + (e.code || e.message); }
}

/* ---------- players ---------- */
async function panePlayers(box) {
  const q = el('input', { type: 'search', placeholder: 'ابحث بالاسم…', 'aria-label': 'بحث' });
  const list = el('div', { class: 'list' });
  const load = async () => {
    list.textContent = '…';
    const P = col('players'), k = nameKey(q.value);
    const qq = k ? F.query(P, F.where('nameKey', '>=', k), F.where('nameKey', '<=', k + '\uf8ff'), F.limit(30)) : F.query(P, F.orderBy('seen', 'desc'), F.limit(30));
    try {
      const [s, bs] = await Promise.all([F.getDocs(qq), F.getDocs(col('bans'))]);
      const banned = {}; bs.forEach((d) => { banned[d.id] = d.data(); });
      list.textContent = '';
      s.forEach((d) => list.append(playerRow(d.id, d.data(), banned[d.id])));
      if (!list.childNodes.length) list.textContent = 'ما لقينا أحد.';
    } catch (e) { list.textContent = 'تعذّر التحميل: ' + (e.code || e.message); }
  };
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
  box.append(el('div', { class: 'row' }, q, btn('بحث', load, 'primary')), el('p', { class: 'muted' }, 'بدون بحث: آخر 30 لاعب دخلوا.'), list);
  load();
}
function playerRow(uid, p, ban) {
  const det = el('div', { class: 'det', hidden: true });
  const row = el('div', { class: 'prow' + (ban ? ' banned' : '') },
    el('button', { type: 'button', class: 'phead', on: { click: () => { det.hidden = !det.hidden; if (!det.hidden && !det.childNodes.length) playerDetails(det, uid, p, ban); } } },
      el('b', null, p.name || '؟'), ban ? el('span', { class: 'tag bad' }, 'محظور') : null,
      el('span', { class: 'muted' }, '🎯 ' + (p.plays || 0) + '  ·  آخر دخول ' + fmt(p.seen))),
    det);
  return row;
}
async function playerDetails(det, uid, p, ban) {
  const redo = () => { det.textContent = ''; playerDetails(det, uid, p, ban); };
  det.append(el('p', { class: 'muted', dir: 'ltr' }, 'uid: ' + uid));
  // wallets
  const wl = el('div', { class: 'wallets' }, '…'); det.append(el('h4', null, 'العملات في كل لعبة'), wl);
  F.getDocs(col('wallets', uid, 'games')).then((s) => {
    wl.textContent = '';
    s.forEach((d) => {
      const w = d.data(), inp = el('input', { type: 'number', min: '0', value: w.coins, 'aria-label': 'عملات ' + gname(d.id) });
      wl.append(el('div', { class: 'wrow' }, el('span', null, gname(d.id)), el('small', { class: 'muted' }, '🏆 ' + w.best + ' · 🎯 ' + w.plays), inp,
        btn('حفظ', busy(() => act(() => F.updateDoc(ref('wallets', uid, 'games', d.id), { coins: Math.max(0, Math.floor(+inp.value || 0)), op: 'admin', ref: '', at: F.serverTimestamp() }), '✓ تم تعديل العملات')), '')));
    });
    if (!wl.childNodes.length) wl.textContent = 'ما عنده محافظ للحين.';
  }, (e) => { wl.textContent = 'تعذّر: ' + (e.code || e.message); });
  // message / gift
  const txt = el('textarea', { rows: '3', maxlength: '500', placeholder: 'نص الرسالة…' });
  const coins = el('input', { type: 'number', min: '0', value: '0' }), g = gameSelect(true, '*');
  det.append(el('h4', null, 'رسالة له (مع عملات اختيارية)'), txt,
    el('div', { class: 'grid2' }, field('عملات (0 = بدون)', coins), field('في أي لعبة', g)),
    btn('إرسال الرسالة', busy(async () => {
      const t = clean(txt.value, 500), c = Math.max(0, Math.floor(+coins.value || 0));
      if (!t && !c) return say('اكتب رسالة أو حط عملات', true);
      if (await act(() => F.addDoc(col('inbox', uid, 'msgs'), { text: t, coins: c, game: g.value, at: F.serverTimestamp(), claimed: false, read: false }), '✓ انرسلت')) { txt.value = ''; coins.value = '0'; }
    }), 'primary'));
  // ban
  det.append(el('h4', null, 'الحظر'));
  if (ban) det.append(el('p', null, 'محظور' + (ban.reason ? ': ' + ban.reason : '') + ' — ' + fmt(ban.at)),
    btn('فك الحظر', busy(async () => { if (await act(() => F.deleteDoc(ref('bans', uid)), '✓ انفك الحظر')) { ban = null; redo(); } }), ''));
  else {
    const why = el('input', { type: 'text', maxlength: '100', placeholder: 'السبب (اختياري)' });
    det.append(el('div', { class: 'row' }, why, btn('حظر', busy(async () => {
      if (!confirm('تأكيد حظر ' + p.name + '؟')) return;
      if (await act(() => F.setDoc(ref('bans', uid), { reason: clean(why.value, 100), name: p.name || '', at: F.serverTimestamp() }), '✓ انحظر')) { ban = { reason: why.value }; redo(); }
    }), 'danger')));
  }
  // leaderboard reset
  det.append(el('h4', null, 'المتصدرين'), btn('تصفير نتائجه في المتصدرين', busy(async () => {
    if (!confirm('تصفير أفضل نتائج ' + p.name + ' في كل الألعاب؟')) return;
    const b = F.writeBatch(db), z = {};
    for (const [id] of GAMES) { z['b_' + id] = 0; }
    b.update(ref('players', uid), z);
    await act(() => b.commit(), '✓ تصفّرت');
  }), ''));
}

/* ---------- codes ---------- */
function randCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
async function paneCodes(box) {
  const code = el('input', { type: 'text', dir: 'ltr', maxlength: '30', value: randCode(), autocapitalize: 'characters' });
  const amount = el('input', { type: 'number', min: '1', value: '1000' }), max = el('input', { type: 'number', min: '1', value: '100' });
  const days = el('input', { type: 'number', min: '0', value: '0' }), g = gameSelect(true, '*'), note = el('input', { type: 'text', maxlength: '60', placeholder: 'ملاحظة لك (اختياري)' });
  const list = el('div', { class: 'list' });
  box.append(el('div', { class: 'card' }, el('h3', null, 'كود جديد'),
    el('div', { class: 'grid2' },
      field('الكود', el('div', { class: 'row' }, code, btn('🎲', () => { code.value = randCode(); }, '', { 'aria-label': 'كود عشوائي' }))),
      field('العملات', amount), field('اللعبة', g), field('كم شخص يقدر يستخدمه', max), field('ينتهي بعد كم يوم (0 = أبداً)', days), field('ملاحظة', note)),
    btn('إنشاء الكود', busy(async () => {
      const id = String(code.value).toUpperCase().replace(/[^A-Z0-9\u0600-\u06ff_-]/g, '').slice(0, 30);
      const a = Math.floor(+amount.value || 0), m = Math.floor(+max.value || 0), dd = +days.value || 0;
      if (!id || a < 1 || m < 1) return say('عبّ الكود والعملات والعدد', true);
      if ((await F.getDoc(ref('codes', id))).exists()) return say('الكود موجود، اختر غيره', true);
      const ok = await act(() => F.setDoc(ref('codes', id), { amount: a, game: g.value, max: m, uses: 0, active: true, note: clean(note.value, 60),
        until: dd > 0 ? F.Timestamp.fromMillis(Date.now() + dd * 864e5) : null, at: F.serverTimestamp() }), '✓ انعمل الكود: ' + id);
      if (ok) { code.value = randCode(); load(); }
    }), 'primary')),
  el('h3', null, 'الأكواد'), list);
  const load = async () => {
    list.textContent = '…';
    try {
      const s = await F.getDocs(F.query(col('codes'), F.orderBy('at', 'desc'), F.limit(50)));
      list.textContent = '';
      s.forEach((d) => {
        const c = d.data(), dead = !c.active || c.uses >= c.max || (c.until && c.until.toMillis() < Date.now());
        list.append(el('div', { class: 'prow' + (dead ? ' off' : '') },
          el('div', { class: 'phead static' }, el('b', { dir: 'ltr' }, d.id), el('span', { class: 'tag' }, c.amount + ' 🪙'),
            el('span', { class: 'muted' }, gname(c.game) + ' · استُخدم ' + c.uses + '/' + c.max + (c.until ? ' · ينتهي ' + fmt(c.until) : '') + (c.note ? ' · ' + c.note : ''))),
          el('div', { class: 'acts' },
            btn('📋 نسخ', () => navigator.clipboard.writeText(d.id).then(() => say('✓ انسخ'), () => say(d.id))),
            btn(c.active ? 'إيقاف' : 'تفعيل', busy(async () => { if (await act(() => F.updateDoc(ref('codes', d.id), { active: !c.active }))) load(); }), ''),
            btn('حذف', busy(async () => { if (confirm('حذف الكود ' + d.id + '؟') && await act(() => F.deleteDoc(ref('codes', d.id)), '✓ انحذف')) load(); }), 'danger'))));
      });
      if (!list.childNodes.length) list.textContent = 'ما فيه أكواد.';
    } catch (e) { list.textContent = 'تعذّر: ' + (e.code || e.message); }
  };
  load();
}

/* ---------- announcement + event ---------- */
async function paneNews(box) {
  const [a, ev] = await Promise.all([F.getDoc(ref('config', 'announce')), F.getDoc(ref('config', 'event'))]).then((r) => r.map((s) => (s.exists() ? s.data() : {})), () => [{}, {}]);
  const txt = el('textarea', { rows: '3', maxlength: '300', placeholder: 'مثلاً: بطولة الجمعة الساعة 9!' }, a.text || '');
  const on = el('input', { type: 'checkbox', checked: !!a.on });
  box.append(el('div', { class: 'card' }, el('h3', null, '📢 إعلان عام'), el('p', { class: 'muted' }, 'يظهر لكل اللاعبين في شريط أصفر فوق الألعاب (خلال دقيقتين أو لما يفتحون الموقع). لازم تعلّم على «إظهار الإعلان».'), txt,
    el('label', { class: 'chk' }, on, ' إظهار الإعلان'),
    btn('حفظ الإعلان', busy(() => act(() => F.setDoc(ref('config', 'announce'), { text: clean(txt.value, 300), on: on.checked, at: F.serverTimestamp() }), '✓ تم')), 'primary')));
  const running = ev.until && ev.until.toMillis() > Date.now() && ev.mult > 1;
  const mult = el('select', null, [2, 3, 4, 5].map((n) => el('option', { value: n, selected: n === (ev.mult || 2) }, '×' + n)));
  const hours = el('input', { type: 'number', min: '1', value: '24' }), title = el('input', { type: 'text', maxlength: '40', value: ev.title || 'فعالية العملات المضاعفة' });
  box.append(el('div', { class: 'card' }, el('h3', null, '🎉 فعالية: عملات مضاعفة'),
    el('p', { class: running ? 'live' : 'muted' }, running ? 'شغّالة الحين: ×' + ev.mult + ' حتى ' + fmt(ev.until) : 'ما فيه فعالية شغّالة.'),
    el('div', { class: 'grid2' }, field('الاسم', title), field('المضاعف', mult), field('المدة بالساعات', hours)),
    el('div', { class: 'acts' },
      btn('تشغيل الفعالية', busy(async () => {
        const h = Math.max(1, Math.min(24 * 30, +hours.value || 24));
        if (await act(() => F.setDoc(ref('config', 'event'), { mult: +mult.value, title: clean(title.value, 40), until: F.Timestamp.fromMillis(Date.now() + h * 36e5) }), '✓ اشتغلت')) render();
      }), 'primary'),
      running ? btn('إيقاف', busy(async () => { if (await act(() => F.setDoc(ref('config', 'event'), { mult: 1, title: ev.title || '', until: F.Timestamp.now() }), '✓ وقفت')) render(); }), 'danger') : null)));
}

/* ---------- shop ---------- */
async function paneShop(box) {
  const s = await F.getDoc(ref('config', 'shop')).then((d) => (d.exists() ? d.data() : {}), () => ({}));
  const sale = s.sale || {}, inputs = {};
  const card = el('div', { class: 'card' }, el('h3', null, '🏷️ تخفيضات المتجر'), el('p', { class: 'muted' }, 'نسبة التخفيض على أسعار السكنات في كل لعبة (0 = بدون).'));
  for (const [id, n] of GAMES) { inputs[id] = el('input', { type: 'number', min: '0', max: '90', value: sale[id] || 0 }); card.append(field(n + ' (%)', inputs[id])); }
  card.append(btn('حفظ', busy(() => {
    const out = {}; for (const [id] of GAMES) out[id] = Math.max(0, Math.min(90, Math.floor(+inputs[id].value || 0)));
    return act(() => F.setDoc(ref('config', 'shop'), { sale: out }), '✓ تم');
  }), 'primary'));
  box.append(card);
}

boot();
