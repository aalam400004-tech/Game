// PopInto2027.ts — Pop Into 2027: a balloon with 2026 and the night, and a clock to midnight on the chest. It grows by itself. At midnight (after it: 3, 2, 1) it bursts: confetti, music, a golden 2027 that stays, and fireworks in the night.
//
// Inspector (4 slots, and two for testing that stay off and 0):
//   Ui        : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font      : QamoosTajawal-ExtraBold.ttf
//   Head      : a Head Binding under the Camera Object.
//   Background: a Segmentation Texture (Portrait Segmentation, Invert off). Then the night is behind the person. Empty: a thin night over everything.
//   Numbers   : for testing only, writes what is going on on the screen.
//   Test Left : for testing only: midnight comes this many seconds after the start. -1 = it is past already. 0 = the real clock. While it is not 0, TEST stands on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio, Fonts. Their list stays in this file (in a file of its own they were missing on the phone).
// The clock, the show and all places: Rules.ts. Pictures: Layout.ts. The face: Face.ts. Fireworks and confetti as meshes: Lights.ts and Quads.ts.

import { Face, faceOf, towards } from "./Face";
import { BALLOON, CLOCK, COLOURS, DIM, GARLAND, NUMBER, SHINE, SIZE, WARM, YEAR } from "./Layout";
import { Lights } from "./Lights";
import { Quads } from "./Quads";
import { balloonAt, beat, BURST, clock, Event, FALL, glint, GLINTS, midnight, mini, MINIS, paper, PIECES, pop, ray, Show, shred, SHREDS, TIME, yearAt } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ PopInto2027: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  balloon_2026: load(() => requireAsset("../Textures/balloon_2026.png"), "balloon_2026.png") as Texture,
  balloon: load(() => requireAsset("../Textures/balloon.png"), "balloon.png") as Texture,
  flash: load(() => requireAsset("../Textures/flash.png"), "flash.png") as Texture,
  glow: load(() => requireAsset("../Textures/glow.png"), "glow.png") as Texture,
  lights: load(() => requireAsset("../Textures/lights.png"), "lights.png") as Texture,
  night: load(() => requireAsset("../Textures/night.png"), "night.png") as Texture,
  night_soft: load(() => requireAsset("../Textures/night_soft.png"), "night_soft.png") as Texture,
  papers: load(() => requireAsset("../Textures/papers.png"), "papers.png") as Texture,
  garland_1: load(() => requireAsset("../Textures/garland_1.png"), "garland_1.png") as Texture,
  garland_2: load(() => requireAsset("../Textures/garland_2.png"), "garland_2.png") as Texture,
  mini_1: load(() => requireAsset("../Textures/mini_1.png"), "mini_1.png") as Texture,
  mini_2: load(() => requireAsset("../Textures/mini_2.png"), "mini_2.png") as Texture,
  mini_3: load(() => requireAsset("../Textures/mini_3.png"), "mini_3.png") as Texture,
  sign: load(() => requireAsset("../Textures/sign.png"), "sign.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  shred: load(() => requireAsset("../Textures/shred.png"), "shred.png") as Texture,
  year: load(() => requireAsset("../Textures/year.png"), "year.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  again: load(() => requireAsset("../Audio/again.wav"), "again.wav"),
  beat: load(() => requireAsset("../Audio/beat.wav"), "beat.wav"),
  burst_1: load(() => requireAsset("../Audio/burst_1.wav"), "burst_1.wav"),
  burst_2: load(() => requireAsset("../Audio/burst_2.wav"), "burst_2.wav"),
  burst_3: load(() => requireAsset("../Audio/burst_3.wav"), "burst_3.wav"),
  night: load(() => requireAsset("../Audio/night.wav"), "night.wav"),
  tick: load(() => requireAsset("../Audio/tick.wav"), "tick.wav"),
  pop: load(() => requireAsset("../Audio/pop.wav"), "pop.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/** Its own camera, the stage on it, and where the stage is in the world: the upper left corner, one pixel to the right, one pixel down. */
interface Scene { stage: ScreenTransform; layer: any; world: number[][]; }
/** Many pieces of one picture: one mesh. */
interface Layer { quads: { v: number[]; i: number[]; clear(): void }; builder: MeshBuilder; obj: SceneObject; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const PX_TO_SIZE = 0.465; // design pixels -> Lens text size, measured in Lens Studio
const TEXT_DOWN = 17; // Lens Studio puts the letters this much too high, at size 92
const GRACE = 0.3; // a face lost for a moment stays where it was
const LEVELS = 4; // strengths of the confetti in papers.png
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rgb = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);


@component
export class PopInto2027 extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط: QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @allowUndefined
  @hint("Segmentation Texture و Invert بدون صح. لو فاضي، الليل خفيف فوق الصورة")
  background: Texture;

  @input
  @hint("للتجربة بس: يكتب معلومات الفلتر على الشاشة")
  numbers: boolean = false;

  @input
  @hint("للتجربة بس: كم ثانية باقي للصفر. -1 = بعد الصفر. للنشر لازم 0")
  testLeft: number = 0;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private front: Scene; // everything before the person
  private back: Scene; // the night behind
  private dim: Scene; // under both: makes the person darker
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private layers: Layer[] = [];
  private sparks: Lights;
  private papers: Quads;
  private sounds: { [k: string]: AudioComponent } = {};
  private label: Text = null;
  private words: { [k: string]: { text: Text; st: ScreenTransform; on: boolean } } = {};
  private zero = 0; // midnight, in milliseconds
  private fps = 30;
  private worst = 99;

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private face: Face = null;
  private faceAt = -9;
  private open: number | null = null; // gap between the lips, in eye-to-mouth distances

  private show = new Show();
  private spot = [540, 400]; // the middle of the balloon
  private signY = 0;
  private balloonY = 0;
  private humming = false;
  private yearY = 1180;
  private booms = 0;
  private time = 0;
  private dt = 0;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head || !this.font) {
      print("❌ PopInto2027: حط Screen Image في خانة Ui، والخط في خانة Font، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.zero = this.testLeft ? Date.now() + this.testLeft * 1000 : midnight();
    this.build();
    this.buildAudio();
    if (this.numbers || this.testLeft) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockCameraFlip();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      this.marks = points.map((p) => this.toStage(p));
      this.marksAt = getTime();
    });
  }

  /** Fast tapping looks like a double tap, and Snapchat flips the camera on a double tap. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ PopInto2027 touch: " + e);
    }
  }

  private findCamera(o: SceneObject): Camera {
    while (o) {
      const c = o.getComponent("Component.Camera") as Camera;
      if (c) return c;
      o = o.getParent();
    }
    return null;
  }

  // ---------------- building ----------------

  private makeObject(parent: SceneObject, name: string, layer: any): SceneObject {
    const o = global.scene.createSceneObject(name);
    if (parent) o.setParent(parent);
    o.layer = layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  /** before: this many cameras before the one of the UI, or 0 to use that one. mask: paints only where it is white. */
  private scene(name: string, before: number, mask: Texture): Scene {
    let parent = this.ui.getParent(), layer: any = this.ui.layer;
    if (before) {
      const o = global.scene.createSceneObject(name + "Camera"), from = this.uiCam, cam = o.createComponent("Component.Camera") as Camera, t = o.getTransform(), f = from.getTransform();
      if (from.getSceneObject().getParent()) o.setParent(from.getSceneObject().getParent());
      t.setWorldPosition(f.getWorldPosition());
      t.setWorldRotation(f.getWorldRotation());
      cam.type = from.type;
      cam.size = from.size;
      cam.near = from.near;
      cam.far = from.far;
      cam.renderTarget = from.renderTarget;
      cam.enableClearColor = false;
      cam.renderLayer = layer = LayerSet.makeUnique();
      cam.renderOrder = from.renderOrder - before;
      if (mask) cam.maskTexture = mask;
      o.layer = layer;
      parent = o;
    }
    return { stage: this.makeObject(parent, name + "Stage", layer).getComponent("Component.ScreenTransform") as ScreenTransform, layer, world: [] };
  }

  private sprite(on: Scene, name: string) {
    const obj = this.makeObject(on.stage.getSceneObject(), name, on.layer);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.material();
    if (TEX.flash) img.mainPass.baseTex = TEX.flash;
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false };
  }

  private material(): Material {
    const m = this.template.mainMaterial.clone();
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    return m;
  }

  /** The camera of its scene draws it too; its corners are given in the world. */
  private layer<T extends Layer["quads"]>(on: Scene, name: string, tex: string, make: (to: (x: number, y: number) => number[]) => T): T {
    const obj = global.scene.createSceneObject(name), builder = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]), mat = this.material();
    obj.layer = on.layer;
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    if (TEX[tex]) mat.mainPass.baseTex = TEX[tex];
    try { mat.mainPass.twoSided = true; mat.mainPass.depthTest = false; mat.mainPass.depthWrite = false; } catch (e) { /* as it is */ }
    const visual = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = mat;
    visual.setRenderOrder(this.order++);
    obj.enabled = false;
    const quads = make((x, y) => [0, 1, 2].map((k) => on.world[0][k] + x * on.world[1][k] + y * on.world[2][k]));
    this.layers.push({ obj, builder, quads });
    return quads;
  }

  /** Everything on the screen, back to front. */
  private build() {
    this.dim = this.scene("Dim", 2, null);
    this.back = this.scene("Night", 1, this.background);
    this.front = this.scene("Show", 0, null);
    this.sprite(this.dim, "Dark");
    this.sprite(this.back, "Night");
    for (let i = 0; i < MINIS; i++) this.sprite(this.back, "Mini" + i);
    for (let i = 0; i < GLINTS; i++) this.sprite(this.back, "Glint" + i);
    for (let i = 0; i < 5; i++) this.sprite(this.back, "Flash" + i);
    this.sparks = this.layer(this.back, "Fireworks", "lights", (to) => new Lights(to));
    for (const n of ["Glow", "Garland", "Balloon", "Sign"]) this.sprite(this.front, n);
    for (let i = 0; i < 8; i++) this.write("Clock" + i, i % 3 === 2 ? CLOCK.colon : CLOCK.color);
    this.write("Number", NUMBER.color, NUMBER.edge);
    this.sprite(this.front, "Boom");
    for (let i = 0; i < SHREDS; i++) this.sprite(this.front, "Shred" + i);
    this.sprite(this.front, "Year");
    this.papers = this.layer(this.front, "Confetti", "papers", (to) => new Quads(to));
  }

  private write(name: string, color: string, edge = "") {
    const o = this.makeObject(this.front.stage.getSceneObject(), name, this.front.layer), t = o.createComponent("Component.Text") as Text, c = rgb(color);
    t.font = this.font;
    t.textFill.color = new vec4(c[0], c[1], c[2], 1);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    if (edge) {
      const e = rgb(edge);
      try { t.outlineSettings.enabled = true; t.outlineSettings.size = 0.35; t.outlineSettings.fill.color = new vec4(e[0], e[1], e[2], 1); } catch (e) { /* no edge */ }
    }
    t.text = "";
    o.enabled = false;
    this.words[name] = { text: t, st: o.getComponent("Component.ScreenTransform") as ScreenTransform, on: false };
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("PopAudio");
    holder.setParent(this.getSceneObject());
    for (const k in SND) {
      if (!SND[k]) continue;
      const o = global.scene.createSceneObject("Snd_" + k);
      o.setParent(holder);
      const comp = o.createComponent("Component.AudioComponent") as AudioComponent;
      comp.audioTrack = SND[k];
      try { comp.playbackMode = Audio.PlaybackMode.LowLatency; } catch (e) { /* older runtime */ }
      if (k === "beat" || k === "night") comp.volume = 0.7; // the bang and the ticks are heard over the music
      this.sounds[k] = comp;
    }
  }

  private play(k: string, loops = 1) {
    try {
      this.hush(k);
      if (this.sounds[k]) this.sounds[k].play(loops);
    } catch (e) {
      print("⚠️ PopInto2027 audio: " + e);
    }
  }

  private hush(k: string) {
    const c = this.sounds[k];
    if (c && c.isPlaying()) c.stop(false);
  }

  // ---------------- the screen ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones), and finds where it is in the world. */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    for (const s of [this.dim, this.back, this.front]) {
      s.stage.anchors = Rect.create(-hw, hw, -hh, hh);
      const at = (x: number, y: number) => { const p = s.stage.localPointToWorldPoint(new vec2(x, y)); return [p.x, p.y, p.z]; }, o = at(-1, 1), r = at(1, 1), d = at(-1, -1);
      s.world = [o, r.map((v, k) => (v - o[k]) / STAGE_W), d.map((v, k) => (v - o[k]) / STAGE_H)];
    }
  }

  /** Screen fraction (0..1 from the top-left) -> stage design pixels. */
  private toStage(p: vec2): number[] {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  // ---------------- the player ----------------

  private touch(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition()), out: Event[] = [];
    this.show.touch(x, y, out);
    this.heed(out);
  }

  private heed(events: Event[]) {
    for (const e of events) {
      this.play(e === "burst" ? "burst_" + (1 + (this.booms++ % 3)) : e);
      if (e === "pop") {
        this.yearY = this.signY; // where the clock was. It stays there, so that a photo is sharp
        this.play("beat", -1); // the music goes on until the next start
      }
      if (e === "again") this.hush("beat");
    }
  }

  /** The quiet music of the night, only while the clock runs. */
  private hum(on: boolean) {
    if (on === this.humming) return;
    this.humming = on;
    if (on) this.play("night", -1); else this.hush("night");
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = (this.dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last)), out: Event[] = [];
    this.last = now;
    this.time += dt;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.time > 3) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.watchFace(now, dt);
    this.show.step(dt, this.open, (this.zero - Date.now()) / 1000, out);
    this.heed(out);
    this.hum(this.show.state === "wait" && !this.show.early);

    for (const k in this.sprites) this.sprites[k].on = false;
    for (const k in this.words) this.words[k].on = false;
    for (const l of this.layers) l.quads.clear();
    this.drawNight();
    if (this.show.state === "year") this.drawYear(); else this.drawBalloon();
    for (const l of this.layers) this.send(l);
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
    for (const k in this.words) {
      const w = this.words[k], o = w.text.getSceneObject();
      if (o.enabled !== w.on) o.enabled = w.on;
    }
    if (this.label) this.writeNumbers();
  }

  private watchFace(now: number, dt: number) {
    const f = this.seen && now - this.marksAt < 0.3 ? faceOf(this.marks) : null;
    if (f) {
      const up = this.marks[62], low = this.marks[66]; // the inner edges of the lips
      this.face = this.face ? towards(this.face, f, 1 - Math.exp(-dt * 25)) : f;
      this.faceAt = now;
      this.open = Math.hypot(up[0] - low[0], up[1] - low[1]) / f.em;
    } else if (now - this.faceAt > GRACE) this.face = this.open = null;
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.front.stage.getSceneObject(), "Numbers", this.front.layer);
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.95, -0.72);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  private writeNumbers() {
    const d = new Date(), test = this.testLeft ? "TEST " + this.testLeft + "  " : "";
    this.label.text = !this.numbers ? test : test + this.show.state.toUpperCase() + "  FPS " + Math.round(this.fps) + " / " + Math.round(this.worst)
      + "\nMOUTH " + (this.open === null ? "-" : this.open.toFixed(2)) + "  LEFT " + Math.round(this.show.left) + "\nPHONE " + d.getHours() + ":" + d.getMinutes() + "  UTC " + -d.getTimezoneOffset() / 60 + "  MASK " + (this.background ? "YES" : "NO");
  }

  // ---------------- drawing ----------------

  /** A picture with its middle at x, y, turned clockwise. */
  private pin(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    if (k <= 0) return;
    const [w, h] = SIZE[tex];
    this.put(name, tex, this.rect(x, y, w * k, h * k), alpha, [1, 1, 1]);
    this.sprites[name].st.rotation = quat.angleAxis((-deg * Math.PI) / 180, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** A picture over the whole screen, also where the stage ends. */
  private cover(name: string, tex: string, alpha: number, tint = [1, 1, 1]) {
    const { hw, hh } = this.stage;
    this.put(name, tex, Rect.create(-1 / hw, 1 / hw, -1 / hh, 1 / hh), alpha, tint);
  }

  private put(name: string, tex: string, anchors: Rect, alpha: number, tint: number[]) {
    if (alpha <= 0.01 || !TEX[tex]) return;
    const s = this.sprites[name];
    s.on = true;
    s.img.mainPass.baseTex = TEX[tex];
    s.img.mainPass.baseColor = new vec4(tint[0], tint[1], tint[2], Math.min(1, alpha));
    s.st.anchors = anchors;
  }

  private rect(cx: number, cy: number, w: number, h: number): Rect {
    return Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
  }

  private drawNight() {
    const S = this.show;
    this.cover("Dark", "night", DIM, [0, 0, 0]);
    this.cover("Night", this.background ? "night" : "night_soft", 1);
    if (S.state !== "year") this.cover("Glow", "glow", WARM.light, rgb(WARM.color));
    else if (S.light > 0.02) this.cover("Glow", "glow", S.light * SHINE, rgb(COLOURS[S.hue]));
  }

  /** Before the bang: lights on a string, small balloons at the sides, and the big one with the clock, or with a number in the last seconds. */
  private drawBalloon() {
    const S = this.show, T = this.time, count = S.state === "count", clocked = !count && !S.early, shake = count ? 5 * clamp((0.9 - S.left) / 0.6) : 0, to = yearAt(this.face), { y: middle, r } = balloonAt(this.face, S.radius);
    this.signY += (to - this.signY) * (this.signY ? 1 - Math.exp(-this.dt * 6) : 1); // calm, so that the clock is easy to read
    this.balloonY += (middle - this.balloonY) * (this.balloonY ? 1 - Math.exp(-this.dt * 9) : 1);
    const k = r / BALLOON, x = 540 + 4 * Math.sin(T * 1.7) + shake * Math.sin(T * 71), y = this.balloonY + shake * Math.sin(T * 53), deg = 2.5 * Math.sin(T * 1.7);
    this.spot = [x, y];
    this.pin("Garland", T % 1 < 0.5 ? "garland_1" : "garland_2", GARLAND[0], GARLAND[1] + (STAGE_H - STAGE_H / this.stage.hh) / 2, 1 / this.stage.hw); // at the real top, over the whole width
    for (let i = 0; i < MINIS; i++) { const m = mini(i, T); this.pin("Mini" + i, "mini_" + (1 + m.kind), m.x, m.y, m.size, m.turn); }
    for (let i = 0; i < GLINTS; i++) { const g = glint(i, T); this.pin("Glint" + i, "spark", g.x, g.y, g.size, 0, g.alpha); }
    this.pin("Balloon", clocked ? "balloon_2026" : "balloon", x, y, k, deg);
    if (count) this.say("Number", String(S.number), x, y, (S.number > 9 ? NUMBER.ten : NUMBER.size) * r * (1 + 0.25 * Math.exp(-(S.number - S.left) * 10)));
    if (!clocked) return;
    this.pin("Sign", "sign", 540, this.signY);
    [...clock(S.left)].forEach((c, i) => this.say("Clock" + i, c, 540 + CLOCK.at[i], this.signY, CLOCK.size)); // each in a place of its own, so that the clock does not tremble
  }

  /** Letters with their middle at x, y. size: in design pixels */
  private say(name: string, words: string, x: number, y: number, size: number) {
    const w = this.words[name];
    w.on = true;
    w.st.anchors = this.rect(x, y + (TEXT_DOWN * size) / 92, size * 1.6, size * 1.55);
    w.text.size = size * PX_TO_SIZE;
    if (w.text.text !== words) w.text.text = words;
  }

  private drawYear() {
    const S = this.show, t = S.time, [x, y] = this.spot;
    this.pin("Boom", "flash", x, y, 2.6 * pop(t + 0.1), 0, 1 - t / 0.35);
    for (let i = 0; i < SHREDS; i++) { const s = shred(i, t, x, y); this.pin("Shred" + i, "shred", s.x, s.y, s.size, s.turn, s.alpha); }
    for (let i = 0; i < PIECES && t < FALL; i++) {
      const p = paper(i, t, x, y), w = 38 * Math.abs(p.flat), c = i % 5, n = Math.min(LEVELS - 1, Math.round((1 - p.alpha) * LEVELS));
      if (p.alpha > 0.12 && w > 1) this.papers.add(p.x, p.y, [-w / 2, -13, w, 26], p.turn, [(c + 0.02) / 5, (n + 0.03) / LEVELS, (c + 0.98) / 5, (n + 0.97) / LEVELS]);
    }
    this.pin("Year", "year", 540, this.yearY, YEAR * pop(t - TIME.year) * beat(t));
    S.bursts.forEach((b, n) => {
      const a = t - b.at;
      this.pin("Flash" + n, "flash", b.x, b.y, b.size / 420, 0, 1 - a / 0.25);
      for (let i = 0; i < BURST.rays; i++) { const r = ray(b, i, a); this.sparks.ray(b.x + r[0], b.y + r[1], b.hue, Math.max(48, r[3]) / 42, r[2], r[4], 0.9); }
    });
  }

  private send(l: Layer) {
    const { quads, builder } = l, some = quads.i.length > 0;
    if (some) {
      if (builder.getIndicesCount() > 0) builder.eraseIndices(0, builder.getIndicesCount()); // Lens Studio refuses to erase nothing
      if (builder.getVerticesCount() > 0) builder.eraseVertices(0, builder.getVerticesCount());
      builder.appendVerticesInterleaved(quads.v);
      builder.appendIndices(quads.i);
      builder.updateMesh();
    }
    if (l.obj.enabled !== some) l.obj.enabled = some;
  }
}
