// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL JuiceStraw.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, landmarks = true } = {}) {
  const W = { now: 0, events: {}, touch: { touchBlocking: false, exceptions: {} }, sounds: [], prints: [], objects: [], aspect };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; W.objects.push(this); }
    setParent(p) { this.parent = p; }
    getParent() { return this.parent; }
    getComponent(t) { return this.comps[t] || null; }
    createComponent(t) {
      const c = { enabled: true, getSceneObject: () => this };
      let o = 0;
      c.getRenderOrder = () => o; c.setRenderOrder = (n) => { o = n; };
      if (t === "Component.Image") {
        let m = null;
        Object.defineProperty(c, "mainMaterial", { get: () => m, set: (v) => { m = v; } });
        Object.defineProperty(c, "mainPass", { get: () => m.mainPass });
      }
      if (t === "Component.AudioComponent") {
        let from = -1, loops = 1;
        c.isPlaying = () => from >= 0 && (loops < 0 || W.now - from < 0.1);
        c.stop = () => { from = -1; }; c.play = (n) => { loops = n; from = W.now; W.sounds.push(path.basename(c.audioTrack.file, ".wav")); };
      }
      return (this.comps[t] = c);
    }
  }
  const ortho = new Obj("Orthographic Camera");
  Object.defineProperty(ortho.createComponent("Component.Camera"), "aspect", { get: () => W.aspect });
  // the player: middle of the face, ear to ear, lean, mouth 0..1, in stage pixels. null = nobody
  W.f = null;
  const spin = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const inFace = (x, y) => { const p = spin(x * W.f.w, y * W.f.w, W.f.deg || 0); return toScreen(W.f.x + p[0], W.f.y + p[1]); };
  const main = new Obj("Camera Object"); main.createComponent("Component.Camera").worldSpaceToScreenSpace = (p) => !W.f ? { x: NaN, y: NaN } : inFace(p.x / 15, 0.6 - p.y / 15 - p.z / 60); // the Head Binding is this much below the eyes in Lens Studio
  const head = new Obj("Head Binding"), listeners = []; head.setParent(main);
  head.createComponent("Component.Head").onLandmarksUpdate = { add: (cb) => listeners.push(cb) };
// eyes, mouth and chin where they are on the drawn player (see hero() in lib.cjs), the other points around the face
  const UNIT = 0.348, marks = () => [...Array(93)].map((_, i) => {
    const a = (i * 2 * Math.PI) / 92, eye = i >= 36 && i < 48, m = { 48: [-0.3, 1], 54: [0.3, 1], 51: [0, 0.9], 57: [0, 1.1], 8: [0, 1.57] }[i];
    if (eye) { const s = i < 42 ? -1 : 1, q = ((i % 6) * Math.PI) / 3; return inFace((s * 0.55 + 0.15 * Math.cos(q)) * UNIT, 0.06 * Math.sin(q) * UNIT); }
    return m ? inFace(m[0] * UNIT, m[1] * UNIT) : inFace(-0.5 * Math.cos(a), 0.2 - 0.35 * Math.sin(a));
  });
  head.getTransform = () => ({ getWorldTransform: () => ({ multiplyPoint: (p) => p }) });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    component: (c) => c, input: () => {}, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    scene: { createSceneObject: (n) => new Obj(n) },
    touchSystem: Object.assign(W.touch, { enableTouchBlockingException: (t, on) => { W.touch.exceptions[t] = on; } }),
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("JuiceStraw"); }
      getSceneObject() { return this.self; }
      createEvent(n) { return { bind: (cb) => { W.events[n] = cb; } }; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/JuiceStraw.js");
  delete require.cache[file];
  const lens = new (require(file).JuiceStraw)();
  Object.assign(lens, { ui, head });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => { globalThis.getTime = () => W.now; W.now += dt; if (landmarks) { if (W.frozen === undefined) W.last = W.f ? marks().map((p, i) => (i === 3 ? { x: p.x + 1e-6 * Math.sin(W.now * 99), y: p.y } : p)) : W.junk || []; for (const cb of listeners) cb(W.last); } W.events.UpdateEvent(); };
  W.meet = (f) => { W.f = f; W.fire("FaceFoundEvent"); };
  /** Turns the camera around. How Snapchat leaves the old face: "frozen" the last points go on, "silent" none, "lost" it says so */
  W.turn = (how, front) => { if (how === "lost") W.lose(); else if (how === "frozen") W.frozen = true; W.f = null; W.fire(front ? "CameraFrontEvent" : "CameraBackEvent"); };
  W.lose = () => { W.f = null; W.fire("FaceLostEvent"); };
  W.down = (x, y, id = 0) => W.fire("TouchStartEvent", { getTouchId: () => id, getTouchPosition: () => toScreen(x, y) });
  W.move = (x, y, id = 0) => W.fire("TouchMoveEvent", { getTouchId: () => id, getTouchPosition: () => toScreen(x, y) });
  W.up = (id = 0) => W.fire("TouchEndEvent", { getTouchId: () => id });
  W.fire = (n, e) => W.events[n] && W.events[n](e);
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
    return { name: o.name, ...rect(o), deg: q ? (-q.rad * 180) / Math.PI : 0, tint: i.mainPass.baseColor, order: i.getRenderOrder(), file: i.mainPass.baseTex.file, tex: i.mainPass.baseTex };
  }).sort((p, q) => p.order - q.order);
  return W;
};
