// node tools/test.cjs <build dir>: the real CupToss.ts on a fake Lens Studio, one phone or two phones that send each other Snaps.
const assert = require("assert"), path = require("path"), build = path.resolve(process.argv[2]), S = path.join(build, "Assets/Scripts/");
const Q = require(S + "Rules.js"), L = require(S + "Layout.js"), { read } = require(S + "Turns.js"), { boot } = require("./fake-lens.cjs");
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a}, wanted ${b}`), AWAY = { x: 100, y: 900 }, real = () => new Promise((r) => setImmediate(r));
const kit = (opts) => {
  const W = boot(build, opts), a = W.aspect, band = a < 9 / 16 ? (1080 / a - 1920) / 2 : 0, wide = Math.max(1080, 1920 * a), K = { W };
  K.step = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); }; K.wait = async (s) => { K.step(s); await real(); W.step(); };
  K.find = (n) => W.visible().find((v) => v.name === n); K.on = (n) => !!K.find(n); K.many = (n) => W.visible().filter((v) => new RegExp("^" + n + "\\d+$").test(v.name)); K.pic = (n) => K.find(n) && path.basename(K.find(n).file, ".png"); K.count = (n) => W.sounds.filter((s) => s === n).length;
  K.box = (v) => ({ x: (v.l + v.r) / 2 * wide - (wide - 1080) / 2, y: (v.t + v.b) / 2 * (1920 + 2 * band) - band, t: v.t * (1920 + 2 * band) - band, b: v.b * (1920 + 2 * band) - band, l: v.l * wide - (wide - 1080) / 2, r: v.r * wide - (wide - 1080) / 2 });
  K.tap = (p) => { W.touch("Start", p[0], p[1]); W.touch("End", p[0], p[1]); W.step(); };
  K.pull = (p) => [540 + (p.x - 540) / Q.DRAG.gain, Q.HAND.y + (p.y - Q.HAND.y) / Q.DRAG.gain];
  K.shoot = (p, after = 1.6) => { const [x, y] = K.pull(p); W.touch("Start", 540, Q.HAND.y); W.touch("Move", x, y); W.step(); W.touch("End", x, y); K.step(after); };
  K.pot = () => { const s = W.lens.solo, bits = s ? s.left : W.lens.match.left[W.lens.me]; return [0, 1, 2, 3, 4, 5].find((i) => (bits >> i) & 1) || 0; };
  K.hit = (after) => K.shoot(Q.opening(K.pot()), after); K.miss = (after) => K.shoot(AWAY, after);
  K.safe = () => W.visible().forEach((v) => { if (/^(Button|Alone|Friends|Side|Person|Small|SoloBar|Digit|Life|Mark|Ball)/.test(v.name) && !(v.name === "Ball" && W.lens.state !== "hold" && W.lens.state !== "sent")) { const b = K.box(v); assert(b.t >= 215 && b.b <= 1470 && b.l >= 20 && b.r <= 1060, v.name + JSON.stringify(b)); } });
  return K; };
/** One turn: h of the three throws go in. */
const turn = (K, h) => { for (let i = 0; i < 3 && K.W.lens.state === "hold"; i++) i < h ? K.hit() : K.miss(); };
(async () => {
  for (const aspect of [9 / 16, 9 / 19.5, 9 / 21, 3 / 4]) for (const deg of [0, 14]) {
    // two phones, a whole match: 3-3-3-2, the first player wins
    const snap = { count: 0, vars: {} }, h = [3, 3, 3, 2], stores = [{}, {}]; let before = null;
    for (let n = 0; n <= 4; n++) {
      const K = kit({ aspect, snap, store: stores[n % 2], numbers: deg > 0 }), { W } = K, me = n % 2, face = { x: 540, y: 620, wide: 340, deg }; W.meet(face); await real(); K.step(0.4);
      { const b = K.find("Table"), q = K.box(b); assert(b.l <= 0.001 && b.r >= 0.999 && b.b >= 0.999, "the table ends inside the screen"); near(q.x, 540, 1, "table"); }
      if (!n) { assert(K.on("Alone") && K.on("Friends") && !K.on("Side0")); K.safe(); assert.strictEqual(W.swipes, true); K.tap(L.FRIENDS); }
      else { // the friend's throws come first
        assert.strictEqual(K.pic("Button"), "skip"); assert(!K.on("Alone")); assert.strictEqual(K.pic("Pot0") || K.pic("Pot5") || "pot_" + "ab"[me], K.pic("Pot0") || K.pic("Pot5") || "pot_" + "ab"[me]);
        if (n === 1) { K.step(4.6); assert.deepStrictEqual(W.sounds, ["throw", "hit_1", "throw", "hit_2", "throw", "hit_3"]); } else K.tap(L.BUTTON);
        K.step(0.4);
      }
      if (n === 4) { // the last Snap: he sees the end, and may play again
        assert.strictEqual(W.lens.state, "end"); assert.strictEqual(me, 0); assert.strictEqual(K.count("win"), 1); assert.strictEqual(K.pic("Pot1"), "pot_a_happy"); K.step(0.3); const c = K.find("Crown"), b = K.box(c), a = deg * Math.PI / 180; assert(c && b.y < 400); near(b.x, 540 + 357 * Math.sin(a), 30, "crown"); near(c.deg, deg, 1, "crown leans"); assert(K.many("Paper").length > 20); K.step(1); assert.strictEqual(K.pic("Button"), "again"); K.safe(); K.tap(L.BUTTON); K.step(0.4); assert(K.on("Alone")); assert(!W.sent.length); break; }
      assert.strictEqual(W.lens.state, "hold"); assert.strictEqual(W.swipes, false); assert.strictEqual(W.lens.me, me); assert.strictEqual(K.pic("Side0"), "side_" + "ab"[me]); assert.strictEqual(K.pic("Side1"), "side_off"); assert(K.pic("Small0") === "small_" + "ba"[me]); K.many("Pot").forEach((v) => assert(v.file.includes("pot_" + "ba"[me]))); assert(K.on("Finger") && !K.on("Mark0")); K.safe();
      { const [x, y] = K.pull(Q.opening(K.pot())); W.touch("Start", 200, 1000); W.touch("End", 200, 700); W.touch("Start", 540, 1330); W.touch("End", 540, 1300); W.touch("Start", 540, 1330); W.touch("Move", 540, 1430); W.step(); assert(!K.many("Dot").length); W.touch("End", 540, 1430); K.step(0.1); assert(!W.sounds.slice(-1).includes("throw") || n); assert(K.on("Finger"));
        W.touch("Start", 540, 1330); W.touch("Move", x, y); W.touch("Move", 0, 0, 2); W.step(); assert.strictEqual(K.many("Dot").length, n < 2 ? 9 : 3); assert(!K.on("Finger")); assert.strictEqual(K.many("Mark").length, 3); K.safe(); W.touch("End", 0, 0, 2); assert.strictEqual(W.lens.state, "hold"); W.touch("Move", 540, 1330); W.touch("End", 540, 1330); }
      turn(K, h[n]); before = Q.Match.from(W.lens.match.data);
      const last = n === 3; assert.strictEqual(W.lens.state, last ? "end" : "turnEnd"); K.step(1.2); assert.strictEqual(K.pic("Button"), "send"); K.safe(); assert.strictEqual(W.swipes, true);
      if (last) { assert.strictEqual(K.count("lose"), 1); assert(!K.on("Crown") && !K.many("Paper").length); assert.strictEqual(K.pic("Pot0"), "pot_a_happy"); } else assert.strictEqual(K.many("Mark").length, 3);
      assert(!W.sent.length); K.tap(L.BUTTON); K.step(0.1); assert(!W.sent.length, "drawn first"); K.step(0.3); await real(); assert.strictEqual(W.sent.length, 1); assert.strictEqual(K.count("send"), 1);
      const shot = W.sent[0].shot.map((v) => v.name); assert(!shot.some((x) => /^(Button|Mark|Finger|Dot)/.test(x)), "a clean picture"); if (!last) { assert(shot.includes("Ball") && shot.includes("Rays")); W.sent[0].shot.filter((v) => /^Pot/.test(v.name)).forEach((v) => assert(v.file.includes("scared"))); } assert.strictEqual(W.sent[0].final, last);
      // still here after a while: the Snap was not sent. The button comes back and sends the very same match
      if (n === 1 || last) { K.step(5.2); assert.strictEqual(K.pic("Button"), "send"); assert(!K.on("Rays")); if (last) assert.strictEqual(K.count("lose"), 1); K.tap(L.BUTTON); K.step(0.4); await real(); assert.strictEqual(W.sent.length, 2); assert.deepStrictEqual(W.sent[1].match, W.sent[0].match); }
      if (!last) { assert.strictEqual(W.sent[0].match.turn, 1 - me); W.start(); await real(); W.step(); assert.notStrictEqual(W.lens.state, "replay", "his own turn does not come back to him"); }
      assert(!W.prints.some((p) => p.startsWith("⚠️")), W.prints.join()); snap.count++;
    }
  }
  // Snap says a turn begins while the lens is still open (Simulate Turns)
  { const snap = { count: 0, vars: {} }, K = kit({ snap }); await K.wait(0.3); K.tap(L.FRIENDS); turn(K, 1); K.step(0.4); K.tap(L.BUTTON); await K.wait(0.5); snap.count = 1; K.W.start(); await K.wait(0.1); assert.strictEqual(K.W.lens.state, "replay"); assert.strictEqual(K.W.lens.me, 1); K.step(5); assert.strictEqual(K.W.lens.state, "hold"); K.W.start(); await K.wait(0.1); assert.strictEqual(K.W.lens.state, "hold", "never in the middle of a turn"); }
  // the game's own storage arrives empty: the match comes with the turn
  for (const lost of ["yes", "event", "throws"]) { const snap = { count: 0, vars: {} }; let K = kit({ snap }); await K.wait(0.4); K.tap(L.FRIENDS); turn(K, 2); K.step(0.4); K.tap(L.BUTTON); await K.wait(0.5); snap.count = 1; snap.lost = lost; K = kit({ snap }); await K.wait(0.2); K.step(0.2); assert.strictEqual(K.W.lens.state, "replay", lost); assert.strictEqual(K.W.lens.me, 1); }
  // an old match left in the game's storage does not win over the turn
  { const old = Object.assign(new Q.Match(), { turn: 1, left: [1, 63], throws: [[100, 900]] }).data, now = Object.assign(new Q.Match(), { turn: 1, left: [7, 63], throws: [[100, 900]] }).data, K = kit({ snap: { count: 1, vars: { match: JSON.stringify(old) }, turn: { match: JSON.stringify(now) } } }); await K.wait(0.3); assert.strictEqual(K.W.lens.match.left[0], 7); }
  // a slow phone: the friend's turn comes after a button was pressed. It still counts until the first ball; a new game becomes one that can be sent
  for (const [button, ball] of [[L.FRIENDS, 0], [L.ALONE, 0], [L.FRIENDS, 1], [L.ALONE, 1]]) { const m = new Q.Match(); m.begin(); m.toss(Q.opening(4)); m.toss(AWAY); m.toss(AWAY); m.end(); const K = kit({ turns: "silent", snap: { count: 1, vars: { match: JSON.stringify(m.data) } } }); K.step(3); K.tap(button); K.step(0.3); if (ball) K.miss(); K.W.start(); await K.wait(0.1); assert.strictEqual(K.W.lens.state, ball ? "hold" : "replay"); if (!ball) { K.step(6); assert.strictEqual(K.W.lens.me, 1); turn(K, 1); K.step(0.4); assert.strictEqual(K.pic("Button"), "send"); assert.strictEqual(K.count("hit_1"), 2); } }
  for (const thrown of [0, 2, 3]) { const K = kit({ turns: "silent" }); K.step(3); K.tap(L.FRIENDS); for (let i = 0; i < thrown; i++) K.miss(); K.W.start(); await K.wait(0.1); turn(K, 0); K.step(0.3); assert.strictEqual(K.pic("Button"), "send"); }
  // it begins the turn and then says nothing when it should end: after three times the two go on with this phone. A player who only took the picture again keeps sending
  for (const mute of [true, false]) { const K = kit({}); await K.wait(0.4); K.tap(L.FRIENDS); turn(K, 2); K.step(0.4); K.W.mute = mute; for (let i = 0; i < 4 && K.pic("Button") === "send"; i++) { K.tap(L.BUTTON); await K.wait(0.5); K.step(5.2); assert.strictEqual(K.pic("Button"), mute && i === 2 ? "pass" : "send"); } if (mute) { K.tap(L.BUTTON); K.step(0.3); assert.strictEqual(K.W.lens.me, 1); assert.strictEqual(K.W.lens.state, "hold"); } }
  // the system took a touch away without its end: the next touch works
  { const K = kit({}); await K.wait(0.4); K.tap(L.FRIENDS); K.W.touch("Start", 540, 1330, 7); K.step(0.2); K.hit(); assert.strictEqual(K.count("hit_1"), 1); }
  // one phone for two: no component, one that says nothing, or one that fails in the first turn, at its end, or while storing
  for (const how of ["none", "silent", "early", "during", "at the end", "sent", "refuse"]) for (const h of [[3, 3, 3, 3], [3, 1, 3], [0, 3, 0, 3], [2, 2, 2, 2]]) {
    const K = kit({ turns: how === "none" || how === "silent" ? how : "ok" }), { W } = K; W.meet({ x: 540, y: 620, wide: 340 }); if (how === "early") W.error(); await real(); K.step(0.4); if (how === "silent") { assert(!K.on("Alone")); K.step(2.5); } assert(K.on("Alone")); K.tap(L.FRIENDS); W.refuse = how === "refuse";
    for (let n = 0; n < h.length; n++) { assert.strictEqual(W.lens.state, "hold", how); assert.strictEqual(W.lens.me, n % 2); K.many("Pot").forEach((v) => assert(v.file.includes("pot_" + "ba"[n % 2]))); if (how === "during" && !n) { K.hit(); W.error(); for (let i = 1; i < 3; i++) i < h[0] ? K.hit() : K.miss(); } else turn(K, h[n]);
      const left = [...W.lens.match.left]; if (n < h.length - 1 && W.lens.state === "turnEnd") { K.step(0.3); if (how === "at the end" && !n) { W.error(); K.step(0.1); } if ((how === "sent" || how === "refuse") && !n) { assert.strictEqual(K.pic("Button"), "send"); K.tap(L.BUTTON); K.step(0.4); if (how === "sent") W.error(); await real(); K.step(0.3); }
        assert.strictEqual(K.pic("Button"), "pass", how); K.tap(L.BUTTON); K.step(0.3); assert.deepStrictEqual(W.lens.match.left, left, "goes on from the same place"); } }
    const r = W.lens.match.result; if (h[0] === 3 && h[1] === 3) { assert.strictEqual(r, Q.DRAW); assert.strictEqual(K.count("draw"), 1); assert.strictEqual(K.pic("Pot0"), "pot_a_happy"); assert.strictEqual(K.pic("Pot1"), "pot_b_happy"); } else if (h.length === 3) { assert.strictEqual(r, 0); assert.strictEqual(K.count("win"), 1); } else if (h[0] === 0) { assert.strictEqual(r, 1); assert.strictEqual(K.count("win"), 1); assert.strictEqual(K.pic("Pot0"), "pot_b_happy"); } else { assert.strictEqual(W.lens.state, "turnEnd"); continue; }
    K.step(1.3); assert.strictEqual(K.pic("Button"), "again"); K.tap(L.BUTTON); K.step(0.3); assert.strictEqual(W.lens.state, "hold"); assert.deepStrictEqual(W.lens.match.left, [63, 63]); }
  // an error far from the friend, in a later turn: first the button again, then one phone
  { const snap = { count: 1, vars: { match: JSON.stringify(Object.assign(new Q.Match(), { turn: 1, throws: [[100, 900]] }).data) } }, K = kit({ snap }); await K.wait(0.3); K.step(0.3); K.tap(L.BUTTON); K.step(0.3); turn(K, 0); K.step(0.3); K.W.refuse = true; K.tap(L.BUTTON); await K.wait(0.4); assert.strictEqual(K.pic("Button"), "send"); K.step(0.3); K.tap(L.BUTTON); await K.wait(0.4); assert.strictEqual(K.pic("Button"), "pass"); }
  // a turn without a whole match is a new game
  for (const bad of [undefined, "", "{}", "[1]", '{"left":[99,1],"turn":0,"throws":[],"before":63,"result":-1}', '{"left":[1,1],"turn":0,"throws":[[null,2]],"before":63,"result":-1}', '{"left":[1,1],"turn":2,"throws":[],"before":63,"result":-1}']) { assert.strictEqual(read(bad), null); const K = kit({ snap: { count: 3, vars: { match: bad } } }); await K.wait(0.4); assert(K.on("Alone")); }
  // alone: the pots move, a miss costs a ball, new sets come, the record stays on the phone
  const store = {}; for (const [goal, record] of [[8, true], [3, false], [8, false], [9, true]]) { const K = kit({ store, numbers: true }), { W } = K, m = () => W.lens.solo; await K.wait(0.4); K.tap(L.ALONE); assert(!K.on("Side0") && K.on("SoloBar")); assert.strictEqual(K.many("Life").length, 3);
    const lead = (id) => { const s = Object.assign(new Q.Solo(), m()); for (let i = 0; i < 19; i++) s.step(1 / 30); return Q.opening(id, s.dx); }; let guard = 0; while (m().score < goal) { assert(guard++ < 30); const was = m().score; K.shoot(lead(K.pot()), was % 2 ? 1.05 : 1.6); assert.strictEqual(m().score, was + 1, "the throw ahead of the pots"); assert.strictEqual(K.many("Arrow").length, was + 1 >= 2 ? 2 : 0); K.safe(); } if (goal > 6) assert.strictEqual(K.count("refill"), 1);
    if (W.lens.state === "after") K.step(0.6); for (let i = 0; i < 3; i++) { K.miss(); if (i < 2) assert.strictEqual(m().lives, 2 - i); } assert.strictEqual(W.lens.state, "result"); K.step(1.2); assert.strictEqual(K.count("record"), record ? 1 : 0); assert.strictEqual(K.count("lose"), record ? 0 : 1); assert.strictEqual(K.on("Crown"), record); assert.strictEqual(K.pic("Digit0"), "num_" + goal); assert.strictEqual(store["cup-toss-best"], goal === 9 ? 9 : 8); K.safe(); K.tap(L.BUTTON); K.step(0.3); assert(m().score === 0 && W.lens.state === "hold"); assert(!W.sent.length); assert(!W.prints.length, W.prints.join()); }
  // quick fingers: the next throw as soon as the ball is back, also when it needs a new set
  { const K = kit({}), m = () => K.W.lens.solo; await K.wait(0.4); K.tap(L.ALONE); K.hit(1.05); K.hit(1.05); assert.strictEqual(m().score, 2); assert.strictEqual(K.count("throw"), 2); m().left = 1; const s = Object.assign(new Q.Solo(), m()); for (let i = 0; i < 19; i++) s.step(1 / 30); K.shoot(Q.opening(0, s.dx), 1.05); assert.strictEqual(m().left, 0); K.miss(0.2); assert.strictEqual(K.count("refill"), 1); assert.strictEqual(K.many("Pot").length, 6); assert.strictEqual(K.W.lens.state, "fly"); }
  console.log("all good");
})().catch((e) => { console.error(e); process.exit(1); });
