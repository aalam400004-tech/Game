/* ================= game 3: paper toss (wind) ================= */
GAMES.push((() => {
  const R = 11, GR = 900, DRAG = 0.35, KV = 4.0, START_X = 84, TW = 38, BW = 26, BH = 86;
  const SK = [['ورقة بيضاء', 0, '#f7f7f2', '#b9b9b0'], ['ورقة صفراء', 100, '#ffe680', '#d1ae2e'], ['ورقة وردية', 250, '#ffb3c7', '#d86a8a'], ['جريدة', 500, '#dcd7c8', '#6b665a'], ['ورقة ذهبية', 1000, '#ffd84d', '#a8780a']];
  let gy = 370;
  const span = () => View.LW - 70 - START_X;

  function drawPaper(c, x, y, rot, skin, r) {
    r = r || R;
    c.save(); c.translate(x, y); c.rotate(rot);
    const pts = [[1, 0.1], [0.75, 0.72], [0.1, 1], [-0.7, 0.8], [-1, 0.05], [-0.72, -0.74], [0.05, -1], [0.78, -0.7]];
    c.beginPath(); pts.forEach((p, i) => { const k = i % 2 ? 0.86 : 1; if (i === 0) c.moveTo(p[0] * r * k, p[1] * r * k); else c.lineTo(p[0] * r * k, p[1] * r * k); }); c.closePath();
    c.fillStyle = skin[2]; c.fill(); c.lineWidth = Math.max(1.2, r / 8); c.lineJoin = 'round'; c.strokeStyle = skin[3]; c.stroke();
    c.lineWidth = Math.max(1, r / 11); c.beginPath(); c.moveTo(-r * 0.5, -r * 0.2); c.lineTo(r * 0.1, r * 0.1); c.lineTo(-r * 0.1, r * 0.55); c.moveTo(r * 0.2, -r * 0.55); c.lineTo(r * 0.45, r * 0.05); c.stroke();
    c.restore();
  }
  function drawBin(c, bx) {
    const rimY = gy - BH;
    c.fillStyle = 'rgba(10,25,40,.18)'; c.beginPath(); c.ellipse(bx, gy + 3, TW + 8, 4, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(bx - TW, rimY); c.lineTo(bx + TW, rimY); c.lineTo(bx + BW, gy); c.lineTo(bx - BW, gy); c.closePath();
    const gr = c.createLinearGradient(bx - TW, 0, bx + TW, 0); gr.addColorStop(0, '#5d7a96'); gr.addColorStop(.5, '#8fb0cc'); gr.addColorStop(1, '#58738d'); c.fillStyle = gr; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = C.ink; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(18,40,60,.35)'; c.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(bx + i * 12, rimY + 8); c.lineTo(bx + i * 8.4, gy - 6); c.stroke(); }
    c.strokeStyle = C.ink; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - TW - 3, rimY); c.lineTo(bx + TW + 3, rimY); c.stroke();
  }
  function segHit(s, ax, ay, bx, by, e) {
    const abx = bx - ax, aby = by - ay, t = clamp(((s.x - ax) * abx + (s.y - ay) * aby) / (abx * abx + aby * aby), 0, 1);
    const px = ax + abx * t, py = ay + aby * t, dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy), m = R + 1.5;
    if (d < m && d > 1e-4) {
      const nx = dx / d, ny = dy / d; s.x = px + nx * m; s.y = py + ny * m;
      const vn = s.vx * nx + s.vy * ny; if (vn < 0) { s.vx -= (1 + e) * vn * nx; s.vy -= (1 + e) * vn * ny; return Math.abs(vn); }
    }
    return 0;
  }

  const g = {
    id: 'paper', name: 'رمي الورقة', tag: 'انتبه للرياح!', color: '#52d9a8',
    lw: [560, 720], minH: [820, 470], skins: SK, discrete: [5],
    hint: 'اسحب للخلف والأسفل ثم أفلت. راقب سهم الرياح فوق، فهو يدفع الورقة يميناً أو يساراً. الرياح القوية تعطيك نقطة زيادة.',
    st: null, acc: 0,
    origin() { return { x: START_X, y: gy - 80 }; },
    layout() { gy = Math.round(View.LH * 0.8); g.gy = gy; },
    reset() {
      const far = rnd(0, 1), bx = lerp(300, View.LW - 70, far);
      const wmax = host.hintOff() ? 130 : 105;
      g.st = { x: START_X, y: gy - 80, vx: 0, vy: 0, rot: 0, w: 0, bx, wind: (Math.random() < .5 ? -1 : 1) * rnd(15, wmax), t: 0, touch: 0, entered: false, enterT: 0, groundT: -1, preview: null, nfar: (bx - START_X) / span() };
    },
    minPower(a) { return a.ay > 18 && a.ax > -10; },
    vel(a) { return { vx: Math.max(0, a.ax) * KV, vy: -Math.max(0, a.ay) * KV }; },
    preview(a) {
      const st = g.st; if (!g.minPower(a)) { st.preview = { weak: true }; return; }
      const v = g.vel(a); let x = START_X, y = gy - 80, vx = v.vx, vy = v.vy, py = y, t = 0, next = 0; const pts = [], rimY = gy - BH;
      for (let i = 0; i < 240 * 3.5; i++) {
        py = y; vx += st.wind / 240; vy += GR / 240; vx *= 1 - DRAG / 240; vy *= 1 - DRAG / 240; x += vx / 240; y += vy / 240; t += 1 / 240;
        if (t >= next) { pts.push({ x, y }); next += 0.055; }
        if (y > gy || x > View.LW + 40 || x < 0) break; if (vy > 0 && py < rimY && y >= rimY && x > st.bx - TW - 60) break;
      }
      st.preview = { pts };
    },
    launch(a) { const s = g.st, v = g.vel(a); s.vx = v.vx; s.vy = v.vy; s.w = 7; s.preview = null; g.acc = 0; },
    stepBall(dt) {
      const s = g.st, rimY = gy - BH; s.t += dt; const py = s.y;
      s.vx += s.wind * dt; s.vy += GR * dt; s.vx *= 1 - DRAG * dt; s.vy *= 1 - DRAG * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.w * dt;
      let h = segHit(s, s.bx - TW, rimY, s.bx - BW, gy, 0.35); h = Math.max(h, segHit(s, s.bx + TW, rimY, s.bx + BW, gy, 0.35));
      if (h) { s.touch++; if (h > 60) sfx.thud(h * 0.5); s.w *= 0.7; }
      if (!s.entered && s.vy > 0 && py < rimY && s.y >= rimY && s.x > s.bx - TW + 6 && s.x < s.bx + TW - 6) { s.entered = true; s.enterT = s.t; sfx.tick(1200); }
      const floor = s.entered ? gy - 3 - R : gy - R;
      if (s.y > floor) { s.y = floor; if (Math.abs(s.vy) > 100) sfx.thud(Math.abs(s.vy) * 0.5); s.vy = -s.vy * 0.28; s.vx *= 0.7; s.w *= 0.6; if (s.groundT < 0) s.groundT = s.t; }
    },
    update(dt, mode) {
      const s = g.st; let res = null;
      if (mode === 'flying') {
        g.acc += Math.min(dt, 0.05);
        while (g.acc >= 1 / 240) { g.stepBall(1 / 240); g.acc -= 1 / 240; }
        const out = s.x > View.LW + 80 || s.x < -80 || s.y > gy + 100;
        const inside = s.entered && s.y > gy - BH && Math.abs(s.x - s.bx) < TW;
        if (s.entered && (s.t - s.enterT > 0.8)) res = g.result(inside);
        else if (!s.entered && ((s.groundT > 0 && s.t - s.groundT > 0.5) || out || s.t > 6)) res = g.result(false);
      }
      return res;
    },
    result(inside) {
      const s = g.st;
      if (inside) {
        const swish = s.touch === 0, windy = Math.abs(s.wind) > 60, far = s.nfar > 0.7; let base = 1 + (swish ? 1 : 0) + (windy ? 1 : 0) + (far ? 1 : 0);
        const bits = [swish ? 'بدون لمس' : '', windy ? 'رياح قوية' : '', far ? 'بعيدة' : ''].filter(Boolean).join(' · ');
        return { ok: true, base, x: s.bx, y: gy - BH - 10, title: swish ? 'سلّة نظيفة!' : 'في السلة!', sub: bits };
      }
      if (s.x < s.bx - TW - 8) return { ok: false, title: 'قصيرة', sub: Math.abs(s.wind) > 50 ? 'الرياح تأثّرت عليك' : 'زد القوة شوي' };
      if (s.x > s.bx + TW + 8) return { ok: false, title: 'طويلة', sub: Math.abs(s.wind) > 50 ? 'الرياح دفعتها' : 'خفف القوة شوي' };
      return { ok: false, title: 'ضربت الحافة', sub: 'قربت! عدّل شوي' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      View.screen(c);
      const wall = c.createLinearGradient(0, 0, 0, View.h); wall.addColorStop(0, '#d9f2e6'); wall.addColorStop(1, '#f1fbf6'); c.fillStyle = wall; c.fillRect(0, 0, View.w, View.h);
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      const xl = -View.ox / View.scale - 30, xr = (View.w - View.ox) / View.scale + 30;
      // window + shelf
      const wx = View.LW * 0.5 - 90; c.fillStyle = '#bfe6f7'; rr(c, wx, 40, 180, 110, 8); c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke();
      c.beginPath(); c.moveTo(wx + 90, 40); c.lineTo(wx + 90, 150); c.moveTo(wx, 95); c.lineTo(wx + 180, 95); c.stroke();
      c.fillStyle = '#ffe680'; disc(c, wx + 140, 70, 15); c.fill();
      c.fillStyle = '#9aa8b4'; c.fillRect(xl, gy, xr - xl, View.LH - gy + 40); c.fillStyle = '#7f8e9b'; c.fillRect(xl, gy, xr - xl, 5);
      // wind ribbon + readout
      const wcx = View.LW * 0.5, wy = 22, wl = clamp(Math.abs(st.wind) * 0.55, 8, 70) * Math.sign(st.wind || 1);
      c.strokeStyle = C.ink; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(wcx, wy - 8); c.lineTo(wcx, wy + 12); c.stroke();
      c.fillStyle = C.cap; c.beginPath(); c.moveTo(wcx, wy - 8); const fl = reduceMotion ? 0 : Math.sin(now / 130) * 3;
      c.quadraticCurveTo(wcx + wl * .5, wy - 8 + fl, wcx + wl, wy - 3 + fl); c.lineTo(wcx + wl, wy + 5 + fl); c.quadraticCurveTo(wcx + wl * .5, wy + 3 + fl, wcx, wy + 6); c.closePath(); c.fill();
      c.fillStyle = C.ink; c.font = '700 13px Tajawal, sans-serif'; c.textAlign = 'center'; c.fillText('الرياح ' + (st.wind > 0 ? '→' : '←') + ' ' + Math.round(Math.abs(st.wind)), wcx, wy + 32);
      if (!reduceMotion) { c.strokeStyle = 'rgba(18,40,60,.18)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const k = ((now / 1000 * Math.abs(st.wind) * 0.9 + i * 97) % (xr - xl + 120)); const x = st.wind > 0 ? xl - 60 + k : xr + 60 - k, y = 90 + ((i * 53) % (gy - 150)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(st.wind) * 34, y); c.stroke(); } }
      c.fillStyle = '#6c7a89'; c.beginPath(); c.moveTo(START_X - 11, gy); c.lineTo(START_X + 11, gy); c.lineTo(START_X + 7, gy - 66); c.lineTo(START_X - 7, gy - 66); c.closePath(); c.fill();
      drawBin(c, st.bx);
      if (o.aiming && st.preview && !st.preview.weak) {
        const pts = st.preview.pts, n = (PREF.assist && !o.hintOff) ? pts.length : Math.min(5, pts.length);
        for (let i = 0; i < n; i++) { const q = pts[i], k = 1 - i / (pts.length + 4); c.globalAlpha = 0.3 + 0.7 * k; disc(c, q.x, q.y, 3.2 * (0.6 + 0.5 * k)); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(18,40,60,.6)'; c.stroke(); }
        c.globalAlpha = 1;
      }
      drawPaper(c, st.x, st.y, st.rot, st.skin || g.skin());
    },
    pose() {
      const s = g.st, r = (n) => Math.round(n * 10) / 10, sp = span();
      return [Math.round((s.x - START_X) / sp * 1000) / 1000, r(s.y - gy), Math.round(s.rot * 100) / 100, r(s.wind), Math.round((s.bx - START_X) / sp * 1000) / 1000, wal('paper').use];
    },
    watchState(p) {
      const sp = span();
      return { x: START_X + p[0] * sp, y: gy + p[1], rot: p[2], wind: p[3], bx: START_X + p[4] * sp, skin: SK[Math.round(p[5])] || SK[0] };
    },
    turnStart() {},
    thumb(c, w, h) {
      const s = Math.min(w, h), gyT = h * 0.8;
      const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#9be8c9'); bg.addColorStop(1, '#e4faf1'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.fillStyle = '#9aa8b4'; c.fillRect(0, gyT, w, h - gyT);
      c.save(); c.translate(w / 2 - s / 2, 0); c.scale(s / 360, s / 360);
      const keep = gy; gy = 290; drawBin(c, 270); gy = keep;
      c.strokeStyle = 'rgba(18,40,60,.6)'; c.lineWidth = 3.5; c.lineCap = 'round'; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(62, 210); c.quadraticCurveTo(150, 30, 262, 190); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(18,40,60,.35)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(150 + i * 14, 50 + i * 26); c.lineTo(215 + i * 14, 50 + i * 26); c.moveTo(205 + i * 14, 44 + i * 26); c.lineTo(215 + i * 14, 50 + i * 26); c.lineTo(205 + i * 14, 56 + i * 26); c.stroke(); }
      drawPaper(c, 56, 216, 0.5, SK[0], 22);
      c.restore();
    },
    skinThumb(c, w, h, skin) { drawPaper(c, w / 2, h / 2, 0.4, skin, Math.min(w, h) * 0.32); }
  };
  return g;
})());
