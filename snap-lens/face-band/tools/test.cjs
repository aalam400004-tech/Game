// node tools/test.cjs <build dir>   (build dir = output of: tsc -p tools/tsconfig.json --outDir <dir>)
// Tests the pure logic (Music.ts) and the safe-zone layout (Layout.ts).
const path = require("path");
const fs = require("fs");
const assert = require("assert");
const dir = path.resolve(process.argv[2], "Assets/Scripts");
const M = require(path.join(dir, "Music.js"));
const L = require(path.join(dir, "Layout.js"));
const root = path.resolve(__dirname, "..");

// ---------- bell notes: always pentatonic, never repeat, stay in range, walk the whole scale ----------
{
  const r = M.rng(42);
  let n = 2;
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const m = M.nextNote(n, r);
    assert(m >= 0 && m < M.BELL_NOTES.length, "note out of range " + m);
    assert(m !== n, "same note twice");
    assert(Math.abs(m - n) <= 2, "jump too big");
    seen.add(m);
    n = m;
  }
  assert.strictEqual(seen.size, M.BELL_NOTES.length, "uses every note");
  assert.deepStrictEqual(M.BELL_NOTES, ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"]); // no F, no B -> pentatonic
  assert.strictEqual(M.nextNote(0, () => 0), 1); // edge: wants -2 from 0 -> falls back
  console.log("bell notes ok");
}

// ---------- combo ----------
{
  const c = new M.Combo();
  assert.strictEqual(c.hit(0), 1);
  assert.strictEqual(c.shown(0.1), 0); // 1 hit = nothing shown
  assert.strictEqual(c.hit(0.5), 2);
  assert.strictEqual(c.hit(1.2), 3);
  assert.strictEqual(c.shown(1.5), 3);
  assert.strictEqual(c.shown(3.0), 0); // stopped -> back to 0
  assert.strictEqual(c.hit(3.1), 1);
  // only real face moves count (bug: Demo / loop playback pushed it to x49)
  assert.strictEqual(M.countsForCombo("face"), true);
  assert.strictEqual(M.countsForCombo("demo"), false);
  assert.strictEqual(M.countsForCombo("loop"), false);
  const src = fs.readFileSync(path.join(root, "Assets/Scripts/FaceBand.ts"), "utf8");
  assert.strictEqual((src.match(/this\.combo\.hit\(/g) || []).length, 1, "combo.hit only in live()");
  assert(/if \(countsForCombo\(src\)\) \{\s*const c = this\.combo\.hit/.test(src), "combo.hit guarded by countsForCombo");
  assert(/this\.live\(pattern\[[^\]]+\], "demo"\)/.test(src), "demo hits are tagged demo");
  const replay = src.slice(src.indexOf("private replay("), src.indexOf("private take("));
  assert(!/combo|live\(/.test(replay), "loop playback must not touch the combo");
  console.log("combo ok");
}

// ---------- head turn: one turn = one hit ----------
{
  const d = new M.TurnDetector();
  const seq = [0, 0.1, 0.2, 0.35, 0.5, 0.45, 0.32, 0.2, 0.1, 0.0, -0.2, -0.4, -0.38, -0.1, 0.4];
  const out = seq.map((v) => d.update(v)).filter(Boolean);
  assert.deepStrictEqual(out, ["R", "L", "R"]);
  console.log("turn detector ok");
}

// ---------- looper ----------
{
  const lp = new M.Looper();
  const fps = 30;
  let ticks = [];
  const played = [];
  const run = (from, to) => {
    for (let f = Math.round(from * fps); f < Math.round(to * fps); f++) {
      const t = f / fps;
      const u = lp.update(t);
      if (u.tick >= 0) ticks.push([u.tick, t]);
      for (const n of u.play) played.push([n.inst, n.note, t]);
    }
  };
  lp.start(10);
  assert.strictEqual(lp.state, "recording");
  run(10, 11.2);
  lp.add({ inst: M.Inst.Kick, note: 0 }, 10.02); // step 0
  lp.add({ inst: M.Inst.Bell, note: 3 }, 11.26); // step 5
  run(11.2, 13.9);
  lp.add({ inst: M.Inst.Crash, note: 0 }, 13.97); // snaps to step 16 = next cycle step 0 -> must not double
  lp.add({ inst: M.Inst.Kick, note: 0 }, 10.02); // duplicate ignored
  run(13.9, 14.2);
  assert.strictEqual(lp.state, "looping");
  assert.deepStrictEqual(ticks.map((x) => x[0]), [0, 1, 2, 3], "4 metronome ticks while recording");
  // first loop cycle (14..18): kick at 14, bell at 15.25. Crash already sounded live at 13.97 -> not at 14.
  run(14.2, 18);
  const c1 = played.filter((p) => p[2] < 18);
  assert.deepStrictEqual(c1.map((p) => p[0]), [M.Inst.Kick, M.Inst.Bell], JSON.stringify(c1));
  assert(Math.abs(c1[0][2] - 14) < 0.05 && Math.abs(c1[1][2] - 15.25) < 0.05);
  assert.strictEqual(c1[1][1], 3, "bell keeps its note");
  // overdub during loop: hat at 16.5 (step 10) plays from the next cycle only
  lp.add({ inst: M.Inst.Hat, note: 0 }, 16.52);
  run(18, 22);
  const c2 = played.filter((p) => p[2] >= 18 && p[2] < 22).map((p) => p[0]);
  assert.deepStrictEqual(c2, [M.Inst.Kick, M.Inst.Crash, M.Inst.Bell, M.Inst.Hat], JSON.stringify(c2));
  assert(Math.abs(lp.progress(20) - 0.5) < 1e-9 && lp.beat(20) === 2);
  // tap again -> wiped and recording again
  lp.start(22.3);
  assert.strictEqual(lp.events.length, 0);
  assert.strictEqual(lp.state, "recording");
  lp.clear();
  assert.strictEqual(lp.progress(23), 0);
  assert.strictEqual(lp.beat(23), -1);
  // cap
  lp.start(0);
  for (let i = 0; i < 500; i++) lp.add({ inst: i % 6, note: i % 8 }, (i % 16) * 0.25);
  assert(lp.events.length <= M.Looper.MAX_EVENTS);
  console.log("looper ok");
}

// ---------- safe zone: nothing important in the top 12% or bottom 25%, on any phone shape ----------
{
  const aspects = { "9:16": 9 / 16, "9:19.5": 9 / 19.5, "9:21": 9 / 21, "3:4 (tablet)": 3 / 4 };
  for (const [label, a] of Object.entries(aspects)) {
    for (const s of L.importantSpots()) {
      const y = s.name === "beats" ? L.beatsY(a) : s.y;
      const e = L.verticalExtent(s.x, y, s.w, s.h, a);
      assert(e.top >= L.SAFE_TOP && e.bottom <= L.SAFE_BOTTOM,
        `${s.name} outside safe zone on ${label}: ${e.top.toFixed(3)}..${e.bottom.toFixed(3)}`);
      assert(s.x - s.w / 2 >= 0 && s.x + s.w / 2 <= 1, `${s.name} off screen sideways`);
    }
    // tap on the button centre hits; a tap in the bottom 25% never does
    assert(L.hitButton(L.BUTTON.x, L.BUTTON.y, a));
    for (let y = L.SAFE_BOTTOM; y <= 1; y += 0.01) for (let x = 0; x <= 1; x += 0.02) assert(!L.hitButton(x, y, a));
    for (let y = 0; y <= L.SAFE_TOP; y += 0.01) for (let x = 0; x <= 1; x += 0.02) assert(!L.hitButton(x, y, a));
    // bursts (default face) stay on screen
    const P = L.defaultFacePoints(a, 1);
    for (const k of ["forehead", "mouth", "lips", "cheekL", "cheekR"]) assert(P[k].x > 0 && P[k].x < 1 && P[k].y > 0 && P[k].y < 1, k);
  }
  // kick burst: its biggest ring (0.6 face widths) starts fully above the eye line, then flies up
  for (const a of Object.values(aspects)) {
    const P = L.defaultFacePoints(a, 1);
    assert(P.forehead.y + 0.3 * P.faceW * a < L.FACE_DEFAULT.y - 0.02, "kick ring overlaps the eyes");
  }
  // anchors math: full-width spot spans -1..1
  const f = L.anchorsFor(0.5, 0.5, 1, 1, 9 / 16);
  assert(Math.abs(f.l + 1) < 1e-9 && Math.abs(f.r - 1) < 1e-9 && Math.abs(f.t - 9 / 16) < 1e-9);
  console.log("safe zone ok");
}

// ---------- bursts: big and clear, but never over the eyes; everything fades out ----------
{
  const F = require(path.join(dir, "Fx.js"));
  for (const a of [9 / 16, 9 / 19.5, 3 / 4]) {
    const P = L.defaultFacePoints(a, 1);
    const eye = { x: L.FACE_DEFAULT.x, y: L.FACE_DEFAULT.y, hw: P.faceW * 0.3, hh: P.faceW * 0.1 * a }; // both eyes + nose bridge
    let worst = 0;
    for (let inst = 0; inst < M.INST_COUNT; inst++) {
      for (const k of [1, 0.6]) for (const left of [true, false]) {
        const parts = F.burstParticles(inst, P, k, 1, a, left);
        assert(parts.length >= 2 && parts.length <= 10, "particle count " + parts.length);
        for (const q of parts) {
          assert(q.s1 <= P.faceW * 0.62 && q.s0 <= P.faceW * 0.62, "particle too big: covers the face");
          assert.strictEqual(F.particleAt(q, q.dur + 0.01, a), null, "never ends");
          for (let dt = 0; dt < q.dur; dt += 0.02) {
            const f = F.particleAt(q, dt, a);
            if (f.alpha < 0.25) continue; // almost gone
            const r = f.size / 2;
            const inX = Math.abs(f.x - eye.x) < eye.hw + r * 0.5;
            const inY = Math.abs(f.y - eye.y) < eye.hh + r * 0.5 * a;
            assert(!(inX && inY), `inst ${inst} ${q.tex} over the eyes at ${dt.toFixed(2)}s`);
            worst = Math.max(worst, f.size);
          }
        }
      }
    }
  }
  console.log("bursts ok (none over the eyes)");
}

// ---------- every asset the script loads exists, and the lens stays small ----------
{
  const src = fs.readFileSync(path.join(root, "Assets/Scripts/FaceBand.ts"), "utf8");
  const refs = [...src.matchAll(/requireAsset\("\.\.\/([^"]+)"\)/g)].map((m) => m[1]);
  assert(refs.length === 25 + 13, "expected 38 assets, got " + refs.length);
  let total = 0;
  for (const r of refs) {
    const p = path.join(root, "Assets", r);
    assert(fs.existsSync(p), "missing " + r);
    total += fs.statSync(p).size;
  }
  for (const f of fs.readdirSync(path.join(root, "Assets/Scripts"))) total += fs.statSync(path.join(root, "Assets/Scripts", f)).size;
  console.log("assets ok:", refs.length, "files,", (total / 1024 / 1024).toFixed(2), "MB");
  assert(total < 4 * 1024 * 1024, "over 4 MB");
  // no words in the lens: every print() is a developer log, nothing builds on-screen text
  assert(!/Component\.Text/.test(src), "lens must not create Text components");
}

console.log("\nALL TESTS PASSED");
