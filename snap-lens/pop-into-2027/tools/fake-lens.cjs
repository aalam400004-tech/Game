// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL PopInto2027.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, numbers = false, background = null, fallback = false, testLeft = 0, store = {} } = {}) {
  const W = { now: 0, layers: 0, events: {}, sounds: [], prints: [], objects: [], stops: [], swipes: null, faces: [null], aspect, store };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; W.objects.push(this); }
    setParent(p) { this.parent = p; }
    getParent() { return this.parent; }
    getTransform() { return { setWorldPosition: (p) => { this.at = p; }, getWorldPosition: () => new vec3(0, 0, -45), getWorldRotation: () => null, setWorldRotation: () => {}, getInvertedWorldTransform: () => ({ multiplyPoint: (p) => p }) }; }
    getComponent(t) { return this.comps[t] || null; }
    createComponent(t) {
      const c = { enabled: true, getSceneObject: () => this, getTransform: () => this.getTransform() };
      let o = 0;
      c.getRenderOrder = () => o; c.setRenderOrder = (n) => { o = n; };
      if (t === "Component.Text") { c.textFill = {}; c.outlineSettings = { fill: {} }; }
      if (t === "Component.Image") {
        let m = null;
        Object.defineProperty(c, "mainMaterial", { get: () => m, set: (v) => { m = v; } });
        Object.defineProperty(c, "mainPass", { get: () => m.mainPass });
      }
      if (t === ST) c.localPointToWorldPoint = (p) => { const r = rect(this), x = r.l + ((p.x + 1) / 2) * (r.r - r.l), y = r.t + ((1 - p.y) / 2) * (r.b - r.t); return new vec3((x - 0.5) * 20 * W.aspect, (0.5 - y) * 20, -1); };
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
  ortho.comps["Component.Camera"].renderOrder = 5;
  const spin = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const main = new Obj("Camera Object"); main.createComponent("Component.Camera");
  const heads = [], headOf = (o) => { const list = [], c = { faceIndex: 0, onLandmarksUpdate: { add: (cb) => list.push(cb) }, list }; heads.push(c); return (o.comps["Component.Head"] = c); };
  const head = new Obj("Head Binding"); head.setParent(main); headOf(head);
  // the player: middle of the eyes (x, y), eyes to mouth (em), lean and yaw (deg, to the right on the screen), mouth 0..1, in stage pixels. null = nobody
  // mirror: the front camera, where point 36 belongs to the eye on the other side of the screen. wide: how far the corners of the mouth are out
  const marks = (f) => [...Array(93)].map((_, i) => {
    const at = (u, v) => { const p = spin(u * f.em, v * f.em, f.deg || 0); return toScreen(f.x + p[0], f.y + p[1]); }, o = f.open || 0, q = ((i % 6) * Math.PI) / 3, m = f.mirror ? -1 : 1, w = 0.38 * (1 + 0.2 * (f.smile || 0));
    if (i >= 36 && i < 48) return at(m * (i < 42 ? -0.48 : 0.48) + 0.1 * Math.cos(q), 0.05 * Math.sin(q));
    if (i < 17) { const a = Math.PI * (1 - i / 16); return at(1.12 * Math.cos(a), 0.2 + (1.4 + 0.5 * o) * Math.sin(a)); }
    if (i >= 17 && i < 27) return at((i - 21.5) * 0.15, -0.35 - 0.11 * (f.brow || 0));
    if (i === 30) return at((f.turn || 0) * 0.96, 0.4); // the tip of the nose: turn in eye-to-eye distances
    if (i === 48 || i === 54) return at(i === 48 ? -w : w, 1);
    return at(0, i === 57 ? 1.18 + o : i === 51 ? 0.82 : i === 62 ? 1 - 0.2 * o : i === 66 ? 1 + 0.8 * o : 0.5);
  });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    touchSystem: { touchBlocking: false, enableTouchBlockingException: (n, on) => { W.swipes = on; } },
    component: (c) => c, input: (a) => (typeof a === "string" ? () => {} : undefined), allowUndefined: () => {}, persistentStorageSystem: { store: { getInt: (k) => store[k] || 0, putInt: (k, v) => { store[k] = v; }, getString: (k) => store[k] || "", putString: (k, v) => { store[k] = v; } } }, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distance(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    LayerSet: { makeUnique: () => ({ unique: ++W.layers }) }, HorizontalAlignment: {}, VerticalAlignment: {}, HorizontalOverflow: {}, VerticalOverflow: {}, MeshTopology: { Triangles: 0 }, MeshIndexType: { UInt16: 1 },
    MeshBuilder: class { // keeps what was given to it at the last updateMesh()
      constructor(layout) { this.size = layout.reduce((s, l) => s + l.components, 0); this.v = []; this.i = []; this.mesh = { v: [], i: [], size: this.size }; }
      getMesh() { return this.mesh; } getVerticesCount() { return this.v.length / this.size; } getIndicesCount() { return this.i.length; }
      appendVerticesInterleaved(v) { if (v.length % this.size) throw new Error("layout"); for (const x of v) { if (!Number.isFinite(x)) throw new Error("not a number"); this.v.push(x); } }
      appendIndices(i) { for (const x of i) this.i.push(x); }
      eraseVertices(a, b) { if (b <= a) throw new Error("Wrong parameters"); this.v.splice(a * this.size, (b - a) * this.size); } eraseIndices(a, b) { if (b <= a) throw new Error("Wrong parameters"); this.i.splice(a, b - a); }
      updateMesh() { const n = this.getVerticesCount(); if (n > 65535 || this.i.some((x) => x >= n)) throw new Error("bad index"); this.mesh.v = this.v.slice(); this.mesh.i = this.i.slice(); }
    },
    scene: { createSceneObject: (n) => new Obj(n) },
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("PopInto2027"); }
      getSceneObject() { return this.self; }
      createEvent(n) { const e = { faceIndex: 0, bind: (cb) => { (W.events[n] = W.events[n] || []).push({ e, cb }); } }; return e; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/PopInto2027.js");
  delete require.cache[file];
  const lens = new (require(file).PopInto2027)();
  Object.assign(lens, { ui, head, numbers, font: {}, background, arabicFallback: fallback, testLeft });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => {
    globalThis.getTime = () => W.now; W.now += dt;
    for (const h of heads) for (const cb of h.list) cb(W.old = W.frozen ? W.old : W.faces[h.faceIndex] ? marks(W.faces[h.faceIndex]) : W.junk || []);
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
  /** The meshes on the screen: triangles in screen fractions from the top left, colour, order */
  W.meshes = () => W.objects.filter((o) => on(o) && o.comps["Component.RenderMeshVisual"]).map((o) => {
    const c = o.comps["Component.RenderMeshVisual"], m = c.mesh, at = (k) => [m.v[k * m.size] / (20 * W.aspect) + 0.5, 0.5 - m.v[k * m.size + 1] / 20], tris = []; for (let k = 0; k < m.i.length; k += 3) tris.push(Object.assign([m.i[k], m.i[k + 1], m.i[k + 2]].map(at), { uv: [m.i[k], m.i[k + 1], m.i[k + 2]].map((q) => [m.v[q * m.size + 3], m.v[q * m.size + 4]]) }));
    return { name: o.name, tris, layer: o.layer, file: c.mainMaterial.mainPass.baseTex.file, color: c.mainMaterial.mainPass.baseColor, order: c.getRenderOrder() };
  }).filter((m) => m.tris.length);
  /** What is on screen now, back to front. */
  W.visible = () => W.objects.filter((o) => o !== ui && on(o) && o.comps["Component.Image"]).map((o) => {
    const i = o.comps["Component.Image"];
    const q = o.comps[ST].rotation; // Lens Studio turns counterclockwise about +z, CSS clockwise
    return { name: o.name, layer: o.layer, ...rect(o), deg: q ? (-q.rad * 180) / Math.PI : 0, tint: i.mainPass.baseColor, order: i.getRenderOrder(), file: i.mainPass.baseTex.file, color: i.mainPass.baseColor, tex: i.mainPass.baseTex };
  }).sort((p, q) => p.order - q.order);
  W.text = (name = "Name") => { const o = W.objects.find((q) => q.name === name); return o && on(o) ? { ...rect(o), text: o.comps["Component.Text"].text, size: o.comps["Component.Text"].size, order: o.comps["Component.Text"].getRenderOrder() } : null; };
  W.fire("OnStartEvent");
  return W;
};
