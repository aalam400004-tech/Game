// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL SneakyLegs.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs");
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });
const ST = "Component.ScreenTransform";

exports.boot = function boot(buildDir, { aspect = 9 / 16, demo = false, face = { file: "face", getWidth: () => 256, getHeight: () => 256 }, music = 1 } = {}) {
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
      if (t === "Component.Text") { c.textFill = {}; c.outlineSettings = { fill: {} }; }
      if (t === "Component.AudioComponent") {
        // music: how fast the player really runs (1 = exactly like our clock), 0 = it reports no position
        let from = -1; const len = 24;
        c.isPlaying = () => from >= 0 && W.now - from < (path.basename(c.audioTrack.file) === "music.wav" ? len : 0.1);
        c.stop = () => { from = -1; }; c.play = () => { from = W.now; W.sounds.push(path.basename(c.audioTrack.file, ".wav")); };
        Object.defineProperty(c, "position", { get: () => ((W.now - from) * music) % 8 });
      }
      return (this.comps[t] = c);
    }
  }
  const ortho = new Obj("Orthographic Camera");
  Object.defineProperty(ortho.createComponent("Component.Camera"), "aspect", { get: () => W.aspect });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();
  Object.assign(globalThis, {
    component: (c) => c, input: () => {}, hint: () => () => {}, vec4: V4, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }, quat: { angleAxis: (rad, axis) => ({ rad: rad * axis.z }) },
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    HorizontalAlignment: { Left: "flex-start", Center: "center", Right: "flex-end" }, VerticalAlignment: {}, HorizontalOverflow: {}, VerticalOverflow: {},
    scene: { createSceneObject: (n) => new Obj(n) },
    touchSystem: Object.assign(W.touch, { enableTouchBlockingException: (t, on) => { W.touch.exceptions[t] = on; } }),
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!fs.existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("SneakyLegs"); }
      getSceneObject() { return this.self; }
      createEvent(n) { return { bind: (cb) => { W.events[n] = cb; } }; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/SneakyLegs.js");
  delete require.cache[file];
  const lens = new (require(file).SneakyLegs)();
  Object.assign(lens, { ui, face, demo, faceZoom: 1, faceUp: 0, audioDelay: 0 });
  lens.onAwake();
  W.lens = lens;
  W.step = (dt = 1 / 30) => { globalThis.getTime = () => W.now; W.now += dt; W.events.UpdateEvent(); };
  W.fire = (n, e) => W.events[n](e);
  /** A finger goes down at stage design pixels. */
  W.tap = (x, y) => {
    const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0;
    const wide = Math.max(1080, 1920 * W.aspect);
    W.fire("TouchStartEvent", { getTouchPosition: () => ({ x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }) });
  };
  W.tapBox = (b) => W.tap(b.x + b.w / 2, b.y + b.h / 2);
  const rect = (o) => { // screen fractions from the top-left, through all parents
    const a = o.comps[ST].anchors, P = o.parent && o.parent.comps[ST] ? rect(o.parent) : { l: 0, r: 1, t: 0, b: 1 };
    const X = (v) => P.l + ((v + 1) / 2) * (P.r - P.l), Y = (v) => P.t + ((1 - v) / 2) * (P.b - P.t);
    return { l: X(a.l), r: X(a.r), t: Y(a.t), b: Y(a.b) };
  };
  const on = (o) => !o || (o.enabled && on(o.parent));
  /** What is on screen now, back to front. */
  W.visible = () => W.objects.filter((o) => o !== ui && on(o) && (o.comps["Component.Image"] || o.comps["Component.Text"])).map((o) => {
    const i = o.comps["Component.Image"], t = o.comps["Component.Text"];
    const q = o.comps[ST].rotation; // Lens Studio turns counterclockwise about +z, CSS clockwise
    return { name: o.name, ...rect(o), deg: q ? (-q.rad * 180) / Math.PI : 0, tint: i && i.mainPass.baseColor, outline: t && t.outlineSettings, order: (i || t).getRenderOrder(), file: i && i.mainPass.baseTex.file, text: t && t.text, size: t && t.size, align: t && t.horizontalAlignment, color: t && t.textFill.color };
  }).sort((p, q) => p.order - q.order);
  return W;
};
