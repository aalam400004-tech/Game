// paper toss calibration: for bins and winds, which pull vectors land in the bin. Run: node tools/cal_paper.js [KV]
const KV = +process.argv[2] || 3.6, GR = 900, DRAG = 0.35, TW = 38, BH = 86, START_X = 84;
function lands(gy, bx, wind, ax, ay) {
  let x = START_X, y = gy - 80, vx = ax * KV, vy = -ay * KV, h = 1 / 240, py = y;
  const rimY = gy - BH;
  for (let i = 0; i < 240 * 5; i++) {
    py = y; vx += wind * h; vy += GR * h; vx *= 1 - DRAG * h; vy *= 1 - DRAG * h; x += vx * h; y += vy * h;
    if (vy > 0 && py < rimY && y >= rimY) return x > bx - TW + 6 && x < bx + TW - 6;
    if (y > gy) return false;
  }
  return false;
}
let worst = 0;
for (const L of [{ LW: 720, gy: 376 }, { LW: 560, gy: 656 }]) {
  for (const bx of [300, (300 + L.LW - 70) / 2, L.LW - 70]) for (const wind of [-130, -60, 0, 60, 130]) {
    let n = 0, minL = 1e9;
    for (let ay = 10; ay <= 260; ay += 2) for (let ax = 10; ax <= 260; ax += 2) {
      const l = Math.hypot(ax, ay); if (l > 260) continue;
      if (lands(L.gy, bx, wind, ax, ay)) { n++; minL = Math.min(minL, l); }
    }
    worst = Math.max(worst, minL);
    console.log('LW', L.LW, 'bin', Math.round(bx), 'wind', wind, 'solutions', n, 'shortest pull', n ? minL.toFixed(0) : 'NONE');
  }
}
console.log('KV', KV, 'worst shortest pull', worst.toFixed(0));
