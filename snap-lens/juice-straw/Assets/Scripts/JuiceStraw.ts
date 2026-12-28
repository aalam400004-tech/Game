// JuiceStraw.ts — a straw swings over a juice box: tap when it is over the hole. In: you drink. Out: the juice splashes on your face. No words.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head : a Head Binding under the Camera Object.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// Speed, hits and places: Rules.ts. The order of the game: Round.ts. Eyes, mouth and chin: Face.ts. Places: Layout.ts.

import { Face, fromHead, fromPoints, onFace, towards } from "./Face";
import { BOX, FACE_SPLATS, FACE_UNIT, HAND, MARK, SCREEN_SPLATS } from "./Layout";
import { Round } from "./Round";
import { splatSize, squeeze, STRAW, TIME } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ JuiceStraw: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  box_berry_0: load(() => requireAsset("../Textures/box_berry_0.png"), "box_berry_0.png") as Texture,
  box_berry_1: load(() => requireAsset("../Textures/box_berry_1.png"), "box_berry_1.png") as Texture,
  box_berry_2: load(() => requireAsset("../Textures/box_berry_2.png"), "box_berry_2.png") as Texture,
  box_berry_3: load(() => requireAsset("../Textures/box_berry_3.png"), "box_berry_3.png") as Texture,
  box_berry_4: load(() => requireAsset("../Textures/box_berry_4.png"), "box_berry_4.png") as Texture,
  box_grape_0: load(() => requireAsset("../Textures/box_grape_0.png"), "box_grape_0.png") as Texture,
  box_grape_1: load(() => requireAsset("../Textures/box_grape_1.png"), "box_grape_1.png") as Texture,
  box_grape_2: load(() => requireAsset("../Textures/box_grape_2.png"), "box_grape_2.png") as Texture,
  box_grape_3: load(() => requireAsset("../Textures/box_grape_3.png"), "box_grape_3.png") as Texture,
  box_grape_4: load(() => requireAsset("../Textures/box_grape_4.png"), "box_grape_4.png") as Texture,
  box_orange_0: load(() => requireAsset("../Textures/box_orange_0.png"), "box_orange_0.png") as Texture,
  box_orange_1: load(() => requireAsset("../Textures/box_orange_1.png"), "box_orange_1.png") as Texture,
  box_orange_2: load(() => requireAsset("../Textures/box_orange_2.png"), "box_orange_2.png") as Texture,
  box_orange_3: load(() => requireAsset("../Textures/box_orange_3.png"), "box_orange_3.png") as Texture,
  box_orange_4: load(() => requireAsset("../Textures/box_orange_4.png"), "box_orange_4.png") as Texture,
  drop_berry: load(() => requireAsset("../Textures/drop_berry.png"), "drop_berry.png") as Texture,
  drop_grape: load(() => requireAsset("../Textures/drop_grape.png"), "drop_grape.png") as Texture,
  drop_orange: load(() => requireAsset("../Textures/drop_orange.png"), "drop_orange.png") as Texture,
  fill_body_berry: load(() => requireAsset("../Textures/fill_body_berry.png"), "fill_body_berry.png") as Texture,
  fill_body_grape: load(() => requireAsset("../Textures/fill_body_grape.png"), "fill_body_grape.png") as Texture,
  fill_body_orange: load(() => requireAsset("../Textures/fill_body_orange.png"), "fill_body_orange.png") as Texture,
  fill_top_berry: load(() => requireAsset("../Textures/fill_top_berry.png"), "fill_top_berry.png") as Texture,
  fill_top_grape: load(() => requireAsset("../Textures/fill_top_grape.png"), "fill_top_grape.png") as Texture,
  fill_top_orange: load(() => requireAsset("../Textures/fill_top_orange.png"), "fill_top_orange.png") as Texture,
  hand: load(() => requireAsset("../Textures/hand.png"), "hand.png") as Texture,
  hole_open: load(() => requireAsset("../Textures/hole_open.png"), "hole_open.png") as Texture,
  jet_berry: load(() => requireAsset("../Textures/jet_berry.png"), "jet_berry.png") as Texture,
  jet_grape: load(() => requireAsset("../Textures/jet_grape.png"), "jet_grape.png") as Texture,
  jet_orange: load(() => requireAsset("../Textures/jet_orange.png"), "jet_orange.png") as Texture,
  mark_no: load(() => requireAsset("../Textures/mark_no.png"), "mark_no.png") as Texture,
  mark_ok: load(() => requireAsset("../Textures/mark_ok.png"), "mark_ok.png") as Texture,
  shake: load(() => requireAsset("../Textures/shake.png"), "shake.png") as Texture,
  shake_left: load(() => requireAsset("../Textures/shake_left.png"), "shake_left.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  splat_berry_1: load(() => requireAsset("../Textures/splat_berry_1.png"), "splat_berry_1.png") as Texture,
  splat_berry_2: load(() => requireAsset("../Textures/splat_berry_2.png"), "splat_berry_2.png") as Texture,
  splat_berry_3: load(() => requireAsset("../Textures/splat_berry_3.png"), "splat_berry_3.png") as Texture,
  splat_berry_4: load(() => requireAsset("../Textures/splat_berry_4.png"), "splat_berry_4.png") as Texture,
  splat_berry_5: load(() => requireAsset("../Textures/splat_berry_5.png"), "splat_berry_5.png") as Texture,
  splat_berry_6: load(() => requireAsset("../Textures/splat_berry_6.png"), "splat_berry_6.png") as Texture,
  splat_grape_1: load(() => requireAsset("../Textures/splat_grape_1.png"), "splat_grape_1.png") as Texture,
  splat_grape_2: load(() => requireAsset("../Textures/splat_grape_2.png"), "splat_grape_2.png") as Texture,
  splat_grape_3: load(() => requireAsset("../Textures/splat_grape_3.png"), "splat_grape_3.png") as Texture,
  splat_grape_4: load(() => requireAsset("../Textures/splat_grape_4.png"), "splat_grape_4.png") as Texture,
  splat_grape_5: load(() => requireAsset("../Textures/splat_grape_5.png"), "splat_grape_5.png") as Texture,
  splat_grape_6: load(() => requireAsset("../Textures/splat_grape_6.png"), "splat_grape_6.png") as Texture,
  splat_orange_1: load(() => requireAsset("../Textures/splat_orange_1.png"), "splat_orange_1.png") as Texture,
  splat_orange_2: load(() => requireAsset("../Textures/splat_orange_2.png"), "splat_orange_2.png") as Texture,
  splat_orange_3: load(() => requireAsset("../Textures/splat_orange_3.png"), "splat_orange_3.png") as Texture,
  splat_orange_4: load(() => requireAsset("../Textures/splat_orange_4.png"), "splat_orange_4.png") as Texture,
  splat_orange_5: load(() => requireAsset("../Textures/splat_orange_5.png"), "splat_orange_5.png") as Texture,
  splat_orange_6: load(() => requireAsset("../Textures/splat_orange_6.png"), "splat_orange_6.png") as Texture,
  straw_bent: load(() => requireAsset("../Textures/straw_bent.png"), "straw_bent.png") as Texture,
  straw_body: load(() => requireAsset("../Textures/straw_body.png"), "straw_body.png") as Texture,
  straw_top: load(() => requireAsset("../Textures/straw_top.png"), "straw_top.png") as Texture,
  whoosh: load(() => requireAsset("../Textures/whoosh.png"), "whoosh.png") as Texture,
  whoosh_right: load(() => requireAsset("../Textures/whoosh_right.png"), "whoosh_right.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  crush: load(() => requireAsset("../Audio/crush.wav"), "crush.wav"),
  drink: load(() => requireAsset("../Audio/drink.wav"), "drink.wav"),
  drop: load(() => requireAsset("../Audio/drop.wav"), "drop.wav"),
  hit: load(() => requireAsset("../Audio/hit.wav"), "hit.wav"),
  miss: load(() => requireAsset("../Audio/miss.wav"), "miss.wav"),
  new_box: load(() => requireAsset("../Audio/new_box.wav"), "new_box.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const HEAD_HALF = 7.5; // cm from the middle of the head to an ear
/** Around the hole on a full-size box: x, y, size, and for the drops the turn. */
const SPARKS = [[-130, -86, 0.75], [130, -106, 0.9], [-160, 34, 0.5], [190, 14, 0.6]];
const DROPS = [[-180, -266, 1, -30], [-120, -336, 0.8, -14], [140, -296, 1.1, 24], [200, -406, 0.7, 34], [40, -386, 0.9, 6]];
/** The face, in eyes-to-mouth distances: half its width and height, and how far its middle is above the eyes. */
const FACE = { rx: 1.2, ry: 1.9, up: 0.2 };

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const turned = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

@component
export class JuiceStraw extends BaseScriptComponent {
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

  private round = new Round();
  private seen = false;
  private marksSum = 0;
  private marksCame = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private face: Face = null;
  private shown = [1, 1]; // the two splashes on the screen: they fade when the face comes near
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    this.faceCam = this.head ? this.findCamera(this.head) : null;
    if (!this.template || !this.faceCam) {
      print("❌ JuiceStraw: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    try { // taps are ours: a double tap never flips the camera. Swipes stay with Snapchat
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ JuiceStraw touch: " + e);
    }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind(() => this.round.tap());
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    for (const n of ["CameraFrontEvent", "CameraBackEvent"]) {
      try {
        this.createEvent(n as any).bind(() => this.otherCamera());
      } catch (e) {
        print("⚠️ JuiceStraw camera: " + e);
      }
    }
    try { // 93 points on the face, 0..1 from the top left. They may also come with nobody there
      (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => {
        const sum = points.reduce((s, p) => s + p.x + p.y, 0);
        if (points.length < 68 || sum === this.marksSum) return; // a living face never stands perfectly still: these are old points
        this.marksSum = sum;
        this.marks = points.map((p) => this.toStage(p));
        this.marksAt = getTime();
        this.marksCame = true;
      });
    } catch (e) {
      print("⚠️ JuiceStraw landmarks: " + e);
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
    const stage = this.makeObject(this.ui.getParent(), "JuiceStage"), many = (n: number, name: string, tex: string) => {
      for (let i = 0; i < n; i++) this.sprite(name + i, TEX[tex]);
    };
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    // back to front
    many(6, "Splat", "splat_orange_1");
    many(1, "Box", "box_orange_0");
    many(1, "Open", "hole_open");
    many(1, "Jet", "jet_orange");
    many(5, "Drop", "drop_orange");
    many(1, "Whoosh", "whoosh");
    many(2, "Shake", "shake");
    many(1, "Body", "straw_body");
    many(1, "Top", "straw_top");
    many(1, "FillBody", "fill_body_orange");
    many(1, "FillTop", "fill_top_orange");
    many(1, "Bent", "straw_bent");
    many(4, "Spark", "spark");
    many(1, "Mark", "mark_ok");
    many(1, "Hand", "hand");
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("JuiceAudio");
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
      print("⚠️ JuiceStraw audio: " + e);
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

  // ---------------- the face ----------------

  /** The player turned the camera around: the face of the other camera is over. The next points bring the new one. */
  private otherCamera() {
    this.marks = [];
    this.marksAt = -9;
    this.face = null;
    this.round.forget();
  }

  private readFace(dt: number) {
    let f: Face = null;
    if (this.seen) {
      if (getTime() - this.marksAt < 0.3) f = fromPoints(this.marks);
      if (!f && !this.marksCame) { // only where there are never any points: once they came, no points means no face, and the Head Binding only keeps its last place
        const m = this.head.getTransform().getWorldTransform(), on = (x: number) => this.toStage(this.faceCam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(x, 0, 0))));
        const a = on(-HEAD_HALF), b = on(HEAD_HALF);
        f = a[0] < b[0] ? fromHead(a, b) : fromHead(b, a);
      }
    }
    this.face = f && this.face ? towards(this.face, f, 1 - Math.exp(-dt * 25)) : f;
  }

  /** Would the splash cover a part of the face? */
  private touches(x: number, y: number, r: number): boolean {
    const f = this.face;
    if (!f) return false;
    const p = turned(x - f.eyes[0], y - f.eyes[1], -f.lean), u = f.unit;
    return Math.hypot(p[0] / (FACE.rx * u + r), (p[1] + FACE.up * u) / (FACE.ry * u + r)) < 1;
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    this.readFace(dt);
    for (const s of this.round.update(dt, this.face)) this.play(s);
    for (const k in this.sprites) this.sprites[k].on = false;
    this.draw(now, dt);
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
  private pin(name: string, tex: string, x: number, y: number, kx = 1, ky = kx, deg = 0, alpha = 1) {
    const flipped = tex === "whoosh_right" ? "whoosh" : tex === "shake_left" ? "shake" : "", [l, t, w, h] = BOX[flipped || tex];
    const c = turned((flipped ? -1 : 1) * (l + w / 2) * kx, (t + h / 2) * ky, deg);
    this.put(name, x + c[0], y + c[1], w * kx, h * ky, deg, alpha, TEX[tex]);
  }

  private draw(now: number, dt: number) {
    const R = this.round, { phase, t, box: b } = R, n = R.flavour, [tx, ty] = R.tip;
    const gone = phase === "leave" ? 1 - clamp(t / TIME.leave) : phase === "next" ? splatSize(t * 0.6) : 1, k = b.scale * gone;
    const used = R.hit && ["cheer", "lift", "drink", "leave"].indexOf(phase) >= 0, missed = !R.hit && (phase === "bend" || phase === "splash");
    this.splashes(n, dt);

    // the box
    const q = phase === "drink" ? squeeze(t) : { frame: phase === "leave" ? 4 : missed || phase === "clean" ? 1 : 0, wide: 1 };
    const shiver = phase === "bend" ? -3 * clamp(t / TIME.bend) : phase === "splash" ? -3 * clamp(1 - t / TIME.jet) : 0;
    this.pin("Box0", "box_" + n + "_" + q.frame, b.x, b.y, k * q.wide, k, shiver);
    if (used) this.pin("Open0", "hole_open", b.x, b.y, k);

    // the juice that comes out
    if (phase === "splash" && t < TIME.jet) {
      const u = t / TIME.jet, up = Math.sin(Math.PI * Math.pow(u, 0.7)), far = 1 - (1 - u) * (1 - u);
      this.pin("Jet0", "jet_" + n, b.x, b.y, k * (0.6 + 0.4 * up), k * up);
      DROPS.forEach(([x, y, s, turn], i) => this.pin("Drop" + i, "drop_" + n, b.x + x * far * k, b.y + y * far * k, s * k, undefined, turn, clamp(u / 0.15) * clamp((1 - u) / 0.25)));
    }

    // the straw
    if (missed) this.pin("Bent0", "straw_bent", tx, ty, k, k, (phase === "bend" ? 10 : 16) * (phase === "bend" ? clamp(t / TIME.bend) : 1));
    else if (phase !== "next") {
      const there = phase === "play" ? clamp(t / 0.12) : phase === "clean" ? 0 : 1, high = ty + (STRAW.body - STRAW.body * R.stretch) * k;
      this.pin("Body0", "straw_body", tx, ty, k, k * R.stretch, 0, there);
      this.pin("Top0", "straw_top", tx, high, k, k, 0, there);
      if (phase === "play") this.pin("Whoosh0", R.heading > 0 ? "whoosh" : "whoosh_right", tx, ty, k, k, 0, there);
      if (phase === "drink" || phase === "leave") {
        const juice = phase === "drink" ? clamp(t / 0.15) : 1;
        this.pin("FillBody0", "fill_body_" + n, tx, ty, k, k * R.stretch, 0, juice);
        this.pin("FillTop0", "fill_top_" + n, tx, high, k, k, 0, juice);
      }
    }
    if (phase === "drink") {
      const a = Math.sin(Math.PI * ((t / TIME.gulp) % 1));
      this.pin("Shake0", "shake", b.x + 205 * k, b.y + 130 * k, k, k, 0, a);
      this.pin("Shake1", "shake_left", b.x - 205 * k, b.y + 130 * k, k, k, 0, a);
    }

    // marks and the hand
    if (phase === "cheer" || phase === "lift") {
      const end = phase === "lift" ? 1 - clamp(t / 0.2) : 1;
      this.pin("Mark0", "mark_ok", MARK[0], MARK[1], phase === "cheer" ? splatSize(t) : end);
      SPARKS.forEach(([x, y, s], i) => this.pin("Spark" + i, "spark", b.x + x * b.scale, b.y + y * b.scale, s * b.scale * (phase === "cheer" ? splatSize(t - i * 0.05) : end)));
    }
    if (R.canRetry) this.pin("Mark0", "mark_no", MARK[0], MARK[1], splatSize(t - TIME.retry + 0.01));
    if (R.canRetry || (phase === "play" && !R.tapped)) { // it taps the air: come here
      const press = 0.5 + 0.5 * Math.sin(now * 7);
      this.pin("Hand0", "hand", HAND[0], HAND[1], 0.92 + 0.08 * press);
    }
  }

  /** 1 to 4 on the face, away from the eyes and the mouth; 5 and 6 on the screen, away from the face. */
  private splashes(n: string, dt: number) {
    const R = this.round, f = this.face;
    if (R.wet < 0) return;
    const alpha = R.phase === "clean" ? 1 - clamp(R.t / TIME.clean) : 1, size = (i: number) => splatSize(R.wet - TIME.splat - i * TIME.splatGap);
    if (f) FACE_SPLATS.forEach(([x, y], i) => {
      const p = onFace(f, x, y);
      this.pin("Splat" + i, "splat_" + n + "_" + (i + 1), p[0], p[1], (size(i) * f.unit) / FACE_UNIT, undefined, f.lean, alpha);
    });
    SCREEN_SPLATS.forEach(([x, y], i) => {
      const tex = "splat_" + n + "_" + (i + 5), free = !this.touches(x, y, BOX[tex][2] * 0.4);
      this.shown[i] = R.wet < TIME.splat ? +free : clamp(this.shown[i] + (free ? 8 : -8) * dt);
      this.pin("Splat" + (i + 4), tex, x, y, size(i + 4), undefined, 0, alpha * this.shown[i]);
    });
  }
}
