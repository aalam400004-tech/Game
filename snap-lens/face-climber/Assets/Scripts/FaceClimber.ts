// FaceClimber.ts — Face Climber: a little climber goes up your face to the snow on your head, and you steer him by turning your face. 100 m a face, 1000 is the big goal.
//
// Inspector (2 slots, and a checkbox that stays off):
//   Ui     : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head   : a Head Binding under the Camera Object.
//   Numbers: for testing only, writes what is going on on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The climb and the places on the face: Rules.ts. Places and sizes of the pictures: Layout.ts. The head: Face.ts.

import { Face, faceOf, follow, onFace } from "./Face";
import { ART, BAR, BAR_LEFT, BAR_WIDE, BOX, CAP, CLEAR, DIGIT, FLAG_FOOT, GOAL_AT, HINT, HINT_ARROW, RECORD, SCORE, UNIT } from "./Layout";
import { back, Climb, FACE_M, FLAGS, flight, GOAL, HANG, pop, size, TIME, under } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ FaceClimber: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  arrow: load(() => requireAsset("../Textures/arrow.png"), "arrow.png") as Texture,
  arrow_l: load(() => requireAsset("../Textures/arrow_l.png"), "arrow_l.png") as Texture,
  bar_back: load(() => requireAsset("../Textures/bar_back.png"), "bar_back.png") as Texture,
  bar_fill: load(() => requireAsset("../Textures/bar_fill.png"), "bar_fill.png") as Texture,
  cap: load(() => requireAsset("../Textures/cap.png"), "cap.png") as Texture,
  cap_gold: load(() => requireAsset("../Textures/cap_gold.png"), "cap_gold.png") as Texture,
  cheer: load(() => requireAsset("../Textures/cheer.png"), "cheer.png") as Texture,
  climb_1: load(() => requireAsset("../Textures/climb_1.png"), "climb_1.png") as Texture,
  climb_1_l: load(() => requireAsset("../Textures/climb_1_l.png"), "climb_1_l.png") as Texture,
  climb_2: load(() => requireAsset("../Textures/climb_2.png"), "climb_2.png") as Texture,
  climb_2_l: load(() => requireAsset("../Textures/climb_2_l.png"), "climb_2_l.png") as Texture,
  cloud: load(() => requireAsset("../Textures/cloud.png"), "cloud.png") as Texture,
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  drop: load(() => requireAsset("../Textures/drop.png"), "drop.png") as Texture,
  falling: load(() => requireAsset("../Textures/falling.png"), "falling.png") as Texture,
  flag_1: load(() => requireAsset("../Textures/flag_1.png"), "flag_1.png") as Texture,
  flag_2: load(() => requireAsset("../Textures/flag_2.png"), "flag_2.png") as Texture,
  flag_3: load(() => requireAsset("../Textures/flag_3.png"), "flag_3.png") as Texture,
  flag_4: load(() => requireAsset("../Textures/flag_4.png"), "flag_4.png") as Texture,
  flake: load(() => requireAsset("../Textures/flake.png"), "flake.png") as Texture,
  fly: load(() => requireAsset("../Textures/fly.png"), "fly.png") as Texture,
  fly_l: load(() => requireAsset("../Textures/fly_l.png"), "fly_l.png") as Texture,
  goal: load(() => requireAsset("../Textures/goal.png"), "goal.png") as Texture,
  hanging: load(() => requireAsset("../Textures/hanging.png"), "hanging.png") as Texture,
  num_0: load(() => requireAsset("../Textures/num_0.png"), "num_0.png") as Texture,
  num_1: load(() => requireAsset("../Textures/num_1.png"), "num_1.png") as Texture,
  num_2: load(() => requireAsset("../Textures/num_2.png"), "num_2.png") as Texture,
  num_3: load(() => requireAsset("../Textures/num_3.png"), "num_3.png") as Texture,
  num_4: load(() => requireAsset("../Textures/num_4.png"), "num_4.png") as Texture,
  num_5: load(() => requireAsset("../Textures/num_5.png"), "num_5.png") as Texture,
  num_6: load(() => requireAsset("../Textures/num_6.png"), "num_6.png") as Texture,
  num_7: load(() => requireAsset("../Textures/num_7.png"), "num_7.png") as Texture,
  num_8: load(() => requireAsset("../Textures/num_8.png"), "num_8.png") as Texture,
  num_9: load(() => requireAsset("../Textures/num_9.png"), "num_9.png") as Texture,
  puff: load(() => requireAsset("../Textures/puff.png"), "puff.png") as Texture,
  rays: load(() => requireAsset("../Textures/rays.png"), "rays.png") as Texture,
  rope: load(() => requireAsset("../Textures/rope.png"), "rope.png") as Texture,
  slide: load(() => requireAsset("../Textures/slide.png"), "slide.png") as Texture,
  slide_l: load(() => requireAsset("../Textures/slide_l.png"), "slide_l.png") as Texture,
  star_1: load(() => requireAsset("../Textures/star_1.png"), "star_1.png") as Texture,
  star_2: load(() => requireAsset("../Textures/star_2.png"), "star_2.png") as Texture,
  star_3: load(() => requireAsset("../Textures/star_3.png"), "star_3.png") as Texture,
  turn: load(() => requireAsset("../Textures/turn.png"), "turn.png") as Texture,
  turn_l: load(() => requireAsset("../Textures/turn_l.png"), "turn_l.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  again: load(() => requireAsset("../Audio/again.wav"), "again.wav"),
  buzz: load(() => requireAsset("../Audio/buzz.wav"), "buzz.wav"),
  eaten: load(() => requireAsset("../Audio/eaten.wav"), "eaten.wav"),
  fall: load(() => requireAsset("../Audio/fall.wav"), "fall.wav"),
  goal: load(() => requireAsset("../Audio/goal.wav"), "goal.wav"),
  record: load(() => requireAsset("../Audio/record.wav"), "record.wav"),
  rope: load(() => requireAsset("../Audio/rope.wav"), "rope.wav"),
  spit: load(() => requireAsset("../Audio/spit.wav"), "spit.wav"),
  step_1: load(() => requireAsset("../Audio/step_1.wav"), "step_1.wav"),
  step_2: load(() => requireAsset("../Audio/step_2.wav"), "step_2.wav"),
  step_3: load(() => requireAsset("../Audio/step_3.wav"), "step_3.wav"),
  tear: load(() => requireAsset("../Audio/tear.wav"), "tear.wav"),
  top: load(() => requireAsset("../Audio/top.wav"), "top.wav"),
};

/** own: it has a material for itself, so it can fade. The others share one material for each picture. */
interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; own: Material; tex: string; on: boolean; }

const STAGE_W = 1080, STAGE_H = 1920;
const STEP = 1 / 30; // the climb is counted in steps of this at most
const GRACE = 0.3; // a face lost for a moment stays where it was
const BEST = "faceclimber_best";
const DANGERS = 10, FLAKES = 9, STARS = 60, DIGITS = 9; // how many of each there are at once
const SLIDING = 0.75; // sideways speed from which he slides
const HINT_TIME = 2.6; // the hint goes after this, or after a clear turn
const BURSTS = [[0.7, 250, 420], [1.1, 830, 380], [1.6, 420, 330], [1.95, 800, 560], [2.4, 240, 600]]; // more stars at 1000: when, x, y

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

@component
export class FaceClimber extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("للتجربة بس: يكتب معلومات اللعبة على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private shared: { [tex: string]: Material } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private label: Text = null;
  private fps = 30;
  private worst = 99;
  private shown = 0;

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private marksSum = NaN; // tells one set of points from another
  private oldSum = NaN; // the last points before the camera was turned around
  private face: Face = null;
  private faceAt = -9;

  private climb: Climb;
  private last = -1;
  private time = 0; // of the game: it stands still without a face
  private began = 0; // when this round began
  private turning = 0; // seconds of a clear turn
  private foot = 0; // counts his steps
  private side = 1; // where he looks: -1 is left
  private topAt = -9;
  private falls = 0;
  private stars = 0; // used in this frame
  private digits = 0;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    const tracker = this.head ? (this.head.getComponent("Component.Head") as Head) : null;
    if (!this.template || !tracker) {
      print("❌ FaceClimber: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockCameraFlip();
    this.climb = new Climb(Math.random, this.readBest());

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    for (const n of ["CameraFrontEvent", "CameraBackEvent"]) {
      try {
        this.createEvent(n as any).bind(() => this.otherCamera());
      } catch (e) {
        print("⚠️ FaceClimber camera: " + e);
      }
    }
    tracker.onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      const sum = points.reduce((s, p) => s + p.x + p.y, 0);
      if (points.length < 68 || sum === this.oldSum) return; // still the points of the other camera
      this.oldSum = NaN;
      this.marksSum = sum;
      this.marks = points.map((p) => [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H]);
      this.marksAt = getTime();
    });
  }

  /** Two fast taps are a double tap, and Snapchat flips the camera on that. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ FaceClimber touch: " + e);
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

  private material(tex: string): Material {
    const m = this.template.mainMaterial.clone();
    if (TEX[tex]) m.mainPass.baseTex = TEX[tex];
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    return m;
  }

  private sprite(name: string, fades = false) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const img = obj.createComponent("Component.Image") as Image, own = fades ? this.material("puff") : null;
    img.mainMaterial = own || this.shared.puff;
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, own, tex: "", on: false };
  }

  /** Everything the game ever shows, back to front. Nothing is made or thrown away while playing. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "ClimbStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    for (const n in TEX) this.shared[n] = this.material(n);
    const many = (name: string, n: number, fades = false) => { for (let i = 0; i < n; i++) this.sprite(name + i, fades); };
    this.sprite("Rays", true);
    many("Cloud", 2);
    for (let i = FLAGS.length - 1; i >= 0; i--) this.sprite("Flag" + i); // the first one stands in front
    this.sprite("Cap");
    many("Flake", FLAKES, true);
    many("Danger", DANGERS);
    this.sprite("Rope");
    this.sprite("Man");
    this.sprite("Puff", true);
    many("Star", STARS, true);
    for (const n of ["BarBack", "BarFill", "Goal", "BarCrown"]) this.sprite(n);
    many("Digit", DIGITS);
    this.sprite("Crown");
    this.sprite("Turn", true);
    this.sprite("Arrow", true);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("ClimbAudio");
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

  private play(k: string) {
    try {
      const c = this.sounds[k];
      if (!c) return;
      if (c.isPlaying()) c.stop(false);
      c.play(1);
    } catch (e) {
      print("⚠️ FaceClimber audio: " + e);
    }
  }

  // ---------------- the record on the phone ----------------

  private readBest(): number {
    try {
      return global.persistentStorageSystem.store.getInt(BEST) || 0;
    } catch (e) {
      print("⚠️ FaceClimber store: " + e);
      return 0;
    }
  }

  /** After a fall, and on every peak: whoever closes the lens up there keeps his metres. */
  private saveBest() {
    try {
      global.persistentStorageSystem.store.putInt(BEST, Math.max(this.climb.best, this.climb.height));
    } catch (e) {
      print("⚠️ FaceClimber store: " + e);
    }
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.time > 3) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.watchFace(now, dt);
    if (this.face) { // without a face everything waits
      const n = Math.max(1, Math.ceil(dt / STEP - 0.05)); // a slow frame is several steps
      for (let i = 0; i < n && dt > 0; i++) this.advance(dt / n);
    }

    for (const k in this.sprites) this.sprites[k].on = false;
    this.stars = this.digits = 0;
    if (this.face) this.drawMountain();
    this.drawScore();
    this.shown = 0;
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.on) this.shown++;
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
    if (this.label) this.writeNumbers();
  }

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
  }

  /** The player turned the camera around: the face of the other camera is over. The next points bring the new one. */
  private otherCamera() {
    this.oldSum = this.marksSum;
    this.marksAt = -9;
    this.face = null;
  }

  private watchFace(now: number, dt: number) {
    const f = this.seen && now - this.marksAt < 0.3 ? faceOf(this.marks) : null;
    if (f) {
      this.face = this.face ? follow(this.face, f, dt) : f;
      this.faceAt = now;
    } else if (now - this.faceAt > GRACE) this.face = null;
  }

  private advance(dt: number) {
    const f = this.face, c = this.climb, turn = f.yaw; // turning the face to the side moves him: on the phone that was easier than leaning
    this.time += dt;
    if (Math.abs(turn) > CLEAR) this.turning += dt;
    for (const e of c.step(dt, turn, f.open)) {
      this.play(e === "step" ? "step_" + (1 + (this.foot++ % 3)) : e);
      if (e === "top" || e === "goal") { this.topAt = this.time; this.saveBest(); }
      if (e === "fall") this.falls++;
      if (e === "record") this.saveBest();
      if (e === "again") { this.began = this.time; this.topAt = -9; }
    }
    if (Math.abs(c.vx) > 0.12) this.side = Math.sign(c.vx);
  }

  // ---------------- drawing ----------------

  /** A picture at its own point (BOX in pixels, or ART in units with kx, ky = pixels for one unit), turned around that point, clockwise. */
  private pin(name: string, tex: string, x: number, y: number, kx = 1, deg = 0, alpha = 1, ky = kx) {
    const s = this.sprites[name];
    if (alpha <= 0 || kx <= 0 || ky <= 0 || !TEX[tex] || !s) return;
    const [l, t, bw, bh] = ART[tex] || BOX[tex], w = bw * kx, h = bh * ky, a = (deg * Math.PI) / 180, u = (l + bw / 2) * kx, v = (t + bh / 2) * ky;
    const cx = x + u * Math.cos(a) - v * Math.sin(a), cy = y + u * Math.sin(a) + v * Math.cos(a);
    s.on = true;
    if (s.tex !== tex) {
      s.tex = tex;
      if (s.own) s.own.mainPass.baseTex = TEX[tex];
      else s.img.mainMaterial = this.shared[tex];
    }
    if (s.own) s.own.mainPass.baseColor = new vec4(1, 1, 1, Math.min(1, alpha));
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis(-a, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** From the middle of the eyes to the highest place for the snow, in eyes-to-mouth distances. */
  private room(): number {
    return (this.face.y - 40) / this.face.unit;
  }

  /** A place on the face. What stands above the forehead is on the head: it stays there when the face turns, and comes lower when the head is near the top of the screen. */
  private on(x: number, y: number, aside = back(y, this.face.yaw)): number[] {
    return onFace(this.face, x + aside, under(y, this.room()));
  }

  /** Stars that fly out of a point; u: 0 at the start, 1 when they are gone. */
  private burst(x: number, y: number, u: number, n: number, far: number, k: number, seed = 0) {
    if (u < 0 || u > 1) return;
    const out = 1 - Math.pow(1 - u, 2.4);
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n + seed;
      this.pin("Star" + this.stars++, "star_" + (1 + (Math.floor(i + seed * 7) % 3)), x + Math.cos(a) * far * out, y + Math.sin(a) * far * out + 90 * u * u, k * (1 - u * 0.6), u * 200 + i * 30, (1 - u) * 3);
    }
  }

  /** The moment of 1000 */
  private party(): boolean {
    const c = this.climb;
    return c.golden && c.faces * FACE_M === GOAL && this.time - this.topAt < TIME.goal + TIME.swap;
  }

  private drawMountain() {
    const c = this.climb, f = this.face, em = f.unit, t = this.time, since = t - this.topAt, big = this.party(), room = this.room();
    const squeeze = under(-1.2, room) - under(-2.2, room), jelly = since < 0.4 ? 1 + 0.08 * Math.sin(since * 24) * (1 - since / 0.4) : 1; // the snow shakes when he lands
    if (big) { const [x, y] = this.on(0, -2.1); this.pin("Rays", "rays", x, y, 1.25 * pop(since), f.lean + 9 * Math.sin(t * 2.2), Math.min(0.9, (TIME.goal + TIME.swap - since) * 3)); }
    [[-2.15, -0.75], [2.2, 0.05]].forEach(([cx, cy], i) => {
      const [x, y] = this.on(cx + 0.16 * Math.sin(t * 0.6 + i * 2), cy);
      this.pin("Cloud" + i, "cloud", x, y, UNIT.cloud * em * (i ? 0.8 : 1));
    });
    for (let i = 0; i < Math.min(FLAGS.length, c.faces); i++) { // the newest comes when he stands on the peak
      const [fx, fy, turn] = FLAGS[i], [x, y] = this.on(fx, fy), fresh = i === c.faces - 1, k = UNIT.flag * em * (fresh && c.phase === "hop" ? 0 : fresh && c.phase === "top" ? pop(since - 0.1) : 1);
      const deg = turn + f.lean + 3 * Math.sin(t * 4 + i), a = (deg * Math.PI) / 180;
      this.pin("Flag" + i, "flag_" + (1 + (i % 4)), x + FLAG_FOOT * k * Math.sin(a), y - FLAG_FOOT * k * Math.cos(a), k, deg);
    }
    const [capX, capY] = this.on(CAP.x, CAP.y, back(-9, f.yaw));
    this.pin("Cap", c.golden ? "cap_gold" : "cap", capX, capY, CAP.wide * em, f.lean, 1, CAP.tall * em * squeeze * jelly);
    for (let i = 0; i < FLAKES; i++) {
      const y = (t * (120 + i * 9) + i * 211) % 1100;
      this.pin("Flake" + i, "flake", 60 + ((i * 137) % 980) + 26 * Math.sin(t + i), 150 + y, 0.34 + 0.05 * (i % 4), t * 40 + i * 20, 0.8 * Math.min(1, (1100 - y) / 300));
    }
    c.dangers.slice(0, DANGERS).forEach((d, i) => {
      const [x, y] = this.on(d.x, d.y);
      if (d.kind === "drop") this.pin("Danger" + i, "drop", x, y, UNIT.drop * em * pop(d.t), f.lean);
      else this.pin("Danger" + i, d.vx > 0 ? "fly" : "fly_l", x, y + 7 * Math.sin(t * 17), UNIT.fly * em, f.lean + 5 * Math.sin(t * 13));
    });
    this.drawMan(t, since);
    if (c.phase === "spit") { const [x, y] = this.on(0, 0.9); this.burst(x, y, c.t / TIME.spit, 7, 130, 0.5); }
    if (since < 1) { const [x, y] = this.on(0, -2.3); this.burst(x, y, since, big ? 18 : 12, big ? 460 : 330, big ? 1.1 : 0.9); }
    if (big) for (const [at, x, y] of BURSTS) this.burst(x, y, (since - at) / 0.9, 14, 230, 0.75, at);
  }

  private drawMan(t: number, since: number) {
    const c = this.climb, f = this.face, [px, py, turn] = flight(c), [x, y] = this.on(px, py), k = size(c) * f.unit, p = c.phase, l = this.side < 0 ? "_l" : "";
    if (p === "hang") { // the rope goes from the chin to his hands
      const [hx, hy] = this.on(HANG.x, HANG.chin), a = (turn * Math.PI) / 180, dx = x + 1.25 * k * Math.sin(a) - hx, dy = y - 1.25 * k - hy;
      this.pin("Rope", "rope", hx, hy, 1, (-Math.atan2(dx, dy) * 180) / Math.PI, 1, Math.hypot(dx, dy) / BOX.rope[3]);
    }
    const tex = p === "fall" ? "falling" : p === "hang" ? "hanging" : p !== "climb" && p !== "eaten" ? "cheer" : Math.abs(c.vx) > SLIDING ? "slide" + l : (this.foot % 2 ? "climb_1" : "climb_2") + l;
    const jump = p === "top" ? 14 * Math.abs(Math.sin(c.t * 9)) : p === "climb" ? 2 * Math.sin(t * 14) : 0;
    this.pin("Man", tex, x, y - jump, k, f.lean + turn + (p === "spit" ? (360 * c.t) / TIME.spit : 0));
    if (p === "swap") this.pin("Puff", "puff", x, y, 1.6 * pop(c.t), 0, 1 - c.t / TIME.swap);
    if (p === "eaten") { const [mx, my] = this.on(0, 1.02); this.pin("Puff", "puff", mx, my, 0.8 * pop(c.t - 0.1), 0, 1 - c.t / 0.4); }
  }

  /** A number, its middle at x, y. */
  private write(text: string, x: number, y: number, k: number) {
    for (let i = 0; i < text.length && this.digits < DIGITS; i++) this.pin("Digit" + this.digits++, "num_" + text[i], x + (i - (text.length - 1) / 2) * DIGIT * k, y, k);
  }

  /** The metres, the way to 1000 and the record. They stay when the face is gone. */
  private drawScore() {
    const c = this.climb, since = this.time - this.topAt, m = c.height, best = c.best, proud = c.newBest && c.phase === "hang";
    const bump = since < 0.3 ? 1.3 - since : proud ? 1 + 0.12 * Math.abs(Math.sin(c.t * 6)) : 1;
    this.pin("BarBack", "bar_back", BAR[0], BAR[1]);
    this.pin("BarFill", "bar_fill", BAR_LEFT[0], BAR_LEFT[1], clamp(m / GOAL, 0.03, 1), 0, 1, 1);
    this.pin("Goal", "goal", GOAL_AT[0], GOAL_AT[1], this.party() ? 1 + 0.15 * Math.abs(Math.sin(since * 8)) : 1);
    if (best > 0 && best < GOAL) this.pin("BarCrown", "crown", BAR_LEFT[0] + (BAR_WIDE * best) / GOAL, BAR[1] - 26, 0.34);
    this.write(String(m), SCORE[0], SCORE[1], SCORE[2] * bump);
    if (best > 0) {
      const text = String(best);
      this.pin("Crown", "crown", RECORD[0] - 66, RECORD[1], 0.5);
      this.write(text, RECORD[0] + 14 + 4 * text.length, RECORD[1], RECORD[2]);
    }
    if (!this.face) return;
    if (proud) this.burst(SCORE[0], SCORE[1], c.t / 0.8, 10, 260, 0.6);
    const age = this.time - this.began;
    if (c.faces === 0 && c.phase !== "hang" && age < HINT_TIME && this.turning < 0.25) {
      const alpha = Math.min(1, (HINT_TIME - age) * 4), s = Math.sin(age * 4.8);
      this.pin("Turn", s > 0 ? "turn" : "turn_l", HINT[0], HINT[1], 0.95, 0, alpha);
      this.pin("Arrow", s > 0 ? "arrow" : "arrow_l", HINT_ARROW[0] + 12 * s, HINT_ARROW[1], 0.7, 0, alpha * Math.min(1, Math.abs(s) * 2));
    }
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.9, -0.62);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  private writeNumbers() {
    const f = this.face, c = this.climb;
    this.label.text = c.phase.toUpperCase() + "   FPS " + Math.round(this.fps) + "  LOW " + Math.round(this.worst) + "  PICTURES " + this.shown
      + "\nFACES " + c.faces + "  FALLS " + this.falls + "  BEST " + c.best
      + "\nFACE " + (f ? [f.x, f.y].map(Math.round).join(",") + "  EM " + Math.round(f.unit) + "  ROOM " + this.room().toFixed(2) + "\nLEAN " + Math.round(f.lean) + "  TURN " + Math.round(f.yaw) + "  MOUTH " + f.open.toFixed(2) : "-");
  }
}
