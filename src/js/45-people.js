/* ================= people: who is online, challenge invites, gifts from the shop =================
   القائمة من غرفة اللوبي (PeerJS) نفسها: كل لاعب ينشر اسمه ووضعه. الدعوات والردود رسائل قصيرة في presence
   موجّهة لـ peer id. الهدايا تنكتب في Firestore (pgifts) وتتحقق منها القواعد، والرسالة في اللوبي تنبّه المستلم بس. */
const PV = 3;                      // presence version: older pages in the lobby are counted but not listed
const People = {
  out: [], seen: new Set(), sel: null, ask: null, pend: null, sig: '', arm: '', msg: '',
  name() { return clean(Cloud.ready ? Cloud.name : D.nick, 14); },
  me() {
    const busy = D.on ? 2 : net.q ? 1 : 0;
    return { v: PV, n: this.name(), u: Cloud.ready ? Cloud.uid : '', at: GAME ? GAME.id : '', b: busy, lv: Math.floor(totalPlays() / LEVEL_STEP) + 1, x: this.out };
  },
  myPeer() { const me = net.room && net.room.peers().find((p) => p.isMe); return me ? me.peer : ''; },
  /* other players in the lobby, newest page version only */
  list() {
    if (!net.room) return [];
    return net.room.peers().filter((p) => !p.isMe && p.presence && p.presence.v === PV).map((p) => {
      const x = p.presence;
      return { peer: p.peer, n: clean(x.n, 14) || 'لاعب', u: typeof x.u === 'string' && /^[A-Za-z0-9]{10,128}$/.test(x.u) ? x.u : '',
        at: byId(x.at) ? x.at : '', b: clamp(x.b | 0, 0, 2), lv: clamp(x.lv | 0, 1, 99999), x: Array.isArray(x.x) ? x.x.slice(-8) : [] };
    }).sort((a, b) => a.b - b.b || (a.n < b.n ? -1 : 1));
  },
  send(m) {
    m.t = Date.now() + Math.random();
    this.out = this.out.concat([m]).slice(-6); lobbySend();
  },
  prune() {
    const n = this.out.length; this.out = this.out.filter((m) => Date.now() - m.t < 45000);
    if (this.out.length !== n) lobbySend();
  },
  /* called whenever the lobby changes */
  scan() {
    const me = this.myPeer(); if (!me) return;
    const ps = this.list();
    for (const p of ps) for (const m of p.x) {
      if (!m || m.to !== me || !Number.isFinite(m.t)) continue;
      const k = p.peer + ':' + m.t; if (this.seen.has(k)) continue;
      this.seen.add(k); this.got(p, m);
    }
    if (this.ask && !ps.some((p) => p.peer === this.ask.peer)) this.closeAsk();
    const sig = ps.map((p) => p.peer + p.n + p.at + p.b + p.u).join('|') + net.room.peers().length;
    if (sig !== this.sig) { this.sig = sig; if (!$('#people').hidden) renderPeople(); }
  },
  got(p, m) {
    if (m.k === 'inv') {
      const g = byId(m.g), code = String(m.c || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
      if (!g || code.length < 4) return;
      if (D.on || net.q || this.ask || this.pend) return this.send({ k: 'no', to: p.peer, r: 'busy' });
      this.ask = { peer: p.peer, n: p.n, g: g.id, c: code, until: Date.now() + 30000 };
      renderAsk(); sfx.win();
    } else if (m.k === 'no') {
      const pd = this.pend;
      if (!pd || pd.to !== p.peer) return;
      this.pend = null;
      notice(m.r === 'busy' ? p.n + ' مشغول الحين 🙏' : p.n + ' رفض الدعوة', false);
      if (D.on && D.code === pd.code && D.phase === 'lobby') leaveDuel();
    } else if (m.k === 'gift') Cloud.loadGifts();
  },
  async invite(p, gid) {
    if (!byId(gid)) return;
    closePeople();
    if (D.on) leaveDuel();
    if (net.q) stopSeek();
    if (!GAME || GAME.id !== gid || S.view !== 'game') openGame(gid, false);
    D.menu = false; UI.sheet = null;
    const code = genCode();
    this.pend = { to: p.peer, n: p.n, code, g: gid };
    await startDuel(code);
    if (!D.on || D.code !== code) { this.pend = null; return; }
    this.send({ k: 'inv', to: p.peer, g: gid, c: code });
    D.panelKey = ''; renderPanel();
    setTimeout(() => { if (this.pend && this.pend.code === code) { this.pend = null; if (D.on && D.code === code && D.phase === 'lobby') { D.panelKey = ''; renderPanel(); } } }, 35000);
  },
  accept() {
    const a = this.ask; if (!a) return;
    this.closeAsk(true);
    closePeople(); $('#shop').hidden = true;
    if (D.on) leaveDuel();
    openGame(a.g, false); D.menu = false;
    D.draftCode = a.c; startDuel(a.c);
  },
  decline() { const a = this.ask; if (!a) return; this.send({ k: 'no', to: a.peer, r: 'no' }); this.closeAsk(true); },
  closeAsk() { this.ask = null; $('#ask').hidden = true; }
};
setInterval(() => {
  People.prune();
  if (People.ask && Date.now() > People.ask.until) People.decline();
  else if (People.ask) { const s = $('#ask-s'); if (s) s.textContent = Math.ceil((People.ask.until - Date.now()) / 1000); }
}, 1000);

/* ---------- incoming invite ---------- */
function renderAsk() {
  const a = People.ask, box = $('#ask'); box.textContent = '';
  if (!a) { box.hidden = true; return; }
  const th = el('canvas', { class: 'sheet-thumb', 'aria-hidden': 'true' });
  box.append(el('div', { class: 'card' },
    el('h2', null, '⚔️ ' + a.n + ' يتحداك!'),
    el('p', { class: 'lead' }, 'في لعبة ' + gname(a.g) + '. 5 رميات لكل واحد، والفايز ياخذ ' + WIN_BONUS + ' 🪙.'), th,
    el('div', { class: 'acts' }, btn('قبول', () => People.accept(), 'primary'), btn('رفض', () => People.decline()),
      el('span', { class: 'note' }, el('span', { id: 'ask-s' }, '30'), ' ثانية'))));
  box.hidden = false;
  requestAnimationFrame(() => { const r = th.getBoundingClientRect(); if (r.width) { try { byId(a.g).thumb(sizeCanvas(th, r.width, r.height), r.width, r.height); } catch (e) {} } });
  const f = box.querySelector('button'); if (f) f.focus();
}

/* ---------- the online list ---------- */
function openPeople(mode, gid) {
  People.sel = mode && gid ? { mode, g: gid, peer: null } : null; People.arm = ''; People.msg = '';
  $('#people').hidden = false; renderPeople();
}
function closePeople() { $('#people').hidden = true; People.sel = null; }
const STATUS = (p) => (p.b === 2 ? '🔒 في تحدّي' : p.b === 1 ? '🔎 يدوّر خصم' : p.at ? '🎮 يلعب ' + gname(p.at) : '🏠 في الرئيسية');
function renderPeople() {
  const box = $('#people'); box.textContent = '';
  const card = el('div', { class: 'card' }), sel = People.sel, ps = People.list(), all = net.room ? net.room.peers().length : 0;
  box.append(card);
  const close = btn('إغلاق', closePeople, 'wide');
  if (sel && sel.peer) {
    const p = ps.find((x) => x.peer === sel.peer);
    if (!p) { People.sel = null; return renderPeople(); }
    if (sel.mode === 'inv') {
      card.append(el('h2', null, 'تحدّى ' + p.n), el('p', { class: 'lead' }, 'اختر اللعبة، ونرسل له دعوة. إذا قبل يبدأ التحدي على طول.'),
        gamePicker(sel.g, (g) => { sel.g = g; renderPeople(); }),
        btn('⚔️ أرسل الدعوة في ' + gname(sel.g), () => People.invite(p, sel.g), 'primary wide', { disabled: !byId(sel.g) || p.b === 2 }),
        p.b === 2 ? el('p', { class: 'note' }, p.n + ' في تحدّي الحين، جرّب بعدين.') : null);
    } else giftView(card, p, sel);
    card.append(el('div', { class: 'acts' }, btn('رجوع', () => { People.sel = sel.fixed ? sel : null; if (sel.fixed) sel.peer = null; People.arm = ''; People.msg = ''; renderPeople(); }), btn('إغلاق', closePeople)));
    return;
  }
  card.append(el('h2', null, sel ? '🎁 أهدِ لاعب' : '👥 المتصلين الآن'));
  if (sel) card.append(el('p', { class: 'lead' }, 'اختر اللاعب اللي تبي تهديه سكن من متجر ' + gname(sel.g) + '.'));
  if (!People.name()) {
    card.append(el('label', { for: 'pnick' }, 'اسمك (يظهر للاعبين)'),
      el('div', { class: 'row' }, el('input', { id: 'pnick', type: 'text', maxlength: '14', autocomplete: 'off', placeholder: 'مثلاً: سلطان', value: D.nick,
        on: { input: (e) => { D.nick = e.target.value; }, keydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') saveNick(); } } }), btn('حفظ', saveNick, 'primary')));
  }
  if (!net.room) card.append(el('p', { class: 'note' }, NET ? 'جارٍ الاتصال…' : 'تعذّر الاتصال. تأكد من الإنترنت وحدّث الصفحة.'));
  else if (!ps.length) card.append(el('p', { class: 'note' }, 'ما فيه أحد غيرك الحين. أرسل رابط الموقع لأصحابك وتحدّوا بعض! ' + (all > 1 ? '(' + (all - 1) + ' بنسخة قديمة من الموقع)' : '')));
  else {
    const list = el('div', { class: 'people' });
    for (const p of ps) {
      list.append(el('div', { class: 'person' },
        el('span', { class: 'av', 'aria-hidden': 'true' }, p.n.slice(0, 1)),
        el('div', { class: 'pi' }, el('b', null, p.n), el('small', null, 'المستوى ' + p.lv + ' · ' + STATUS(p))),
        sel ? null : btn('⚔️', () => { People.sel = { mode: 'inv', peer: p.peer, g: GAME ? GAME.id : (p.at || GAMES[0].id) }; renderPeople(); }, '', { 'aria-label': 'تحدّى ' + p.n, disabled: p.b === 2 }),
        btn('🎁', () => { People.sel = sel ? Object.assign(sel, { peer: p.peer, fixed: true }) : { mode: 'gift', peer: p.peer, g: GAME ? GAME.id : GAMES[0].id }; People.arm = ''; People.msg = ''; renderPeople(); }, '', { 'aria-label': 'أهدِ ' + p.n })));
    }
    card.append(list);
    if (all - 1 > ps.length) card.append(el('p', { class: 'note' }, '+' + (all - 1 - ps.length) + ' متصلين بنسخة قديمة (يحتاجون يحدّثون الصفحة).'));
  }
  card.append(close);
}
function saveNick() {
  D.nick = clean(D.nick, 14); if (!D.nick) return;
  PREF.nick = D.nick; rawSet('bf-nick', D.nick); Cloud.nameChanged(D.nick); lobbySend(); renderPeople();
}
function giftView(card, p, sel) {
  const g = byId(sel.g), w = wal(g.id);
  card.append(el('h2', null, '🎁 هدية لـ ' + p.n));
  if (!sel.fixed) card.append(gamePicker(sel.g, (x) => { sel.g = x; People.arm = ''; People.msg = ''; renderPeople(); }));
  card.append(el('p', { class: 'coinline' }, 'رصيدك في ' + g.name + ': ' + w.coins + ' 🪙'));
  if (!Cloud.ready) { card.append(el('p', { class: 'err' }, 'الهدايا تحتاج اتصال بالسحابة. حدّث الصفحة وجرّب.')); return; }
  if (!p.u) { card.append(el('p', { class: 'err' }, p.n + ' ما يقدر يستلم هدايا الحين (ما هو متصل بالسحابة).')); return; }
  card.append(el('p', { class: 'note' }, 'تدفع سعر السكن من عملاتك، ويوصله على طول. إذا كان عنده السكن من قبل ياخذ سعره عملات بداله.'));
  g.skins.forEach((k, i) => {
    if (i === 0 || !(k[1] > 0)) return;
    const price = k[1], id = g.id + ':' + i, armed = People.arm === id;
    const b = btn(armed ? 'تأكيد؟ ' + price + ' 🪙' : price + ' 🪙', async () => {
      if (!armed) { People.arm = id; People.msg = ''; renderPeople(); return; }
      if (People.busy) return;
      People.busy = true; People.msg = '…'; renderPeople();
      const err = await Cloud.sendGift(p.u, g.id, i, price);
      People.busy = false; People.arm = '';
      if (err) People.msg = err;
      else {
        People.msg = '✓ وصلت الهدية لـ ' + p.n; sfx.win();
        People.send({ k: 'gift', to: p.peer }); Prog.count('gift', g.id);
        notice('🎁 أهديت ' + p.n + ' «' + k[0] + '»');
      }
      renderPeople();
    }, armed ? 'primary' : '', { disabled: People.busy || w.coins < price });
    const th = el('canvas', { 'aria-hidden': 'true' });
    const x = sizeCanvas(th, 64, 64); x.fillStyle = '#e3eef3'; x.fillRect(0, 0, 64, 64);
    try { g.skinThumb(x, 64, 64, k); } catch (e) {}
    card.append(el('div', { class: 'shop-item' }, th, el('span', null, k[0]), b));
  });
  if (People.msg) card.append(el('p', { class: 'note', role: 'status' }, People.msg));
}
$('#people').addEventListener('click', (e) => { if (e.target === e.currentTarget) closePeople(); });
$('#badge').addEventListener('click', () => openPeople());
