// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL CupToss.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, numbers = false, turns = "ok", snap = { count: 0, vars: {} }, store = {} } = {}) {
  const W = { now: 0, events: {}, sounds: [], prints: [], objects: [], stops: [], swipes: null, faces: [null], aspect, snap, store, sent: [] };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; W.objects.push(this); }
    setParent(p) { this.parent = p; }
    getParent() { return this.parent; }
    getTransform() { return { setWorldPosition: (p) => { this.at = p; }, getWorldPosition: () => new vec3(0, 0, -45), getInvertedWorldTransform: () => ({ multiplyPoint: (p) => p }) }; }
    getComponent(t) { return this.comps[t] || null; }
    createComponent(t) {
      const c = { enabled: true, getSceneObject: () => this, getTransform: () => this.getTransform() };
      let o = 0;
      c.getRenderOrder = () => o; c.setRenderOrder = (n) => { o = n; };
      if (t === "Component.Image") {
        let m = null;
        Object.defineProperty(c, "mainMaterial", { get: () => m, set: (v) => { m = v; } });
        Object.defineProperty(c, "mainPass", { get: () => m.mainPass });
      }
      if (t === "Component.AudioComponent") {
        let from = -1, loops = 1;
        c.isPlaying = () => from >= 0 && (loops < 0 || W.now - from < 1);
        c.stop = () => { from = -1; W.stops.push(path.basename(c.audioTrack.file, ".wav")); }; c.play = (n) => { loops = n; from = W.now; W.sounds.push(path.basename(c.audioTrack.file, ".wav")); };
      }
      return (this.comps[t] = c);
    }
  }
  const ortho = new Obj("Orthographic Camera");
  Object.defineProperty(ortho.createComponent("Component.Camera"), "aspect", { get: () => W.aspect });
  const spin = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const main = new Obj("Camera Object"); main.createComponent("Component.Camera");
  const heads = [], headOf = (o) => { const list = [], c = { faceIndex: 0, onLandmarksUpdate: { add: (cb) => list.push(cb) }, list }; heads.push(c); return (o.comps["Component.Head"] = c); };
  const head = new Obj("Head Binding"); head.setParent(main); headOf(head);
  // the player: middle of the eyes (x, y), side to side of the jaw (wide), lean (deg), in stage pixels. null = nobody
  const marks = (f) => [...Array(93)].map((_, i) => {
    const at = (u, v) => { const p = spin(u * f.wide, v * f.wide, f.deg || 0); return toScreen(f.x + p[0], f.y + p[1]); }, q = ((i % 6) * Math.PI) / 3;
    if (i <= 16) { const a = (i * Math.PI) / 16; return at(-0.5 * Math.cos(a), 0.8 * Math.sin(a)); }
    if (i >= 36 && i < 48) return at((i < 42 ? -0.18 : 0.18) + 0.05 * Math.cos(q), 0.02 * Math.sin(q));
    return at(0.2 * Math.cos(i), 0.3 + 0.1 * Math.sin(i));
  });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    touchSystem: { touchBlocking: false, enableTouchBlockingException: (n, on) => { W.swipes = on; } },
    component: (c) => c, input: (a) => (typeof a === "string" ? () => {} : undefined), allowUndefined: () => {}, persistentStorageSystem: { store: { getInt: (k) => store[k] || 0, putInt: (k, v) => { store[k] = v; } } }, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distance(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    scene: { createSceneObject: (n) => new Obj(n) },
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("CupToss"); }
      getSceneObject() { return this.self; }
      createEvent(n) { const e = { faceIndex: 0, bind: (cb) => { (W.events[n] = W.events[n] || []).push({ e, cb }); } }; return e; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/CupToss.js");
  delete require.cache[file];
  const lens = new (require(file).CupToss)();
  // Snap's Turn Based as its page describes it. snap: what travels in the Snap. turns: "none" no component, "silent" it never says a turn began
  const on1 = {}, event = (n) => ({ add: (cb) => { on1[n] = cb; } });
  W.tb = turns === "none" ? undefined : {
    onTurnStart: event("start"), onTurnEnd: event("end"), onError: event("error"), final: false,
    getGlobalVariable: async (k) => { if (snap.lost === "throws") throw new Error("lost"); return snap.lost ? undefined : snap.vars[k]; }, setCurrentTurnVariable: (k, v) => { snap.turn = { [k]: v }; }, getPreviousTurnVariable: async (k) => (snap.turn || {})[k], setGlobalVariable: async (k, v) => { if (W.refuse) throw new Error("refused"); snap.vars[k] = JSON.parse(JSON.stringify(v)); }, setIsFinalTurn(f) { this.final = f; },
    endTurn() { if (W.mute) return; W.sent.push({ shot: W.visible(), final: this.final, match: JSON.parse(snap.vars.match) }); on1.end(); },
  };
  W.error = () => on1.error({ code: 1, description: "test" });
  W.start = () => on1.start({ currentUserIndex: snap.count % 2, turnCount: snap.count, promptDataVariables: snap.lost === "event" ? snap.turn : undefined });
  Object.assign(lens, { ui, head, numbers, turns: W.tb });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => {
    globalThis.getTime = () => W.now; W.now += dt;
    for (const h of heads) for (const cb of h.list) cb(W.faces[h.faceIndex] ? marks(W.faces[h.faceIndex]) : W.junk || []);
    W.fire("UpdateEvent");
  };
  W.fire = (n, arg, face = 0) => (W.events[n] || []).filter((x) => x.e.faceIndex === face).forEach((x) => x.cb(arg));
  W.meet = (f, i = 0) => { W.faces[i] = f; W.fire("FaceFoundEvent", null, i); };
  W.lose = (i = 0) => { W.faces[i] = null; W.fire("FaceLostEvent", null, i); };
  W.touch = (kind, x, y, id = 1) => W.fire(`Touch${kind}Event`, { getTouchPosition: () => toScreen(x, y), getTouchId: () => id });
  const rect = (o) => { // screen fractions from the top-left, through all parents
    const a = o.comps[ST].anchors, P = o.parent && o.parent.comps[ST] ? rect(o.parent) : { l: 0, r: 1, t: 0, b: 1 };
    const X = (v) => P.l + ((v + 1) / 2) * (P.r - P.l), Y = (v) => P.t + ((1 - v) / 2) * (P.b - P.t);
    return { l: X(a.l), r: X(a.r), t: Y(a.t), b: Y(a.b) };
  };
  const on = (o) => !o || (o.enabled && on(o.parent));
  /** What is on screen now, back to front. */
  W.visible = () => W.objects.filter((o) => o !== ui && on(o) && o.comps["Component.Image"]).map((o) => {
    const i = o.comps["Component.Image"];
    const q = o.comps[ST].rotation; // Lens Studio turns counterclockwise about +z, CSS clockwise
    return { name: o.name, ...rect(o), deg: q ? (-q.rad * 180) / Math.PI : 0, tint: i.mainPass.baseColor, order: i.getRenderOrder(), file: i.mainPass.baseTex.file, color: i.mainPass.baseColor, tex: i.mainPass.baseTex };
  }).sort((p, q) => p.order - q.order);
  W.fire("OnStartEvent");
  if (W.tb && turns !== "silent") W.start();
  return W;
};
