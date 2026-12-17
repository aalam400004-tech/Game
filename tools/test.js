const { PH, makeBody, stepBody, classify } = require('./phys.js');
const env = { floorY: 600, tableLeft: -1e5, tableRight: 500 };
function run(vx, vy, w0) {
  const b = makeBody(90, env.floorY - PH.yb);
  b.vx = vx; b.vy = -vy; b.w = w0;
  const h = 1 / 600;
  let steps = 0;
  while (steps < 600 * 7) {
    stepBody(b, h, env); steps++;
    if (b.restTime > 0.5) break;
    if (b.y > env.floorY + 400) return { r: 'off', b };
  }
  const rot = b.first ? b.first.th / (Math.PI * 2) : 0;
  return { r: classify(b), b, rot, t: b.t };
}
const w0 = +process.argv[2] || 6.4;
const vx = +process.argv[3] || 250;
let line = '';
for (let vy = 560; vy <= 860; vy += 10) {
  const o = run(vx, vy, w0);
  line += `vy=${vy} rot=${o.rot ? o.rot.toFixed(2) : '-'} ${o.r}\n`;
}
console.log(`w0=${w0} vx=${vx}\n` + line);
