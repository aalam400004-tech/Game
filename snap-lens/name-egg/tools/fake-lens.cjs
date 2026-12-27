// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL NameEgg.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, numbers = false, tracking = false, clock = "wav", fallback = false } = {}) {
  const W = { now: 0, events: {}, sounds: [], prints: [], objects: [], stops: [], swipes: null, faces: [null], aspect, shoulder: null, drift: 1 };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; W.objects.push(this); }
    setParent(p) { this.parent = p; }
    getParent() { return this.parent; }
    getChildrenCount() { return W.objects.filter((o) => o.parent === this).length; }
    getChild(i) { return W.objects.filter((o) => o.parent === this)[i]; }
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
      if (t === "Component.Text") c.textFill = {};
      if (t === "Component.AudioComponent") {
        let from = -1, loops = 1;
        c.isPlaying = () => from >= 0 && (loops < 0 || W.now - from < 1);
        // where the sound is; its own clock may run a little faster or slower than the frames
        Object.defineProperty(c, "position", { get: () => (clock === "none" ? 0 : ((W.now - from) * W.drift) % 4) });
        c.stop = () => { from = -1; W.stops.push(path.basename(c.audioTrack.file, ".wav")); }; c.play = (n) => { loops = n; from = W.now; W.sounds.push(path.basename(c.audioTrack.file, ".wav")); };
      }
      return (this.comps[t] = c);
    }
  }
  const ortho = new Obj("Orthographic Camera");
  Object.defineProperty(ortho.createComponent("Component.Camera"), "aspect", { get: () => W.aspect });
  // the players: middle of the eyes (x, y), eyes to mouth (em), lean (deg) and mouth 0..1, in stage pixels. null = nobody
  const spin = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const main = new Obj("Camera Object"); main.createComponent("Component.Camera");
  const heads = [], headOf = (o) => { const list = [], c = { faceIndex: 0, onLandmarksUpdate: { add: (cb) => list.push(cb) }, list }; heads.push(c); return (o.comps["Component.Head"] = c); };
  const head = new Obj("Head Binding"); head.setParent(main); headOf(head);
  const marks = (f) => [...Array(93)].map((_, i) => {
    const at = (u, v) => { const p = spin(u * f.em, v * f.em, f.deg || 0); return toScreen(f.x + p[0], f.y + p[1]); }, o = 0.2 * (f.mouth || 0), a = (i * 2 * Math.PI) / 92;
    if (i >= 36 && i < 48) { const q = ((i % 6) * Math.PI) / 3; return at((i < 42 ? -0.48 : 0.48) + 0.13 * Math.cos(q), 0.05 * Math.sin(q)); }
    if (i === 48 || i === 54) return at(i === 48 ? -0.4 : 0.4, 1);
    if (i >= 49 && i < 60) return at(0, i < 54 ? 0.92 - o : 1.08 + o);
    if (i >= 60 && i < 68) return at(0, i < 64 ? 1 - o : 1 + o);
    return at(-0.95 * Math.cos(a), 0.2 - Math.sin(a));
  });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    touchSystem: { touchBlocking: false, enableTouchBlockingException: (n, on) => { W.swipes = on; } },
    component: (c) => c, input: () => {}, allowUndefined: () => {}, HorizontalAlignment: {}, VerticalAlignment: {}, HorizontalOverflow: {}, VerticalOverflow: {}, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distance(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    scene: { createSceneObject: (n) => new Obj(n) },
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("NameEgg"); }
      getSceneObject() { return this.self; }
      createEvent(n) { const e = { faceIndex: 0, bind: (cb) => { (W.events[n] = W.events[n] || []).push({ e, cb }); } }; return e; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/NameEgg.js");
  delete require.cache[file];
  const lens = new (require(file).NameEgg)();
  // Snap's Shoulder tracking: the component sits on an object inside the one in the slot
  let shoulder;
  if (tracking) { shoulder = new Obj("Shoulder"); const o = new Obj("Tracked"); o.setParent(shoulder); o.createComponent("Component.ObjectTracking").isTracking = () => !!W.shoulder; o.createComponent(ST).localPointToScreenPoint = () => toScreen(...W.shoulder); }
  Object.assign(lens, { ui, head, numbers, shoulder, font: {}, arabicFallback: fallback });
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
  /** The name on the screen: its words, size and middle, or null. */
  W.text = () => { const o = W.objects.find((q) => q.name === "Name"); return on(o) ? { ...rect(o), text: o.comps["Component.Text"].text, size: o.comps["Component.Text"].size } : null; };
  return W;
};
