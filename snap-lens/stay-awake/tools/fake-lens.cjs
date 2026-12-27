// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL StayAwake.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, camera = [720, 1280], photo = true, numbers = false } = {}) {
  const W = { now: 0, events: {}, sounds: [], prints: [], objects: [], stops: [], copies: 0, cuts: [], brow: 0, shut: 0, aspect };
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
  // the player: middle of the eyes (x, y), between the eyes (gap) and lean (deg), in stage pixels. null = nobody
  W.f = null;
  const spin = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const inFace = (x, y) => { const p = spin(x * W.f.gap, y * W.f.gap, W.f.deg || 0); return toScreen(W.f.x + p[0], W.f.y + p[1]); };
  // the world of this camera: stage pixels / 25, y up, at the depth that is asked for
  const main = new Obj("Camera Object"); main.createComponent("Component.Camera").screenSpaceToWorldSpace = (p, z) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return new vec3(((p.x - 0.5) * wide + 540) / 25, -(p.y * (1920 + 2 * band) - band) / 25, -z); };
  const head = new Obj("Head Binding"), listeners = []; head.setParent(main);
  head.createComponent("Component.Head").onLandmarksUpdate = { add: (cb) => listeners.push(cb) };
  // eyes, brows, mouth and chin where they are on the drawn player (see hero() in lib.cjs), in eye-to-eye distances; W.brow raises the brows
  const marks = () => [...Array(93)].map((_, i) => {
    const a = (i * 2 * Math.PI) / 92, m = { 50: [-0.07, 0.86], 52: [0.07, 0.86], 48: [-0.2, 0.914], 54: [0.2, 0.914], 51: [0, 0.86], 57: [0, 0.968], 8: [0, 1.414] }[i];
    if (i >= 36 && i < 48) { const c = i < 42 ? -0.5 : 0.5, q = ((i % 6) * Math.PI) / 3; return inFace(c + 0.13 * Math.cos(q), 0.05 * Math.sin(q)); }
    if (i >= 17 && i < 27) return inFace((i - 21.5) / 5, -0.25 - 0.14 * W.brow);
    return m ? inFace(m[0], m[1]) : inFace(-0.95 * Math.cos(a), 0.2 - Math.sin(a));
  });
  const weights = [], faceMesh = { control: { onExpressionWeightsUpdate: { add: (cb) => weights.push(cb) } } };
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  // the camera: a picture with a size. A copy remembers where the player was
  const texture = (w, h, more) => ({ getWidth: () => w, getHeight: () => h, control: { getPixels: (x, y, cw, ch, px) => { if (x < 0 || y < 0 || x + cw > w || y + ch > h || px.length !== cw * ch * 4) throw new Error("pixels outside"); W.cuts.push({ x: x / w, y: 1 - (y + ch) / h, w: cw / w, h: ch / h }); }, setPixels: () => {} }, ...more });
  const cameraTex = { copyFrame: () => { if (!photo) throw new Error("no copy"); W.copies++; return texture(camera[0], camera[1], { still: { f: W.f, brow: W.brow, shut: W.shut } }); } };
  Object.assign(globalThis, {
    ProceduralTextureProvider: { createFromTexture: (t) => texture(t.getWidth(), t.getHeight(), { still: t.still }), createWithFormat: (w, h) => texture(w, h, { cut: true }) }, TextureFormat: { RGBA8Unorm: 1 },
    touchSystem: { touchBlocking: false, enableTouchBlockingException: () => {} },
    component: (c) => c, input: () => {}, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distance(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    scene: { createSceneObject: (n) => new Obj(n) },
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("StayAwake"); }
      getSceneObject() { return this.self; }
      createEvent(n) { return { bind: (cb) => { W.events[n] = cb; } }; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/StayAwake.js");
  delete require.cache[file];
  const lens = new (require(file).StayAwake)();
  Object.assign(lens, { ui, head, faceMesh, cameraTex, numbers });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => {
    globalThis.getTime = () => W.now; W.now += dt;
    for (const cb of listeners) cb(W.f ? marks() : W.junk || []);
    if (W.f) for (const cb of weights) cb({ names: ["EyeBlinkLeft", "EyeBlinkRight", "BrowsUpLeft", "BrowsUpRight"], values: [0.08 + 0.84 * W.shut, 0.1 + 0.84 * W.shut, 0.16 + 0.34 * W.brow, 0.2 + 0.34 * W.brow] });
    W.events.UpdateEvent();
  };
  W.meet = (f) => { W.f = f; W.fire("FaceFoundEvent"); };
  W.lose = () => { W.f = null; W.fire("FaceLostEvent"); };
  W.fire = (n, e) => W.events[n] && W.events[n](e);
  W.touch = (x, y) => W.fire("TouchStartEvent", { getTouchPosition: () => toScreen(x, y) });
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
  return W;
};
