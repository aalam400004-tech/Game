// ballistic calibration for basketball: which pull vectors score for given hoops
const G = +process.argv[2] || 1100, KV = +process.argv[3] || 3.2;
const R = 13, RIMW = 58, sx = 84;
function scores(bx, ry, gy, ax, ay) {
  let x = sx, y = gy - 62, vx = ax * KV, vy = -ay * KV, h = 1 / 240, py = y;
  for (let i = 0; i < 240 * 4; i++) {
    py = y; vy += G * h; x += vx * h; y += vy * h;
    if (vy > 0 && py < ry && y >= ry) {
      const fx = bx - RIMW, bk = bx - 5;
      if (x > fx + 8 && x < bk - 8) return 1;
      return 0;
    }
    if (y > gy + 200) return 0;
  }
  return 0;
}
for (const L of [{ LW: 720, gy: 370 }, { LW: 560, gy: 560 }]) {
  console.log('LW', L.LW, 'G', G, 'KV', KV);
  const hoops = L.LW === 720 ? [[420, L.gy - 150], [560, L.gy - 190], [690, L.gy - 240], [690, L.gy - 150], [420, L.gy - 240]]
                              : [[400, L.gy - 150], [470, L.gy - 190], [530, L.gy - 240], [530, L.gy - 150]];
  for (const [bx, ry] of hoops) {
    let n = 0, minL = 1e9, maxL = 0, cells = 0, widths = [];
    for (let ay = 20; ay <= 260; ay += 2) {
      let first = -1, last = -1;
      for (let ax = 20; ax <= 260; ax += 1) {
        if (Math.hypot(ax, ay) > 260) break;
        if (scores(bx, ry, L.gy, ax, ay)) { n++; const l = Math.hypot(ax, ay); minL = Math.min(minL, l); maxL = Math.max(maxL, l); }
      }
    }
    // power window along best angle: sweep length at fixed angle that scores
    let best = null;
    for (let ang = 10; ang <= 85; ang += 1) {
      const a = ang * Math.PI / 180; let w = 0, lo = 0, hi = 0;
      for (let l = 20; l <= 260; l += 0.5) { if (scores(bx, ry, L.gy, l * Math.cos(a), l * Math.sin(a))) { w += 0.5; if (!lo) lo = l; hi = l; } }
      if (w > 0 && (!best || w > best.w)) best = { ang, w, lo, hi };
    }
    console.log(' hoop', bx, 'rise', L.gy - ry, 'solutions', n, 'len', minL.toFixed(0), '-', maxL.toFixed(0), 'best power window', best ? JSON.stringify(best) : 'none');
  }
}
