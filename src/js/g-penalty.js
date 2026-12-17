/* ================= game 6: penalty kick (keeper picks a cell) =================
   العالم بالمتر: x يمين/يسار، y ارتفاع، z عمق باتجاه المرمى (الكورة على z=0، خط المرمى z=11).
   الحارس يطير لواحد من 6 مربعات (يسار/وسط/يمين × تحت/فوق): رقم المربع = صف*3 + عمود.
   في التحدي: الخصم يختار المربع قبل التسديدة (host.side)، والمسدّد يقفله لحظة الضربة (جهازه يحسب النتيجة). */
GAMES.push((() => {
  const GW = 3.66, GH = 2.44, GZ = 11, KZ = 10.75, BR = 0.11, POST = 0.06, G = 9.8, CZ = 5, CAMH = 2.0;
  const KX = 0.0293, KY = 2.33 / 150, AC = 10, KEEP_T = 6, WAIT_T = 7.5, DIVE = 0.45;
  const SK = [['كلاسيكية', 0, '#ffffff', '#1d2b38'], ['نيون', 120, '#d9ff4d', '#1d6b3a'], ['ليلية', 300, '#2b3a67', '#ffd84d'], ['نارية', 600, '#ff6a3d', '#ffe27a'], ['ذهبية', 1200, '#ffd84d', '#7a5200']];
  const BOTP = { easy: 0.15, mid: 0.28, hard: 0.4 };
  let f = 900, hy = 200, cx = 280;
  const P = (x, y, z) => { const s = f / Math.max(0.6, z + CZ); return [cx + x * s, hy - (y - CAMH) * s, s]; };
  const ease = (t) => t * t * (3 - 2 * t);
  const cellOf = (x, y) => (y > GH / 2 ? 3 : 0) + (x < -GW / 3 ? 0 : x > GW / 3 ? 2 : 1);
  const cellC = (k) => ({ x: (k % 3 - 1) * GW * 2 / 3, y: k >= 3 ? GH * 0.75 : GH * 0.25 });
  const rndCell = () => Math.floor(Math.random() * 6);

  /* ---------- drawing ---------- */
  function drawBall(c, x, y, r, rot, skin) {
    c.save(); c.translate(x, y); c.rotate(rot);
    disc(c, 0, 0, r); c.fillStyle = skin[2]; c.fill();
    c.save(); disc(c, 0, 0, r); c.clip(); c.fillStyle = skin[3];
    const pent = (px, py, pr, a0) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = a0 + i * TAU / 5; c.lineTo(px + Math.cos(a) * pr, py + Math.sin(a) * pr); } c.closePath(); c.fill(); };
    pent(0, 0, r * 0.36, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5 + TAU / 10; pent(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.3, a); }
    c.restore();
    const sh = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
    disc(c, 0, 0, r); c.fillStyle = sh; c.fill(); c.lineWidth = Math.max(1, r / 10); c.strokeStyle = C.ink; c.stroke();
    c.restore();
  }
  function quad(c, a, b, d, e) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); }
  function line3(c, a, b) { const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
  function drawPitch(c, xl, xr, now) {
    // sky + stands
    const top = -40, standB = P(0, 0, 24)[1], standT = P(0, 3.0, 24)[1];
    const sky = c.createLinearGradient(0, top, 0, standT); sky.addColorStop(0, '#bfe6f7'); sky.addColorStop(1, '#e6f6fd'); c.fillStyle = sky; c.fillRect(xl, top, xr - xl, standT - top + 2);
    c.fillStyle = '#c4d3df'; c.fillRect(xl, standT - 6, xr - xl, 6);
    c.fillStyle = '#41556f'; c.fillRect(xl, standT, xr - xl, standB - standT);
    const cols = ['#e8503a', '#ffd84d', '#4fb0ff', '#ffffff', '#52d9a8', '#ff8a3d'], rows = 4, st = (standB - standT) / (rows + 1), dx = clamp(st * 1.1, 7, 14);
    c.globalAlpha = 0.45;
    for (let r = 0; r < rows; r++) for (let x = xl + (r % 2) * dx / 2; x < xr; x += dx) {
      const k = Math.abs(Math.sin(x * 12.9898 + r * 78.233)) * 43758.5453 % 1;
      c.fillStyle = cols[Math.floor(k * cols.length)]; disc(c, x, standT + st * (r + 0.8) + (reduceMotion ? 0 : Math.sin(now / 300 + x) * 0.6), clamp(st * 0.26, 1.2, 4.5)); c.fill();
    }
    c.globalAlpha = 1;
    // ad boards
    const ab = P(0, 0, 21.5)[1], at = P(0, 0.9, 21.5)[1];
    c.fillStyle = '#12283c'; c.fillRect(xl, at, xr - xl, ab - at);
    c.fillStyle = '#ffd84d'; c.font = '400 ' + Math.max(8, (ab - at) * 0.7).toFixed(1) + 'px Lalezar, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let x = cx - 600; x < xr; x += 200) if (x > xl - 100) c.fillText('عالم ٤٠٤', x, (at + ab) / 2 + 1);
    c.textBaseline = 'alphabetic';
    // grass stripes
    for (let z = 21.5, i = 0; z > -CZ + 0.4; z -= 2, i++) {
      const z2 = Math.max(-CZ + 0.4, z - 2), a = P(-60, 0, z), b = P(60, 0, z), d = P(60, 0, z2), e = P(-60, 0, z2);
      c.fillStyle = i % 2 ? '#4fae4a' : '#5cbd55'; quad(c, a, b, d, e); c.fill();
    }
    // lines
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.2; c.lineJoin = 'round';
    line3(c, [-40, 0, GZ], [40, 0, GZ]);
    line3(c, [-9.16, 0, GZ], [-9.16, 0, GZ - 5.5]); line3(c, [9.16, 0, GZ], [9.16, 0, GZ - 5.5]); line3(c, [-9.16, 0, GZ - 5.5], [9.16, 0, GZ - 5.5]);
    line3(c, [-20.16, 0, GZ], [-20.16, 0, -CZ + 1]); line3(c, [20.16, 0, GZ], [20.16, 0, -CZ + 1]);
    const sp = P(0, 0, 0); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(sp[0], sp[1], 0.16 * sp[2], 0.05 * sp[2], 0, 0, TAU); c.fill();
  }
  function drawNet(c, bulge) {
    const back = (y) => GZ + 1.5 - (y / GH) * 0.7 + bulge * 0.35 * Math.sin(Math.PI * y / GH);
    c.fillStyle = 'rgba(255,255,255,.12)';
    quad(c, P(-GW, 0, back(0)), P(GW, 0, back(0)), P(GW, GH, back(GH)), P(-GW, GH, back(GH))); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1;
    for (let x = -GW; x <= GW + 1e-6; x += GW / 9) { c.beginPath(); for (let i = 0; i <= 6; i++) { const y = GH * i / 6, p = P(x, y, back(y)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); }
    for (let i = 0; i <= 6; i++) { const y = GH * i / 6; line3(c, [-GW, y, back(y)], [GW, y, back(y)]); }
    for (const sx of [-GW, GW]) for (let i = 0; i <= 6; i++) { const y = GH * i / 6; line3(c, [sx, y, GZ], [sx, y, back(y)]); }
    for (let x = -GW; x <= GW + 1e-6; x += GW / 9) line3(c, [x, GH, GZ], [x, GH, back(GH)]);
  }
  function drawFrame(c) {
    const a = P(-GW, 0, GZ), b = P(-GW, GH, GZ), d = P(GW, GH, GZ), e = P(GW, 0, GZ), w = Math.max(3, POST * 2 * a[2]);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(10,25,40,.45)'; c.lineWidth = w + 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = w; c.stroke();
  }
  function keeperPose(st, big) {
    const p = st.kc >= 0 ? ease(clamp(st.kp, 0, 1)) : 0, sx = st.kx || 0;
    let bx = sx, by = 1.1, rot = 0, arms = 0.15, crouch = 0, T = { x: sx, y: 1.05 }, R = [0.5, 1.0];
    if (st.kc >= 0) {
      const col = st.kc % 3, row = st.kc >= 3 ? 1 : 0; T = cellC(st.kc);
      let tbx, tby, rotT = 0, armsT = 1, crT = 0;
      if (col === 1) { tbx = 0; if (row) tby = 1.25; else { tby = 0.8; armsT = 0.05; crT = 1; } R = [0.95, 0.7]; }
      else { rotT = (col - 1) * -(row ? 1.0 : 1.4); tbx = T.x + Math.sin(rotT) * 0.55; tby = T.y - Math.cos(rotT) * 0.55; R = [1.05, 0.72]; }
      const lift = col === 1 ? 0 : Math.sin(p * Math.PI) * 0.25;
      bx = lerp(sx, tbx, p); by = lerp(1.1, tby, p) + lift; rot = rotT * p; arms = lerp(0.15, armsT, p); crouch = crT * p;
      R = [lerp(0.5, R[0] + big, p), lerp(1.0, R[1] + big * 0.6, p)];
    }
    return { bx, by, rot, arms, crouch, hx: lerp(sx, T.x, p), hy: lerp(1.05, T.y, p), rx: R[0], ry: R[1] };
  }
  function drawKeeper(c, st) {
    const k = keeperPose(st, 0), p = P(k.bx, k.by, KZ), s = p[2];
    c.save(); c.translate(p[0], p[1]); c.scale(s, -s); c.rotate(k.rot);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const lw = 0.05;
    // legs
    const legL = 0.8 * (1 - k.crouch * 0.45);
    for (const sx of [-1, 1]) {
      c.strokeStyle = C.ink; c.lineWidth = 0.17; c.beginPath(); c.moveTo(sx * 0.1, -0.25); c.lineTo(sx * (0.12 + k.crouch * 0.18), -0.25 - legL); c.stroke();
      c.strokeStyle = '#1d2b38'; c.lineWidth = 0.13; c.stroke();
    }
    // arms
    const ang = lerp(-0.35, 1.45, k.arms);
    for (const sx of [-1, 1]) {
      const hx = sx * (0.2 + Math.cos(ang) * 0.55), hyy = 0.3 + Math.sin(ang) * 0.6;
      c.strokeStyle = C.ink; c.lineWidth = 0.14; c.beginPath(); c.moveTo(sx * 0.18, 0.28); c.lineTo(hx, hyy); c.stroke();
      c.strokeStyle = '#2fb36b'; c.lineWidth = 0.1; c.stroke();
      c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(hx, hyy, 0.1, 0, TAU); c.fill(); c.lineWidth = lw * 0.8; c.strokeStyle = C.ink; c.stroke();
    }
    // torso + shorts
    c.fillStyle = '#1d2b38'; rr(c, -0.2, -0.32, 0.4, 0.2, 0.06); c.fill();
    c.fillStyle = '#2fb36b'; rr(c, -0.21, -0.18, 0.42, 0.55, 0.1); c.fill(); c.lineWidth = lw; c.strokeStyle = C.ink; c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(-0.05, 0.02, 0.1, 0.2);
    // head
    c.fillStyle = '#c98d5a'; c.beginPath(); c.arc(0, 0.53, 0.13, 0, TAU); c.fill(); c.lineWidth = lw; c.strokeStyle = C.ink; c.stroke();
    c.fillStyle = '#2a1b10'; c.beginPath(); c.arc(0, 0.56, 0.13, 0.15, Math.PI - 0.15); c.fill();
    c.restore();
  }
  function ballAt(c, st) {
    if (st.z + CZ < 0.9) return;
    const sh = P(st.x, 0, st.z), b = P(st.x, st.y, st.z), r = BR * b[2];
    c.fillStyle = 'rgba(10,25,40,' + (0.28 * clamp(1 - st.y / 3, 0.2, 1)).toFixed(3) + ')'; c.beginPath(); c.ellipse(sh[0], sh[1], r * 1.1, r * 0.35, 0, 0, TAU); c.fill();
    drawBall(c, b[0], b[1], r, st.rot, st.skin || g.skin());
  }
  function cellQuad(k) {
    const col = k % 3, row = k >= 3 ? 1 : 0, x0 = -GW + col * GW * 2 / 3, x1 = x0 + GW * 2 / 3, y0 = row * GH / 2, y1 = y0 + GH / 2;
    return [P(x0, y0, GZ), P(x1, y0, GZ), P(x1, y1, GZ), P(x0, y1, GZ)];
  }
  function label(c, x, y, txt, size, bg) {
    c.font = '700 ' + size + 'px Tajawal, sans-serif'; c.textAlign = 'center';
    const w = c.measureText(txt).width + size * 1.2;
    c.fillStyle = bg || 'rgba(18,40,60,.82)'; rr(c, x - w / 2, y - size * 1.05, w, size * 1.55, size * 0.5); c.fill();
    c.fillStyle = '#fff'; c.fillText(txt, x, y);
  }

  /* ---------- the keeper's pick (who decides depends on the mode) ---------- */
  function predictCell(a, cu) {
    const s = { x: 0, y: BR, z: 0 }, v = vel(a, cu); let vx = v.vx, vy = v.vy;
    for (let i = 0; i < 240 * 2; i++) {
      vx += v.ax / 240; vy -= G / 240; s.x += vx / 240; s.y += vy / 240; s.z += v.vz / 240;
      if (s.y < BR) { s.y = BR; if (vy < 0) vy = -vy * 0.45; }
      if (s.z >= GZ) break;
    }
    return cellOf(s.x, s.y);
  }
  function kpick(a, cu) {
    if (g.trial) return -1;                                   // the bot's hidden tries: a keeper who stays in the middle
    if (host.oppTurn()) {                                    // the computer shoots, I am the keeper
      const m = g.my; return m && m.m === host.round() && m.i === host.shotIdx() ? m.c : rndCell();
    }
    const mode = host.mode();
    if (mode === 'duel') { const k = host.oppSide(); return k && k[0] === host.round() && k[1] === host.myIdx() && k[2] >= 0 && k[2] < 6 ? k[2] | 0 : rndCell(); }
    const lvl = host.botLvl(), pr = mode === 'bot' ? (BOTP[lvl] || 0.25) : clamp(0.12 + 0.035 * host.streak(), 0.12, 0.5);
    if (Math.random() < pr) return predictCell(a, cu);
    if (mode === 'bot' && lvl !== 'easy' && g.hist.length >= 2 && Math.random() < 0.5) {
      const n = [0, 0, 0, 0, 0, 0]; for (const k of g.hist.slice(-6)) n[k]++;
      return n.indexOf(Math.max(...n));
    }
    return rndCell();
  }
  const keeperOpen = () => host.oppTurn() && host.ready() && !(g.my && g.my.m === host.round() && g.my.i === host.shotIdx());
  function pickCell(k) {
    g.my = { m: host.round(), i: host.shotIdx(), c: k };
    if (host.mode() === 'duel') host.side([g.my.m, g.my.i, k]);
    sfx.tick(1400);
  }

  /* ---------- shot ---------- */
  function curveOf(a) {
    const L = Math.hypot(a.ax, a.ay); if (L < 30 || g.path.length < 3) return 0;
    const ux = a.ax / L, uy = a.ay / L; let b = 0;
    for (const p of g.path) { const d = p.ax * uy - p.ay * ux; if (Math.abs(d) > Math.abs(b)) b = d; }
    const m = Math.abs(b); return m < 14 ? 0 : Math.sign(b) * Math.min(1, (m - 14) / 60);
  }
  function vel(a, cu) {
    const tf = 0.72 - 0.22 * clamp(Math.hypot(a.ax, a.ay) / MAXD, 0, 1), tx = a.ax * KX, ty = BR + Math.max(0, a.ay - 45) * KY, ax = -cu * AC;
    return { vx: tx / tf - 0.5 * ax * tf, vy: (ty - BR + 0.5 * G * tf * tf) / tf, vz: GZ / tf, ax };
  }
  function postHit(s, px, py, pz, axis) {
    // a goal post (axis 'y': vertical at x=px) or the bar (axis 'x': horizontal at y=py), radius POST
    let dx, dy, dz;
    if (axis === 'y') { if (s.y > GH + POST) return 0; dx = s.x - px; dy = 0; dz = s.z - pz; }
    else { if (Math.abs(s.x) > GW) return 0; dx = 0; dy = s.y - py; dz = s.z - pz; }
    const d = Math.hypot(dx, dy, dz), m = BR + POST;
    if (d >= m || d < 1e-5) return 0;
    const nx = dx / d, ny = dy / d, nz = dz / d; s.x += nx * (m - d); s.y += ny * (m - d); s.z += nz * (m - d);
    const vn = s.vx * nx + s.vy * ny + s.vz * nz; if (vn >= 0) return 0;
    s.vx -= 1.55 * vn * nx; s.vy -= 1.55 * vn * ny; s.vz -= 1.55 * vn * nz; s.ax = 0;
    return -vn;
  }

  const g = {
    id: 'penalty', name: 'ضربة جزاء', tag: 'سدّد واختر وين يطير الحارس', color: '#5cbd55',
    lw: [560, 720], minH: [820, 470], skins: SK, discrete: [0, 5, 8, 10], demoDir: [0, 110],
    hint: 'اسحب الكورة للخلف ثم أفلت: كل ما سحبت أطول طلعت أعلى، ويمين ويسار يوجّهها، والسحب المنحني يقوّسها. الزوايا العلوية (التسعة) = 5 نقاط.',
    st: null, acc: 0, path: [], my: null, hist: [], trial: false,
    origin() { const b = P(0, BR, 0); return { x: b[0], y: b[1] }; },
    cellPos(k) { const q = cellC(k), p = P(q.x, q.y, GZ); return { x: p[0], y: p[1] }; },   // world coords of a keeper cell (tests)
    layout() {
      const LW = View.LW, LH = View.LH;
      f = Math.min(1.9 * LW, (View.portrait ? 1.25 : 1.32) * LH); cx = LW / 2;
      const gb = LH * (View.portrait ? 0.68 : 0.78); hy = gb - CAMH * f / CZ;
    },
    reset() {
      const ph = rnd(0, TAU);
      g.st = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, rot: 0, w: 0, fly: false, t: 0, clock: ph, kx: 0.35 * Math.sin(ph), kc: -1, kp: 0, kt: 0,
        cu: 0, post: 0, goal: false, gx: 0, gy: 0, saved: false, cross: null, endT: -1, net: 0, kwait: 0, swait: 0, preview: null, big: 0, guess: false };
      g.path = [];
    },
    minPower(a) { return a.ay > 30; },
    canShoot() {
      if (host.mode() !== 'duel') return true;
      const k = host.oppSide();
      return !!(k && k[0] === host.round() && k[1] === host.myIdx()) || (g.st && g.st.swait > WAIT_T);
    },
    botReady() { return !!(g.my && g.my.m === host.round() && g.my.i === host.shotIdx()); },
    status() {
      if (keeperOpen()) return '🧤 أنت الحارس! اختر وين تطير قبل التسديدة';
      if (host.oppTurn()) return '🧤 اخترت مكانك. انتظر التسديدة…';
      if (host.mode() === 'duel' && host.myTurn() && !g.canShoot()) return '⏳ الحارس يختار وين يطير…';
      return '';
    },
    tap(w) {
      if (!keeperOpen()) return false;
      const s = P(0, 0, GZ)[2], u = (w.x - cx) / s, v = CAMH - (w.y - hy) / s;
      if (Math.abs(u) > GW + 1.2 || v < -0.8 || v > GH + 1) return false;
      pickCell((v > GH / 2 ? 3 : 0) + clamp(Math.floor((u + GW) / (GW * 2 / 3)), 0, 2));
      return true;
    },
    preview(a) {
      const st = g.st;
      if (Math.hypot(a.ax, a.ay) < 4) g.path = [];
      g.path.push({ ax: a.ax, ay: a.ay }); if (g.path.length > 400) g.path.shift();
      if (!g.minPower(a)) { st.preview = { weak: true }; return; }
      const cu = curveOf(a), v = vel(a, cu), pts = []; let x = 0, y = BR, z = 0, vx = v.vx, vy = v.vy, next = 0;
      for (let i = 0; i < 240 * 1.2; i++) {
        vx += v.ax / 240; vy -= G / 240; x += vx / 240; y += vy / 240; z += v.vz / 240;
        if (y < BR) { y = BR; if (vy < 0) vy = -vy * 0.45; }
        if (i / 240 >= next) { pts.push([x, y, z]); next += 0.045; }
        if (z >= GZ) { pts.push([x, y, z]); break; }
      }
      st.preview = { pts, cu };
    },
    launch(a) {
      const s = g.st, cu = curveOf(a), v = vel(a, cu);
      s.vx = v.vx; s.vy = v.vy; s.vz = v.vz; s.ax = v.ax; s.cu = cu; s.w = 6 + Math.abs(cu) * 8;
      s.fly = true; s.preview = null; g.acc = 0; g.path = [];
      s.big = host.hintOff() ? 0.15 : 0;
      s.kc = kpick(a, cu); s.kt = 0; s.kp = 0;
    },
    stepBall(dt) {
      const s = g.st; s.t += dt; s.kt += dt; s.kp = s.kc >= 0 ? clamp((s.kt - 0.08) / DIVE, 0, 1) : 0;
      const pz = s.z;
      s.vx += s.ax * dt; s.vy -= G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rot += s.w * dt * Math.sign(s.vz || 1);
      if (s.y < BR) {
        s.y = BR; if (s.vy < -1.5) sfx.thud(Math.abs(s.vy) * 60);
        if (s.vy < 0) s.vy = -s.vy * 0.45; s.vx *= 0.985; s.vz *= 0.985; s.ax *= 0.9;
        if (Math.abs(s.vy) < 0.4) { s.vy = 0; s.vx *= 1 - 1.2 * dt; s.vz *= 1 - 1.2 * dt; s.w *= 1 - 1.5 * dt; }
      }
      // keeper
      if (!s.saved && !s.goal && pz < KZ && s.z >= KZ) {
        const k = keeperPose(s, s.big), dx = (s.x - k.hx) / k.rx, dy = (s.y - k.hy) / k.ry;
        if (dx * dx + dy * dy < 1) {
          s.saved = true; s.endT = s.t; s.z = KZ - 0.02; s.ax = 0;
          s.vz = -Math.abs(s.vz) * 0.28; s.vx = (s.x - k.hx) * 2.2 + s.vx * 0.15; s.vy = Math.abs(s.vy) * 0.3 + 2.2; s.w = -s.w;
          sfx.clack(1600); FX.shake(5); const q = P(s.x, s.y, s.z); FX.dust(q[0], q[1], 10, '#ffffff');
        }
      }
      // posts and bar
      let h = 0;
      if (!s.goal) { h = postHit(s, -GW, 0, GZ, 'y'); h = Math.max(h, postHit(s, GW, 0, GZ, 'y'), postHit(s, 0, GH, GZ, 'x')); }
      if (h > 0.5) { s.post++; sfx.clack(h * 300); sfx.tick(1500); FX.shake(3); }
      // crossing the goal line
      if (s.cross === null && !s.saved && pz < GZ && s.z >= GZ) {
        s.cross = { x: s.x, y: s.y, t: s.t };
        if (Math.abs(s.x) < GW && s.y < GH) { s.goal = true; s.gx = s.x; s.gy = s.y; s.endT = s.t; s.ax = 0; s.net = 1; sfx.thud(900); }
        else s.endT = s.t;
      }
      if (s.goal) {
        const back = GZ + 1.5 - (clamp(s.y, 0, GH) / GH) * 0.7;
        if (s.z > back - BR) { s.z = back - BR; s.vz = -Math.abs(s.vz) * 0.12; s.vx *= 0.5; s.vy *= 0.6; }
        if (Math.abs(s.x) > GW - BR) { s.x = Math.sign(s.x) * (GW - BR); s.vx = -s.vx * 0.2; }
        if (s.y > GH - BR) { s.y = GH - BR; s.vy = -Math.abs(s.vy) * 0.2; }
      }
      if (s.z > 21) { s.z = 21; s.vz = 0; s.vx *= 0.5; }
    },
    update(dt, mode) {
      const s = g.st; let res = null;
      s.clock += dt; s.net = Math.max(0, s.net - dt * 1.6);
      if (!s.fly) s.kx = 0.35 * Math.sin(s.clock * 2.1);
      if (keeperOpen()) { s.kwait += dt; if (s.kwait > KEEP_T) pickCell(rndCell()); }
      if (host.mode() === 'duel' && !host.oppTurn() && mode === 'ready') s.swait += dt;
      if (mode === 'flying') {
        g.acc += Math.min(dt, 0.05);
        while (g.acc >= 1 / 240) { g.stepBall(1 / 240); g.acc -= 1 / 240; }
        const sp = Math.hypot(s.vx, s.vy, s.vz);
        if (s.goal && s.t - s.endT > 0.9) res = g.result();
        else if (s.saved && s.t - s.endT > 0.9) res = g.result();
        else if (!s.goal && !s.saved && s.cross && s.t - s.endT > 0.55) res = g.result();
        else if (!s.cross && !s.saved && sp < 0.4) res = g.result();
        else if (s.t > 4) res = g.result();
      }
      return res;
    },
    result() {
      const s = g.st, guess = s.kc >= 0 && s.cross && (s.kc % 3) === cellOf(s.cross.x, s.cross.y) % 3;
      if (s.goal) {
        const k = cellOf(s.gx, s.gy), corner = k % 3 !== 1;
        if (!host.oppTurn() && host.mode() !== 'duel') { g.hist.push(k); if (g.hist.length > 20) g.hist.shift(); }
        let base = corner ? (k >= 3 ? 5 : 3) : 1; const bits = [];
        if (s.post) { base += 2; bits.push(s.cross && s.cross.y > GH - 0.3 ? 'من العارضة +2' : 'من القائم +2'); }
        if (Math.abs(s.cu) > 0.35) { base += 1; bits.push('مقوّسة +1'); }
        if (guess) bits.push('رغم إن الحارس عرفها');
        const q = P(s.gx, s.gy, GZ);
        return { ok: true, base, x: q[0], y: q[1], title: corner ? (k >= 3 ? 'في التسعة! 🎯' : 'زاوية أرضية!') : 'جوووول!', sub: bits.join(' · ') };
      }
      if (s.saved) return { ok: false, title: 'صدّها الحارس! 🧤', sub: 'عرف مكانها. جرّب زاوية ثانية' };
      if (s.cross) {
        const over = s.cross.y >= GH;
        if (s.post) return { ok: false, title: over ? 'ضربت العارضة!' : 'ضربت القائم!', sub: 'قريبة مرة! عدّل شوي' };
        return over ? { ok: false, title: 'فوق العارضة', sub: 'اسحب أقصر شوي' } : { ok: false, title: 'برا القائم', sub: 'صوّب أقرب للمرمى' };
      }
      return { ok: false, title: 'ضعيفة', sub: 'اسحب أطول' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      if (o.watch && st.idx !== host.shotIdx()) st = g.st;          // an old pose from the opponent's last shot
      View.screen(c); c.fillStyle = '#5cbd55'; c.fillRect(0, 0, View.w, View.h);
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      const xl = -View.ox / View.scale - 30, xr = (View.w - View.ox) / View.scale + 30;
      drawPitch(c, xl, xr, now);
      drawNet(c, st.net || 0);
      if (st.z > GZ) ballAt(c, st);
      if (st.z > KZ && st.z <= GZ) { drawFrame(c); ballAt(c, st); drawKeeper(c, st); }
      else { drawFrame(c); drawKeeper(c, st); }
      // keeper's pick (I am the keeper) or waiting for it (I shoot)
      const open = keeperOpen(), mine = g.my && g.my.m === host.round() && g.my.i === host.shotIdx() && host.oppTurn();
      if ((open || mine) && !st.fly) {
        for (let k = 0; k < 6; k++) {
          const q = cellQuad(k), sel = mine && g.my.c === k;
          c.fillStyle = sel ? 'rgba(255,216,77,.6)' : 'rgba(255,255,255,' + (0.3 + 0.1 * Math.sin(now / 250 + k)).toFixed(3) + ')';
          quad(c, q[0], q[1], q[2], q[3]); c.fill(); c.lineWidth = 2.5; c.strokeStyle = sel ? C.sun : C.ink; c.setLineDash(sel ? [] : [6, 5]); c.stroke(); c.setLineDash([]);
          if (sel) { c.font = '700 ' + (q[1][0] - q[0][0]) * 0.32 + 'px Tajawal, sans-serif'; c.textAlign = 'center'; c.fillText('🧤', (q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2 + (q[1][0] - q[0][0]) * 0.11); }
        }
        const top = P(0, 0, GZ - 3.2);
        if (open) label(c, top[0], top[1], 'أنت الحارس: اضغط وين تطير · ' + Math.max(0, Math.ceil(KEEP_T - g.st.kwait)), 19);
        else label(c, top[0], top[1], 'اخترت مكانك 🧤', 19, 'rgba(47,179,107,.9)');
      } else if (!o.watch && host.mode() === 'duel' && host.myTurn() && !g.canShoot() && !st.fly) {
        const top = P(0, 0, GZ - 3.2); label(c, top[0], top[1], '⏳ الحارس يختار… ' + Math.max(0, Math.ceil(WAIT_T - g.st.swait)), 19);
      }
      // aim preview
      if (o.aiming && st.preview && !st.preview.weak) {
        const pts = st.preview.pts, n = (PREF.assist && !o.hintOff) ? pts.length : Math.min(5, pts.length);
        for (let i = 0; i < n; i++) {
          const q = P(pts[i][0], pts[i][1], pts[i][2]), k = 1 - i / (pts.length + 4), r = Math.max(2, 0.045 * q[2]);
          c.globalAlpha = 0.35 + 0.65 * k; disc(c, q[0], q[1], r); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = 'rgba(18,40,60,.6)'; c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (st.z <= KZ) ballAt(c, st);
    },
    pose() {
      const s = g.st, r = (n) => Math.round(n * 100) / 100;
      return [wal('penalty').use, r(s.x), r(s.y), r(s.z), r(s.rot), s.kc, r(s.kp), r(s.kx), s.fly ? 1 : 0, r(s.net), host.myIdx()];
    },
    watchState(p) {
      return { skin: SK[Math.round(p[0])] || SK[0], x: p[1], y: p[2], z: p[3], rot: p[4], kc: Math.round(p[5]), kp: p[6], kx: p[7], fly: p[8] > 0.5, net: p[9], idx: Math.round(p[10]), preview: null };
    },
    turnStart() {},
    thumb(c, w, h) {
      const keep = [f, hy, cx], s = Math.min(w, h);
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#a9ecc0'); sky.addColorStop(1, '#e4fbe9'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      f = Math.min(w * 0.8, h * 1.1) * 16 / (GW * 2); cx = w / 2; hy = h * 0.56 - CAMH * f / (GZ + CZ);
      const gb = P(0, 0, GZ)[1];
      c.fillStyle = '#5cbd55'; c.fillRect(0, gb - s * 0.05, w, h); c.fillStyle = '#4fae4a'; for (let y = gb + s * 0.07; y < h; y += s * 0.14) c.fillRect(0, y, w, s * 0.07);
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1.5, s / 120); c.beginPath(); c.moveTo(0, gb); c.lineTo(w, gb); c.stroke();
      drawNet(c, 0.5); drawFrame(c);
      drawKeeper(c, { kc: 3, kp: 0.8, kx: 0 });
      const b = P(2.95, 2.0, GZ - 0.2), br = Math.max(6, s * 0.055);
      c.strokeStyle = 'rgba(18,40,60,.6)'; c.lineWidth = Math.max(2, s / 80); c.setLineDash([2, s / 28]); c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * 0.45, h * 0.98); c.quadraticCurveTo(w * 0.85, h * 0.6, b[0], b[1]); c.stroke(); c.setLineDash([]);
      drawBall(c, b[0], b[1], br, 0.4, SK[0]);
      [f, hy, cx] = keep;
    },
    skinThumb(c, w, h, skin) { drawBall(c, w / 2, h / 2, Math.min(w, h) * 0.34, 0.3, skin); }
  };
  return g;
})());
