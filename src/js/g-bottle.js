/* ================= game 1: bottle flip ================= */
GAMES.push((() => {
  const PH = {
    g: 1400, yb: 47.2, I: 1500, e: 0.05, mu: 1.1, impactDamp: 0.05, contactSpinDamp: 20,
    poly: [[-23, 47.2], [23, 47.2], [23, -12], [21, -26], [11, -42], [10, -56], [13, -57], [13, -70.8], [-13, -70.8], [-13, -57], [-10, -56], [-11, -42], [-21, -26], [-23, -12]]
  };
  const POLY = PH.poly, W0 = 6.4, KV = 4.5, MIN_VY = 160, FILL = 0.34, START_X = 90;
  const env = { floorY: 500, tableLeft: -1e5, tableRight: 660 };

  function makeBody(x, y) { return { x, y, th: 0, vx: 0, vy: 0, w: 0, restTime: 0, touched: false, first: null, t: 0, dw: 0, impact: 0, sw: 0, swv: 1.6 }; }
  function stepBody(b, dt) {
    const wBefore = b.w;
    b.vy += PH.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.th += b.w * dt; b.t += dt;
    let touching = false, impact = 0, maxPen = 0;
    for (let it = 0; it < 4; it++) {
      const c = Math.cos(b.th), s = Math.sin(b.th);
      for (let i = 0; i < POLY.length; i++) {
        const lx = POLY[i][0], ly = POLY[i][1], rx = lx * c - ly * s, ry = lx * s + ly * c, wx = b.x + rx, wy = b.y + ry;
        if (wy <= env.floorY || wx > env.tableRight || wx < env.tableLeft) continue;
        touching = true; if (it === 0) maxPen = Math.max(maxPen, wy - env.floorY);
        const vn = -(b.vy + b.w * rx);
        if (vn < 0) {
          const hard = -vn > 120, eff = hard ? PH.e : 0, j = -(1 + eff) * vn / (1 + rx * rx / PH.I);
          b.vy -= j; b.w -= rx * j / PH.I; if (hard) impact = Math.max(impact, -vn);
          const vt = b.vx - b.w * ry; let jt = -vt / (1 + ry * ry / PH.I); const lim = PH.mu * j;
          if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
          b.vx += jt; b.w -= ry * jt / PH.I;
        }
      }
    }
    if (maxPen > 0.05) b.y -= maxPen * 0.9;
    if (touching) {
      if (!b.touched) { b.touched = true; b.first = { x: b.x, y: b.y, th: b.th, w: b.w, t: b.t }; }
      b.w *= 1 - PH.contactSpinDamp * dt; if (impact > 150) b.w *= PH.impactDamp;
    }
    b.dw += b.w - wBefore; if (impact > b.impact) b.impact = impact;
    const slow = (b.vx * b.vx + b.vy * b.vy) < 64 && Math.abs(b.w) < 0.2;
    b.restTime = (touching && slow) ? b.restTime + dt : 0;
  }
  function wrapAngle(a) { return ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
  function classify(b) { const a = wrapAngle(b.th); if (Math.abs(a) < 0.22) return 'stand'; if (Math.abs(Math.abs(a) - Math.PI) < 0.2) return 'cap'; return 'side'; }

  /* water level inside the outline */
  function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; }
  const TOTAL = polyArea(POLY);
  function clipArea(gx, gy, t) {
    const out = [], n = POLY.length;
    for (let i = 0; i < n; i++) {
      const a = POLY[i], b = POLY[(i + 1) % n], da = a[0] * gx + a[1] * gy - t, db = b[0] * gx + b[1] * gy - t;
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return out.length > 2 ? polyArea(out) : 0;
  }
  function waterT(gx, gy) { let lo = -90, hi = 90; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (clipArea(gx, gy, m) > FILL * TOTAL) lo = m; else hi = m; } return (lo + hi) / 2; }
  function roundedPoly(c, pts, r) {
    const n = pts.length; c.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      const v1x = p0[0] - p1[0], v1y = p0[1] - p1[1], v2x = p2[0] - p1[0], v2y = p2[1] - p1[1];
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y), q = Math.min(r, l1 / 2, l2 / 2);
      const ax = p1[0] + v1x / l1 * q, ay = p1[1] + v1y / l1 * q, bx = p1[0] + v2x / l2 * q, by = p1[1] + v2y / l2 * q;
      if (i === 0) c.moveTo(ax, ay); else c.lineTo(ax, ay);
      c.quadraticCurveTo(p1[0], p1[1], bx, by);
    }
    c.closePath();
  }

  const SK = [
    ['العادية', 0, C.water, C.waterDeep, C.cap], ['عصير برتقال', 100, '#ffa62b', '#e56b00', '#2f8f3e'], ['فراولة', 250, '#ff6b8b', '#c9184a', '#3a7d44'],
    ['نعناع', 500, '#52d9a8', '#0b8f6a', '#12283c'], ['مجرة', 900, '#9d6bff', '#3c1a8f', '#ff5fd2'], ['الذهبية', 1500, '#ffd84d', '#b8860b', '#7a5200']
  ];

  function drawBottle(c, b, now, skin) {
    c.save(); c.translate(b.x, b.y); c.rotate(b.th);
    roundedPoly(c, POLY, 5); c.fillStyle = 'rgba(255,255,255,.30)'; c.fill();
    c.save(); c.clip();
    const a = b.th - b.sw, gx = Math.sin(a), gy = Math.cos(a), t = waterT(gx, gy), px = gx * t, py = gy * t, dx = -gy, dy = gx;
    const amp = 1.2 + Math.min(5, Math.abs(b.swv) * 2.2), ph = now / 1000 * 7;
    c.beginPath();
    for (let i = -8; i <= 8; i++) { const s = i * 9, w = Math.sin(ph + i * 0.9) * amp, x = px + dx * s - gx * w, y = py + dy * s - gy * w; if (i === -8) c.moveTo(x, y); else c.lineTo(x, y); }
    c.lineTo(px + dx * 72 + gx * 200, py + dy * 72 + gy * 200); c.lineTo(px - dx * 72 + gx * 200, py - dy * 72 + gy * 200); c.closePath();
    const gr = c.createLinearGradient(px, py, px + gx * 80, py + gy * 80); gr.addColorStop(0, skin[2]); gr.addColorStop(1, skin[3]);
    c.fillStyle = gr; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (let i = -4; i <= 4; i++) { const s = i * 9, w = Math.sin(ph + i * 0.9) * amp, x = px + dx * s - gx * w, y = py + dy * s - gy * w; if (i === -4) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.62)'; c.fillRect(-24, -4, 48, 26);
    c.strokeStyle = skin[3]; c.lineWidth = 2.2; c.beginPath();
    for (let i = 0; i <= 12; i++) { const x = -18 + i * 3, y = 9 + Math.sin(i * 1.1) * 3.4; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-15.5, -8); c.lineTo(-15.5, 38); c.stroke();
    c.restore();
    roundedPoly(c, POLY, 5); c.lineWidth = 2.2; c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,40,60,.62)'; c.stroke();
    c.fillStyle = skin[4]; rr(c, -13.5, -71.5, 27, 14.5, 3); c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-13.5, -61.5, 27, 2.6);
    c.restore();
  }

  const g = {
    id: 'bottle', name: 'تقليب القارورة', tag: 'اسحب وخلّها تقف', color: '#3cbcf2',
    lw: [560, 720], minH: [900, 470], skins: SK, discrete: [5],
    hint: 'اسحب للأسفل واليسار ثم أفلت. الأسفل يحدد الارتفاع والدوران، واليسار يحدد المسافة. اهبط على الشريط الأصفر لنقاط أكثر.',
    st: null, acc: 0,
    origin() { return { x: START_X, y: env.floorY - 70 }; },
    layout() {
      env.floorY = (View.portrait ? 0.64 : 0.74) * View.LH; env.tableRight = View.LW - 60; g.floorY = env.floorY;
    },
    reset() {
      const first = !g.st;
      g.st = { b: makeBody(START_X, env.floorY - PH.yb), matCx: first ? 330 : g.st.matCx, matW: 84, preview: null };
      if (first) pickMat();
      g.st.matCx = clamp(g.st.matCx, START_X + 190, env.tableRight - 60);
    },
    minPower(a) { return a.ay * KV >= MIN_VY; },
    preview(a) {
      const st = g.st, vy = Math.max(0, a.ay * KV), vx = Math.max(-90, a.ax * KV);
      if (vy < MIN_VY) { st.preview = { weak: true }; return; }
      const b = makeBody(START_X, env.floorY - PH.yb); b.vx = vx; b.vy = -vy; b.w = W0;
      const pts = []; let next = 0;
      for (let i = 0; i < 300 * 2.8; i++) { stepBody(b, 1 / 300); if (b.t >= next) { pts.push({ x: b.x, y: b.y }); next += 0.07; } if (b.touched) break; }
      st.preview = { pts, end: b.first || { x: b.x, y: b.y, th: b.th } };
    },
    launch(a) {
      const b = g.st.b, j = () => (Math.random() + Math.random() - 1) * 0.012;
      b.vx = Math.max(-90, a.ax * KV) * (1 + j()); b.vy = -Math.max(0, a.ay * KV) * (1 + j()); b.w = W0 * (1 + j()); b.swv += 3; g.st.preview = null; g.acc = 0;
    },
    update(dt, mode) {
      const st = g.st, b = st.b; let res = null;
      if (mode === 'flying') {
        g.acc += Math.min(dt, 0.05);
        while (g.acc >= 1 / 600) { stepBody(b, 1 / 600); g.acc -= 1 / 600; }
        if (b.impact > 0) {
          if (b.impact > 180) { FX.splash(b.x, env.floorY - 4, Math.min(12, 4 + (b.impact / 120 | 0)), Math.min(320, 80 + b.impact * 0.35), g.skin()[2]); sfx.thud(b.impact); FX.shake(Math.min(5, b.impact / 160)); }
          b.impact = 0;
        }
        if (b.y > env.floorY + 300) res = g.result('off');
        else if (b.restTime > 0.5 || b.t > 7) res = g.result(classify(b));
      }
      b.swv -= b.dw * 0.3; b.dw = 0;
      const sdt = Math.min(dt, 0.033); b.swv += (-70 * b.sw - 5.5 * b.swv) * sdt; b.sw = clamp(b.sw + b.swv * sdt, -1, 1);
      return res;
    },
    result(kind) {
      const st = g.st, b = st.b;
      if (kind === 'stand' || kind === 'cap') {
        const onMat = Math.abs(b.x - st.matCx) < st.matW / 2;
        let base = kind === 'cap' ? 5 : 1; if (onMat) base += 2;
        const WINS = ['ثبتت!', 'واقفة!', 'نظيفة!', 'ضربة معلّم!'];
        const r = { ok: true, base, x: b.x, y: b.y - 30, title: kind === 'cap' ? 'على الغطاء! نادرة' : onMat ? 'على الشريط الأصفر!' : WINS[Math.random() * WINS.length | 0] };
        pickMat(); return r;
      }
      if (kind === 'off') return { ok: false, title: 'طارت عن الطاولة', sub: 'قلّل السحب جهة اليسار' };
      const rot = b.first ? b.first.th / TAU : 0;
      if (rot < 0.9) return { ok: false, title: 'الدورة ناقصة', sub: 'اسحب للأسفل أكثر قليلاً' };
      if (rot > 1.08) return { ok: false, title: 'دارت زيادة', sub: 'اسحب للأسفل أقل قليلاً' };
      return { ok: false, title: 'كادت تثبت', sub: 'عدّل قليلاً وحاول مرة ثانية' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      const fy = env.floorY, tr = env.tableRight;
      View.screen(c);
      const bg = c.createLinearGradient(0, 0, 0, View.h); bg.addColorStop(0, '#c4dce6'); bg.addColorStop(1, '#ecf4f7'); c.fillStyle = bg; c.fillRect(0, 0, View.w, View.h);
      const tile = 64 * View.scale; c.strokeStyle = 'rgba(18,40,60,.055)'; c.lineWidth = 1; c.beginPath();
      for (let x = View.ox % tile; x < View.w; x += tile) { c.moveTo(x, 0); c.lineTo(x, View.h); }
      for (let y = 0; y < View.h; y += tile) { c.moveTo(0, y); c.lineTo(View.w, y); }
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(View.w * .06, 0); c.lineTo(View.w * .34, 0); c.lineTo(View.w * .64, View.h); c.lineTo(View.w * .22, View.h); c.fill();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(View.w * .42, 0); c.lineTo(View.w * .52, 0); c.lineTo(View.w * .84, View.h); c.lineTo(View.w * .7, View.h); c.fill();
      const fl = (fy + 300) * View.scale; if (fl < View.h) { c.fillStyle = '#a8bcc7'; c.fillRect(0, fl, View.w, View.h - fl); c.fillStyle = 'rgba(18,40,60,.2)'; c.fillRect(0, fl, View.w, Math.max(2, 3 * View.scale)); }
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      // table
      const xl = -View.ox / View.scale - 40, w = tr - xl;
      c.fillStyle = '#1a3351'; c.fillRect(tr - 54, fy + 24, 24, 280); c.fillRect(xl + 66, fy + 24, 24, 280); c.fillRect(xl, fy + 24, w - 14, 34);
      c.fillStyle = '#27476a'; rr(c, xl, fy, w, 28, 10); c.fill(); c.fillStyle = '#7399bd'; c.fillRect(xl, fy, w - 10, 4);
      const mx = st.matCx - st.matW / 2; c.fillStyle = C.sun; c.fillRect(mx, fy, st.matW, 7);
      c.fillStyle = 'rgba(18,40,60,.35)'; for (let i = 0; i < 6; i++) c.fillRect(mx + 8 + i * 13, fy + 2.5, 6, 2);
      const my = fy - 34 + (reduceMotion ? 0 : Math.sin(now / 380) * 3);
      c.fillStyle = C.sun; c.strokeStyle = C.ink; c.lineWidth = 2; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(st.matCx - 11, my - 12); c.lineTo(st.matCx + 11, my - 12); c.lineTo(st.matCx, my + 4); c.closePath(); c.fill(); c.stroke();
      const b = st.b, hgt = Math.max(0, fy - b.y - PH.yb);
      if (b.x < tr) { c.fillStyle = 'rgba(10,25,40,' + (0.28 * Math.max(0, 1 - hgt / 320)).toFixed(3) + ')'; c.beginPath(); c.ellipse(b.x, fy + 3, 30 - Math.min(14, hgt / 20), 4, 0, 0, TAU); c.fill(); }
      if (o.aiming && st.preview && !st.preview.weak) {
        const p = st.preview, n = (PREF.assist && !o.hintOff) ? p.pts.length : Math.min(5, p.pts.length);
        for (let i = 0; i < n; i++) { const q = p.pts[i], k = 1 - i / (p.pts.length + 4); c.globalAlpha = 0.25 + 0.7 * k; disc(c, q.x, q.y, 3.4 * (0.6 + 0.5 * k)); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(18,40,60,.55)'; c.stroke(); }
        c.globalAlpha = 1;
        if (PREF.assist && !o.hintOff) {
          const good = Math.abs(wrapAngle(p.end.th)) < 0.3;
          c.save(); c.translate(p.end.x, p.end.y); c.rotate(p.end.th); roundedPoly(c, POLY, 5);
          c.fillStyle = good ? 'rgba(14,138,88,.16)' : 'rgba(18,40,60,.07)'; c.fill(); c.setLineDash([6, 4]); c.lineWidth = 2; c.strokeStyle = good ? C.ok : 'rgba(18,40,60,.45)'; c.stroke(); c.restore();
        }
      }
      drawBottle(c, b, now, st.skin || g.skin());
    },
    pose() {
      const b = g.st.b, r = (n) => Math.round(n * 1000) / 1000, span = env.tableRight - START_X;
      return [r((b.x - START_X) / span), r(b.y - env.floorY), r(b.th), r(b.sw || 0), r((g.st.matCx - START_X) / span), wal('bottle').use];
    },
    watchState(p) {
      const span = env.tableRight - START_X;
      return { b: { x: START_X + p[0] * span, y: env.floorY + p[1], th: p[2], sw: p[3], swv: 1 }, matCx: START_X + p[4] * span, matW: 84, skin: SK[Math.round(p[5])] || SK[0] };
    },
    turnStart() {},
    thumb(c, w, h) {
      const s = Math.min(w, h), cx = w / 2, by = h * 0.68;
      const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#8fd8f7'); bg.addColorStop(1, '#d9f1fb'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let x = 0; x < w; x += s / 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      c.fillStyle = '#27476a'; c.fillRect(0, by, w, h - by); c.fillStyle = '#7399bd'; c.fillRect(0, by, w, 4);
      c.fillStyle = C.sun; c.fillRect(cx + s * 0.18, by, s * 0.22, 5);
      c.strokeStyle = 'rgba(18,40,60,.55)'; c.lineWidth = 2.5; c.setLineDash([2, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - s * .3, by - s * .05); c.quadraticCurveTo(cx - s * .1, by - s * .85, cx + s * .28, by - s * .08); c.stroke(); c.setLineDash([]);
      c.save(); c.translate(cx - s * .3, by - 46 * s / 200); c.scale(s / 200, s / 200); drawBottle(c, { x: 0, y: 0, th: 0, sw: 0, swv: 0 }, 0, SK[0]); c.restore();
      c.save(); c.translate(cx + s * .28, by - 47 * s / 200); c.rotate(.0); c.scale(s / 200, s / 200); drawBottle(c, { x: 0, y: 0, th: 0, sw: 0, swv: 0 }, 0, SK[2]); c.restore();
    },
    skinThumb(c, w, h, skin) {
      c.save(); c.translate(w / 2, h / 2 + 2); const k = Math.min(w, h) / 160; c.scale(k, k); drawBottle(c, { x: 0, y: 0, th: 0.35, sw: 0, swv: 0 }, 0, skin); c.restore();
    }
  };
  function pickMat() {
    const st = g.st, lo = START_X + 190, hi = env.tableRight - 60; let cx;
    for (let i = 0; i < 8; i++) { cx = lo + Math.random() * (hi - lo); if (Math.abs(cx - st.matCx) > 50) break; }
    st.matCx = cx;
  }
  return g;
})());
