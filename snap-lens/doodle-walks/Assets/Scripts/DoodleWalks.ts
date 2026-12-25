// DoodleWalks.ts — draw anything with a finger: it gets eyes and legs, walks, leaps on your head and dances. No words.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head : a Head Binding under the Camera Object.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The pen: Ink.ts. Eyes, legs and movements: Rig.ts. The order of the show: Show.ts. Places: Layout.ts.

import { Ink } from "./Ink";
import { BOX, COLORS, COLOR_SMALL, DRAW, DRAW_AGAIN, EYE, GROUND, HAND_PATH, PEN, TOOLS } from "./Layout";
import { BONE, makeRig, Rig, standing } from "./Rig";
import { HeadSpot, Show, SHRINK, TOP } from "./Show";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ DoodleWalks: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  bar: load(() => requireAsset("../Textures/bar.png"), "bar.png") as Texture,
  btn_clear: load(() => requireAsset("../Textures/btn_clear.png"), "btn_clear.png") as Texture,
  btn_done: load(() => requireAsset("../Textures/btn_done.png"), "btn_done.png") as Texture,
  btn_done_off: load(() => requireAsset("../Textures/btn_done_off.png"), "btn_done_off.png") as Texture,
  btn_draw: load(() => requireAsset("../Textures/btn_draw.png"), "btn_draw.png") as Texture,
  color_1: load(() => requireAsset("../Textures/color_1.png"), "color_1.png") as Texture,
  color_2: load(() => requireAsset("../Textures/color_2.png"), "color_2.png") as Texture,
  color_3: load(() => requireAsset("../Textures/color_3.png"), "color_3.png") as Texture,
  color_4: load(() => requireAsset("../Textures/color_4.png"), "color_4.png") as Texture,
  dust: load(() => requireAsset("../Textures/dust.png"), "dust.png") as Texture,
  eye: load(() => requireAsset("../Textures/eye.png"), "eye.png") as Texture,
  eye_closed: load(() => requireAsset("../Textures/eye_closed.png"), "eye_closed.png") as Texture,
  glow: load(() => requireAsset("../Textures/glow.png"), "glow.png") as Texture,
  hand: load(() => requireAsset("../Textures/hand.png"), "hand.png") as Texture,
  hint: load(() => requireAsset("../Textures/hint.png"), "hint.png") as Texture,
  limb_edge: load(() => requireAsset("../Textures/limb_edge.png"), "limb_edge.png") as Texture,
  limb_ink: load(() => requireAsset("../Textures/limb_ink.png"), "limb_ink.png") as Texture,
  note_1: load(() => requireAsset("../Textures/note_1.png"), "note_1.png") as Texture,
  note_2: load(() => requireAsset("../Textures/note_2.png"), "note_2.png") as Texture,
  note_3: load(() => requireAsset("../Textures/note_3.png"), "note_3.png") as Texture,
  pupil: load(() => requireAsset("../Textures/pupil.png"), "pupil.png") as Texture,
  ring_1: load(() => requireAsset("../Textures/ring_1.png"), "ring_1.png") as Texture,
  ring_10: load(() => requireAsset("../Textures/ring_10.png"), "ring_10.png") as Texture,
  ring_11: load(() => requireAsset("../Textures/ring_11.png"), "ring_11.png") as Texture,
  ring_12: load(() => requireAsset("../Textures/ring_12.png"), "ring_12.png") as Texture,
  ring_2: load(() => requireAsset("../Textures/ring_2.png"), "ring_2.png") as Texture,
  ring_3: load(() => requireAsset("../Textures/ring_3.png"), "ring_3.png") as Texture,
  ring_4: load(() => requireAsset("../Textures/ring_4.png"), "ring_4.png") as Texture,
  ring_5: load(() => requireAsset("../Textures/ring_5.png"), "ring_5.png") as Texture,
  ring_6: load(() => requireAsset("../Textures/ring_6.png"), "ring_6.png") as Texture,
  ring_7: load(() => requireAsset("../Textures/ring_7.png"), "ring_7.png") as Texture,
  ring_8: load(() => requireAsset("../Textures/ring_8.png"), "ring_8.png") as Texture,
  ring_9: load(() => requireAsset("../Textures/ring_9.png"), "ring_9.png") as Texture,
  shadow: load(() => requireAsset("../Textures/shadow.png"), "shadow.png") as Texture,
  shoe: load(() => requireAsset("../Textures/shoe.png"), "shoe.png") as Texture,
  shoe_left: load(() => requireAsset("../Textures/shoe_left.png"), "shoe_left.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  alive: load(() => requireAsset("../Audio/alive.wav"), "alive.wav"),
  clear: load(() => requireAsset("../Audio/clear.wav"), "clear.wav"),
  dance: load(() => requireAsset("../Audio/dance.wav"), "dance.wav"),
  leap: load(() => requireAsset("../Audio/leap.wav"), "leap.wav"),
  scribble: load(() => requireAsset("../Audio/scribble.wav"), "scribble.wav"),
  step: load(() => requireAsset("../Audio/step.wav"), "step.wav"),
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const QUIET = 2; // seconds without drawing, then it comes alive by itself
const STILL = 0.12; // the finger stopped: the pen is silent
const HAND_TIME = 1.8;
const HEAD_HALF = 7.5; // cm from the middle of the head to an ear
// measured in Lens Studio, in face widths
const HEAD_LOW = 0.4; // the Head Binding is this much below the middle of the face
const HAIR = 0.84; // the top of the head is this much above the middle of the face
/** Sparks when it comes alive: x, y, size. */
const SPARKS = [[250, 960, 0.9], [850, 950, 1], [270, 1200, 0.6], [850, 1190, 0.65], [780, 1030, 0.5]];
const NOTES = [[-300, -60, 1.1, -10], [310, -110, 1.3, 12], [330, 110, 0.8, -6]]; // from the figure: x, y, size, turn

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const turned = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

@component
export class DoodleWalks extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private faceCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};

  private ink = new Ink(DRAW.w / DRAW.pixel, DRAW.h / DRAW.pixel, PEN.ink / DRAW.pixel, PEN.edge / DRAW.pixel);
  private art: Texture;
  private pixels: ProceduralTextureProvider;
  private color = 0;
  private finger = -1;
  private rig: Rig = null; // of the drawing so far; null: nothing worth waking up
  private quiet = -1; // seconds since the last line; -1: not waiting
  private moved = -9; // when the finger moved last
  private show: Show = null; // null: still drawing

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private spot: HeadSpot = null;
  private last = -1;
  private began = 0;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    this.faceCam = this.head ? this.findCamera(this.head) : null;
    if (!this.template || !this.faceCam) {
      print("❌ DoodleWalks: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }

    this.art = ProceduralTextureProvider.createWithFormat(this.ink.w, this.ink.h, TextureFormat.RGBA8Unorm);
    this.pixels = this.art.control as ProceduralTextureProvider;
    this.sendInk();
    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(true);

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onStart(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.onMove(e));
    this.createEvent("TouchEndEvent").bind((e) => this.onEnd(e));
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    try { // 93 points on the face, 0..1 from the top left. They may also come with nobody there
      (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => {
        this.marks = points.map((p) => this.toStage(p));
        this.marksAt = getTime();
      });
    } catch (e) {
      print("⚠️ DoodleWalks landmarks: " + e);
    }
  }

  /** ours: every touch is for drawing. Otherwise swipes go to Snapchat; a double tap never flips the camera. */
  private blockTouches(ours: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !ours);
    } catch (e) {
      print("⚠️ DoodleWalks touch: " + e);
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

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "DoodleStage"), many = (n: number, name: string, tex: string) => {
      for (let i = 0; i < n; i++) this.sprite(name + i, TEX[tex]);
    };
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    // back to front
    many(1, "Glow", "glow");
    many(1, "Shadow", "shadow");
    many(6, "Dust", "dust");
    many(4, "Edge", "limb_edge");
    many(4, "Limb", "limb_ink");
    many(2, "Shoe", "shoe");
    this.sprite("Art", this.art);
    many(2, "Eye", "eye");
    many(2, "Pupil", "pupil");
    many(5, "Spark", "spark");
    for (let i = 0; i < 3; i++) this.sprite("Note" + i, TEX["note_" + (i + 1)]);
    many(1, "Hint", "hint");
    many(1, "Bar", "bar");
    many(1, "Clear", "btn_clear");
    COLORS.forEach((_, i) => this.sprite("Color" + i, TEX["color_" + (i + 1)]));
    many(1, "Done", "btn_done");
    many(1, "Ring", "ring_1");
    many(1, "Again", "btn_draw");
    many(1, "Hand", "hand");
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("DoodleAudio");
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
      print("⚠️ DoodleWalks audio: " + e);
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

  // ---------------- drawing with the finger ----------------

  private onStart(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition()), hit = ([bx, by, r]: number[]) => Math.hypot(x - bx, y - by) <= r;
    if (this.show) {
      if (hit(DRAW_AGAIN)) {
        this.play("tap");
        this.restart();
      }
      return;
    }
    if (this.finger >= 0) return; // one finger draws
    this.began = -1;
    if (hit(TOOLS.done)) {
      if (this.rig) this.wake();
      return;
    }
    if (this.rig) this.quiet = 0; // any touch starts the wait again
    if (hit(TOOLS.clear)) {
      this.play("clear");
      this.restart();
      return;
    }
    const c = TOOLS.colors.findIndex(hit);
    if (c >= 0) {
      this.color = c;
      this.play("tap");
    } else if (x >= DRAW.x && x <= DRAW.x + DRAW.w && y >= DRAW.y && y <= DRAW.y + DRAW.h) {
      this.finger = e.getTouchId();
      this.quiet = -1;
      this.ink.down((x - DRAW.x) / DRAW.pixel, (y - DRAW.y) / DRAW.pixel, COLORS[this.color]);
    }
  }

  private onMove(e: TouchMoveEvent) {
    if (this.show || e.getTouchId() !== this.finger) return;
    const [x, y] = this.toStage(e.getTouchPosition());
    this.ink.move((x - DRAW.x) / DRAW.pixel, (y - DRAW.y) / DRAW.pixel);
    if (getTime() - this.moved > STILL) this.play("scribble", -1);
    this.moved = getTime();
  }

  private onEnd(e: TouchEndEvent) {
    if (this.show || e.getTouchId() !== this.finger) return;
    this.finger = -1;
    this.ink.up();
    this.rig = makeRig(this.ink.w, this.ink.h, (x, y) => this.ink.filled(x, y), DRAW.pixel);
    this.quiet = this.rig ? 0 : -1;
  }

  /** Sends only the part the pen touched. */
  private sendInk() {
    const d = this.ink.take();
    if (d) this.pixels.setPixels(d.x, d.y, d.w, d.h, d.px);
  }

  private wake() {
    const r = this.rig;
    this.hush("scribble");
    this.show = new Show(r, { x: DRAW.x + r.cx * DRAW.pixel, y: DRAW.y + r.cy * DRAW.pixel, k: DRAW.pixel / r.scale });
    this.blockTouches(false);
  }

  private restart() {
    for (const k of ["scribble", "dance", "alive"]) this.hush(k);
    this.ink.clear();
    this.show = null;
    this.rig = null;
    this.finger = this.quiet = -1;
    this.began = getTime();
    this.blockTouches(true);
  }

  // ---------------- the head ----------------

  /** Follows the top of the head softly. */
  private readHead(dt: number) {
    if (!this.seen) {
      this.spot = null;
      return;
    }
    const m = this.head.getTransform().getWorldTransform();
    const on = (x: number) => this.toStage(this.faceCam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(x, 0, 0))));
    let a = on(-HEAD_HALF), b = on(HEAD_HALF), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (a[0] > b[0]) [a, b] = [b, a];
    const lean = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, up = (from: number[], much: number) => {
      const p = turned(0, -much * w, lean);
      return [from[0] + p[0], from[1] + p[1]];
    };
    let mid = up(on(0), HEAD_LOW);
    if (this.marks.length > 10 && getTime() - this.marksAt < 0.3) {
      const xs = this.marks.map((p) => p[0]), ys = this.marks.map((p) => p[1]), l = Math.min(...xs), r = Math.max(...xs);
      if (r - l > 30) {
        w = r - l;
        mid = [(l + r) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
      }
    }
    const [x, y] = up(mid, HAIR);
    if (!(isFinite(x) && isFinite(y) && isFinite(w) && w > 30)) return;
    const s = this.spot || { x, y, w }, k = 1 - Math.exp(-dt * 12);
    this.spot = { x: s.x + (x - s.x) * k, y: s.y + (y - s.y) * k, w: s.w + (w - s.w) * k };
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    this.readHead(dt);
    if (this.show) this.show.top = TOP - (STAGE_H / this.stage.hh - STAGE_H) / 2;
    if (now - this.moved > STILL) this.hush("scribble");
    if (!this.show && this.quiet >= 0 && (this.quiet += dt) >= QUIET) this.wake();
    else if (this.show) for (const s of this.show.update(dt, this.spot)) this.play(s, s === "dance" ? -1 : 1);
    this.sendInk();
    for (const k in this.sprites) this.sprites[k].on = false;
    if (this.show) this.drawShow(now);
    else this.drawTools(now);
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
  }

  // ---------------- what is on the screen ----------------

  /** cx, cy: the middle; deg: clockwise. */
  private put(name: string, cx: number, cy: number, w: number, h: number, deg = 0, alpha = 1, tex: Texture = null) {
    if (alpha <= 0 || w <= 0 || h <= 0) return;
    const s = this.sprites[name];
    s.on = true;
    if (tex) s.img.mainPass.baseTex = tex;
    s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis((-deg * Math.PI) / 180, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** A picture whose own point (see BOX) lies at x, y. It is stretched by kx, ky, then turned around that point. */
  private pin(name: string, box: string, x: number, y: number, kx = 1, ky = kx, deg = 0, alpha = 1) {
    const mirror = box === "shoe_left", [l, t, w, h] = BOX[mirror ? "shoe" : box], c = turned((mirror ? -1 : 1) * (l + w / 2) * kx, (t + h / 2) * ky, deg);
    this.put(name, x + c[0], y + c[1], w * kx, h * ky, deg, alpha, TEX[box]);
  }

  private drawTools(now: number) {
    this.put("Art", DRAW.x + DRAW.w / 2, DRAW.y + DRAW.h / 2, DRAW.w, DRAW.h);
    this.pin("Bar0", "bar", 0, 0);
    this.pin("Clear0", "btn_clear", TOOLS.clear[0], TOOLS.clear[1]);
    TOOLS.colors.forEach(([x, y], i) => this.pin("Color" + i, "color_" + (i + 1), x, y, i === this.color ? 1 : COLOR_SMALL));
    const [dx, dy] = TOOLS.done;
    this.pin("Done0", this.rig ? "btn_done" : "btn_done_off", dx, dy);
    if (this.quiet >= 0) this.pin("Ring0", "ring_" + clamp(Math.floor((this.quiet / QUIET) * 12) + 1, 1, 12), dx, dy);
    if (this.began < 0) return;
    // nobody touched yet: a hand shows what to do
    const u = ((now - this.began) % HAND_TIME) / HAND_TIME, n = HAND_PATH.length - 1, v = clamp((u - 0.1) / 0.7) * n, i = Math.min(n - 1, Math.floor(v)), f = v - i;
    const P = (k: number) => HAND_PATH[clamp(k, 0, n)], at = [0, 1].map((c) => { // a smooth curve through the points
      const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]];
      return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)));
    });
    this.pin("Hint0", "hint", 0, 0);
    this.pin("Hand0", "hand", at[0], at[1], 1, 1, 0, Math.min(clamp(u / 0.08), clamp((1 - u) / 0.08)));
  }

  private drawShow(now: number) {
    const S = this.show, t = S.t, { x, k } = S.at, y = S.at.sole - k * standing(S.rig), born = t - SHRINK;
    if (S.phase === "alive") {
      this.pin("Glow0", "glow", x, y, 1, 1, 0, clamp(t / SHRINK) * clamp((1.9 - born) / 0.4));
      SPARKS.forEach(([sx, sy, s], i) => {
        const u = clamp((born - 1.25 - i * 0.05) / 0.5);
        this.pin("Spark" + i, "spark", sx, sy, s * Math.sin(u * Math.PI));
      });
    }
    if (S.onGround) this.pin("Shadow0", "shadow", x, GROUND, k, k, 0, 1 + S.pose.dy / 120);
    S.dust.forEach(([px, age], i) => { if (i < 6) this.pin("Dust" + i, "dust", px, GROUND - 6 - age * 14, k, k, 0, 1 - age / 0.9); });
    this.figure(x, y, k);
    if (S.phase === "dance") NOTES.forEach(([nx, ny, s, turn], i) => {
      const u = (now / 2.4 + i / 3) % 1;
      this.pin("Note" + i, "note_" + (i + 1), clamp(x + nx * k, 70, 1010), Math.max(S.top - 20, y + (ny + 60 - 150 * u) * k), s * k * clamp(u / 0.12), undefined, turn + 8 * Math.sin(now * 4 + i), clamp((1 - u) / 0.3));
    });
    this.pin("Again0", "btn_draw", DRAW_AGAIN[0], DRAW_AGAIN[1], clamp(t / 0.2 + (S.phase === "alive" ? 0 : 1)));
  }

  /** The living drawing: legs, shoes, the drawing itself, eyes. */
  private figure(x: number, y: number, k: number) {
    const r = this.show.rig, q = this.show.pose, { turn, sx, sy, grown } = q;
    x += q.dx * k;
    y += q.dy * k;
    /** A point of the body, turned and squashed with it. */
    const body = (px: number, py: number) => { const p = turned(px * sx * k, py * sy * k, turn); return [x + p[0], y + p[1]]; };
    const leg = (p: number[]) => [x + p[0] * k, y + p[1] * k];
    if (grown > 0.02) q.legs.forEach((l, i) => {
      const joints = [body(r.hips[i][0], r.hips[i][1]), leg(l.knee), leg(l.ankle)];
      for (let j = 0; j < 2; j++) {
        const [a, b] = [joints[j], joints[j + 1]], deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, long = Math.hypot(b[0] - a[0], b[1] - a[1]) / BONE;
        this.pin("Edge" + (i * 2 + j), "limb_edge", a[0], a[1], long, k, deg);
        this.pin("Limb" + (i * 2 + j), "limb_ink", a[0], a[1], long, k, deg);
      }
      this.pin("Shoe" + i, l.dir > 0 ? "shoe" : "shoe_left", joints[2][0], joints[2][1], k * Math.min(1, grown), undefined, l.turn);
    });
    const c = body((this.ink.w / 2 - r.cx) * r.scale, (this.ink.h / 2 - r.cy) * r.scale);
    this.put("Art", c[0], c[1], this.ink.w * r.scale * sx * k, this.ink.h * r.scale * sy * k, turn);
    const e = r.eyes, s = e.s * q.eyeScale;
    if (s > 0) for (const i of [0, 1]) {
      const ex = e.x + (i ? 1 : -1) * EYE.apart * s, at = body(ex, e.y), look = body(ex + q.look[0] * EYE.lookX * s, e.y + q.look[1] * EYE.lookY * s);
      this.pin("Eye" + i, q.closed ? "eye_closed" : "eye", at[0], at[1], s * sx * k, s * sy * k, turn);
      if (!q.closed) this.pin("Pupil" + i, "pupil", look[0], look[1], s * sx * k, s * sy * k, turn);
    }
  }
}
