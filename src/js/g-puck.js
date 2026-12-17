/* ================= game 4: shuffleboard (top view, shared board) ================= */
GAMES.push((() => {
  const R = 20, DEC = 180, KV = 2.2, E_P = 0.88, E_W = 0.6, HALF = 150, CX = 260, MAXP = 9;
  const Z4 = 36, ZS = 72;                 // zone depths from the far edge: 4 = 36, then 3/2/1 = 72 each
  const SK = [['أحمر كلاسيكي', 0, '#ff5a47', '#a8261a'], ['أزرق بحري', 120, '#3cbcf2', '#1a5f8c'], ['زمردي', 300, '#2fc58a', '#0b6b45'], ['بنفسجي', 600, '#9d6bff', '#4b2a99'], ['ذهبي', 1200, '#ffd84d', '#a8780a']];
  const OPP = ['الخصم', 0, '#6c7a89', '#2f3d4c'];
  let top = 70, start = 580;
  const zoneOf = (y) => { const d = y - top; if (d < 0) return 0; if (d < Z4) return 4; if (d < Z4 + ZS) return 3; if (d < Z4 + 2 * ZS) return 2; if (d < Z4 + 3 * ZS) return 1; return 0; };
  const mkPuck = (x, y, own) => ({ x, y, vx: 0, vy: 0, own, off: false, rot: 0 });

  function drawPuck(c, p, skin, r) {
    r = r || R;
    c.save(); c.translate(p.x, p.y);
    c.fillStyle = 'rgba(10,25,40,.25)'; disc(c, 2, 3, r); c.fill();
    disc(c, 0, 0, r); c.fillStyle = skin[3]; c.fill();
    disc(c, 0, -1.5, r * 0.86); c.fillStyle = skin[2]; c.fill();
    c.lineWidth = Math.max(1.2, r / 10); c.strokeStyle = C.ink; disc(c, 0, 0, r); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; disc(c, 0, -1.5, r * 0.34); c.fill();
    c.restore();
  }
  function drawBoard(c) {
    const yB = start + 90;
    c.fillStyle = '#5a3a22'; rr(c, CX - HALF - 14, top - 40, HALF * 2 + 28, yB - top + 60, 14); c.fill();
    const wood = c.createLinearGradient(CX - HALF, 0, CX + HALF, 0); wood.addColorStop(0, '#e9c48f'); wood.addColorStop(.5, '#f6dcae'); wood.addColorStop(1, '#e4bc84');
    c.fillStyle = wood; c.fillRect(CX - HALF, top - 26, HALF * 2, yB - top + 26);
    c.strokeStyle = 'rgba(120,70,30,.12)'; c.lineWidth = 2; for (let x = CX - HALF + 30; x < CX + HALF; x += 30) { c.beginPath(); c.moveTo(x, top - 26); c.lineTo(x, yB); c.stroke(); }
    // the drop beyond the far edge
    c.fillStyle = '#2b1a0e'; c.fillRect(CX - HALF, top - 26, HALF * 2, 26);
    const cols = ['rgba(255,90,71,.30)', 'rgba(255,201,60,.30)', 'rgba(60,188,242,.24)', 'rgba(82,217,168,.22)'];
    const ys = [top, top + Z4, top + Z4 + ZS, top + Z4 + 2 * ZS, top + Z4 + 3 * ZS];
    for (let i = 0; i < 4; i++) { c.fillStyle = cols[i]; c.fillRect(CX - HALF, ys[i], HALF * 2, ys[i + 1] - ys[i]); }
    c.strokeStyle = 'rgba(18,40,60,.55)'; c.lineWidth = 2;
    for (const y of ys) { c.beginPath(); c.moveTo(CX - HALF, y); c.lineTo(CX + HALF, y); c.stroke(); }
    c.fillStyle = 'rgba(18,40,60,.55)'; c.font = '400 26px Lalezar, Tajawal, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) { const y = (ys[i] + ys[i + 1]) / 2; c.fillText(String(4 - i), CX - HALF + 22, y); c.fillText(String(4 - i), CX + HALF - 22, y); }
    c.textBaseline = 'alphabetic';
    // foul line + start mark
    c.setLineDash([8, 8]); c.strokeStyle = 'rgba(18,40,60,.35)'; c.beginPath(); c.moveTo(CX - HALF, start - 40); c.lineTo(CX + HALF, start - 40); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(18,40,60,.3)'; disc(c, CX, start, R + 6); c.stroke();
    // rails
    c.fillStyle = '#7a4f2d'; c.fillRect(CX - HALF - 14, top - 40, 14, yB - top + 60); c.fillRect(CX + HALF, top - 40, 14, yB - top + 60);
  }

  const g = {
    id: 'puck', name: 'دفع القرص', tag: 'أقرب للحافة بدون ما يطيح', color: '#c98a4b',
    lw: [520, 520], minH: [760, 760], skins: SK, discrete: [0, 1].concat(Array.from({ length: MAXP }, (_, i) => 4 + i * 3)),
    hint: 'اسحب للأسفل ثم أفلت ليتزحلق القرص للأمام. وقّفه قريب من الحافة البعيدة: كل ما قرب زادت النقاط، وإذا طاح صفر. تقدر تطيّح أقراص خصمك!',
    st: null, acc: 0, board: [], shots: 0, oppSkin: OPP,
    origin() { return { x: CX, y: start }; }, demoDir: [0, 110],
    layout() {
      const ns = Math.round(View.LH - Math.max(150, 200 / View.scale)), nt = Math.max(70, ns - 560), dy = nt - top;
      if (dy && g.board.length) for (const p of g.board) p.y += dy;
      if (g.st && g.st.p) g.st.p.y += dy;
      top = nt; start = ns;
    },
    clear() { g.board = []; g.shots = 0; },
    reset() {
      if (host.solo() && g.shots >= 5) g.clear();
      g.board = g.board.filter((p) => !p.off).slice(-(MAXP - 1));
      g.st = { p: mkPuck(CX, start, 1), pucks: null, t: 0, rest: 0, preview: null, knocked: 0, moving: false };
      g.st.pucks = g.board.concat([g.st.p]);
    },
    minPower(a) { return a.ay > 15; },
    vel(a) { return { vx: clamp(a.ax, -120, 120) * KV, vy: -Math.max(0, a.ay) * KV }; },
    preview(a) {
      const st = g.st; if (!g.minPower(a)) { st.preview = { weak: true }; return; }
      const v = g.vel(a), sp = Math.hypot(v.vx, v.vy), d = sp * sp / (2 * DEC), ux = v.vx / sp, uy = v.vy / sp;
      let x = CX, y = start; const pts = [];
      for (let s = 0; s <= d; s += 26) {
        x = CX + ux * s; y = start + uy * s;
        if (x < CX - HALF + R) x = 2 * (CX - HALF + R) - x; else if (x > CX + HALF - R) x = 2 * (CX + HALF - R) - x;
        pts.push({ x, y });
      }
      st.preview = { pts, end: pts.length ? pts[pts.length - 1] : { x: CX, y: start } };
    },
    launch(a) { const st = g.st, v = g.vel(a); st.p.vx = v.vx; st.p.vy = v.vy; st.preview = null; st.moving = true; g.acc = 0; },
    step(dt) {
      const st = g.st, ps = st.pucks.filter((p) => !p.off);
      for (const p of ps) {
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 0) { const k = Math.max(0, sp - DEC * dt) / sp; p.vx *= k; p.vy *= k; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += sp * dt * 0.02;
        if (p.x < CX - HALF + R) { p.x = CX - HALF + R; if (p.vx < 0) { if (-p.vx > 40) sfx.clack(-p.vx); p.vx = -p.vx * E_W; } }
        if (p.x > CX + HALF - R) { p.x = CX + HALF - R; if (p.vx > 0) { if (p.vx > 40) sfx.clack(p.vx); p.vx = -p.vx * E_W; } }
        if (p.y > start + 90 - R) { p.y = start + 90 - R; if (p.vy > 0) p.vy = -p.vy * E_W; }
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < 2 * R && d > 1e-6) {
          const nx = dx / d, ny = dy / d, pen = 2 * R - d;
          a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) { const j2 = -(1 + E_P) * vn / 2; a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny; sfx.clack(-vn * 1.5); }
        }
      }
      for (const p of ps) if (p.y < top - 4) {
        p.off = true; FX.dust(p.x, top - 10, 8, '#e9c48f');
        if (p.own === 0) st.knocked++;
      }
    },
    update(dt, mode) {
      const st = g.st; let res = null;
      if (mode === 'flying') {
        g.acc += Math.min(dt, 0.05); st.t += Math.min(dt, 0.05);
        while (g.acc >= 1 / 240) { g.step(1 / 240); g.acc -= 1 / 240; }
        const still = st.pucks.every((p) => p.off || Math.hypot(p.vx, p.vy) < 2);
        st.rest = still ? st.rest + dt : 0;
        if (st.rest > 0.25 || st.t > 9) {
          for (const p of st.pucks) { p.vx = 0; p.vy = 0; }
          res = g.result();
        }
      }
      return res;
    },
    result() {
      const st = g.st, p = st.p, z = p.off ? 0 : zoneOf(p.y), k = st.knocked, base = z + k;
      g.shots++;
      g.board = st.pucks.filter((q) => !q.off);
      const kb = k ? 'طيّحت ' + k + (k > 1 ? ' أقراص' : ' قرص') + ' للخصم' : '';
      if (base > 0) {
        const T = { 4: 'على الحافة! 4', 3: 'ممتازة! 3', 2: 'حلوة! 2', 1: 'دخل! 1', 0: 'ضربة!' };
        return { ok: true, base, x: p.x, y: p.y - 30, title: T[z], sub: kb };
      }
      if (p.off) return { ok: false, title: 'طاح عن الحافة', sub: 'خفف السحب شوي' };
      return { ok: false, title: 'قصير', sub: 'اسحب أطول شوي' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      View.screen(c);
      const bg = c.createLinearGradient(0, 0, 0, View.h); bg.addColorStop(0, '#f3e6d3'); bg.addColorStop(1, '#dcc3a2'); c.fillStyle = bg; c.fillRect(0, 0, View.w, View.h);
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      drawBoard(c);
      if (o.aiming && st.preview && !st.preview.weak) {
        const pts = st.preview.pts, n = (PREF.assist && !o.hintOff) ? pts.length : Math.min(5, pts.length);
        for (let i = 0; i < n; i++) { const q = pts[i]; c.globalAlpha = 0.85; disc(c, q.x, q.y, 3); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(18,40,60,.6)'; c.stroke(); }
        c.globalAlpha = 1;
        if (PREF.assist && !o.hintOff) { const e = st.preview.end; c.setLineDash([5, 4]); c.lineWidth = 2; c.strokeStyle = C.ok; disc(c, e.x, e.y, R); c.stroke(); c.setLineDash([]); }
      }
      const mine = st.skin || g.skin(), other = st.oppSkin || g.oppSkin || OPP;
      for (const p of st.pucks) if (!p.off) drawPuck(c, p, p.own ? mine : other);
    },
    pose() {
      const ps = g.st.pucks.filter((p) => !p.off).slice(-MAXP), sp = start - top, out = [wal('puck').use, ps.length];
      for (const p of ps) out.push(Math.round((p.x - CX) / HALF * 1000) / 1000, Math.round((p.y - top) / sp * 1000) / 1000, p.own);
      return out;
    },
    unpack(p, flip) {
      const n = Math.max(0, Math.min(MAXP, Math.round(p[1]) || 0)), sp = start - top, out = [];
      for (let i = 0; i < n; i++) {
        const x = CX + clamp(+p[2 + i * 3] || 0, -1, 1) * HALF, y = top + clamp(+p[3 + i * 3] || 0, -0.2, 1.3) * sp, own = Math.round(p[4 + i * 3]) ? 1 : 0;
        out.push(mkPuck(x, y, flip ? 1 - own : own));
      }
      return out;
    },
    watchState(p) {
      // the sender's own pucks (own=1) are the opponent's to me; draw them in the sender's skin
      const sk = SK[Math.round(p[0])] || SK[0];
      return { pucks: g.unpack(p, false), skin: sk, oppSkin: g.skin() };
    },
    // playing the computer: the board is local, so flip whose pucks are whose for the computer's throw
    botSkin: OPP,
    botSide(on) {
      for (const p of g.board) p.own = 1 - p.own;
      g.oppSkin = on ? (SK[wal('puck').use] || SK[0]) : OPP;
      if (g.st) { g.st.pucks = g.board.slice(); g.st.p = mkPuck(-999, -999, 1); g.st.p.off = true; }
    },
    botSnap() { return { board: g.board.map((p) => Object.assign({}, p)), shots: g.shots }; },
    botRestore(s) { g.board = s.board.map((p) => Object.assign({}, p)); g.shots = s.shots; },
    turnStart(opp, info) {
      if ((info && info.n === 0 && info.first) || !opp) { g.clear(); return; }
      g.board = g.unpack(opp, true); g.oppSkin = SK[Math.round(opp[0])] || OPP;
      if (g.oppSkin === g.skin()) g.oppSkin = OPP;
    },
    thumb(c, w, h) {
      const s = Math.min(w, h);
      c.fillStyle = '#5b4232'; c.fillRect(0, 0, w, h);
      const bw = s * 0.62, x0 = w / 2 - bw / 2;
      const wood = c.createLinearGradient(x0, 0, x0 + bw, 0); wood.addColorStop(0, '#e9c48f'); wood.addColorStop(.5, '#f6dcae'); wood.addColorStop(1, '#e4bc84');
      c.fillStyle = '#7a4f2d'; c.fillRect(x0 - 6, 0, bw + 12, h); c.fillStyle = wood; c.fillRect(x0, 0, bw, h);
      c.fillStyle = '#2b1a0e'; c.fillRect(x0, 0, bw, h * 0.08);
      const cols = ['rgba(255,90,71,.35)', 'rgba(255,201,60,.35)', 'rgba(60,188,242,.3)'];
      for (let i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.fillRect(x0, h * (0.08 + i * 0.12), bw, h * 0.12); }
      const k = s / 220;
      drawPuck(c, { x: w / 2 - bw * 0.18, y: h * 0.16 }, SK[1], R * k);
      drawPuck(c, { x: w / 2 + bw * 0.12, y: h * 0.3 }, SK[0], R * k);
      c.strokeStyle = 'rgba(18,40,60,.55)'; c.lineWidth = 2.5; c.setLineDash([2, 8]); c.lineCap = 'round';
      c.beginPath(); c.moveTo(w / 2, h * 0.68); c.lineTo(w / 2 + bw * 0.1, h * 0.36); c.stroke(); c.setLineDash([]);
      drawPuck(c, { x: w / 2, y: h * 0.72 }, SK[0], R * k);
    },
    skinThumb(c, w, h, skin) { drawPuck(c, { x: w / 2, y: h / 2 }, skin, Math.min(w, h) * 0.34); }
  };
  return g;
})());
