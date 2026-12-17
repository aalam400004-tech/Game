// Matter.js 0.20 unit check + pyramid stability + throw sweep for the cans game. Run: node tools/cal_cans.js
const Matter = require('../src/vendor/matter.min.js');
const { Engine, Bodies, Composite, Body } = Matter;
const DT = 1000 / 120, VS = 1000 / 60;          // setVelocity is px per 16.67ms in 0.20
// units
{
  const e = Engine.create({ positionIterations: 12, velocityIterations: 10, enableSleeping: true });
  const b = Bodies.circle(0, 0, 10, { frictionAir: 0 }); Composite.add(e.world, b);
  Body.setVelocity(b, { x: 10, y: 0 }); for (let i = 0; i < 120; i++) Engine.update(e, DT);
  console.log('units: setVelocity 10 ->', b.position.x.toFixed(0), 'px/s; fall in 1s', b.position.y.toFixed(0), '(g ~', (2 * b.position.y).toFixed(0), ')');
}
// same constants as g-cans.js
const CW = 28, CH = 38, GAP = 2, BR = 13, KV = +process.env.KV || 4.2, BD = +process.env.BD || 0.008, START_X = 84;
function world(LW, gy, shelfY) {
  const e = Engine.create({ positionIterations: 12, velocityIterations: 10, enableSleeping: true });
  const SX = LW - 150, SW = 150;
  const shelf = Bodies.rectangle(SX, shelfY + 9, SW, 18, { isStatic: true, friction: 0.6 });
  const ground = Bodies.rectangle(LW / 2, gy + 30, LW * 4, 60, { isStatic: true, friction: 0.8 });
  const cans = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
    const x = SX + (i - (3 - r) / 2) * (CW + GAP), y = shelfY - CH / 2 - r * CH;
    const c = Bodies.rectangle(x, y, CW, CH, { friction: 0.5, frictionStatic: 0.8, restitution: 0.05, density: +process.env.CD || 0.0005, chamfer: { radius: 3 } });
    c.home = { x, y }; cans.push(c);
  }
  Composite.add(e.world, [shelf, ground, ...cans]);
  return { e, cans, SX, SW, shelfY };
}
const fallen = (w, c) => Math.hypot(c.position.x - c.home.x, c.position.y - c.home.y) > 34 || Math.abs(c.angle) > 0.9 || c.position.y > w.shelfY + 4 || Math.abs(c.position.x - w.SX) > w.SW / 2 + 4;
// stability
for (const [LW, gy, sy] of [[720, 376, 240], [560, 656, 500]]) {
  const w = world(LW, gy, sy); for (let i = 0; i < 360; i++) Engine.update(w.e, DT);
  const md = Math.max(...w.cans.map((c) => Math.hypot(c.position.x - c.home.x, c.position.y - c.home.y)));
  console.log('stability LW', LW, 'max drift 3s', md.toFixed(3), 'sleeping', w.cans.filter((c) => c.isSleeping).length);
}
// throw sweep: how many pull vectors knock >= 1, >= 5, all 10
function shot(LW, gy, sy, ax, ay) {
  const w = world(LW, gy, sy);
  const ball = Bodies.circle(START_X, gy - 80, BR, { density: BD, frictionAir: 0, restitution: 0.3, friction: 0.3 });
  Composite.add(w.e.world, ball);
  Body.setVelocity(ball, { x: ax * KV / 60, y: -ay * KV / 60 });
  for (let i = 0; i < 120 * 4; i++) Engine.update(w.e, DT);
  return w.cans.filter((c) => fallen(w, c)).length;
}
for (const [LW, gy, sy] of [[720, 376, 240], [720, 376, 290], [560, 656, 500], [560, 656, 540]]) {
  let any = 0, five = 0, all = 0, tot = 0, minL = 1e9;
  for (let ay = 20; ay <= 260; ay += 8) for (let ax = 20; ax <= 260; ax += 8) {
    if (Math.hypot(ax, ay) > 260) continue; tot++;
    const n = shot(LW, gy, sy, ax, ay); if (n) { any++; minL = Math.min(minL, Math.hypot(ax, ay)); } if (n >= 5) five++; if (n === 10) all++;
  }
  console.log('LW', LW, 'shelf rise', gy - sy, 'vectors', tot, 'hit', any, '>=5', five, 'all10', all, 'shortest hit pull', minL.toFixed(0));
}
