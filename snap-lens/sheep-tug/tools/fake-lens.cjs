// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the
// REAL SheepTug.ts in Node. It is not Lens Studio: it only checks our own logic and layout.
const path = require("path");

class V2 { constructor(x, y) { Object.assign(this, { x, y }); } }
class V3 {
  constructor(x, y, z) { Object.assign(this, { x, y, z }); }
  distance(o) { return Math.hypot(this.x - o.x, this.y - o.y, this.z - o.z); }
}
class V4 { constructor(x, y, z, w) { Object.assign(this, { x, y, z, w }); } }
const material = () => ({ mainPass: {}, clone: material });

/** W.pose[face index]: {x, y, z, yaw, pitch} in cm and radians, camera at 0,0,0 looking at -z. */
exports.boot = function boot(buildDir, { aspect = 9 / 16, demo = false, withHead = true } = {}) {
  const W = { now: 0, events: {}, touch: { touchBlocking: false, exceptions: {} }, sounds: [], prints: [], objects: [], pose: [0, 1].map(() => ({ x: 0, y: 0, z: -40, yaw: 0, pitch: 0 })), aspect };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; W.objects.push(this); }
    setParent(p) { this.parent = p; }
    getParent() { return this.parent; }
    getComponent(t) { return this.comps[t] || null; }
    createComponent(t) {
      const c = { type: t, enabled: true, getSceneObject: () => this };
      if (t === "Component.Image") {
        let m = null, o = 0;
        Object.defineProperty(c, "mainMaterial", { get: () => m, set: (v) => { m = v; } });
        Object.defineProperty(c, "mainPass", { get: () => m.mainPass });
        c.getRenderOrder = () => o; c.setRenderOrder = (n) => { o = n; };
      }
      if (t === "Component.AudioComponent") {
        c.isPlaying = () => false; c.stop = () => {}; c.play = () => W.sounds.push(path.basename(c.audioTrack.file, ".wav"));
      }
      return (this.comps[t] = c);
    }
    copyWholeHierarchy(o) { const c = new Obj(o.name + " copy"); c.parent = this; c.comps = { "Component.Head": { ...o.comps["Component.Head"] } }; return c; }
    getTransform() {
      return {
        getWorldPosition: () => new V3(0, 0, 0),
        getWorldTransform: () => ({
          multiplyPoint: (p) => { // pitch about x, then yaw about y, then move
            const h = W.pose[this.comps["Component.Head"].faceIndex], cp = Math.cos(h.pitch), sp = Math.sin(h.pitch), cy = Math.cos(h.yaw), sy = Math.sin(h.yaw);
            const y = p.y * cp - p.z * sp, z = p.y * sp + p.z * cp;
            return new V3(p.x * cy + z * sy + h.x, y + h.y, -p.x * sy + z * cy + h.z);
          },
        }),
      };
    }
  }
  const f = 1 / Math.tan((63.5 * Math.PI) / 360); // vertical field of view
  const camObj = new Obj("Camera"), cam = camObj.createComponent("Component.Camera");
  Object.defineProperty(cam, "aspect", { get: () => W.aspect });
  cam.worldSpaceToScreenSpace = (p) => new V2(0.5 + (0.5 * f * p.x) / -p.z / W.aspect, 0.5 - (0.5 * f * p.y) / -p.z);
  const head = new Obj("Head Binding"); head.setParent(camObj); head.createComponent("Component.Head").faceIndex = 0;
  const ortho = new Obj("Orthographic Camera");
  Object.defineProperty(ortho.createComponent("Component.Camera"), "aspect", { get: () => W.aspect });
  const ui = new Obj("UI"); ui.setParent(ortho);
  ui.createComponent("Component.Image").mainMaterial = material();

  const noop = () => () => {};
  Object.assign(globalThis, {
    component: (c) => c, input: () => {}, hint: noop, vec2: V2, vec3: V3, vec4: V4,
    print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } },
    scene: { createSceneObject: (n) => new Obj(n) },
    touchSystem: Object.assign(W.touch, { enableTouchBlockingException: (t, on) => { W.touch.exceptions[t] = on; } }),
    requireAsset: (p) => {
      const file = path.resolve(__dirname, "../Assets/Scripts", p);
      if (!require("fs").existsSync(file)) throw new Error("missing " + p);
      return { file };
    },
    BaseScriptComponent: class {
      constructor() { this.self = new Obj("SheepTug"); }
      getSceneObject() { return this.self; }
      createEvent(n) { const e = { bind: (cb) => { (W.events[n] = W.events[n] || []).push([e, cb]); } }; return e; }
    },
  });
  const file = path.resolve(buildDir, "Assets/Scripts/SheepTug.js");
  delete require.cache[file];
  const lens = new (require(file).SheepTug)();
  Object.assign(lens, { ui, head: withHead ? head : null, demo });
  lens.onAwake();
  W.lens = lens;
  /** face = the face index the event is about; events listening to another index stay quiet. */
  W.fire = (n, arg, face) => (W.events[n] || []).forEach(([e, cb]) => { if (face === undefined || e.faceIndex === face) cb(arg); });
  W.found = (i) => W.fire("FaceFoundEvent", null, i); W.gone = (i) => W.fire("FaceLostEvent", null, i); W.chomp = (i) => W.fire("MouthOpenedEvent", null, i);
  W.step = (dt = 1 / 30) => { W.now += dt; W.fire("UpdateEvent"); };
  W.tap = (x, y) => W.fire("TapEvent", { getTapPosition: () => new V2(x, y) });
  /** What is on screen now, back to front, as screen fractions from the top-left. */
  W.visible = () => W.objects
    .filter((o) => o.enabled && o.parent && o.parent.name === "SheepTugStage")
    .map((o) => {
      const S = o.parent.comps["Component.ScreenTransform"].anchors, a = o.comps["Component.ScreenTransform"].anchors;
      const X = (v) => (((v + 1) / 2) * (S.r - S.l) + S.l + 1) / 2, Y = (v) => (1 - (((v + 1) / 2) * (S.t - S.b) + S.b)) / 2;
      const img = o.comps["Component.Image"];
      return { name: o.name, file: img.mainPass.baseTex.file, alpha: img.mainPass.baseColor.w, order: img.getRenderOrder(), l: X(a.l), r: X(a.r), t: Y(a.t), b: Y(a.b) };
    })
    .sort((p, q) => p.order - q.order);
  return W;
};
