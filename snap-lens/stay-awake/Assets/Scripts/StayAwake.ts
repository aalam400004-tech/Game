// StayAwake.ts — do not fall asleep: raise your brows to wake up. Close your eyes too long and your photo gets drawn on. No words.
//
// Inspector (4 slots, and a checkbox that stays off):
//   Ui        : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head      : a Head Binding under the Camera Object.
//   Face Mesh : a Face Mesh of the Asset Browser. It reads the eyes and the brows; it is never drawn.
//   Camera Tex: the Device Camera Texture, for the photo.
//   Numbers   : for testing only, writes the readings on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The round, the blink and all times: Rules.ts. Eyes and lips: Face.ts. The still photo: Photo.ts. Places: Layout.ts.

import { Spots, spotsOf, towards, turned } from "./Face";
import { AGAIN, arcAt, BOX, GAP, HINT, METER, METER_FACE, METER_STEPS, MOUSTACHE_LOW, PEN, PHOTO, PHOTO_TURN, PHOTO_WINDOW, SAMPLE_GAP, SPARKS, STEPS, SUN, WIN_SPARKS, ZEDS } from "./Layout";
import { cut } from "./Photo";
import { drawn, Event, Face, hintFrame, LOST, night, photoCrop, pop, Round, ROUND, shrink, WINDOW } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ StayAwake: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  dot_off: load(() => requireAsset("../Textures/dot_off.png"), "dot_off.png") as Texture,
  dot_on: load(() => requireAsset("../Textures/dot_on.png"), "dot_on.png") as Texture,
  glasses_1: load(() => requireAsset("../Textures/glasses_1.png"), "glasses_1.png") as Texture,
  glasses_2: load(() => requireAsset("../Textures/glasses_2.png"), "glasses_2.png") as Texture,
  glasses_3: load(() => requireAsset("../Textures/glasses_3.png"), "glasses_3.png") as Texture,
  glasses_4: load(() => requireAsset("../Textures/glasses_4.png"), "glasses_4.png") as Texture,
  glasses_5: load(() => requireAsset("../Textures/glasses_5.png"), "glasses_5.png") as Texture,
  glasses_6: load(() => requireAsset("../Textures/glasses_6.png"), "glasses_6.png") as Texture,
  glasses_7: load(() => requireAsset("../Textures/glasses_7.png"), "glasses_7.png") as Texture,
  glasses_8: load(() => requireAsset("../Textures/glasses_8.png"), "glasses_8.png") as Texture,
  heart: load(() => requireAsset("../Textures/heart.png"), "heart.png") as Texture,
  hint_1: load(() => requireAsset("../Textures/hint_1.png"), "hint_1.png") as Texture,
  hint_2: load(() => requireAsset("../Textures/hint_2.png"), "hint_2.png") as Texture,
  hint_3: load(() => requireAsset("../Textures/hint_3.png"), "hint_3.png") as Texture,
  hint_4: load(() => requireAsset("../Textures/hint_4.png"), "hint_4.png") as Texture,
  hint_5: load(() => requireAsset("../Textures/hint_5.png"), "hint_5.png") as Texture,
  meter_0: load(() => requireAsset("../Textures/meter_0.png"), "meter_0.png") as Texture,
  meter_1: load(() => requireAsset("../Textures/meter_1.png"), "meter_1.png") as Texture,
  meter_2: load(() => requireAsset("../Textures/meter_2.png"), "meter_2.png") as Texture,
  meter_3: load(() => requireAsset("../Textures/meter_3.png"), "meter_3.png") as Texture,
  meter_4: load(() => requireAsset("../Textures/meter_4.png"), "meter_4.png") as Texture,
  meter_5: load(() => requireAsset("../Textures/meter_5.png"), "meter_5.png") as Texture,
  meter_6: load(() => requireAsset("../Textures/meter_6.png"), "meter_6.png") as Texture,
  meter_7: load(() => requireAsset("../Textures/meter_7.png"), "meter_7.png") as Texture,
  meter_8: load(() => requireAsset("../Textures/meter_8.png"), "meter_8.png") as Texture,
  meter_9: load(() => requireAsset("../Textures/meter_9.png"), "meter_9.png") as Texture,
  meter_10: load(() => requireAsset("../Textures/meter_10.png"), "meter_10.png") as Texture,
  meter_11: load(() => requireAsset("../Textures/meter_11.png"), "meter_11.png") as Texture,
  meter_12: load(() => requireAsset("../Textures/meter_12.png"), "meter_12.png") as Texture,
  meter_13: load(() => requireAsset("../Textures/meter_13.png"), "meter_13.png") as Texture,
  meter_14: load(() => requireAsset("../Textures/meter_14.png"), "meter_14.png") as Texture,
  meter_15: load(() => requireAsset("../Textures/meter_15.png"), "meter_15.png") as Texture,
  meter_16: load(() => requireAsset("../Textures/meter_16.png"), "meter_16.png") as Texture,
  meter_17: load(() => requireAsset("../Textures/meter_17.png"), "meter_17.png") as Texture,
  meter_18: load(() => requireAsset("../Textures/meter_18.png"), "meter_18.png") as Texture,
  meter_19: load(() => requireAsset("../Textures/meter_19.png"), "meter_19.png") as Texture,
  meter_20: load(() => requireAsset("../Textures/meter_20.png"), "meter_20.png") as Texture,
  moon: load(() => requireAsset("../Textures/moon.png"), "moon.png") as Texture,
  moustache_1: load(() => requireAsset("../Textures/moustache_1.png"), "moustache_1.png") as Texture,
  moustache_2: load(() => requireAsset("../Textures/moustache_2.png"), "moustache_2.png") as Texture,
  moustache_3: load(() => requireAsset("../Textures/moustache_3.png"), "moustache_3.png") as Texture,
  moustache_4: load(() => requireAsset("../Textures/moustache_4.png"), "moustache_4.png") as Texture,
  moustache_5: load(() => requireAsset("../Textures/moustache_5.png"), "moustache_5.png") as Texture,
  moustache_6: load(() => requireAsset("../Textures/moustache_6.png"), "moustache_6.png") as Texture,
  moustache_7: load(() => requireAsset("../Textures/moustache_7.png"), "moustache_7.png") as Texture,
  moustache_8: load(() => requireAsset("../Textures/moustache_8.png"), "moustache_8.png") as Texture,
  night_bottom: load(() => requireAsset("../Textures/night_bottom.png"), "night_bottom.png") as Texture,
  night_top: load(() => requireAsset("../Textures/night_top.png"), "night_top.png") as Texture,
  pen: load(() => requireAsset("../Textures/pen.png"), "pen.png") as Texture,
  photo_frame: load(() => requireAsset("../Textures/photo_frame.png"), "photo_frame.png") as Texture,
  sleepy_1: load(() => requireAsset("../Textures/sleepy_1.png"), "sleepy_1.png") as Texture,
  sleepy_2: load(() => requireAsset("../Textures/sleepy_2.png"), "sleepy_2.png") as Texture,
  sleepy_3: load(() => requireAsset("../Textures/sleepy_3.png"), "sleepy_3.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  star: load(() => requireAsset("../Textures/star.png"), "star.png") as Texture,
  sun: load(() => requireAsset("../Textures/sun.png"), "sun.png") as Texture,
  sun_big: load(() => requireAsset("../Textures/sun_big.png"), "sun_big.png") as Texture,
  sun_glow: load(() => requireAsset("../Textures/sun_glow.png"), "sun_glow.png") as Texture,
  white: load(() => requireAsset("../Textures/white.png"), "white.png") as Texture,
  zed: load(() => requireAsset("../Textures/zed.png"), "zed.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  lullaby: load(() => requireAsset("../Audio/lullaby.wav"), "lullaby.wav"),
  pop: load(() => requireAsset("../Audio/pop.wav"), "pop.wav"),
  scribble: load(() => requireAsset("../Audio/scribble.wav"), "scribble.wav"),
  shutter: load(() => requireAsset("../Audio/shutter.wav"), "shutter.wav"),
  snore: load(() => requireAsset("../Audio/snore.wav"), "snore.wav"),
  wake: load(() => requireAsset("../Audio/wake.wav"), "wake.wav"),
  win: load(() => requireAsset("../Audio/win.wav"), "win.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/** A still of the camera, and where the face was in it. */
interface Still { tex: Texture; face: Spots; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const WHITE = [1, 1, 1], NIGHT = [20 / 255, 26 / 255, 69 / 255]; // the color of the night pictures
const EDGE = 28; // the white line around the photo while it fills the screen
const FACE_TOP = 1.7; // the top of the hair above the eyes, in eye distances
const DOTS = 16;
/** From losing: which sound when. */
const LOST_SOUNDS: [number, string][] = [[0, "shutter"], [0.3, "snore"], [LOST.glasses[0], "scribble"], [LOST.moustache[0], "scribble"], [LOST.star, "pop"], [LOST.heart, "pop"]];
const WIN_AGAIN = 1; // the button comes this long after winning

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

@component
export class StayAwake extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("Face Mesh من Asset Browser")
  faceMesh: RenderMesh;

  @input
  @hint("Device Camera Texture")
  cameraTex: Texture;

  @input
  @hint("للتجربة بس: يكتب قراءة العيون والحواجب على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};

  private seen = false;
  private reading = [0, 0, 0]; // left eye, right eye, brows
  private readAt = -9;
  private marks: number[][] = [];
  private marksAt = -9;
  private face = new Face();
  private spots: Spots = null;
  private round = new Round();
  private sleep = 0; // as shown
  private time = 0;
  private woke = 9; // since the last raise
  private ended = 0; // since losing or winning
  private kept: Still = null;
  private lost: Still = null;
  private part: Texture = null; // the part of the photo that stays in the frame
  private singing = false;
  private last = -1;
  private label: Text = null;
  private range = [9, -9, 9, -9];
  private shutFor = 0;
  private times: string[] = [];
  private fps = 30;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head || !this.faceMesh) {
      print("❌ StayAwake: حط Screen Image في خانة Ui، و Head Binding في خانة Head، و Face Mesh في خانة Face Mesh");
      return;
    }
    if (!this.cameraTex) print("⚠️ StayAwake: خانة Camera Tex فاضية، حط فيها Device Camera Texture");
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    try { // taps are ours: a double tap never flips the camera. Swipes stay with Snapchat
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ StayAwake touch: " + e);
    }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("FaceFoundEvent").bind(() => { this.seen = true; this.face = new Face(); this.spots = this.kept = null; });
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    try { // 93 points on the face, 0..1 from the top left. They may also come with nobody there
      (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => {
        this.marks = points.map((p) => this.toStage(p));
        this.marksAt = getTime();
      });
      (this.faceMesh.control as FaceRenderObjectProvider).onExpressionWeightsUpdate.add((w: NamedValues) => {
        const v = (n: string) => w.values[w.names.indexOf(n)];
        this.reading = [v("EyeBlinkLeft"), v("EyeBlinkRight"), (v("BrowsUpLeft") + v("BrowsUpRight")) / 2];
        this.readAt = getTime();
      });
    } catch (e) {
      print("❌ StayAwake: ما نقدر نقرأ الوجه. تأكد من Head Binding و Face Mesh. " + e);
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

  private makeObject(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    if (parent) o.setParent(parent);
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  private sprite(name: string, tex: Texture) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false };
  }

  /** Everything on the screen, back to front. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "AwakeStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    const list = ["Shot", "NightTop", "NightBottom"];
    for (let i = 1; i < DOTS; i++) list.push("Dot" + i);
    list.push("Sun", "Moon", "Meter", "Sleepy", ...ZEDS.map((_, i) => "Zed" + i), "Glow", "SunBig", ...WIN_SPARKS.map((_, i) => "Spark" + i), "Hint");
    list.push("Dim", "Part", "Glasses", "Moustache", "Star", "Heart", "Frame", "Pen", "EdgeTop", "EdgeBottom", "EdgeLeft", "EdgeRight", "Again", "Flash");
    for (const n of list) this.sprite(n, TEX.white);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("AwakeAudio");
    holder.setParent(this.getSceneObject());
    for (const k in SND) {
      if (!SND[k]) continue;
      const o = global.scene.createSceneObject("Snd_" + k);
      o.setParent(holder);
      const comp = o.createComponent("Component.AudioComponent") as AudioComponent;
      comp.audioTrack = SND[k];
      try { comp.playbackMode = Audio.PlaybackMode.LowLatency; } catch (e) { /* older runtime */ }
      this.sounds[k] = comp;
    }
  }

  private play(k: string, loops = 1) {
    try {
      this.hush(k);
      if (this.sounds[k]) this.sounds[k].play(loops);
    } catch (e) {
      print("⚠️ StayAwake audio: " + e);
    }
  }

  private hush(k: string) {
    const c = this.sounds[k];
    if (c && c.isPlaying()) c.stop(false);
  }

  // ---------------- the screen ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16;
    const want = STAGE_W / STAGE_H;
    this.stage = aspect < want ? { hw: 1, hh: aspect / want } : { hw: want / aspect, hh: 1 };
    this.stageST.anchors = Rect.create(-this.stage.hw, this.stage.hw, -this.stage.hh, this.stage.hh);
  }

  /** Screen fraction (0..1 from the top-left) -> stage design pixels. */
  private toStage(p: vec2): number[] {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  /** The whole screen in stage pixels: left, top, width, height. More than the stage on tall phones. */
  private screen(): number[] {
    const w = STAGE_W / this.stage.hw, h = STAGE_H / this.stage.hh;
    return [(STAGE_W - w) / 2, (STAGE_H - h) / 2, w, h];
  }

  // ---------------- the photo ----------------

  private snap(): Still {
    try {
      return { tex: this.cameraTex.copyFrame(), face: this.spots };
    } catch (e) {
      print("⚠️ StayAwake copyFrame: " + e);
      return { tex: null, face: this.spots };
    }
  }

  /** How big the camera picture is when it covers the screen, as Lens Studio draws it: width, height in stage pixels. */
  private cover(tex: Texture): number[] {
    const [, , w, h] = this.screen(), shape = tex.getHeight() > 0 ? tex.getWidth() / tex.getHeight() : w / h;
    return shape > w / h ? [h * shape, h] : [w, w / shape];
  }

  /** The part of the screen that goes in the frame. */
  private crop(): number[] {
    const f = this.lost.face;
    return photoCrop(f.eyes[0], f.eyes[1], f.gap);
  }

  private lose(still: Still) {
    this.lost = still;
    this.part = null;
    if (!still.tex) return;
    const [x, y, w, h] = this.crop(), [W, H] = this.cover(still.tex);
    this.part = cut(still.tex, [(x - STAGE_W / 2) / W + 0.5, (y - STAGE_H / 2) / H + 0.5, w / W, h / H]);
  }

  // ---------------- the round ----------------

  private canAgain(): boolean {
    return (this.round.state === "lost" && this.ended > LOST.again) || (this.round.state === "won" && this.ended > WIN_AGAIN);
  }

  private touch(e: TouchStartEvent) {
    const p = this.toStage(e.getTouchPosition());
    if (!this.canAgain() || Math.hypot(p[0] - AGAIN[0], p[1] - AGAIN[1]) > AGAIN[2]) return;
    this.play("pop");
    this.hush("snore");
    this.round.again();
    this.sleep = this.round.sleep;
    this.kept = this.lost = this.part = null;
    this.woke = 9;
  }

  private happen(e: Event) {
    if (e === "start" || e === "wake") { this.play("wake"); this.woke = 0; }
    if (e === "keep") this.kept = this.snap();
    if (e === "win") this.play("win");
    if (e === "asleep") this.lose(this.snap());
    if (e === "full") this.lose(this.kept || this.snap());
    if (e === "win" || e === "asleep" || e === "full") this.ended = 0;
  }

  private read(dt: number) {
    const now = getTime(), s = this.seen && now - this.marksAt < 0.3 ? spotsOf(this.marks) : null, [l, r, b] = this.reading;
    if (!s || now - this.readAt > 0.3 || !isFinite(l + r + b)) return false;
    this.spots = this.spots ? towards(this.spots, s, 1 - Math.exp(-dt * 25)) : s;
    this.face.step(l, r, b, dt);
    return true;
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last), R = this.round;
    this.last = now;
    this.time += dt;
    this.woke += dt;
    this.layoutStage();
    if (R.state === "lost" || R.state === "won") {
      const was = this.ended;
      this.ended += dt;
      if (R.state === "lost") for (const [at, s] of LOST_SOUNDS) if (at > was && at <= this.ended) this.play(s);
    }
    const here = this.read(dt);
    if (here) for (const e of R.step(this.face, dt)) {
      this.happen(e);
      if (R.state === "lost") this.play(LOST_SOUNDS[0][1]);
    }
    this.sleep += (R.sleep - this.sleep) * (1 - Math.exp(-dt * 8));
    const sing = here && R.state === "play";
    if (sing !== this.singing) {
      this.singing = sing;
      if (sing) this.play("lullaby", -1);
      else this.hush("lullaby");
    }

    if (this.label && here) this.writeNumbers(dt);

    for (const k in this.sprites) this.sprites[k].on = false;
    if (R.state === "lost") this.drawLost(this.ended);
    else if (R.state === "won") this.drawWin(this.ended);
    else this.drawPlay(here);
    if (this.canAgain()) this.pin("Again", "again", AGAIN[0], AGAIN[1], pop(this.ended, R.state === "lost" ? LOST.again : WIN_AGAIN));
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.36, -0.1);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  /** Both eyes and the brows now, with the lowest and highest so far; how long the eyes were closed the last times. */
  private writeNumbers(dt: number) {
    const [l, r, b] = this.reading, e = Math.min(l, r), R = this.range, n = (v: number) => v.toFixed(2);
    this.range = [Math.min(R[0], e), Math.max(R[1], e), Math.min(R[2], b), Math.max(R[3], b)];
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    if (this.face.closed) this.shutFor += dt;
    else if (this.shutFor > 0) { this.times = [n(this.shutFor)].concat(this.times).slice(0, 6); this.shutFor = 0; }
    this.label.text = "EYES " + n(l) + " " + n(r) + " (" + this.range.slice(0, 2).map(n).join(" - ") + ")\nSHUT " + n(this.face.shut) + (this.face.closed ? " CLOSED" : "") + "\nTIMES " + this.times.join(" ")
      + "\nBROWS " + n(b) + " (" + this.range.slice(2).map(n).join(" - ") + ")  UP " + n(this.face.brow) + "\nFPS " + Math.round(this.fps);
  }

  // ---------------- drawing ----------------

  /** cx, cy: the middle; deg: clockwise. */
  private put(name: string, tex: Texture, cx: number, cy: number, w: number, h: number, deg = 0, alpha = 1, color = WHITE) {
    if (alpha <= 0 || w <= 0 || h <= 0 || !tex) return;
    const s = this.sprites[name];
    s.on = true;
    s.img.mainPass.baseTex = tex;
    s.img.mainPass.baseColor = new vec4(color[0], color[1], color[2], alpha);
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis((-deg * Math.PI) / 180, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** A picture whose own point (see BOX) lies at x, y, turned around that point. */
  private pin(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    const [l, t, w, h] = BOX[tex], c = turned((l + w / 2) * k, (t + h / 2) * k, deg);
    this.put(name, TEX[tex], x + c[0], y + c[1], w * k, h * k, deg, alpha);
  }

  /** One color over a part of the screen. */
  private fill(name: string, [l, t, w, h]: number[], alpha: number, color = WHITE) {
    this.put(name, TEX.white, l + w / 2, t + h / 2, w, h, 0, alpha, color);
  }

  private drawPlay(here: boolean) {
    const R = this.round, playing = R.state === "play", u = R.time / ROUND.length, f = here ? this.spots : null;
    if (playing) this.drawNight(f);
    for (let i = 1; i < DOTS; i++) {
      const v = i / DOTS, [x, y] = arcAt(v);
      if (Math.abs(v - u) >= 0.05 && v <= 0.95) this.pin("Dot" + i, v < u ? "dot_on" : "dot_off", x, y);
    }
    const sun = arcAt(1), moon = arcAt(u);
    this.pin("Sun", "sun", sun[0], sun[1], 1, 0, 0.55 + 0.45 * u);
    this.pin("Moon", "moon", moon[0], moon[1]);
    if (!playing) { this.pin("Hint", "hint_" + hintFrame(this.time), HINT[0], HINT[1]); return; }

    const s = clamp(this.sleep);
    this.pin("Meter", "meter_" + Math.round(s * METER_STEPS), METER[0], METER[1]);
    this.pin("Sleepy", "sleepy_" + (s < 0.4 ? 1 : s < 0.75 ? 2 : 3), METER_FACE[0], METER_FACE[1]);
    if (!f) return;
    const g = f.gap / SAMPLE_GAP, at = (x: number, y: number) => { const p = turned(x * g, y * g, f.lean); return [f.eyes[0] + p[0], f.eyes[1] + p[1]]; };
    if (s > 0.5) ZEDS.forEach(([x, y, k, deg], i) => {
      const p = at(x, y + 10 * Math.sin(this.time * 3 + i));
      this.pin("Zed" + i, "zed", Math.min(p[0], 940 + 80 * i), p[1], k * g, deg + f.lean, clamp((s - 0.5) / 0.08));
    });
    if (this.woke < 0.4) SPARKS.forEach(([x, y, k], i) => {
      const p = at(x, y);
      this.pin("Spark" + i, "spark", p[0], p[1], k * g, f.lean, 1 - this.woke / 0.4);
    });
  }

  /** The two dark pictures reach past the edges of any screen. */
  private drawNight(f: Spots) {
    const [left, top, w, h] = this.screen(), n = night(clamp(this.sleep), f ? f.eyes[1] - FACE_TOP * f.gap : null, f ? f.chin[1] : null), wide = Math.max(w, STAGE_W);
    const [, up, , tall] = BOX.night_top, soft = tall + up; // how much of the picture is past its edge
    const a = Math.min(n.top + up, top - 60), b = Math.max(n.bottom - up, top + h + 60);
    this.put("NightTop", TEX.night_top, left + w / 2, (a + n.top + soft) / 2, wide, n.top + soft - a, 0, n.dark);
    this.put("NightBottom", TEX.night_bottom, left + w / 2, (b + n.bottom - soft) / 2, wide, b - n.bottom + soft, 0, n.dark);
  }

  private drawLost(t: number) {
    const u = this.part ? shrink(t) : 0, all = this.screen(), [left, top, w, h] = all, still = this.lost;
    const [cx, cy, cw, ch] = this.crop(), k = cw / WINDOW[0]; // k: how big the frame is while its window is as large as that part of the screen
    let place = (x: number, y: number) => [x, y], size = 1, turn = 0;
    if (u <= 0) {
      if (still.tex) { const [W, H] = this.cover(still.tex); this.put("Shot", still.tex, STAGE_W / 2, STAGE_H / 2, W, H); }
      this.fill("EdgeTop", [left, top, w, EDGE], 1);
      this.fill("EdgeBottom", [left, top + h - EDGE, w, EDGE], 1);
      this.fill("EdgeLeft", [left, top, EDGE, h], 1);
      this.fill("EdgeRight", [left + w - EDGE, top, EDGE, h], 1);
      this.fill("Flash", all, 1 - t / LOST.flash);
    } else {
      const s = mix(k, 1, u), mx = cx + cw / 2, my = cy + ch / 2, fx = mix(mx - PHOTO_WINDOW[0] * k, PHOTO[0], u), fy = mix(my - PHOTO_WINDOW[1] * k, PHOTO[1], u);
      turn = PHOTO_TURN * u;
      size = s / k;
      const c = turned(PHOTO_WINDOW[0] * s, PHOTO_WINDOW[1] * s, turn), mid = [fx + c[0], fy + c[1]];
      place = (x, y) => { const p = turned((x - mx) * size, (y - my) * size, turn); return [mid[0] + p[0], mid[1] + p[1]]; };
      this.fill("Dim", all, 0.55 * u, NIGHT);
      this.put("Part", this.part, mid[0], mid[1], WINDOW[0] * s, WINDOW[1] * s, turn);
      this.pin("Frame", "photo_frame", fx, fy, s, turn);
    }
    this.drawDoodles(t, still.face, place, size, turn);
  }

  /** The drawings on the photo, in the measures of its face. place, size, turn: how the photo itself was moved. */
  private drawDoodles(t: number, f: Spots, place: (x: number, y: number) => number[], size: number, turn: number) {
    const g = f.gap / GAP, lean = f.lean, lip = turned((f.lip[0] - f.eyes[0]) / g, (f.lip[1] - f.eyes[1]) / g, -lean);
    const at = (x: number, y: number) => { const p = turned(x * g, y * g, lean); return place(f.eyes[0] + p[0], f.eyes[1] + p[1]); };
    const draw = (name: string, tex: string, x: number, y: number, k = 1) => { const p = at(x, y); this.pin(name, tex, p[0], p[1], k * g * size, lean + turn); };
    // the moustache lies on the upper lip of this face and never over the mouth
    const shift: { [k: string]: number[] } = { glasses: [0, 0], moustache: [lip[0], lip[1] - MOUSTACHE_LOW] };
    const steps = { glasses: drawn(t, LOST.glasses, STEPS), moustache: drawn(t, LOST.moustache, STEPS) };
    if (steps.glasses) draw("Glasses", "glasses_" + steps.glasses, 0, 0);
    if (steps.moustache) draw("Moustache", "moustache_" + steps.moustache, shift.moustache[0], shift.moustache[1]);
    for (const [name, tex, when] of [["Star", "star", LOST.star], ["Heart", "heart", LOST.heart]] as [string, string, number][]) {
      const [l, up, w, h] = BOX[tex], k = pop(t, when), x = l + w / 2, y = up + h / 2;
      if (k) draw(name, tex, x * (1 - k), y * (1 - k), k);
    }
    for (const n of ["glasses", "moustache"] as ("glasses" | "moustache")[]) {
      const [a, b] = LOST[n], tips = PEN[n], s = clamp((t - a) / (b - a)) * STEPS - 1, i = Math.max(0, Math.min(STEPS - 1, Math.floor(s))), j = Math.min(STEPS - 1, i + 1), v = clamp(s - i);
      if (t < a - 0.12 || t > b + 0.08) continue;
      const p = at(mix(tips[i][0], tips[j][0], v) + shift[n][0], mix(tips[i][1], tips[j][1], v) + shift[n][1]);
      this.pin("Pen", "pen", p[0], p[1], 1.15, 38);
    }
  }

  private drawWin(t: number) {
    const k = pop(t, 0);
    this.pin("Glow", "sun_glow", SUN[0], SUN[1], 1 + 0.04 * Math.sin(t * 3), 0, clamp(t / 0.3));
    this.pin("SunBig", "sun_big", SUN[0], SUN[1], k, 12 * Math.sin(t * 1.5));
    WIN_SPARKS.forEach(([x, y, s], i) => this.pin("Spark" + i, "spark", x, y, s * pop(t, 0.1 + 0.07 * i) * (1 + 0.15 * Math.sin(t * 5 + i * 2))));
  }
}
