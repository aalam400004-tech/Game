// PopThousand.ts — Pop 1000: one tap sends a chili up, a corn pops and heats the ones around it. The popcorn gathers around your face. Ten chilies, 1000 points.
//
// Inspector (2 slots, and a checkbox that stays off):
//   Ui     : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head   : a Head Binding under the Camera Object.
//   Numbers: for testing only, writes what is going on on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The round, the chain, the places on the head: Rules.ts. Places and sizes: Layout.ts. The head: Face.ts. The list of scores: Board.ts.

import { Board } from "./Board";
import { Face, faceOf, follow, turned } from "./Face";
import { AGAIN, ART, BAR, BAR_LEFT, BOARD, BOX, CHAIN, DIGIT, GOAL_AT, HEAD_CROWN, LEFT, LEFT_SCALE, PAN, RECORD, RECORD_CROWN, RESULT, SCORE, TIMES, UNIT } from "./Layout";
import { BIG, burst, CHILI, flies, GOAL, HEAD, Kind, onHead, pop, Popped, Round, ROWS, shake, SHOTS, TIME, toHead } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ PopThousand: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  awning: load(() => requireAsset("../Textures/awning.png"), "awning.png") as Texture,
  bar_back: load(() => requireAsset("../Textures/bar_back.png"), "bar_back.png") as Texture,
  bar_fill: load(() => requireAsset("../Textures/bar_fill.png"), "bar_fill.png") as Texture,
  board: load(() => requireAsset("../Textures/board.png"), "board.png") as Texture,
  chili: load(() => requireAsset("../Textures/chili.png"), "chili.png") as Texture,
  corn: load(() => requireAsset("../Textures/corn.png"), "corn.png") as Texture,
  corn_gold: load(() => requireAsset("../Textures/corn_gold.png"), "corn_gold.png") as Texture,
  corn_hot: load(() => requireAsset("../Textures/corn_hot.png"), "corn_hot.png") as Texture,
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  finger: load(() => requireAsset("../Textures/finger.png"), "finger.png") as Texture,
  flash: load(() => requireAsset("../Textures/flash.png"), "flash.png") as Texture,
  goal: load(() => requireAsset("../Textures/goal.png"), "goal.png") as Texture,
  gold_1: load(() => requireAsset("../Textures/gold_1.png"), "gold_1.png") as Texture,
  gold_2: load(() => requireAsset("../Textures/gold_2.png"), "gold_2.png") as Texture,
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
  num_p: load(() => requireAsset("../Textures/num_p.png"), "num_p.png") as Texture,
  num_x: load(() => requireAsset("../Textures/num_x.png"), "num_x.png") as Texture,
  pan: load(() => requireAsset("../Textures/pan.png"), "pan.png") as Texture,
  pop_1: load(() => requireAsset("../Textures/pop_1.png"), "pop_1.png") as Texture,
  pop_2: load(() => requireAsset("../Textures/pop_2.png"), "pop_2.png") as Texture,
  pop_3: load(() => requireAsset("../Textures/pop_3.png"), "pop_3.png") as Texture,
  pop_face: load(() => requireAsset("../Textures/pop_face.png"), "pop_face.png") as Texture,
  puff: load(() => requireAsset("../Textures/puff.png"), "puff.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  trail: load(() => requireAsset("../Textures/trail.png"), "trail.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  big: load(() => requireAsset("../Audio/big.wav"), "big.wav"),
  goal: load(() => requireAsset("../Audio/goal.wav"), "goal.wav"),
  gold: load(() => requireAsset("../Audio/gold.wav"), "gold.wav"),
  launch: load(() => requireAsset("../Audio/launch.wav"), "launch.wav"),
  miss: load(() => requireAsset("../Audio/miss.wav"), "miss.wav"),
  over: load(() => requireAsset("../Audio/over.wav"), "over.wav"),
  pop_1: load(() => requireAsset("../Audio/pop_1.wav"), "pop_1.wav"),
  pop_2: load(() => requireAsset("../Audio/pop_2.wav"), "pop_2.wav"),
  pop_3: load(() => requireAsset("../Audio/pop_3.wav"), "pop_3.wav"),
  pop_4: load(() => requireAsset("../Audio/pop_4.wav"), "pop_4.wav"),
  pop_5: load(() => requireAsset("../Audio/pop_5.wav"), "pop_5.wav"),
  pop_6: load(() => requireAsset("../Audio/pop_6.wav"), "pop_6.wav"),
  pop_7: load(() => requireAsset("../Audio/pop_7.wav"), "pop_7.wav"),
  pop_8: load(() => requireAsset("../Audio/pop_8.wav"), "pop_8.wav"),
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
};

/** own: it has a material for itself, so it can fade. The others share one material for each picture, which is much lighter with 200 pictures on the screen. */
interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; own: Material; tex: string; on: boolean; }
/** A corn that popped, `at` seconds of the game. look: which popcorn jumps out. */
interface Bang { x: number; y: number; at: number; gold: boolean; look: string; }
/** A popcorn on its way to a place on the head. */
interface Flight { place: number; x: number; y: number; at: number; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const STEP = 1 / 30; // the game is counted in steps of this at most
const BEST = "pop1000_best";
const GRACE = 0.3; // a face lost for a moment stays where it was
const FLOOR = 1440; // the pan stands on this line and gets smaller towards it
const FIT = { gap: 26, smallest: 0.74, step: 0.04 }; // the pan stays this far under the lips; it only changes for a real move of the face
const WALL = [22, 1058]; // between these the corn is in the pan; at the walls it gets smaller instead of standing out
const POP_REST = 0.045; // two sounds of popping are at least this far apart
const FLASHES = 24, BANGS = 56, FLYING = 20, RAIN = 26, DIGITS = 14; // how many of each there are at once
const BANG_TIME = 0.5, FLASH_TIME = 0.22;
const LOW_FPS = 25; // under this the flashes go first

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const popcorn = (i: number, gold: boolean) => (gold ? "gold_" + (1 + (i % 2)) : i % 9 === 4 ? "pop_face" : "pop_" + (1 + (i % 3)));

@component
export class PopThousand extends BaseScriptComponent {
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
  private face: Face = null;
  private faceAt = -9;
  private fit = 1; // size of the pan
  private fitTo = 1;

  private friends = new Board(); // Snap's list of scores
  private round: Round;
  private time = 0;
  private last = -1;
  private bangs: Bang[] = [];
  private flights: Flight[] = [];
  private filled = 0; // places on the head that are taken
  private grown: number[] = []; // when each place was reached
  private chainAt = -9;
  private popAt = -9; // the last sound of popping
  private missAt = -9;
  private goalAt = -1;
  private overAt = -1;
  private record = 0;
  private digits = 0; // digits used in this frame
  private sway = [0, 0];

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    const tracker = this.head ? (this.head.getComponent("Component.Head") as Head) : null;
    if (!this.template || !tracker) {
      print("❌ PopThousand: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockCameraFlip();
    this.restart();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    tracker.onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      this.marks = points.map((p) => this.toStage(p));
      this.marksAt = getTime();
    });
  }

  /** Two fast taps are a double tap, and Snapchat flips the camera on that. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ PopThousand touch: " + e);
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
    const img = obj.createComponent("Component.Image") as Image, own = fades ? this.material("spark") : null;
    img.mainMaterial = own || this.shared.spark;
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, own, tex: "", on: false };
  }

  /** Everything the game ever shows, back to front. Nothing is made or thrown away while playing. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "PopStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    for (const n in TEX) this.shared[n] = this.material(n);
    const many = (name: string, n: number, fades = false) => { for (let i = 0; i < n; i++) this.sprite(name + i, fades); };
    for (const i of HEAD.map((_, k) => k).sort((a, b) => HEAD[a][1] - HEAD[b][1])) this.sprite("Head" + i); // the lower ones in front
    this.sprite("HeadCrown");
    this.sprite("Pan");
    many("Corn", new Round(Math.random).corn.length);
    for (const n of ["Awning", "LeftChili", "Trail", "Chili"]) this.sprite(n);
    many("Flash", FLASHES, true);
    many("Bang", BANGS, true);
    this.sprite("Puff", true);
    many("Fly", FLYING);
    many("Rain", RAIN);
    for (const n of ["BarBack", "BarFill", "Goal", "RecordCrown", "Again", "Board"]) this.sprite(n);
    many("Digit", DIGITS);
    this.sprite("Finger");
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
      print("⚠️ PopThousand audio: " + e);
    }
  }

  // ---------------- the screen ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
  }

  /** Screen fraction (0..1 from the top-left) -> stage design pixels. */
  private toStage(p: vec2): number[] {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  // ---------------- the player ----------------

  private restart() {
    this.round = new Round(Math.random);
    this.bangs = [];
    this.flights = [];
    this.filled = 0;
    this.grown = [];
    this.chainAt = this.missAt = -9;
    this.goalAt = this.overAt = -1;
  }

  private touch(e: TouchStartEvent) {
    if (this.overAt < 0) {
      if (this.round.tap()) this.play("launch");
      return;
    }
    if (this.time - this.overAt < 0.7) return; // the last taps of the round
    const [x, y] = this.toStage(e.getTouchPosition()), on = (b: number[]) => { const [bx, by] = this.inPan(b[0], b[1]); return Math.hypot(x - bx, y - by) <= b[2] * this.fit; };
    if (on(AGAIN)) { this.play("tap"); this.restart(); }
    else if (this.friends.works && on(BOARD)) { this.play("tap"); this.friends.show(); }
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.time > 3) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.watchFace(now, dt);
    this.fitPan(dt);
    for (let n = Math.max(1, Math.ceil(dt / STEP - 0.05)), i = 0; i < n && dt > 0; i++) { // a slow frame is several steps
      this.time += dt / n;
      this.advance(dt / n);
    }

    for (const k in this.sprites) this.sprites[k].on = false;
    this.digits = 0;
    this.draw();
    let shown = 0;
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.on) shown++;
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
    this.shown = shown;
    if (this.label) this.writeNumbers();
  }

  private watchFace(now: number, dt: number) {
    const f = this.seen && now - this.marksAt < 0.3 ? faceOf(this.marks) : null;
    if (f) {
      this.face = this.face ? follow(this.face, f, dt) : f;
      this.faceAt = now;
    } else if (now - this.faceAt > GRACE) this.face = null;
  }

  /** The pan never covers the mouth: with a low or near face it is smaller. It stays as it is while things pop. */
  private fitPan(dt: number) {
    const calm = this.round.phase === "ready" || this.round.phase === "over", top = PAN[1] + BOX.awning[1];
    const to = this.face ? clamp((FLOOR - this.face.lip - FIT.gap) / (FLOOR - top), FIT.smallest, 1) : 1;
    if (calm && (Math.abs(to - this.fitTo) > FIT.step || (to === 1 && this.face))) this.fitTo = to;
    this.fit = mix(this.fit, this.fitTo, 1 - Math.exp(-dt * 8));
  }

  private inPan(x: number, y: number): number[] {
    return [540 + (x - 540) * this.fit, FLOOR + (y - FLOOR) * this.fit];
  }

  private advance(dt: number) {
    const g = this.round, was = g.phase, before = g.score;
    if (was === "over") return;
    const pops = g.step(dt), t = this.time;
    for (const q of pops) this.bang(q);
    if (pops.length) { this.chainAt = t; this.fill(pops); }
    if (before < GOAL && g.score >= GOAL) { this.goalAt = t; this.play("goal"); }
    if (was !== "settle" && g.phase === "settle") {
      if (g.missed) { this.missAt = t; this.play("miss"); }
      else if (g.chain >= BIG) this.play("big");
    }
    if (g.phase === "over") this.finish();
    this.bangs = this.bangs.filter((q) => t - q.at < BANG_TIME);
    this.flights = this.flights.filter((q) => t - q.at < TIME.fly);
  }

  private bang(q: Popped) {
    const gold = q.kind === Kind.Gold, t = this.time;
    if (this.bangs.length >= BANGS) this.bangs.shift();
    this.bangs.push({ x: q.x, y: q.y, at: t, gold, look: popcorn(q.n * 3 + Math.abs(Math.round(q.x)), gold) });
    if (gold) this.play("gold");
    else if (t - this.popAt >= POP_REST) { this.popAt = t; this.play("pop_" + Math.min(8, 1 + Math.floor(q.n / 5))); }
  }

  /** The score fills the places on the head, one popcorn after the other, out of the corn that popped now. */
  private fill(pops: Popped[]) {
    for (let want = onHead(this.round.score), k = 0; this.filled < want; k++) {
      const q = pops[k % pops.length], place = this.filled++, at = this.time + 0.15 + 0.03 * k;
      this.grown[place] = at + TIME.fly;
      if (flies(place)) this.flights.push({ place, x: clamp(q.x, 40, 1040), y: q.y, at });
    }
  }

  private finish() {
    const score = this.round.score;
    this.overAt = this.time;
    this.play("over");
    try {
      const store = global.persistentStorageSystem.store;
      this.record = Math.max(this.record, store.getInt(BEST));
      if (score > this.record) store.putInt(BEST, score);
    } catch (e) {
      print("⚠️ PopThousand store: " + e);
    }
    this.record = Math.max(this.record, score);
    if (score > 0) this.friends.send(score);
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
    const f = this.face, g = this.round;
    this.label.text = g.phase.toUpperCase() + "   FPS " + Math.round(this.fps) + "  LOW " + Math.round(this.worst) + "  PICTURES " + this.shown
      + "\nSCORE " + g.score + "  CHAIN " + g.chain + "  HEAD " + this.filled + "  PAN " + this.fit.toFixed(2)
      + "\nFACE " + (f ? [f.x, f.y].map(Math.round).join(",") + "  EM " + Math.round(f.em) + "  LIP " + Math.round(f.lip) + "  TURN " + Math.round(f.turn) : "-")
      + "\nBOARD " + (this.friends.works ? "ok" : "-") + "  BEST " + this.record;
  }

  // ---------------- drawing ----------------

  /** A picture at its own point (BOX in pixels, or ART in units with kx, ky = pixels for one unit), turned around that point, clockwise. */
  private pin(name: string, tex: string, x: number, y: number, kx = 1, deg = 0, alpha = 1, ky = kx) {
    if (alpha <= 0 || kx <= 0 || ky <= 0 || !TEX[tex]) return;
    const s = this.sprites[name], [l, t, bw, bh] = ART[tex] || BOX[tex], w = bw * kx, h = bh * ky, a = (deg * Math.PI) / 180, u = (l + bw / 2) * kx, v = (t + bh / 2) * ky;
    const cx = x + this.sway[0] + u * Math.cos(a) - v * Math.sin(a), cy = y + this.sway[1] + u * Math.sin(a) + v * Math.cos(a);
    s.on = true;
    if (s.tex !== tex) {
      s.tex = tex;
      if (s.own) s.own.mainPass.baseTex = TEX[tex];
      else s.img.mainMaterial = this.shared[tex];
    }
    if (s.own) s.own.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis(-a, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** The same, for things that belong to the pan and get smaller with it. */
  private pinPan(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    const [px, py] = this.inPan(x, y);
    this.pin(name, tex, px, py, k * this.fit, deg, alpha);
  }

  /** A number, its middle at x, y. */
  private write(text: string, x: number, y: number, k: number) {
    for (let i = 0; i < text.length && this.digits < DIGITS; i++) this.pin("Digit" + this.digits++, "num_" + text[i], x + (i - (text.length - 1) / 2) * DIGIT * k, y, k);
  }

  private writePan(text: string, x: number, y: number, k: number) {
    const [px, py] = this.inPan(x, y);
    this.write(text, px, py, k * this.fit);
  }

  private draw() {
    const g = this.round, t = this.time, since = t - this.chainAt, sh = shake(g.chain, since);
    this.sway = [sh, sh * 0.6];
    this.drawHead(t);
    this.pinPan("Pan", "pan", PAN[0], PAN[1]);
    this.pinPan("Awning", "awning", PAN[0], PAN[1]);
    if (this.overAt < 0) this.drawGame(t, since);
    else this.drawResult(t - this.overAt);
    this.drawBangs(t);
    this.drawFlights(t);
    if (this.goalAt >= 0) for (let i = 0; i < RAIN; i++) { // golden popcorn falls once
      const y = (t - this.goalAt) * (520 + ((i * 83) % 260)) - ((i * 137) % 900);
      if (y > -80 && y < 2300) this.pin("Rain" + i, popcorn(i, true), 40 + ((i * 211) % 1000), y - 60, 34 + ((i * 7) % 18), t * 160 + i * 40);
    }
    this.sway = [0, 0];
    if (g.shots === SHOTS && g.phase === "ready") this.pinPan("Finger", "finger", 560, 1400 - 20 * Math.sin(t * 9));
  }

  private drawGame(t: number, since: number) {
    const g = this.round;
    g.corn.forEach((c, i) => {
      if (c.kind === Kind.None) return;
      const x = g.x(c), gold = c.kind === Kind.Gold, hot = c.fuse >= 0, wall = clamp((Math.min(x - WALL[0], WALL[1] - x) + 6) / 34);
      this.pinPan("Corn" + i, gold ? "corn_gold" : hot ? "corn_hot" : "corn", x, ROWS[c.row] + (gold ? 4 * Math.sin(t * 7) : 0), pop(c.age) * (gold ? UNIT.gold : UNIT.corn) * (hot ? 1.12 : 1) * wall, 5 * Math.sin(t * 6 + c.col * 1.7 + c.row));
    });
    if (g.phase === "ready") this.pinPan("Chili", "chili", CHILI.x, CHILI.y + 5 * Math.sin(t * 8), UNIT.chili);
    else if (g.phase === "flying") {
      this.pinPan("Trail", "trail", CHILI.x, g.chiliY + 34);
      this.pinPan("Chili", "chili", CHILI.x, g.chiliY, UNIT.chili);
    }
    const puff = t - this.missAt;
    if (puff < 0.35) this.pinPan("Puff", "puff", CHILI.x, CHILI.top - 40 * puff, 0.7 + 1.6 * puff, 0, 1 - puff / 0.35);
    this.pinPan("LeftChili", "chili", LEFT[0], LEFT[1], 26);
    this.writePan(String(g.shots), LEFT[0] - 62, LEFT[1], LEFT_SCALE);

    this.write(String(g.score), SCORE[0], SCORE[1], SCORE[2] * (1 + 0.12 * Math.max(0, 1 - since * 5)));
    this.pin("BarBack", "bar_back", BAR[0], BAR[1]);
    this.pin("BarFill", "bar_fill", BAR_LEFT[0], BAR_LEFT[1], clamp(g.score / GOAL, 0.03, 1), 0, 1, 1);
    this.pin("Goal", "goal", GOAL_AT[0], GOAL_AT[1], 1 + 0.35 * (this.goalAt < 0 ? 0 : Math.exp(-(t - this.goalAt) * 3)));
    if (g.times > 1) this.write("x" + g.times, TIMES[0], TIMES[1], TIMES[2]);
    if (since < 0.55 && g.chain > 4) this.writePan("p" + g.chain, CHAIN[0], CHAIN[1], CHAIN[2] * (0.8 + 0.2 * Math.min(1, g.chain / 30)));
  }

  private drawResult(t: number) {
    const record = String(this.record), k = RECORD[2], wide = BOX.crown[2] * RECORD_CROWN[2], left = 540 - (wide + 14 + record.length * DIGIT * k) / 2, grow = pop(t - 0.3);
    this.writePan(String(this.round.score), RESULT[0], RESULT[1], RESULT[2] * pop(t));
    this.pinPan("RecordCrown", "crown", left + wide / 2, RECORD_CROWN[1], RECORD_CROWN[2] * grow); // the crown and the record together stand in the middle
    this.writePan(record, left + wide + 14 + (record.length * DIGIT * k) / 2, RECORD[1], k * grow);
    this.pinPan("Again", "again", AGAIN[0], AGAIN[1], pop(t - 0.6));
    if (this.friends.works) this.pinPan("Board", "board", BOARD[0], BOARD[1], pop(t - 0.75));
  }

  /** The popcorn around the face goes with the head and leans with it. Without a face it waits. */
  private drawHead(t: number) {
    const f = this.face;
    if (!f) return;
    for (let i = 0; i < this.filled; i++) {
      const [u, v, size, turn] = HEAD[i], [x, y] = turned(u * f.em, v * f.em, f.turn), tex = popcorn(i, this.goalAt >= 0);
      this.pin("Head" + i, tex, f.x + x, f.y + y, (f.em / 2.3) * size * pop(t - this.grown[i]), f.turn + (tex === "pop_face" ? 10 * Math.sin(turn) : turn + 3 * Math.sin(t * 5 + i)));
    }
    if (this.goalAt < 0 || this.overAt < 0) return;
    const [x, y] = turned(0, -HEAD_CROWN.up * f.em, f.turn);
    this.pin("HeadCrown", "crown", f.x + x, f.y + y, ((HEAD_CROWN.width * f.em) / BOX.crown[2]) * pop(t - this.overAt - 0.2), f.turn + 4 * Math.sin(t * 5));
  }

  private drawBangs(t: number) {
    let flash = 0;
    for (let i = this.bangs.length - 1; i >= 0; i--) { // the newest first: when there are not enough flashes, the front of the wave has them
      const q = this.bangs[i];
      const age = t - q.at, [k, alpha] = burst(age);
      if (age < FLASH_TIME && flash < FLASHES && (q.gold || this.fps > LOW_FPS)) this.pinPan("Flash" + flash++, "flash", q.x, q.y, (q.gold ? 1.3 : 0.42) * pop(age + 0.1), 0, 1 - age / FLASH_TIME);
      this.pinPan("Bang" + i, q.look, q.x, q.y - 60 * age, UNIT.burst * k, q.x % 90, alpha);
    }
  }

  private drawFlights(t: number) {
    const f = this.face;
    if (!f) return;
    let n = 0;
    for (const q of this.flights) {
      if (t < q.at || n >= FLYING) continue;
      const u = (t - q.at) / TIME.fly, [across, up, z] = toHead(u), [a, v, size] = HEAD[q.place], [dx, dy] = turned(a * f.em, v * f.em, f.turn), [x, y] = this.inPan(q.x, q.y);
      this.pin("Fly" + n++, popcorn(q.place, this.goalAt >= 0), mix(x, f.x + dx, across), mix(y, f.y + dy, up), (f.em / 2.3) * size * z, 300 * u);
    }
  }
}
