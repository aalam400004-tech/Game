// DrawFriend.ts — Draw Your Friend: draw on a face with a finger, and every line wakes up: the eye blinks and the mouth talks with the face. The same drawing lives on a paper beside the head.
// After 12 seconds: how much it looks like them, out of 100. Then the phone goes round, and the two drawings stand side by side.
//
// Inspector (3 slots, and a checkbox that stays off):
//   Ui       : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head     : a Head Binding under the Camera Object.
//   Face Mesh: a Face Mesh of the Asset Browser. It reads the eyes, the brows and the smile; it is never drawn.
//   Numbers  : for testing only, writes what is going on on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// Drawing, moving and scoring: Rules.ts. The head: Face.ts. The drawing as triangles: Sketch.ts and Shape.ts, its colours: Palette.ts. Places: Layout.ts.

import { follow, Head as Spot, headOf, Mimic, NAMES, onHead, onScreen } from "./Face";
import { BADGE, BEST, BOX, DIGIT, HINT, LINE, PENCIL, SWAP, TILT, TINT, WINNER } from "./Layout";
import { plain } from "./Palette";
import { Event, Face, onPaper, P, PAPER, paperAt, Place, PLAY, pop, Round, Sheet, USUAL } from "./Rules";
import { CORNER, Shape } from "./Shape";
import { sketch } from "./Sketch";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ DrawFriend: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  hand: load(() => requireAsset("../Textures/hand.png"), "hand.png") as Texture,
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
  num_pct: load(() => requireAsset("../Textures/num_pct.png"), "num_pct.png") as Texture,
  palette: load(() => requireAsset("../Textures/palette.png"), "palette.png") as Texture,
  paper: load(() => requireAsset("../Textures/paper.png"), "paper.png") as Texture,
  pencil_body: load(() => requireAsset("../Textures/pencil_body.png"), "pencil_body.png") as Texture,
  pencil_end: load(() => requireAsset("../Textures/pencil_end.png"), "pencil_end.png") as Texture,
  pencil_tip: load(() => requireAsset("../Textures/pencil_tip.png"), "pencil_tip.png") as Texture,
  stamp: load(() => requireAsset("../Textures/stamp.png"), "stamp.png") as Texture,
  star_1: load(() => requireAsset("../Textures/star_1.png"), "star_1.png") as Texture,
  star_2: load(() => requireAsset("../Textures/star_2.png"), "star_2.png") as Texture,
  star_3: load(() => requireAsset("../Textures/star_3.png"), "star_3.png") as Texture,
  swap: load(() => requireAsset("../Textures/swap.png"), "swap.png") as Texture,
  tape: load(() => requireAsset("../Textures/tape.png"), "tape.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  count: load(() => requireAsset("../Audio/count.wav"), "count.wav"),
  crown: load(() => requireAsset("../Audio/crown.wav"), "crown.wav"),
  lift: load(() => requireAsset("../Audio/lift.wav"), "lift.wav"),
  next: load(() => requireAsset("../Audio/next.wav"), "next.wav"),
  record: load(() => requireAsset("../Audio/record.wav"), "record.wav"),
  score: load(() => requireAsset("../Audio/score.wav"), "score.wav"),
  scribble: load(() => requireAsset("../Audio/scribble.wav"), "scribble.wav"),
  tick: load(() => requireAsset("../Audio/tick.wav"), "tick.wav"),
  time: load(() => requireAsset("../Audio/time.wav"), "time.wav"),
  wake_1: load(() => requireAsset("../Audio/wake_1.wav"), "wake_1.wav"),
  wake_2: load(() => requireAsset("../Audio/wake_2.wav"), "wake_2.wav"),
  wake_3: load(() => requireAsset("../Audio/wake_3.wav"), "wake_3.wav"),
  wake_4: load(() => requireAsset("../Audio/wake_4.wav"), "wake_4.wav"),
};

/** own: it has a material for itself, so it can fade. The others share one material for each picture. */
interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; own: Material; tex: string; on: boolean; }
/** A living drawing: one mesh, made new in every frame. */
interface Layer { shape: Shape; builder: MeshBuilder; obj: SceneObject; mat: Material; rests: boolean; }

const STAGE_W = 1080, STAGE_H = 1920;
const GRACE = 0.3; // a face lost for a moment stays where it was
const BEST_KEY = "drawfriend_best", LAST_KEY = "drawfriend_last";
const FRESH = 90; // seconds: a drawing kept on the phone is compared when the lens began again after the camera was turned
const STARS = 60, DIGITS = 9; // how many there are at once
const REST_AFTER = 0.14; // seconds without a move until the pen is silent

const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => { const t = clamp(u); return t * t * (3 - 2 * t); };

@component
export class DrawFriend extends BaseScriptComponent {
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
  @hint("للتجربة بس: يكتب معلومات اللعبة على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private world = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // of the stage: the upper left corner, one pixel to the right, one pixel down
  private sprites: { [k: string]: Sprite } = {};
  private shared: { [tex: string]: Material } = {};
  private layers: { [k: string]: Layer } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private label: Text = null;
  private stars = 0; // used in this frame
  private digits = 0;
  private even = false;
  private countStep = -1;
  private count = 0;

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private marksSum = NaN; // tells one set of points from another
  private oldSum = NaN; // the last points before the camera was turned around
  private weights: number[] = null;
  private face: Spot = null;
  private faceAt = -9;
  private mimic = new Mimic();

  private round: Round;
  private shape: Face = USUAL; // of the person who is drawn, and of the one before
  private lastShape: Face = USUAL;
  private finger = -1;
  private movedAt = -9;
  private scribbling = false;
  private wakes: number[] = []; // when each line woke up
  private later: { at: number; sound: string }[] = [];
  private paper: Place = null; // where it is now, and where it goes
  private paperTo: Place = null;
  private askedIn = ""; // the phase in which its place was asked

  private began = -1;
  private last = -1;
  private time = 0;
  private fps = 30;
  private worst = 99;
  private turns = 0; // how often the camera was turned around

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    const tracker = this.head ? (this.head.getComponent("Component.Head") as Head) : null;
    if (!this.template || !tracker || !this.faceMesh) {
      print("❌ DrawFriend: حط Screen Image في خانة Ui، و Head Binding في خانة Head، و Face Mesh في خانة Face Mesh");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(true);
    this.recall();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onStart(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.onMove(e));
    this.createEvent("TouchEndEvent").bind((e) => this.onEnd(e));
    this.createEvent("FaceFoundEvent").bind(() => { this.seen = true; this.mimic = new Mimic(); });
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    for (const n of ["CameraFrontEvent", "CameraBackEvent"]) {
      try {
        this.createEvent(n as any).bind(() => this.otherCamera());
      } catch (e) {
        print("⚠️ DrawFriend camera: " + e);
      }
    }
    try {
      tracker.onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
        const sum = points.reduce((s, p) => s + p.x + p.y, 0);
        if (points.length < 68 || sum === this.oldSum) return; // still the points of the other camera
        this.oldSum = NaN;
        this.marksSum = sum;
        this.marks = points.map((p) => this.toStage(p));
        this.marksAt = getTime();
      });
      (this.faceMesh.control as FaceRenderObjectProvider).onExpressionWeightsUpdate.add((w: NamedValues) => {
        this.weights = NAMES.map((n) => w.values[w.names.indexOf(n)] || 0);
      });
    } catch (e) {
      print("❌ DrawFriend: ما نقدر نقرأ الوجه. تأكد من Head Binding و Face Mesh. " + e);
    }
  }

  /** ours: every touch is for drawing. Otherwise swipes go to Snapchat; a double tap never flips the camera. */
  private blockTouches(ours: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !ours);
    } catch (e) {
      print("⚠️ DrawFriend touch: " + e);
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

  // ---------------- kept on the phone ----------------

  /** The record, and the drawing before, when the lens began again a moment ago. */
  private recall() {
    let best = 0, old: { at: number; sheet: Sheet; shape: Face } = null;
    try {
      const store = global.persistentStorageSystem.store, text = store.getString(LAST_KEY);
      best = store.getInt(BEST_KEY) || 0;
      if (text) old = JSON.parse(text);
    } catch (e) {
      print("⚠️ DrawFriend store: " + e);
    }
    this.round = new Round(best);
    if (!old || !old.sheet || !old.shape || Math.abs(Date.now() / 1000 - old.at) > FRESH) return;
    this.round.last = old.sheet;
    this.lastShape = old.shape;
  }

  private keep() {
    try {
      const store = global.persistentStorageSystem.store, short = (_: string, v: any) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
      store.putInt(BEST_KEY, this.round.best);
      store.putString(LAST_KEY, JSON.stringify({ at: Date.now() / 1000, sheet: this.round.now, shape: this.shape }, short));
    } catch (e) {
      print("⚠️ DrawFriend store: " + e);
    }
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
    const img = obj.createComponent("Component.Image") as Image, own = fades ? this.material("star_1") : null;
    img.mainMaterial = own || this.shared.star_1;
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, own, tex: "", on: false };
  }

  /** The camera of the Screen Image draws it too; its corners are given in the world. */
  private layer(name: string) {
    const obj = global.scene.createSceneObject(name), builder = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]), mat = this.material("palette");
    obj.layer = this.ui.layer;
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    try { mat.mainPass.twoSided = true; mat.mainPass.depthTest = false; mat.mainPass.depthWrite = false; } catch (e) { /* as it is */ }
    const visual = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = mat;
    visual.setRenderOrder(this.order++);
    obj.enabled = false;
    this.layers[name] = { obj, builder, mat, rests: false, shape: new Shape((x, y) => [0, 1, 2].map((k) => this.world[0][k] + x * this.world[1][k] + y * this.world[2][k])) };
  }

  /** Everything the game ever shows, back to front. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "DrawStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    for (const n in TEX) this.shared[n] = this.material(n);
    const many = (name: string, n: number, fades = false) => { for (let i = 0; i < n; i++) this.sprite(name + i, fades); };
    for (const n of ["Now", "Last"]) {
      this.sprite("Paper" + n);
      this.layer("Drawing" + n);
      this.sprite("Tape" + n);
    }
    this.layer("OnFace");
    for (const n of ["StampLast", "StampNow", "Winner", "BestCrown", "Swap", "PencilBody", "PencilEnd", "PencilTip"]) this.sprite(n);
    many("Digit", DIGITS);
    many("Star", STARS, true);
    many("Dot", HINT.dots);
    this.sprite("Hand");
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("DrawAudio");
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
      const c = this.sounds[k];
      if (!c) return;
      if (c.isPlaying()) c.stop(false);
      if (loops !== 0) c.play(loops);
    } catch (e) {
      print("⚠️ DrawFriend audio: " + e);
    }
  }

  // ---------------- touches ----------------

  /** Screen fraction (0..1 from the top left) -> stage pixels. */
  private toStage(p: vec2): P {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  private touchOnHead(e: TouchStartEvent): P {
    const [x, y] = this.toStage(e.getTouchPosition());
    return onHead(this.face, x, y);
  }

  private onStart(e: TouchStartEvent) {
    const r = this.round;
    if (this.finger >= 0 || (!this.face && r.state !== "show")) return;
    const out: Event[] = [], first = r.state === "wait", before = this.shape;
    if (first && this.face) this.shape = this.face.shape;
    if (r.down(this.face ? this.touchOnHead(e) : [0, 0], out)) this.finger = e.getTouchId();
    if (out.indexOf("next") < 0) return;
    this.play("next");
    this.lastShape = before;
    this.wakes = [];
    this.later = [];
    this.blockTouches(true);
  }

  private onMove(e: TouchMoveEvent) {
    if (e.getTouchId() !== this.finger || !this.face) return;
    this.round.move(this.touchOnHead(e));
    this.movedAt = this.time;
  }

  private onEnd(e: TouchEndEvent) {
    if (e.getTouchId() !== this.finger) return;
    const out: Event[] = [];
    this.finger = -1;
    this.round.up(this.shape, this.mimic.live, out);
    this.heed(out);
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    if (this.began < 0) this.began = now;
    this.last = now;
    this.time += dt;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.time > 3) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();

    const f = this.seen && now - this.marksAt < 0.3 ? headOf(this.marks) : null;
    if (f) {
      this.face = this.face ? follow(this.face, f, dt) : f;
      this.faceAt = now;
      if (this.weights) this.mimic.step(this.weights, f, dt);
    } else if (now - this.faceAt > GRACE) this.face = null;
    this.heed(this.round.step(dt, !!this.face, this.shape, this.mimic.live));
    this.later = this.later.filter((q) => { if (q.at <= this.time) this.play(q.sound); return q.at > this.time; });
    const scribbles = this.finger >= 0 && this.time - this.movedAt < REST_AFTER;
    if (scribbles !== this.scribbling) { this.scribbling = scribbles; this.play("scribble", scribbles ? -1 : 0); }
    this.placePaper(dt);

    for (const k in this.sprites) this.sprites[k].on = false;
    // two papers are a lot of work: at the end their drawings take turns, one in every frame
    const s = this.round.state, turn = this.round.last && (s === "count" || s === "show") ? (this.even ? "DrawingNow" : "DrawingLast") : "";
    this.even = !this.even;
    for (const k in this.layers) {
      const l = this.layers[k];
      l.rests = turn !== "" && k !== "OnFace" && k !== turn && l.shape.i.length > 0;
      if (!l.rests) l.shape.clear();
    }
    this.stars = this.digits = 0;
    this.draw();
    for (const k in this.layers) if (!this.layers[k].rests) this.send(this.layers[k]);
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
    if (this.label) this.writeNumbers();
  }

  private heed(events: Event[]) {
    for (const e of events) {
      if (e === "wake") this.play("wake_" + (1 + ((this.wakes.push(this.time) - 1) % 4)));
      else if (e === "record") this.later.push({ at: this.time + 0.5, sound: e });
      else if (e !== "start") this.play(e);
      if (e === "time") this.finger = -1;
      if (e !== "score") continue;
      this.blockTouches(false);
      const l = this.round.last;
      if (l && l.score !== this.round.now.score) this.later.push({ at: this.time + 1, sound: "crown" });
    }
    if (events.indexOf("score") >= 0) this.keep(); // after the record is known
  }

  /** The player turned the camera around: the face of the other camera is over. The drawing stays and waits for the next face. */
  private otherCamera() {
    this.turns++;
    this.oldSum = this.marksSum;
    this.marksAt = -9;
    this.face = null;
    this.askedIn = "";
    this.mimic = new Mimic();
  }

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones), and finds where it is in the world. */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
    const at = (x: number, y: number) => { const p = this.stageST.localPointToWorldPoint(new vec2(x, y)); return [p.x, p.y, p.z]; }, o = at(-1, 1), r = at(1, 1), d = at(-1, -1);
    this.world = [o, r.map((v, k) => (v - o[k]) / STAGE_W), d.map((v, k) => (v - o[k]) / STAGE_H)];
  }

  /** The end of the round: both papers are large. */
  private over(): boolean {
    return this.round.state !== "wait" && this.round.state !== "draw";
  }

  /** The paper gets its place once in every phase, and goes there softly. */
  private placePaper(dt: number) {
    const big = this.over(), phase = big ? "big" : this.round.state;
    if (this.face && this.askedIn !== phase) {
      this.askedIn = phase;
      this.paperTo = paperAt(this.face.x, this.face.y, this.face.em, big ? PAPER.big : PAPER.small, big && !!this.round.last);
      if (!this.paper || this.wakes.length === 0) this.paper = this.paperTo; // not seen yet
    }
    if (!this.paper) return;
    const k = 1 - Math.exp(-dt * 8), a = this.paper, b = this.paperTo, n = (p: number, q: number) => p + (q - p) * k;
    this.paper = { x: n(a.x, b.x), y: n(a.y, b.y), w: n(a.w, b.w), side: b.side };
  }

  // ---------------- drawing ----------------

  /** A picture at its own point (BOX, in pixels), turned around that point, clockwise. */
  private pin(name: string, tex: string, x: number, y: number, kx = 1, deg = 0, alpha = 1, ky = kx) {
    const s = this.sprites[name];
    if (alpha <= 0 || kx <= 0 || ky <= 0 || !TEX[tex] || !s) return;
    const [l, t, bw, bh] = BOX[tex], w = bw * kx, h = bh * ky, a = (deg * Math.PI) / 180, u = (l + bw / 2) * kx, v = (t + bh / 2) * ky;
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

  /** A number, its middle at x, y. */
  private write(text: string, x: number, y: number, k: number) {
    for (let i = 0; i < text.length && this.digits < DIGITS; i++) this.pin("Digit" + this.digits++, text[i] === "%" ? "num_pct" : "num_" + text[i], x + (i - (text.length - 1) / 2) * DIGIT * k, y, k);
  }

  /** Stars that fly out of a point; u: 0 at the start, 1 when they are gone. */
  private burst(x: number, y: number, u: number, n: number, far: number, k: number, seed = 0) {
    if (u <= 0 || u > 1) return;
    const out = 1 - Math.pow(1 - u, 2.4);
    for (let i = 0; i < n && this.stars < STARS; i++) {
      const a = (i * 2 * Math.PI) / n + seed;
      this.pin("Star" + this.stars++, "star_" + (1 + ((i + seed * 7) % 3)), x + Math.cos(a) * far * out, y + Math.sin(a) * far * out + 90 * u * u, k * (1 - u * 0.6), u * 200 + i * 30, (1 - u) * 3);
    }
  }

  private draw() {
    const r = this.round, s = r.state, t = r.time, f = this.face, p = this.paper, T = this.time;
    const look: P = [0.05 * Math.sin(T * 1.3), 0.02 * Math.sin(T * 2.1)], wake = (i: number) => (this.wakes[i] === undefined ? 0 : clamp(1 - (T - this.wakes[i]) / 0.3));
    if (f && s === "draw") {
      const to = (q: P) => onScreen(f, q), shape = this.layers.OnFace.shape;
      sketch(shape, r.now.strokes, this.shape, this.mimic.live, { to, em: f.em, lean: f.lean, paper: false, look, wake });
      if (r.path.length > 0) { // the line under the finger
        const line = r.path.map(to);
        shape.line(line, ((LINE.face + LINE.border) * f.em) / 2, plain("white"));
        shape.line(line, (LINE.face * f.em) / 2, plain(TINT.eyeL));
      }
      this.wakes.forEach((w, i) => { if (r.now.strokes[i]) { const [x, y] = to(r.now.strokes[i].mid); this.burst(x, y, (T - w) / 0.5, 6, 120, 0.5, i); } });
    }
    if (p && this.wakes.length > 0) this.drawPaper("Now", r.now, this.shape, p, pop(T - this.wakes[0]), look, wake);
    if (f && p && s === "lift") this.drawFlight(f, p, look);
    this.layers.OnFace.mat.mainPass.baseColor = new vec4(1, 1, 1, s === "lift" ? clamp((1 - smooth(t / PLAY.lift)) * 3) : 1);
    if (p && this.over()) this.drawResult(p);
    if (s === "wait" || s === "draw") this.drawPencil();
    if (f && s === "wait") this.drawHint(f);
  }

  /** One paper with its living drawing. come: 0..1, it pops in. */
  private drawPaper(which: "Now" | "Last", sheet: Sheet, shape: Face, p: Place, come: number, look: P, wake: (i: number) => number) {
    if (come <= 0) return;
    const w = p.w * come, lean = p.side * TILT + (this.round.state === "show" ? 1.5 * Math.sin(this.time * 5) : 0), a = (lean * Math.PI) / 180, c = Math.cos(a), d = Math.sin(a);
    const roll = clamp((this.face ? this.face.lean : 0) * 1.6, -14, 14), b = (roll * Math.PI) / 180, e = Math.cos(b), g = Math.sin(b), mid = -0.03 * PAPER.tall; // the drawing leans with the head, a little
    const to = (q: P): P => { const [u, v] = onPaper(q), x = u * e - (v - mid) * g, y = u * g + (v - mid) * e + mid; return [p.x + (x * c - y * d) * w, p.y + (x * d + y * c) * w]; };
    this.pin("Paper" + which, "paper", p.x, p.y, w / 1000, lean);
    const l = this.layers["Drawing" + which];
    if (!l.rests) sketch(l.shape, sheet.strokes, shape, this.mimic.live, { to, em: w * PAPER.em, lean: lean + roll, paper: true, look, wake });
    const up = (w * PAPER.tall) / 2;
    this.pin("Tape" + which, "tape", p.x + up * d, p.y - up * c, w / 1000, lean - 5);
  }

  /** The lines fly from the face to the paper. */
  private drawFlight(f: Spot, p: Place, look: P) {
    const u = smooth(this.round.time / PLAY.lift), up = 120 * Math.sin(Math.PI * u);
    const to = (q: P): P => { const a = onScreen(f, q), b = onPaper(q); return [a[0] + (p.x + b[0] * p.w - a[0]) * u, a[1] + (p.y + b[1] * p.w - a[1]) * u - up]; };
    sketch(this.layers.OnFace.shape, this.round.now.strokes, this.shape, this.mimic.live, { to, em: f.em + (p.w * PAPER.em - f.em) * u, lean: f.lean * (1 - u), paper: false, look, wake: () => 0 });
  }

  private badge(which: "Now" | "Last", p: Place, score: number, k: number) {
    const x = p.x - p.side * p.w * BADGE.side, y = p.y + p.w * BADGE.down;
    this.pin("Stamp" + which, "stamp", x, y, BADGE.scale * k, -10);
    this.write(score + "%", x, y, BADGE.number * k);
  }

  /** The number that runs up, new 12 times in a second */
  private counted(): number {
    const step = Math.floor(this.round.time * 12);
    if (step !== this.countStep) { this.countStep = step; this.count = this.round.shown(); }
    return this.count;
  }

  private drawResult(p: Place) {
    const r = this.round, s = r.state, t = r.time, old = r.last, T = this.time, show = s === "show", other = (x: number) => (p.side > 0 ? x : STAGE_W - x);
    if (old) { // the drawing before stands on the other side
      const z = s === "lift" ? smooth(t / 0.5) : 1, side: -1 | 1 = p.side > 0 ? -1 : 1, q: Place = { x: STAGE_W - p.x + side * (1 - z) * 500, y: p.y, w: p.w, side };
      this.drawPaper("Last", old, this.lastShape, q, 1, [0.05 * Math.sin(T * 1.1 + 2), 0], () => 0);
      if (z === 1) this.badge("Last", q, old.score, 1);
      if (show && t > 1 && old.score !== r.now.score) { // the crown comes down on the better one
        const w = old.score > r.now.score ? q : p, u = clamp((t - 1) / 0.3), x = w.x + w.side * 20, y = w.y - w.w * WINNER.up;
        this.pin("Winner", "crown", x, y - 260 * (1 - u * u), WINNER.scale, w.side * TILT);
        this.burst(x, y, (t - 1.3) / 0.8, 12, 260, 0.8);
      }
    }
    if (s === "count") this.badge("Now", p, this.counted(), pop(t) * (1 + 0.04 * Math.sin(t * 60)));
    if (!show) return;
    this.badge("Now", p, r.now.score, 1 + 0.35 * Math.max(0, 1 - t / 0.3));
    this.burst(p.x, p.y, t / 0.9, 16, p.w * 0.95, 0.9);
    if (old) return;
    const [cx, cy, ck] = BEST.crown, [nx, ny, nk] = BEST.number, mid = other((cx + nx) / 2);
    this.pin("BestCrown", "crown", mid - (nx - cx) / 2, cy, ck);
    this.write(r.best + "%", mid + (nx - cx) / 2, ny, nk);
    if (t > 1.6) this.pin("Swap", "swap", other(SWAP[0]), SWAP[1], pop(t - 1.6) * (1 + 0.05 * Math.sin(T * 6)));
  }

  /** The clock: a pencil that gets shorter. It stands on the side without the paper. */
  private drawPencil() {
    const r = this.round, part = r.left / PLAY.draw, z = PENCIL.scale, w = PENCIL.long * part, shake = part < 0.25 && r.state === "draw" ? 4 * Math.sin(this.time * 40) : 0;
    const x = this.paperTo && this.paperTo.side < 0 ? STAGE_W - PENCIL.x - (PENCIL.long - 10) * z : PENCIL.x, y = PENCIL.y + shake;
    this.pin("PencilBody", "pencil_body", x, y, (w * z) / BOX.pencil_body[2], 0, 1, z);
    this.pin("PencilEnd", "pencil_end", x, y, z);
    this.pin("PencilTip", "pencil_tip", x + w * z, y, z);
  }

  /** Until the first touch a hand draws round the eye on the left. */
  private drawHint(f: Spot) {
    const u = (this.time % HINT.time) / HINT.time, at = (v: number) => onScreen(f, [-f.shape.eye + HINT.w * Math.cos((v + 0.5) * 2 * Math.PI), HINT.h * Math.sin((v + 0.5) * 2 * Math.PI)]);
    for (let i = 0; i < HINT.dots; i++) if (i / HINT.dots <= u) { const [x, y] = at(i / HINT.dots); this.pin("Dot" + i, "dot", x, y, 0.8); }
    const [x, y] = at(u);
    this.pin("Hand", "hand", x, y);
  }

  private send(l: Layer) {
    const { shape, builder } = l, some = shape.i.length > 0;
    if (some) {
      if (builder.getIndicesCount() > 0) builder.eraseIndices(0, builder.getIndicesCount()); // Lens Studio refuses to erase nothing
      if (builder.getVerticesCount() > 0) builder.eraseVertices(0, builder.getVerticesCount());
      builder.appendVerticesInterleaved(shape.v);
      builder.appendIndices(shape.i);
      builder.updateMesh();
    }
    if (l.obj.enabled !== some) l.obj.enabled = some;
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.9, -0.62);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 26;
    this.label.setRenderOrder(this.order++);
  }

  private writeNumbers() {
    const r = this.round, v = this.mimic.live, n = (x: number) => x.toFixed(1), corners = Object.keys(this.layers).reduce((s, k) => s + this.layers[k].shape.v.length / CORNER, 0);
    this.label.text = r.state.toUpperCase() + "  FPS " + Math.round(this.fps) + " / " + Math.round(this.worst) + "\nEYES " + n(v.blinkL) + " " + n(v.blinkR) + "  MOUTH " + n(v.open) + "  BROW " + n(v.brow)
      + "\nCORNERS " + corners + "  TURNS " + this.turns + "\nTIME " + Math.round(this.time) + "  LAST " + (r.last ? r.last.score : "-");
  }
}
