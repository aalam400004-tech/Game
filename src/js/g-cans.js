/* ================= game 5: knock down the cans (Matter.js) ================= */
GAMES.push((() => {
  // calibrated with tools/cal_cans.js: Matter 0.20 velocity is px per 16.67ms, gravity ~1008 px/s² at 120 steps/s
  const CW = 28, CH = 38, GAP = 2, BR = 13, KV = 4.2, START_X = 84, SW = 150, DT = 1000 / 120, GRAV = 1008;
  const SK = [['كرة حمراء', 0, '#ff5a47', '#ffffff'], ['كرة تنس', 120, '#d7f04b', '#ffffff'], ['كرة زرقاء', 300, '#3c7df2', '#ffd84d'], ['كرة بولينج', 600, '#2b2f3a', '#9d6bff'], ['كرة ذهبية', 1200, '#ffd84d', '#a8780a']];
  const CANS = ['#ff5a47', '#f6fbff', '#3cbcf2', '#ffc93c'];
  const M = window.Matter;
  let gy = 370;
  const sxOf = () => View.LW - 150;
  const span = () => sxOf() - START_X;

  function drawCan(c, x, y, a, col, k) {
    k = k || 1;
    c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k);
    rr(c, -CW / 2, -CH / 2, CW, CH, 4); c.fillStyle = col; c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-CW / 2 + 4, -CH / 2 + 4, 4, CH - 8);
    c.fillStyle = 'rgba(18,40,60,.25)'; c.fillRect(-CW / 2, -CH / 2 + 5, CW, 2.5); c.fillRect(-CW / 2, CH / 2 - 7.5, CW, 2.5);
    rr(c, -CW / 2, -CH / 2, CW, CH, 4); c.lineWidth = 2; c.strokeStyle = C.ink; c.stroke();
    c.restore();
  }
  function drawBall(c, x, y, a, skin, r) {
    r = r || BR;
    c.save(); c.translate(x, y); c.rotate(a);
    disc(c, 0, 0, r); c.fillStyle = skin[2]; c.fill();
    c.strokeStyle = skin[3]; c.lineWidth = Math.max(1.5, r / 6); c.beginPath(); c.arc(0, 0, r * 0.62, -0.6, 1.4); c.stroke();
    disc(c, 0, 0, r); c.lineWidth = Math.max(1.4, r / 8); c.strokeStyle = C.ink; c.stroke();
    c.restore();
  }
  function drawShelf(c, SX, sy) {
    c.fillStyle = '#6c7a89'; c.fillRect(SX - SW / 2 + 12, sy + 18, 10, gy - sy - 18); c.fillRect(SX + SW / 2 - 22, sy + 18, 10, gy - sy - 18);
    c.fillStyle = '#8a5a34'; rr(c, SX - SW / 2, sy, SW, 18, 4); c.fill(); c.lineWidth = 2; c.strokeStyle = C.ink; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(SX - SW / 2 + 3, sy + 3, SW - 6, 3);
  }

  const g = {
    id: 'cans', name: 'إسقاط العلب', tag: 'اهدم الهرم بكرة وحدة', color: '#ff5a47',
    lw: [560, 720], minH: [820, 470], skins: SK, discrete: [0],
    hint: 'اسحب للخلف والأسفل ثم أفلت. كل علبة تطيح بنقطة، وإذا طيّحت العشر كلها تاخذ +3.',
    st: null, acc: 0,
    origin() { return { x: START_X, y: gy - 80 }; },
    layout() { gy = Math.round(View.LH * 0.8); g.gy = gy; },
    reset() {
      const SX = sxOf(), sy = gy - Math.round(rnd(86, host.hintOff() ? 170 : 150));
      const st = { SX, sy, t: 0, rest: 0, launched: false, preview: null, hits: 0, ball: { x: START_X, y: gy - 80, a: 0 }, cans: [], eng: null, bb: null, bodies: [] };
      if (M) {
        const e = M.Engine.create({ positionIterations: 12, velocityIterations: 10, enableSleeping: true });
        const shelf = M.Bodies.rectangle(SX, sy + 9, SW, 18, { isStatic: true, friction: 0.6 });
        const ground = M.Bodies.rectangle(View.LW / 2, gy + 30, View.LW * 4, 60, { isStatic: true, friction: 0.8 });
        const bodies = [];
        for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
          const x = SX + (i - (3 - r) / 2) * (CW + GAP), y = sy - CH / 2 - r * CH;
          const b = M.Bodies.rectangle(x, y, CW, CH, { friction: 0.5, frictionStatic: 0.8, restitution: 0.05, density: 0.0005, chamfer: { radius: 3 } });
          b.home = { x, y }; b.col = CANS[(r + i) % CANS.length]; bodies.push(b);
        }
        M.Composite.add(e.world, [shelf, ground].concat(bodies));
        st.eng = e; st.bodies = bodies;
        // let the stack settle before the player sees it
        for (let i = 0; i < 30; i++) M.Engine.update(e, DT);
      }
      g.st = st; g.sync();
    },
    sync() {
      const st = g.st;
      st.cans = st.bodies.map((b) => ({ x: b.position.x, y: b.position.y, a: b.angle, col: b.col }));
      if (st.bb) st.ball = { x: st.bb.position.x, y: st.bb.position.y, a: st.bb.angle };
    },
    fallen(b) {
      const st = g.st;
      return Math.hypot(b.position.x - b.home.x, b.position.y - b.home.y) > 34 || Math.abs(b.angle) > 0.9 || b.position.y > st.sy + 4 || Math.abs(b.position.x - st.SX) > SW / 2 + 4;
    },
    minPower(a) { return a.ay > 18 && a.ax > -10; },
    vel(a) { return { vx: Math.max(0, a.ax) * KV, vy: -Math.max(0, a.ay) * KV }; },
    preview(a) {
      const st = g.st; if (!g.minPower(a)) { st.preview = { weak: true }; return; }
      const v = g.vel(a); let x = START_X, y = gy - 80, vx = v.vx, vy = v.vy, t = 0, next = 0; const pts = [];
      for (let i = 0; i < 240 * 3; i++) {
        vy += GRAV / 240; x += vx / 240; y += vy / 240; t += 1 / 240;
        if (t >= next) { pts.push({ x, y }); next += 0.055; }
        if (y > gy || x > st.SX - SW / 2 - 10 || x > View.LW + 40) break;
      }
      st.preview = { pts };
    },
    launch(a) {
      const st = g.st, v = g.vel(a); st.preview = null; st.launched = true; g.acc = 0;
      if (!M) return;
      st.bb = M.Bodies.circle(START_X, gy - 80, BR, { density: 0.008, frictionAir: 0, restitution: 0.3, friction: 0.3 });
      M.Composite.add(st.eng.world, st.bb);
      M.Body.setVelocity(st.bb, { x: v.vx / 60, y: v.vy / 60 });
      M.Body.setAngularVelocity(st.bb, 0.15);
      M.Events.on(st.eng, 'collisionStart', (ev) => {
        for (const p of ev.pairs) {
          const sp = Math.hypot(p.bodyA.velocity.x - p.bodyB.velocity.x, p.bodyA.velocity.y - p.bodyB.velocity.y) * 60;
          if (sp > 80 && (p.bodyA === st.bb || p.bodyB === st.bb || p.bodyA.col || p.bodyB.col)) { sfx.clack(sp); st.hits++; if (sp > 400) FX.shake(Math.min(4, sp / 250)); }
        }
      });
    },
    update(dt, mode) {
      const st = g.st; let res = null;
      if (mode === 'flying') {
        if (!M) return { ok: false, title: 'تعذّر تحميل الفيزياء', sub: 'حدّث الصفحة' };
        g.acc += Math.min(dt, 0.05); st.t += Math.min(dt, 0.05);
        while (g.acc >= DT / 1000) { M.Engine.update(st.eng, DT); g.acc -= DT / 1000; }
        g.sync();
        const b = st.bb, out = b.position.x > View.LW + 60 || b.position.x < -60;
        const calm = st.bodies.every((c) => c.isSleeping || M.Body.getSpeed(c) < 0.3) && (out || M.Body.getSpeed(b) < 0.5 || b.isSleeping || st.t > 1.2 || b.position.x > st.SX + SW / 2);
        st.rest = calm && st.t > 0.4 ? st.rest + dt : 0;
        if (st.rest > 0.4 || st.t > 4) res = g.result();
      }
      return res;
    },
    result() {
      const st = g.st, n = st.bodies.filter((b) => g.fallen(b)).length;
      if (n === 10) { FX.confetti(st.SX, st.sy - 80); return { ok: true, base: 13, x: st.SX, y: st.sy - 60, title: 'هدمت الهرم كله!', sub: '10 علب +3' }; }
      if (n > 0) return { ok: true, base: n, x: st.SX, y: st.sy - 60, title: n >= 7 ? 'ضربة قوية!' : n >= 4 ? 'حلوة!' : 'طاحت ' + n, sub: n + (n > 2 && n < 11 ? ' علب' : ' علبة') };
      const b = st.ball;
      if (b.x < st.SX - SW / 2 - 20) return { ok: false, title: 'قصيرة', sub: 'زد القوة شوي' };
      return { ok: false, title: 'ما طاحت ولا علبة', sub: b.y < st.sy - 4 * CH ? 'الرمية عالية، خففها' : 'صوّب على وسط الهرم' };
    },
    skin() { return host.skin() || SK[0]; },
    draw(c, st, now, o) {
      View.screen(c);
      const wall = c.createLinearGradient(0, 0, 0, View.h); wall.addColorStop(0, '#ffd3c9'); wall.addColorStop(1, '#fff0ea'); c.fillStyle = wall; c.fillRect(0, 0, View.w, View.h);
      View.world(c, (Math.random() - .5) * FX.shakeV * 2, (Math.random() - .5) * FX.shakeV * 2);
      const xl = -View.ox / View.scale - 30, xr = (View.w - View.ox) / View.scale + 30;
      // fairground stripes
      for (let x = xl - (xl % 70) - 70, i = 0; x < xr; x += 70, i++) { c.fillStyle = i % 2 ? 'rgba(255,90,71,.10)' : 'rgba(255,255,255,.18)'; c.fillRect(x, 0, 70, gy); }
      c.fillStyle = '#c0392b'; c.beginPath(); for (let x = xl - (xl % 60) - 60; x < xr; x += 60) { c.moveTo(x, 0); c.lineTo(x + 60, 0); c.lineTo(x + 30, 26); } c.fill();
      c.fillStyle = '#b8a08a'; c.fillRect(xl, gy, xr - xl, View.LH - gy + 40); c.fillStyle = '#9c836d'; c.fillRect(xl, gy, xr - xl, 5);
      c.fillStyle = '#6c7a89'; c.beginPath(); c.moveTo(START_X - 10, gy); c.lineTo(START_X + 10, gy); c.lineTo(START_X + 6, gy - 64); c.lineTo(START_X - 6, gy - 64); c.closePath(); c.fill();
      drawShelf(c, st.SX, st.sy);
      for (const k of st.cans) drawCan(c, k.x, k.y, k.a, k.col || CANS[0]);
      if (o.aiming && st.preview && !st.preview.weak) {
        const pts = st.preview.pts, n = (PREF.assist && !o.hintOff) ? pts.length : Math.min(5, pts.length);
        for (let i = 0; i < n; i++) { const q = pts[i], k = 1 - i / (pts.length + 4); c.globalAlpha = 0.3 + 0.7 * k; disc(c, q.x, q.y, 3.2 * (0.6 + 0.5 * k)); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(18,40,60,.6)'; c.stroke(); }
        c.globalAlpha = 1;
      }
      const b = st.ball;
      if (b.y < gy) { c.fillStyle = 'rgba(10,25,40,' + (0.22 * clamp(1 - (gy - b.y) / 320, 0, 1)).toFixed(3) + ')'; c.beginPath(); c.ellipse(b.x, gy + 4, 14, 3.5, 0, 0, TAU); c.fill(); }
      drawBall(c, b.x, b.y, b.a, st.skin || g.skin());
    },
    pose() {
      const st = g.st, r = (n) => Math.round(n * 10) / 10, f = (n) => Math.round(n * 1000) / 1000;
      const out = [wal('cans').use, f((st.ball.x - START_X) / (st.SX - START_X)), r(st.ball.y - gy), r(st.ball.a), f((st.SX - START_X) / span()), r(gy - st.sy)];
      for (const k of st.cans) out.push(r(k.x - st.SX), r(k.y - gy), r(k.a));
      return out;
    },
    watchState(p) {
      const SX = START_X + p[4] * span(), sy = gy - p[5], cans = [], n = Math.min(10, Math.floor((p.length - 6) / 3));
      for (let i = 0; i < n; i++) cans.push({ x: SX + p[6 + i * 3], y: gy + p[7 + i * 3], a: p[8 + i * 3], col: CANS[[0, 1, 2, 3, 1, 2, 3, 2, 3, 3][i] % CANS.length] });
      return { SX, sy, cans, ball: { x: START_X + p[1] * (SX - START_X), y: gy + p[2], a: p[3] }, skin: SK[Math.round(p[0])] || SK[0] };
    },
    turnStart() {},
    thumb(c, w, h) {
      const s = Math.min(w, h), gyT = h * 0.8;
      const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#ff9c8a'); bg.addColorStop(1, '#ffe3dc'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.fillStyle = '#b8a08a'; c.fillRect(0, gyT, w, h - gyT);
      c.save(); c.translate(w / 2 - s / 2, 0); c.scale(s / 360, s / 360);
      const keep = gy; gy = 290; drawShelf(c, 250, 220); gy = keep;
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
        const x = 250 + (i - (3 - r) / 2) * (CW + GAP), y = 220 - CH / 2 - r * CH;
        if (r === 3) drawCan(c, x + 26, y + 30, 0.9, CANS[3]); else drawCan(c, x, y, 0, CANS[(r + i) % CANS.length]);
      }
      c.strokeStyle = 'rgba(18,40,60,.6)'; c.lineWidth = 3.5; c.lineCap = 'round'; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(60, 230); c.quadraticCurveTo(120, 60, 180, 100); c.stroke(); c.setLineDash([]);
      drawBall(c, 196, 104, 0, SK[0], 18);
      c.restore();
    },
    skinThumb(c, w, h, skin) { drawBall(c, w / 2, h / 2, 0.4, skin, Math.min(w, h) * 0.34); }
  };
  return g;
})());
