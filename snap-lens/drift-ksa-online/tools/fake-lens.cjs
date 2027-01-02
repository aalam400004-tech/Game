// A tiny stand-in for the Lens Studio runtime, so tools/test.cjs and tools/preview.cjs can run the REAL DriftKSA.ts in Node.
// It is not Lens Studio: it only checks our own logic and layout.
const path = require("path"), fs = require("fs"), zlib = require("zlib"), ST = "Component.ScreenTransform";
const cache = {};
function png(file) { // 8 bits, not interlaced -> RGBA, rows from the bottom like Texture pixels
  if (cache[file]) return cache[file]; const b = file.endsWith(".jpg") ? require("child_process").execFileSync("python3", ["-c", "import sys,io;from PIL import Image;o=io.BytesIO();Image.open(sys.argv[1]).convert('RGB').save(o,'PNG',compress_level=1);sys.stdout.buffer.write(o.getvalue())", file], { maxBuffer: 1 << 26 }) : fs.readFileSync(file), w = b.readUInt32BE(16), h = b.readUInt32BE(20), depth = b[24], type = b[25]; let o = 8, D = [], pal = null, tr = null;
  while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString("latin1", o + 4, o + 8), d = b.slice(o + 8, o + 8 + n); if (t === "IDAT") D.push(d); if (t === "PLTE") pal = d; if (t === "tRNS") tr = d; o += n + 12; }
  const r = zlib.inflateSync(Buffer.concat(D)), ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], bpp = Math.max(1, (ch * depth) >> 3), st = Math.ceil((w * ch * depth) / 8), out = new Uint8Array(w * h * 4); let prev = Buffer.alloc(st);
  for (let y = 0; y < h; y++) { const f = r[y * (st + 1)], l = Buffer.from(r.slice(y * (st + 1) + 1, (y + 1) * (st + 1))); for (let x = 0; x < st; x++) { const a = x >= bpp ? l[x - bpp] : 0, u = prev[x], c = x >= bpp ? prev[x - bpp] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); l[x] = (l[x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]) & 255; } prev = l;
    for (let x = 0; x < w; x++) { const q = ((h - 1 - y) * w + x) * 4, v = depth === 8 ? null : (l[(x * depth) >> 3] >> (8 - depth - ((x * depth) & 7))) & ((1 << depth) - 1), i = x * ch; if (type === 3) { const k = v === null ? l[x] : v; out.set([pal[k * 3], pal[k * 3 + 1], pal[k * 3 + 2], tr && k < tr.length ? tr[k] : 255], q); } else if (type === 0) { const k = v === null ? l[x] : (v * 255) / ((1 << depth) - 1); out.set([k, k, k, 255], q); } else if (type === 4) out.set([l[i], l[i], l[i], l[i + 1]], q); else out.set([l[i], l[i + 1], l[i + 2], type === 6 ? l[i + 3] : 255], q); } }
  return (cache[file] = { w, h, px: out });
}
exports.png = png;
class Q { constructor(w, x, y, z) { Object.assign(this, { w, x, y, z }); } static angleAxis(a, v) { const s = Math.sin(a / 2); return new Q(Math.cos(a / 2), v.x * s, v.y * s, v.z * s); } multiply(q) { const p = this; return new Q(p.w * q.w - p.x * q.x - p.y * q.y - p.z * q.z, p.w * q.x + p.x * q.w + p.y * q.z - p.z * q.y, p.w * q.y - p.x * q.z + p.y * q.w + p.z * q.x, p.w * q.z + p.x * q.y - p.y * q.x + p.z * q.w); } turn([x, y, z]) { const r = this.multiply(new Q(0, x, y, z)).multiply(new Q(this.w, -this.x, -this.y, -this.z)); return [r.x, r.y, r.z]; } }
exports.boot = function boot(buildDir, { aspect = 9 / 16, numbers = false, store = {}, full = true, online = null } = {}) {
  const W = { now: 0, events: {}, sounds: [], on: {}, prints: [], objects: [], swipes: null, aspect, store, full, filled: 0 }; let layers = 0;
  const material = () => { const pass = { baseColor: null, baseTex: null }; return { mainPass: pass, clone: material }; };
  class Obj {
    constructor(name) { this.name = name; this.enabled = true; this.comps = {}; this.parent = null; this.p = [0, 0, 0]; this.q = new Q(1, 0, 0, 0); W.objects.push(this); }
    setParent(p) { this.parent = p; } getParent() { return this.parent; }
    world() { const a = this.parent ? this.parent.world() : { p: [0, 0, 0], q: new Q(1, 0, 0, 0) }, r = a.q.turn(this.p); return { p: r.map((v, i) => v + a.p[i]), q: a.q.multiply(this.q) }; }
    getTransform() { const set = (k) => (v) => { for (const n of Object.values(v)) if (!Number.isFinite(n)) throw new Error("not a number: " + this.name); this[k] = k === "p" ? [v.x, v.y, v.z] : v; }; return { setWorldPosition: set("p"), setWorldRotation: set("q"), setLocalPosition: set("p"), setLocalRotation: set("q") }; }
    getComponent(t) { return this.comps[t] || null; }
    createComponent(t) {
      const c = { enabled: true, getSceneObject: () => this, getTransform: () => this.getTransform() }; let o = 0; c.getRenderOrder = () => o; c.setRenderOrder = (n) => { o = n; };
      if (t === "Component.Text") Object.assign(c, { textFill: {}, outlineSettings: { fill: {} } });
      if (t === "Component.Image") { let m = null; Object.defineProperty(c, "mainMaterial", { get: () => m, set: (v) => { m = v; } }); Object.defineProperty(c, "mainPass", { get: () => m.mainPass }); }
      if (t === ST) c.localPointToWorldPoint = (p) => { const r = rect(this), x = r.l + ((p.x + 1) / 2) * (r.r - r.l), y = r.t + ((1 - p.y) / 2) * (r.b - r.t); return new vec3((x - 0.5) * 20 * W.aspect, (0.5 - y) * 20, -1); };
      if (t === "Component.AudioComponent") { let from = -1, loops = 1; const n = () => path.basename(c.audioTrack.file, ".wav"); c.volume = 1; c.isPlaying = () => from >= 0 && (loops < 0 || W.now - from < 1); c.stop = () => { from = -1; W.on[n()] = false; }; c.play = (k) => { loops = k; from = W.now; W.sounds.push(n()); if (k < 0) W.on[n()] = true; }; }
      return (this.comps[t] = c);
    }
  }
  const texture = (file) => { let q; const size = () => (q = q || png(file)); return { file, getWidth: () => size().w, getHeight: () => size().h, control: {} }; };
  const pt = (w, h) => { const px = new Uint8Array(w * h * 4), t = { own: px, w, h, file: "own", getWidth: () => w, getHeight: () => h }; t.control = { setPixels: (x, y, a, b, d) => { if (a !== w || b !== h || d.length !== px.length) throw new Error("size"); px.set(d); t.file = "own"; }, getPixels: () => { throw new Error("not allowed with Connected Lenses"); } }; return t; };
  const ortho = new Obj("Orthographic Camera"), oc = ortho.createComponent("Component.Camera"); Object.defineProperty(oc, "aspect", { get: () => W.aspect }); oc.renderOrder = 5;
  const ui = new Obj("UI"); ui.layer = "ui"; ui.setParent(ortho); ui.createComponent("Component.Image").mainMaterial = material();
  const toScreen = (x, y) => { const band = W.aspect < 9 / 16 ? (1080 / W.aspect - 1920) / 2 : 0, wide = Math.max(1080, 1920 * W.aspect); return { x: (x - 540) / wide + 0.5, y: (y + band) / (1920 + 2 * band) }; };
  const en = (...n) => Object.fromEntries(n.map((k) => [k, k]));
  const G = {
    vec2: class { constructor(x, y) { Object.assign(this, { x, y }); } }, vec3: class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }, vec4: class { constructor(x, y, z, w) { if (![x, y, z, w].every(Number.isFinite)) throw new Error("colour"); Object.assign(this, { x, y, z, w }); } }, quat: Q,
    touchSystem: { touchBlocking: false, enableTouchBlockingException: (n, on) => { W.swipes = on; } }, persistentStorageSystem: { store: { getInt: (k) => store[k] || 0, putInt: (k, v) => { store[k] = v; } } },
    component: (c) => c, allowUndefined: () => {}, input: (a) => (typeof a === "string" ? () => {} : undefined), hint: () => () => {}, print: (s) => W.prints.push(String(s)), getTime: () => W.now,
    Rect: { create: (l, r, b, t) => ({ l, r, b, t }) }, Audio: { PlaybackMode: { LowLatency: 1 } }, LayerSet: { makeUnique: () => "layer" + ++layers }, Camera: { Type: en("Perspective"), DeviceProperty: en("None") }, HorizontalAlignment: {}, VerticalAlignment: {}, HorizontalOverflow: {}, VerticalOverflow: {}, MeshTopology: {}, MeshIndexType: {}, TextureFormat: { RGBA8Unorm: 1 },
    ProceduralTextureProvider: { createWithFormat: pt, createFromTexture: () => { throw new Error("not needed"); } },
    MeshBuilder: class { constructor() { this.v = []; this.i = []; this.mesh = { v: [], i: [], n: 0 }; } getMesh() { return this.mesh; } getVerticesCount() { return this.v.length / 5; } getIndicesCount() { return this.i.length; }
      appendVerticesInterleaved(v) { if (v.length % 5) throw new Error("layout"); for (let k = 0; k < v.length; k++) if (!Number.isFinite(v[k])) throw new Error("not a number"); this.v = this.v.concat(Array.from(v)); } appendIndices(i) { this.i = this.i.concat(Array.from(i)); }
      eraseVertices(a, b) { if (b <= a) throw new Error("Wrong parameters"); this.v = []; } eraseIndices(a, b) { if (b <= a) throw new Error("Wrong parameters"); this.i = []; }
      updateMesh() { const n = this.getVerticesCount(); if (n > 65535 || this.i.some((x) => x >= n)) throw new Error("bad index"); W.filled += n; Object.assign(this.mesh, { v: this.v, i: this.i, n: this.mesh.n + 1 }); } },
    scene: { createSceneObject: (n) => new Obj(n), isFullScreen: () => W.full },
    requireAsset: (p) => { const file = path.resolve(__dirname, "../Assets/Scripts", p); if (!fs.existsSync(file)) throw new Error("missing " + p); return texture(file); },
    BaseScriptComponent: class { constructor() { this.self = new Obj("DriftKSA"); } getSceneObject() { return this.self; } createEvent(n) { return { bind: (cb) => { W.events[n] = cb; } }; } },
    ConnectedLensSessionOptions: { create: () => ({}) }, ConnectedLensModule: { MatchmakingAvailability: { Supported: 0, NotSupportedLensEntryPoint: 1, ClientUnavailable: 2 }, MatchmakingConfig: { LobbyMode: { Unset: 0, Open: 1 }, create: (min, max, target) => ({ min, max, target, lobbyMode: 0 }) } },
  };
  G.getTime = () => W.now;
  W.use = () => { Object.assign(globalThis, G); globalThis.global = globalThis; }; if (online) online.me.use = W.use; W.use(); // several lenses can run side by side
  const file = path.resolve(buildDir, "Assets/Scripts/DriftKSA.js"); delete require.cache[file];
  const lens = new (require(file).DriftKSA)(); Object.assign(lens, { ui, font: {}, testNumbers: numbers, online }); lens.onAwake(); W.lens = lens;
  W.step = (dt = 1 / 30) => { W.use(); W.now += dt; W.events.UpdateEvent(); }; W.run = (s) => { for (let i = 0; i < Math.round(s * 30); i++) W.step(); };
  const touch = (n) => (x, y, id = 1) => (W.use(), W.events[n])({ getTouchPosition: () => toScreen(x, y), getTouchId: () => id });
  W.down = touch("TouchStartEvent"); W.move = touch("TouchMoveEvent"); W.up = touch("TouchEndEvent"); W.tap = (x, y) => { W.down(x, y); W.up(x, y); W.step(); };
  const rect = (o) => { const a = o.comps[ST].anchors, P = o.parent && o.parent.comps[ST] ? rect(o.parent) : { l: 0, r: 1, t: 0, b: 1 }, X = (v) => P.l + ((v + 1) / 2) * (P.r - P.l), Y = (v) => P.t + ((1 - v) / 2) * (P.b - P.t); return { l: X(a.l), r: X(a.r), t: Y(a.t), b: Y(a.b) }; }, on = (o) => !o || (o.enabled && on(o.parent));
  const all = (t) => W.objects.filter((o) => o !== ui && o.comps[t] && on(o)), col = (c) => [c.x, c.y, c.z, c.w];
  /** Pictures, words and the lines of the small map on the screen; the pieces of the city */
  W.visible = () => all("Component.Image").map((o) => { const i = o.comps["Component.Image"], q = o.comps[ST].rotation; return { name: o.name, ...rect(o), deg: q ? (-2 * Math.atan2(q.z, q.w) * 180) / Math.PI : 0, color: col(i.mainPass.baseColor), order: i.getRenderOrder(), tex: i.mainPass.baseTex }; }).concat(all("Component.Text").map((o) => { const t = o.comps["Component.Text"]; return { name: o.name, ...rect(o), text: t.text, size: t.size, color: t.textFill.color ? col(t.textFill.color) : [1, 1, 1, 1], order: t.getRenderOrder(), outline: t.outlineSettings.enabled ? t.outlineSettings.size : 0 }; })).concat(W.pieces("ui").map((m) => ({ ...m, lines: true }))).sort((a, b) => a.order - b.order);
  W.pieces = (layer) => all("Component.RenderMeshVisual").filter((o) => (o.layer === "ui") === (layer === "ui")).map((o) => { const c = o.comps["Component.RenderMeshVisual"], p = c.mainMaterial.mainPass; return { name: o.name, v: c.mesh.v, i: c.mesh.i, color: col(p.baseColor), tex: p.baseTex, order: c.getRenderOrder(), depth: p.depthTest, write: p.depthWrite, at: o.world() }; }).filter((m) => m.i.length).sort((a, b) => a.order - b.order);
  W.camera = () => { const o = W.objects.find((q) => q.name === "DriftCamera"), c = o.comps["Component.Camera"]; return { ...o.world(), fov: c.fov, aspect: c.aspect, near: c.near, far: c.far }; };
  return W;
};

/** Snapchat's side of Connected Lenses, for tests: people wait until there are two, later ones come in. lose: this part of the messages never arrives; late: seconds on the way */
exports.Hub = class Hub {
  constructor({ lose = 0, late = [0.04, 0.12], rnd = Math.random, support = 0, open = true } = {}) { Object.assign(this, { lose, late, rnd, support, open, now: 0, people: [], waiting: [], mail: [], n: 0, count: 0 }); }
  module(name) { const hub = this, me = { name, id: "user" + ++this.n, o: null }; return { me, getMultiplayerSupportInfo: (cb) => hub.mail.push([hub.now + 0.1, () => (me.use(), cb)({ matchmakingAvailability: hub.support })]), createSession: (o) => { me.o = o; hub.waiting.push(me); hub.match(); }, leaveSession: () => { hub.waiting = hub.waiting.filter((q) => q !== me); hub.drop(me); } }; }
  info(p) { return { userId: p.id, connectionId: p.id + "c", displayName: p.name, joinServerTimeMilliseconds: p.at }; }
  match() { if (this.people.length ? !this.open : this.waiting.length < 2) return; for (const p of this.waiting.splice(0)) { p.at = Math.round(this.now * 1000); this.people.push(p); this.count = Math.max(this.count, this.people.length); const s = { get activeUsersInfo() { return hub.people.map((q) => hub.info(q)); }, sendMessageWithTimeout: (text) => { hub.sent = (hub.sent || 0) + 1; for (const q of hub.people) if (q !== p && hub.rnd() >= hub.lose) hub.mail.push([hub.now + hub.late[0] + hub.rnd() * (hub.late[1] - hub.late[0]), () => hub.people.includes(q) && (q.use(), q.o).onMessageReceived(q.s, p.id, text, hub.info(p))]); } }, hub = this; p.s = s; this.mail.push([this.now + 0.01, () => { p.use(); p.o.onConnected(s, { localUserInfo: this.info(p) }); for (const q of this.people) if (q !== p && q.s) (q.use(), q.o).onUserJoinedSession(q.s, this.info(p)); }]); } }
  drop(p, why) { const i = this.people.indexOf(p); if (i < 0) return; this.people.splice(i, 1); for (const q of this.people) (q.use(), q.o).onUserLeftSession(q.s, this.info(p)); p.use(); p.o.onDisconnected(p.s, why || "left"); }
  step(dt) { this.now += dt; const due = this.mail.filter((m) => m[0] <= this.now); this.mail = this.mail.filter((m) => m[0] > this.now); due.sort((a, b) => a[0] - b[0]).forEach((m) => m[1]()); }
};
