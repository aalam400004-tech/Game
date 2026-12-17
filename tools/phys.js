/* Bottle physics: one rigid body (2D, y down) against a table top. */
const PH = {
  g: 1400,
  yb: 47.2,          // centre of mass to base (water keeps it low)
  I: 1500,           // moment of inertia, mass = 1
  e: 0.05,           // bounce on hard impact
  mu: 1.1,           // friction
  impactDamp: 0.05,  // water soaks up spin on hard impacts
  contactSpinDamp: 20,
  // outline (local, y down, origin at centre of mass), clockwise from base-left
  poly: [
    [-23, 47.2], [23, 47.2], [23, -12], [21, -26], [11, -42], [10, -56],
    [13, -57], [13, -70.8], [-13, -70.8], [-13, -57], [-10, -56], [-11, -42],
    [-21, -26], [-23, -12]
  ]
};

function makeBody(x, y) {
  return { x, y, th: 0, vx: 0, vy: 0, w: 0, restTime: 0, touched: false,
           first: null, t: 0, dw: 0, impact: 0 };
}

function stepBody(b, dt, env) {
  const wBefore = b.w;
  b.vy += PH.g * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.th += b.w * dt;
  b.t += dt;
  let touching = false, impact = 0, maxPen = 0;
  for (let it = 0; it < 4; it++) {
    const c = Math.cos(b.th), s = Math.sin(b.th);
    for (let i = 0; i < PH.poly.length; i++) {
      const lx = PH.poly[i][0], ly = PH.poly[i][1];
      const rx = lx * c - ly * s, ry = lx * s + ly * c;
      const wx = b.x + rx, wy = b.y + ry;
      if (wy <= env.floorY || wx > env.tableRight || wx < env.tableLeft) continue;
      touching = true;
      if (it === 0) maxPen = Math.max(maxPen, wy - env.floorY);
      // normal = (0,-1)
      const vn = -(b.vy + b.w * rx);
      if (vn < 0) {
        const hard = -vn > 120;
        const eff = hard ? PH.e : 0;
        const j = -(1 + eff) * vn / (1 + rx * rx / PH.I);
        b.vy -= j; b.w -= rx * j / PH.I;
        if (hard) impact = Math.max(impact, -vn);
        // friction
        const vt = b.vx - b.w * ry;
        let jt = -vt / (1 + ry * ry / PH.I);
        const lim = PH.mu * j;
        if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
        b.vx += jt; b.w -= ry * jt / PH.I;
      }
    }
  }
  if (maxPen > 0.05) b.y -= maxPen * 0.9;
  if (touching) {
    if (!b.touched) {
      b.touched = true;
      b.first = { x: b.x, y: b.y, th: b.th, w: b.w, vx: b.vx, vy: b.vy, t: b.t };
    }
    b.w *= 1 - PH.contactSpinDamp * dt;
    if (impact > 150) b.w *= PH.impactDamp;
  }
  b.dw += b.w - wBefore;
  if (impact > b.impact) b.impact = impact;
  const slow = (b.vx * b.vx + b.vy * b.vy) < 64 && Math.abs(b.w) < 0.2;
  b.restTime = (touching && slow) ? b.restTime + dt : 0;
  return touching;
}

function wrapAngle(a) {
  const t = Math.PI * 2;
  a = ((a + Math.PI) % t + t) % t - Math.PI;
  return a;
}

function classify(b) {
  const a = wrapAngle(b.th);
  if (Math.abs(a) < 0.22) return 'stand';
  if (Math.abs(Math.abs(a) - Math.PI) < 0.2) return 'cap';
  return 'side';
}

if (typeof module !== 'undefined') module.exports = { PH, makeBody, stepBody, wrapAngle, classify };
