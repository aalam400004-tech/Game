/* ================= game 2: basketball ================= */
GAMES.push((() => {
  const R = 12, RIMW = 66, GR = 700, KV = 3.4, START_X = 84, E_RIM = 0.55;
  const SK = [['كلاسيكية', 0, '#f08a3c', '#3a2412'], ['نيون', 120, '#41e0a0', '#0d4a36'], ['ليلية', 300, '#2b3a67', '#ffd84d'], ['مجرّة', 600, '#9d6bff', '#ff5fd2'], ['ذهبية', 1200, '#ffd84d', '#7a5200']];
  let gy = 370;
  const span = () => View.LW - 60 - START_X;

  // realistic ball: pebbled leather texture, thin grooved seams, fixed top-left lighting
  function hexMix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), m = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')';
  }
  let pebble = null;
  function pebbleTex() {
    if (pebble) return pebble;
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const x = cv.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const px = rnd() * N, py = rnd() * N, pr = 0.9 + rnd() * 1.3;
      x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(px + 0.5, py + 0.6, pr, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(px - 0.3, py - 0.3, pr * 0.7, 0, TAU); x.fill();
    }
    return (pebble = cv);
  }
  function drawBall(c, x, y, rot, skin, r) {
    r = r || R;
    const base = skin[2], seam = skin[3];
    c.save(); c.translate(x, y);
    // body with spherical shading (light from top-left)
    const g0 = c.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.1, 0, 0, r * 1.05);
    g0.addColorStop(0, hexMix(base, '#ffffff', 0.28)); g0.addColorStop(0.45, base);
    g0.addColorStop(0.85, hexMix(base, '#000000', 0.38)); g0.addColorStop(1, hexMix(base, '#000000', 0.55));
    disc(c, 0, 0, r); c.fillStyle = g0; c.fill();
    c.save(); disc(c, 0, 0, r); c.clip(); c.rotate(rot);
    // pebbled grain
    c.globalAlpha = 0.22; c.drawImage(pebbleTex(), -r, -r, r * 2, r * 2); c.globalAlpha = 1;
    // seams: a groove (dark) with a faint lit edge, following the sphere's curvature
    const seams = () => {
      c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, r * 0.12, r, 0);
      c.moveTo(0, -r); c.quadraticCurveTo(-r * 0.12, 0, 0, r);
      c.moveTo(-r * 0.62, -r * 0.8); c.bezierCurveTo(-r * 0.2, -r * 0.35, -r * 0.2, r * 0.35, -r * 0.62, r * 0.8);
      c.moveTo(r * 0.62, -r * 0.8); c.bezierCurveTo(r * 0.2, -r * 0.35, r * 0.2, r * 0.35, r * 0.62, r * 0.8);
    };
    c.lineCap = 'round';
    c.translate(0.35, 0.45); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = Math.max(0.8, r / 14); seams(); c.stroke();
    c.translate(-0.35, -0.45); c.strokeStyle = seam; c.globalAlpha = 0.9; c.lineWidth = Math.max(0.9, r / 11); seams(); c.stroke(); c.globalAlpha = 1;
    c.restore();
    // shading overlay over the seams too (seams darken toward the edge)
    const g1 = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.2, 0, 0, r);
    g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(0.7, 'rgba(0,0,0,.08)'); g1.addColorStop(1, 'rgba(0,0,0,.38)');
    disc(c, 0, 0, r); c.fillStyle = g1; c.fill();
    // soft specular highlight
    const g2 = c.createRadialGradient(-r * 0.42, -r * 0.48, 0, -r * 0.42, -r * 0.48, r * 0.55);
    g2.addColorStop(0, 'rgba(255,255,255,.45)'); g2.addColorStop(0.4, 'rgba(255,255,255,.15)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    disc(c, 0, 0, r); c.fillStyle = g2; c.fill();
    c.restore();
  }
  function drawHoop(c, bx, ry, net) {
    const backX = bx - 8, frontX = backX - RIMW;
    c.fillStyle = '#6c7a89'; c.fillRect(bx + 6, ry - 30, 10, gy - ry + 30);                    // pole
    c.fillStyle = '#f6fbff'; c.strokeStyle = C.ink; c.lineWidth = 2.5; rr(c, bx - 4, ry - 82, 12, 92, 3); c.fill(); c.stroke(); // board
    c.strokeStyle = '#e8503a'; c.lineWidth = 2; c.strokeRect(bx - 3, ry - 36, 10, 30);
    // net
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.6;
    const sway = net * 7;
    for (let i = 0; i <= 6; i++) { const t = i / 6, x0 = lerp(frontX, backX, t), x1 = lerp(frontX + 12, backX - 12, t) + sway; c.beginPath(); c.moveTo(x0, ry + 2); c.lineTo(x1, ry + 40); c.stroke(); }
    for (let j = 1; j <= 3; j++) { const k = j / 3.6, y = ry + 2 + 38 * k, a = lerp(frontX, frontX + 12, k) + sway * k, b = lerp(backX, backX - 12, k) + sway * k; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y + 4); c.stroke(); }
    c.strokeStyle = '#ee4b2b'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(frontX, ry); c.lineTo(backX + 2, ry); c.stroke();
    c.fillStyle = '#c63a1e'; disc(c, frontX, ry, 3.6); c.fill();
  }

  const g = {
    id: 'basket', name: 'كرة السلة', tag: 'رمية حرة وسلة نظيفة', color: '#ff8a3d',
    lw: [560, 720], minH: [820, 470], skins: SK, discrete: [5],
    hint: 'اسحب للخلف والأسفل ثم أفلت. كل ما كانت السلة أبعد وأعلى احتجت سحب أطول. السلة النظيفة بدون لمس تعطي أكثر.',
    st: null, acc: 0,
    origin() { return { x: START_X, y: gy - 70 }; },
    layout() { gy = Math.round(View.LH * 0.8); g.gy = gy; },
    reset() {
      const far = rnd(0, 1);
      const bx = lerp(400, View.LW - 60, far), ry0 = gy - rnd(130, 200);
      const amp = (host.hintOff() || host.streak() >= 4) ? 34 : 0;
      g.st = { x: START_X, y: gy - 70, vx: 0, vy: 0, rot: 0, w: 0, bx, ry0, amp, ry: ry0, clock: g.st ? g.st.clock : 0, t: 0, rim: 0, board: 0, scored: false, scoredT: 0, crossX: null, groundT: -1, net: 0, preview: null, nfar: (bx - START_X) / span() };
    },
    minPower(a) { return a.ay > 18 && a.ax > -10; },
    vel(a) { return { vx: Math.max(0, a.ax) * KV, vy: -Math.max(0, a.ay) * KV }; },
    preview(a) {
      const st = g.st, v = g.vel(a);
      if (!g.minPower(a)) { st.preview = { weak: true }; return; }
      let x = START_X, y = gy - 70, vx = v.vx, vy = v.vy, py = y, t = 0, next = 0; const pts = [];
      for (let i = 0; i < 240 * 3; i++) {
        py = y; vy += GR / 240; x += vx / 240; y += vy / 240; t += 1 / 240;
        if (t >= next) { pts.push({ x, y }); next += 0.055; }
        if (y > gy || x > View.LW + 40) break;
        if (vy > 0 && py < st.ry && y >= st.ry && x > st.bx - 8 - RIMW - 30) break;
      }
      st.preview = { pts };
    },
    launch(a) { const st = g.st, v = g.vel(a); st.vx = v.vx; st.vy = v.vy; st.w = 4; st.preview = null; g.acc = 0; },
    stepBall(dt) {
      const s = g.st; s.t += dt;
      const py = s.y; s.vy += GR * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.w * dt;
      const backX = s.bx - 8, frontX = backX - RIMW;
      for (const px of [frontX, backX]) {
        const dx = s.x - px, dy = s.y - s.ry, d = Math.hypot(dx, dy), m = R + 3.5;
        if (d < m && d > 0.001) {
          const nx = dx / d, ny = dy / d; s.x = px + nx * m; s.y = s.ry + ny * m;
          const vn = s.vx * nx + s.vy * ny;
          if (vn < 0) { s.vx -= (1 + E_RIM) * vn * nx; s.vy -= (1 + E_RIM) * vn * ny; s.vx *= 0.96; s.rim++; sfx.tick(Math.abs(vn)); }
        }
      }
      if (s.x + R > s.bx - 2 && s.x < s.bx + 10 && s.y > s.ry - 82 && s.y < s.ry + 10 && s.vx > 0) {
        s.x = s.bx - 2 - R; sfx.clack(s.vx); s.vx = -s.vx * 0.55; s.board++;
      }
      if (s.crossX === null && s.vy > 0 && py < s.ry && s.y >= s.ry) {
        s.crossX = s.x;
        if (!s.scored && s.x > frontX + 8 && s.x < backX - 8) { s.scored = true; s.scoredT = s.t; s.net = 1; sfx.tick(1500); }
      }
      if (s.y > gy - R) {
        s.y = gy - R; if (Math.abs(s.vy) > 120) sfx.thud(Math.abs(s.vy) * 0.7);
        s.vy = -s.vy * 0.5; s.vx *= 0.82; s.w *= 0.8; if (s.groundT < 0) s.groundT = s.t;
      }
    },
    update(dt, mode) {
      const s = g.st; let res = null;
      s.clock += dt; s.ry = s.ry0 + s.amp * Math.sin(s.clock * 1.3);
      s.net = Math.max(0, s.net - dt * 1.4);
      if (mode === 'flying') {
        g.acc += Math.min(dt, 0.05);
        while (g.acc >= 1 / 240) { g.stepBall(1 / 240); g.acc -= 1 / 240; }
        const out = s.x > View.LW + 80 || s.x < -80 || s.y > gy + 100;
        if (s.scored && (s.t - s.scoredT > 0.9 || s.groundT > 0)) res = g.result();
        else if (!s.scored && ((s.groundT > 0 && s.t - s.groundT > 0.35) || out || s.t > 6)) res = g.result();
      }
      return res;
    },
    result() {
      const s = g.st;
      if (s.scored) {
        let base = s.rim === 0 && s.board === 0 ? 3 : (s.rim === 0 ? 2 : 1); const far = s.nfar > 0.72; if (far) base += 1;
        const title = s.rim === 0 && s.board === 0 ? 'سلّة نظيفة!' : (s.rim === 0 ? 'من اللوح!' : 'دخلت بعد الحلقة!');
        return { ok: true, base, x: s.x, y: s.y - 20, title, sub: far ? 'رمية بعيدة +1' : '' };
      }
      const frontX = s.bx - 8 - RIMW;
      if (s.crossX === null) return { ok: false, title: 'ما وصلت للسلة', sub: 'اسحب أطول' };
      if (s.crossX < frontX - 6) return { ok: false, title: 'قصيرة', sub: 'زد القوة شوي' };
      if (s.crossX > s.bx) return { ok: false, title: 'طويلة', sub: 'خفف القوة شوي' };
      return { ok: false, title: 'لمست الحلقة', sub: 'قربت! عدّل شوي' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      View.screen(c);
      const wall = c.createLinearGradient(0, 0, 0, View.h); wall.addColorStop(0, '#f9d9b0'); wall.addColorStop(1, '#fdeed8'); c.fillStyle = wall; c.fillRect(0, 0, View.w, View.h);
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      const xl = -View.ox / View.scale - 30, xr = (View.w - View.ox) / View.scale + 30;
      c.strokeStyle = 'rgba(160,90,40,.12)'; c.lineWidth = 2; for (let x = xl - (xl % 60); x < xr; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, gy); c.stroke(); }
      c.fillStyle = '#ffffff55'; for (let i = 0; i < 4; i++) { c.fillRect(xl + 40 + i * 190, 30 + (i % 2) * 18, 120, 12); }
      // floor
      c.fillStyle = '#d9a066'; c.fillRect(xl, gy, xr - xl, View.LH - gy + 40);
      c.strokeStyle = 'rgba(90,50,20,.25)'; c.lineWidth = 1.5; for (let y = gy + 22; y < View.LH + 40; y += 22) { c.beginPath(); c.moveTo(xl, y); c.lineTo(xr, y); c.stroke(); }
      c.fillStyle = '#b87f45'; c.fillRect(xl, gy, xr - xl, 5);
      // stand
      c.fillStyle = '#6c7a89'; c.beginPath(); c.moveTo(START_X - 9, gy); c.lineTo(START_X + 9, gy); c.lineTo(START_X + 5, gy - 58); c.lineTo(START_X - 5, gy - 58); c.closePath(); c.fill();
      drawHoop(c, st.bx, st.ry, st.net);
      if (o.aiming && st.preview && !st.preview.weak) {
        const pts = st.preview.pts, n = (PREF.assist && !o.hintOff) ? pts.length : Math.min(5, pts.length);
        for (let i = 0; i < n; i++) { const q = pts[i], k = 1 - i / (pts.length + 4); c.globalAlpha = 0.3 + 0.7 * k; disc(c, q.x, q.y, 3.2 * (0.6 + 0.5 * k)); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(18,40,60,.6)'; c.stroke(); }
        c.globalAlpha = 1;
      }
      if (st.groundT < 0 || st.y < gy) { c.fillStyle = 'rgba(10,25,40,' + (0.22 * clamp(1 - (gy - st.y) / 320, 0, 1)).toFixed(3) + ')'; c.beginPath(); c.ellipse(st.x, gy + 4, 14, 3.5, 0, 0, TAU); c.fill(); }
      drawBall(c, st.x, st.y, st.rot, st.skin || g.skin());
    },
    pose() {
      const s = g.st, r = (n) => Math.round(n * 10) / 10, sp = span();
      return [r((s.x - START_X) / sp * 1000) / 1000, r(s.y - gy), r(s.rot * 100) / 100, r((s.bx - START_X) / sp * 1000) / 1000, r(s.ry - gy), wal('basket').use, r(s.net * 100) / 100];
    },
    watchState(p) {
      const sp = span();
      return { x: START_X + p[0] * sp, y: gy + p[1], rot: p[2], bx: START_X + p[3] * sp, ry: gy + p[4], net: p[6] || 0, skin: SK[Math.round(p[5])] || SK[0], groundT: -1 };
    },
    turnStart() {},
    thumb(c, w, h) {
      const s = Math.min(w, h), gyT = h * 0.8;
      const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#ffb878'); bg.addColorStop(1, '#ffe1c2'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d9a066'; c.fillRect(0, gyT, w, h - gyT); c.fillStyle = '#b87f45'; c.fillRect(0, gyT, w, 3);
      c.save(); c.translate(w / 2 - s / 2, 0); c.scale(s / 360, s / 360);
      const rx = 290, ry = 130; gy = 290; const keep = gy;
      c.fillStyle = '#6c7a89'; c.fillRect(rx + 14, ry - 30, 10, 200);
      c.fillStyle = '#f6fbff'; c.strokeStyle = C.ink; c.lineWidth = 3; rr(c, rx + 4, ry - 80, 12, 92, 3); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; for (let i = 0; i <= 6; i++) { const t = i / 6; c.beginPath(); c.moveTo(lerp(rx - 66, rx, t), ry + 2); c.lineTo(lerp(rx - 54, rx - 12, t), ry + 40); c.stroke(); }
      c.strokeStyle = '#ee4b2b'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(rx - 66, ry); c.lineTo(rx, ry); c.stroke();
      c.strokeStyle = 'rgba(18,40,60,.6)'; c.lineWidth = 3.5; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(60, 230); c.quadraticCurveTo(160, 10, rx - 32, ry - 6); c.stroke(); c.setLineDash([]);
      drawBall(c, 56, 236, 0.4, SK[0], 20);
      c.restore(); gy = keep;
    },
    skinThumb(c, w, h, skin) { drawBall(c, w / 2, h / 2, 0.5, skin, Math.min(w, h) * 0.34); }
  };
  return g;
})());
