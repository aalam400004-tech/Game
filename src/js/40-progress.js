/* ================= progress: daily reward, daily missions, achievements =================
   كله محلي (localStorage)، والعملات تنضاف لمحفظة اللعبة وتمشي للسحابة مع Cloud.earn مثل نقاط الرميات. */
const dayKey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const yesterday = () => { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)); };
const DAILY = [20, 30, 40, 50, 60, 80, 150];
const PG = Object.assign({ claimed: '', streak: 0, dgame: '', day: '', ms: [], ach: {}, n: {} }, jget('bf2-prog', {}));
if (!PG.n || typeof PG.n !== 'object') PG.n = {};
if (!PG.ach || typeof PG.ach !== 'object') PG.ach = {};
const savePG = () => rawSet('bf2-prog', JSON.stringify(PG));
const gname = (id) => (byId(id) ? byId(id).name : '');

/* ---------- notice: a small banner on top, in the hub and in games ---------- */
const noticeQ = [];
let noticeT = 0;
function notice(text, good) {
  noticeQ.push([text, good !== false]);
  if (!noticeT) nextNotice();
}
function nextNotice() {
  const n = $('#notice'), it = noticeQ.shift();
  if (!it) { n.className = ''; noticeT = 0; return; }
  n.textContent = it[0]; n.className = ''; void n.offsetWidth; n.className = 'show' + (it[1] ? ' good' : '');
  noticeT = setTimeout(nextNotice, 3200);
}

/* ---------- coins from rewards ---------- */
function grant(gid, n) {
  if (!byId(gid) || !(n > 0)) return;
  wal(gid).coins += n; Cloud.earn(gid, n); saveWallets();
  if (S.view === 'hub') renderHub(); else setHUD(false);
  if (!$('#shop').hidden) renderShop();
}

/* ---------- daily reward (7-day cycle, missing a day starts over) ---------- */
const Daily = {
  can: () => PG.claimed !== dayKey(),
  next: () => (PG.claimed === yesterday() ? PG.streak + 1 : 1),
  amount: (k) => DAILY[(k - 1) % DAILY.length],
  claim(gid) {
    if (!this.can() || !byId(gid)) return;
    const k = this.next(), amt = this.amount(k);
    PG.claimed = dayKey(); PG.streak = k; PG.dgame = gid; PG.n.dstreak = Math.max(PG.n.dstreak | 0, k); savePG();
    grant(gid, amt); sfx.win();
    notice('🎁 أخذت ' + amt + ' 🪙 في ' + gname(gid) + ' · اليوم ' + k);
    Prog.checkAch(gid); Prog.render();
  }
};

/* ---------- daily missions: 3 a day, the same for everyone on that date ---------- */
const MS_GAME = [
  { k: 'throws', lo: 12, hi: 20, r: 30, txt: (n, g) => 'ارمِ ' + n + ' رمية في ' + g },
  { k: 'ok', lo: 5, hi: 9, r: 40, txt: (n, g) => 'سجّل ' + n + ' رميات ناجحة في ' + g },
  { k: 'streak', lo: 3, hi: 5, r: 50, txt: (n, g) => 'وصّل ' + n + ' متتالية في ' + g },
  { k: 'pts', lo: 40, hi: 80, r: 45, txt: (n, g) => 'اجمع ' + n + ' نقطة في ' + g }
];
const MS_ANY = [
  { k: 'win', lo: 1, hi: 1, r: 60, txt: () => 'اربح تحدّي (ضد صديق أو الكمبيوتر)' },
  { k: 'games', lo: 3, hi: 3, r: 40, txt: (n) => 'العب ' + n + ' ألعاب مختلفة' },
  { k: 'duel', lo: 2, hi: 2, r: 45, txt: (n) => 'خلّص ' + n + ' تحديات' }
];
function makeMissions(day) {
  let h = 7; for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761);
  const r = mulberry(h), pick = (a) => a.splice(Math.floor(r() * a.length), 1)[0];
  const games = GAMES.map((g) => g.id), kinds = MS_GAME.slice(), out = [];
  for (let i = 0; i < 2; i++) {
    const m = pick(kinds), g = pick(games), n = m.lo + Math.floor(r() * (m.hi - m.lo + 1));
    out.push({ k: m.k, g, n: m.k === 'pts' ? Math.round(n / 5) * 5 : n, p: 0, r: m.r, done: false });
  }
  const a = MS_ANY[Math.floor(r() * MS_ANY.length)];
  out.push({ k: a.k, g: '', n: a.lo, p: 0, r: a.r, done: false, seen: [] });
  return out;
}
const msText = (m) => ((MS_GAME.find((x) => x.k === m.k) || MS_ANY.find((x) => x.k === m.k)).txt(m.n, gname(m.g)));

/* ---------- achievements ---------- */
const best = (k, v) => { PG.n[k] = Math.max(PG.n[k] | 0, v | 0); };
const playedGames = () => GAMES.filter((g) => wal(g.id).plays > 0).length;
// [id, icon, name, how, reward, goal, value()]
const ACH = [
  ['ok1', '🎯', 'أول رمية', 'سجّل أول رمية ناجحة', 10, 1, () => PG.n.ok | 0],
  ['ok50', '🎯', 'رامي', 'سجّل 50 رمية ناجحة', 60, 50, () => PG.n.ok | 0],
  ['ok500', '🏹', 'قنّاص', 'سجّل 500 رمية ناجحة', 300, 500, () => PG.n.ok | 0],
  ['st5', '🔥', 'ساخن', 'وصّل 5 متتالية', 40, 5, () => PG.n.streak | 0],
  ['st10', '🔥', 'ما يوقف', 'وصّل 10 متتالية', 120, 10, () => PG.n.streak | 0],
  ['st20', '☄️', 'أسطورة', 'وصّل 20 متتالية', 400, 20, () => PG.n.streak | 0],
  ['solo100', '💯', 'جولة المية', 'اجمع 100 نقطة في جولة فردية', 100, 100, () => PG.n.solo | 0],
  ['win1', '⚔️', 'أول فوز', 'اربح أول تحدّي', 40, 1, () => PG.n.wins | 0],
  ['win10', '🏆', 'بطل', 'اربح 10 تحديات', 200, 10, () => PG.n.wins | 0],
  ['pvp', '🤝', 'اجتماعي', 'العب تحدّي مع لاعب حقيقي', 50, 1, () => PG.n.pvp | 0],
  ['hard', '🤖', 'هازم الآلة', 'اهزم الكمبيوتر على صعب', 150, 1, () => PG.n.hard | 0],
  ['sudden', '⚡', 'أعصاب حديد', 'افز بضربات الترجيح', 80, 1, () => PG.n.sudden | 0],
  ['clean', '🥫', 'هدّام', 'اهدم هرم العلب كامل برمية وحدة', 60, 1, () => PG.n.clean | 0],
  ['all5', '🎮', 'جرّبها كلها', 'العب الألعاب الخمس', 50, 5, playedGames],
  ['t100', '📈', 'متمرّن', '100 رمية', 50, 100, () => totalPlays()],
  ['t1000', '🚀', 'محترف', '1000 رمية', 400, 1000, () => totalPlays()],
  ['buy', '🛍️', 'أول شراء', 'اشترِ أول سكن من المتجر', 20, 1, () => PG.n.buy | 0],
  ['gift', '🎁', 'كريم', 'أهدِ لاعب سكن', 50, 1, () => PG.n.gift | 0],
  ['d7', '📅', 'وفي', 'خذ المكافأة اليومية 7 أيام ورا بعض', 150, 7, () => PG.n.dstreak | 0]
];

const Prog = {
  day() {
    const d = dayKey();
    if (PG.day !== d || !Array.isArray(PG.ms) || PG.ms.length !== 3) { PG.day = d; PG.ms = makeMissions(d); savePG(); }
    return PG.ms;
  },
  bump(gid, f) {
    for (const m of this.day()) {
      if (m.done || (m.g && m.g !== gid)) continue;
      const v = f(m); if (v == null) continue;
      m.p = Math.min(m.n, v);
      if (m.p >= m.n) {
        m.done = true; savePG(); grant(m.g || gid, m.r);
        notice('✅ مهمة مكتملة: ' + msText(m) + ' · +' + m.r + ' 🪙');
      }
    }
  },
  /* every throw of mine (solo and duels) */
  throwEv(e) {
    if (e.ok) { PG.n.ok = (PG.n.ok | 0) + 1; best('streak', e.streak); if (e.g === 'cans' && e.base >= 13) PG.n.clean = 1; }
    if (!e.duel) best('solo', e.score);
    this.bump(e.g, (m) => {
      if (m.k === 'throws') return m.p + 1;
      if (m.k === 'ok') return e.ok ? m.p + 1 : null;
      if (m.k === 'streak') return e.ok ? Math.max(m.p, e.streak) : null;
      if (m.k === 'pts') return e.ok ? m.p + e.pts : null;
      if (m.k === 'games') { m.seen = Array.isArray(m.seen) ? m.seen : []; if (!m.seen.includes(e.g)) m.seen.push(e.g); return m.seen.length; }
      return null;
    });
    savePG(); this.checkAch(e.g); this.render();
  },
  /* a duel reached its final result */
  duelEv(e) {
    if (e.win) { PG.n.wins = (PG.n.wins | 0) + 1; if (e.bot === 'hard') PG.n.hard = 1; if (e.sudden) PG.n.sudden = 1; }
    if (!e.bot) PG.n.pvp = 1;
    this.bump(e.g, (m) => (m.k === 'duel' ? m.p + 1 : m.k === 'win' ? (e.win ? m.p + 1 : null) : null));
    savePG(); this.checkAch(e.g); this.render();
  },
  count(k, gid) { PG.n[k] = (PG.n[k] | 0) + 1; savePG(); this.checkAch(gid); this.render(); },
  checkAch(gid) {
    for (const a of ACH) {
      if (PG.ach[a[0]] || a[6]() < a[5]) continue;
      PG.ach[a[0]] = dayKey(); savePG();
      grant(gid || PG.dgame || 'bottle', a[4]);
      notice('🏅 وسام جديد: ' + a[2] + ' · +' + a[4] + ' 🪙');
    }
  },
  render() {
    const ms = this.day(), done = ms.filter((m) => m.done).length, got = ACH.filter((a) => PG.ach[a[0]]).length;
    const d = $('#p-daily'); d.classList.toggle('hot', Daily.can());
    $('#p-daily-t').textContent = Daily.can() ? 'مكافأة اليوم' : 'اليوم ' + PG.streak + ' ✓';
    $('#p-ms-t').textContent = done + '/3';
    $('#p-ach-t').textContent = got + '/' + ACH.length;
    if (UI.cloud === 'daily' || UI.cloud === 'missions' || UI.cloud === 'ach') cloudPanel();
  }
};

/* ---------- panels ---------- */
function viewDaily(title, body) {
  title.textContent = 'المكافأة اليومية';
  const can = Daily.can(), k = can ? Daily.next() : PG.streak, cur = ((k - 1) % 7) + 1;
  body.append(el('p', { class: 'lead' }, 'ادخل كل يوم وخذ عملات. كل ما تتابعت الأيام زادت الجائزة، وإذا فوّت يوم ترجع من الأول.'),
    el('div', { class: 'days' }, DAILY.map((a, i) => el('div', { class: 'day' + (i + 1 < cur || (!can && i + 1 === cur) ? ' got' : '') + (can && i + 1 === cur ? ' now' : '') },
      el('small', null, 'يوم ' + (i + 1)), el('b', null, a), el('span', null, i + 1 < cur || (!can && i + 1 === cur) ? '✓' : '🪙')))));
  if (can) {
    UI.dpick = byId(UI.dpick) ? UI.dpick : (byId(PG.dgame) ? PG.dgame : GAMES[0].id);
    body.append(el('p', { class: 'note' }, 'وين تبي العملات؟'), gamePicker(UI.dpick, (g) => { UI.dpick = g; cloudPanel(); }),
      btn('خذ ' + Daily.amount(k) + ' 🪙 في ' + gname(UI.dpick), () => Daily.claim(UI.dpick), 'primary wide'));
  } else body.append(el('p', { class: 'note' }, 'أخذت مكافأة اليوم ✓ ارجع بكرة وخذ ' + Daily.amount(PG.streak + 1) + ' 🪙.'));
  body.append(el('div', { class: 'acts' }, btn('إغلاق', closeCloud)));
}
function viewMissions(title, body) {
  title.textContent = 'مهام اليوم';
  body.append(el('p', { class: 'lead' }, 'ثلاث مهام تتجدد كل يوم. خلّصها وتنضاف الجائزة لحالها.'));
  for (const m of Prog.day()) {
    body.append(el('div', { class: 'mission' + (m.done ? ' done' : '') },
      el('div', { class: 'mt' }, el('b', null, (m.done ? '✅ ' : '') + msText(m)), el('span', { class: 'chip' }, '+' + m.r + ' 🪙')),
      el('div', { class: 'bar0' }, el('i', { style: 'width:' + (m.p / m.n * 100) + '%' })),
      el('small', null, m.p + ' / ' + m.n + (m.g ? '' : ' · الجائزة في اللعبة اللي تخلّصها فيها'))));
  }
  body.append(el('div', { class: 'acts' }, btn('إغلاق', closeCloud)));
}
function viewAch(title, body) {
  const got = ACH.filter((a) => PG.ach[a[0]]).length;
  title.textContent = 'الأوسمة ' + got + '/' + ACH.length;
  const list = el('div', { class: 'achs' });
  for (const a of ACH) {
    const on = !!PG.ach[a[0]], v = Math.min(a[5], a[6]());
    list.append(el('div', { class: 'ach' + (on ? ' on' : '') },
      el('span', { class: 'ai', 'aria-hidden': 'true' }, on ? a[1] : '🔒'),
      el('div', null, el('b', null, a[2]), el('small', null, a[3] + (on || a[5] === 1 ? '' : ' · ' + v + '/' + a[5]))),
      el('span', { class: 'chip' }, on ? '✓' : '+' + a[4] + ' 🪙')));
  }
  body.append(list, el('div', { class: 'acts' }, btn('إغلاق', closeCloud)));
}
Object.assign(CLOUD_VIEWS, { daily: viewDaily, missions: viewMissions, ach: viewAch });
function openProg(v) { UI.cloud = v; Cloud.msg = ''; D.panelKey = ''; renderPanel(); }
$('#p-daily').addEventListener('click', () => openProg('daily'));
$('#p-ms').addEventListener('click', () => openProg('missions'));
$('#p-ach').addEventListener('click', () => openProg('ach'));
Prog.render();   // the first achievement check runs in boot, after Cloud.init (rewards must reach the cloud wallet)
// a new day while the page stays open
setInterval(() => { if (PG.day !== dayKey()) Prog.render(); }, 60000);
