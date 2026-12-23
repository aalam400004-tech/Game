// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL PillowLaunch.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

/** The camera crop: a texture whose pixels are all skin. */
const camera = () => ({ file: "face", control: {}, getWidth: () => 256, getHeight: () => 256, copyFrame() { return this; } });
exports.boot = function boot(buildDir, { faceZoom = 1, aspect = 9 / 16, demo = false, face = camera(), cut = true } = {}) {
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
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    component: (c) => c, input: () => {}, hint: () => () => {}, vec4: V4, vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },

    TextureFormat: { RGBA8Unorm: "rgba" },
    ProceduralTextureProvider: { // cut: false = the runtime refuses
      createFromTexture: (t) => { if (!cut) throw new Error("no pixels"); W.copies = (W.copies || 0) + 1; return { ...t, control: { getPixels: (x, y, w, h, d) => d.fill(200) } }; },
      createWithFormat: (w, h) => { const o = { file: "still", getWidth: () => w, getHeight: () => h, control: { setPixels: (x, y, w2, h2, d) => { o.pixels = d; } } }; return o; },
    },
    scene: { createSceneObject: (n) => new Obj(n) },
    touchSystem: Object.assign(W.touch, { enableTouchBlockingException: (t, on) => { W.touch.exceptions[t] = on; } }),
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("PillowLaunch"); }
      getSceneObject() { return this.self; }
      createEvent(n) { return { bind: (cb) => { W.events[n] = cb; } }; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/PillowLaunch.js");
  delete require.cache[file];
  const lens = new (require(file).PillowLaunch)();
  Object.assign(lens, { ui, face, demo, faceZoom, faceUp: 0 });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => { globalThis.getTime = () => W.now; W.now += dt; W.events.UpdateEvent(); };
  W.fire = (n, e) => W.events[n](e);
  /** A finger at stage design pixels. */
  const finger = (x, y, id) => {
    const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect);
    return { getTouchId: () => id, getTouchPosition: () => ({ x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }) };
  };
  W.down = (x, y, id = 1) => W.fire("TouchStartEvent", finger(x, y, id));
  W.move = (x, y, id = 1) => W.fire("TouchMoveEvent", finger(x, y, id));
  W.up = (x, y, id = 1) => W.fire("TouchEndEvent", finger(x, y, id));
  /** Flicks up from (x, y): frames of 1/30 s, each `step` stage pixels. */
  W.flick = (step, frames = 4, x = 540, y = 1320) => {
    W.down(x, y);
    for (let i = 1; i <= frames; i++) { W.step(); W.move(x, y - i * step); }
    W.up(x, y - frames * step);
  };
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
    return { name: o.name, ...rect(o), deg: q ? (-q.rad * 180) / Math.PI : 0, tint: i.mainPass.baseColor, order: i.getRenderOrder(), file: i.mainPass.baseTex.file };
  }).sort((p, q) => p.order - q.order);
  return W;
};
