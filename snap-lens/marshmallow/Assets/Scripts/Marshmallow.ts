// Marshmallow.ts — drag, let go, and the marshmallow flies to an open mouth: yours, or a friend's. Five throws. What misses sticks to the face. No words.
//
// Inspector (2 slots, and a checkbox that stays off):
//   Ui     : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head   : a Head Binding under the Camera Object. The one for the second face is made here.
//   Numbers: for testing only, writes what is known of the two faces on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The drag, the path, the landing and the score: Rules.ts. Eyes and mouth: Mouth.ts. Places: Layout.ts.

import { AGAIN, BADGE, BADGE_SCALE, BAR, BOX, HINT_DRAG, MARK_MALLOW, MARKS, OPEN_HINT, SPARKS, STARS, STUCK_SCALE, TOTAL } from "./Layout";
import { faceOf, gapOf, towards, turned } from "./Mouth";
import { aim, dots, endSize, Face, flight, HAND, land, Landing, Point, pop, Score, slide, stars, THROWS, TIME, toScreen } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ Marshmallow: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  bar: load(() => requireAsset("../Textures/bar.png"), "bar.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  finger: load(() => requireAsset("../Textures/finger.png"), "finger.png") as Texture,
  mallow: load(() => requireAsset("../Textures/mallow.png"), "mallow.png") as Texture,
  mark_hit: load(() => requireAsset("../Textures/mark_hit.png"), "mark_hit.png") as Texture,
  mark_miss: load(() => requireAsset("../Textures/mark_miss.png"), "mark_miss.png") as Texture,
  num_0: load(() => requireAsset("../Textures/num_0.png"), "num_0.png") as Texture,
  num_1: load(() => requireAsset("../Textures/num_1.png"), "num_1.png") as Texture,
  num_2: load(() => requireAsset("../Textures/num_2.png"), "num_2.png") as Texture,
  num_3: load(() => requireAsset("../Textures/num_3.png"), "num_3.png") as Texture,
  num_4: load(() => requireAsset("../Textures/num_4.png"), "num_4.png") as Texture,
  num_5: load(() => requireAsset("../Textures/num_5.png"), "num_5.png") as Texture,
  open_hint: load(() => requireAsset("../Textures/open_hint.png"), "open_hint.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  star_off: load(() => requireAsset("../Textures/star_off.png"), "star_off.png") as Texture,
  star_on: load(() => requireAsset("../Textures/star_on.png"), "star_on.png") as Texture,
  stuck: load(() => requireAsset("../Textures/stuck.png"), "stuck.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  again: load(() => requireAsset("../Audio/again.wav"), "again.wav"),
  hit_1: load(() => requireAsset("../Audio/hit_1.wav"), "hit_1.wav"),
  hit_2: load(() => requireAsset("../Audio/hit_2.wav"), "hit_2.wav"),
  hit_3: load(() => requireAsset("../Audio/hit_3.wav"), "hit_3.wav"),
  hit_4: load(() => requireAsset("../Audio/hit_4.wav"), "hit_4.wav"),
  hit_5: load(() => requireAsset("../Audio/hit_5.wav"), "hit_5.wav"),
  miss: load(() => requireAsset("../Audio/miss.wav"), "miss.wav"),
  star_1: load(() => requireAsset("../Audio/star_1.wav"), "star_1.wav"),
  star_2: load(() => requireAsset("../Audio/star_2.wav"), "star_2.wav"),
  star_3: load(() => requireAsset("../Audio/star_3.wav"), "star_3.wav"),
  stick: load(() => requireAsset("../Audio/stick.wav"), "stick.wav"),
  throw: load(() => requireAsset("../Audio/throw.wav"), "throw.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/** One of the two players. face: null when nobody is there, good: when it was last seen. events: what MouthOpened and MouthClosed say, only for the numbers. */
interface Player { seen: boolean; marks: number[][]; at: number; face: Face; good: number; events: boolean; }
/** A marshmallow on a face: from where to where in the face's own measures, and since when. */
interface Goo { player: number; from: number[]; to: number[]; at: number; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const HELD = 1.15; // size of the marshmallow in the hand
const EM = 147; // eyes to mouth of the face the pictures were drawn for
const GRACE = 0.3; // a face lost for a moment stays where it was
const CHEER = 0.8, REFILL = 0.3; // seconds
const STAR_STEP = 0.25, TOTAL_AT = 0.8, AGAIN_AT = 1.1; // seconds into the result

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

@component
export class Marshmallow extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("للتجربة بس: يكتب معلومات الوجهين على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private label: Text = null;
  private fps = 30;

  private players: Player[] = [0, 1].map((): Player => ({ seen: false, marks: [], at: -9, face: null, good: -9, events: false }));
  private score = new Score();
  private state: "hold" | "fly" | "after" | "result" = "hold";
  private since = 9; // seconds in this state
  private time = 0;
  private finger: { id: number; from: Point; now: Point } = null;
  private target: Point = null;
  private size = 1; // of the marshmallow when it lands
  private landing: Landing = null;
  private badge = 1; // the big number: 1 right of the face, -1 left
  private landed = 9; // seconds since the last landing
  private goo: Goo[] = [];
  private taught = false;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head) {
      print("❌ Marshmallow: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(true);

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.drag(e));
    this.createEvent("TouchEndEvent").bind((e) => this.release(e));
    this.follow(0, this.head.getComponent("Component.Head") as Head);
    try {
      const o = global.scene.createSceneObject("Head 2");
      o.setParent(this.head.getParent());
      const second = o.createComponent("Component.Head") as Head;
      second.faceIndex = 1;
      this.follow(1, second);
    } catch (e) {
      print("⚠️ Marshmallow: الوجه الثاني ما اشتغل، نكمل بوجه واحد. " + e);
    }
  }

  /** Where a face is, frame by frame. */
  private follow(i: number, head: Head) {
    const P = this.players[i], on = (name: string, cb: () => void) => {
      const e = this.createEvent(name as "FaceFoundEvent");
      e.faceIndex = i;
      e.bind(cb);
    };
    on("FaceFoundEvent", () => (P.seen = true));
    on("FaceLostEvent", () => { P.seen = P.events = false; });
    on("MouthOpenedEvent", () => (P.events = true));
    on("MouthClosedEvent", () => (P.events = false));
    head.onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      P.marks = points.map((p) => this.toStage(p));
      P.at = getTime();
    });
  }

  /** A drag belongs to the game. On the result swipes go to Snapchat. A double tap never flips the camera. */
  private blockTouches(ours: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !ours);
    } catch (e) {
      print("⚠️ Marshmallow touch: " + e);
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
    this.stageST = this.makeObject(this.ui.getParent(), "MallowStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    const many = (name: string, n: number) => Array.from({ length: n }, (_, i) => name + i);
    for (const n of [...many("Goo", THROWS), "Bar", ...many("Mark", THROWS), ...many("Dot", dots(0).length), "Mallow", ...many("Spark", SPARKS.length), "Badge", "OpenHint", "Finger", ...many("Star", STARS.length), "Total", "Again"]) this.sprite(n, TEX.dot);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("MallowAudio");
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
      this.hush(k);
      if (this.sounds[k]) this.sounds[k].play(1);
    } catch (e) {
      print("⚠️ Marshmallow audio: " + e);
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

  // ---------------- the throw ----------------

  private enter(state: "hold" | "fly" | "after" | "result") {
    this.state = state;
    this.since = 0;
    if (state === "result" || state === "hold") this.blockTouches(state === "hold");
  }

  private faces(): Face[] {
    return this.players.filter((p) => p.face).map((p) => p.face);
  }

  private touch(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition());
    if (this.state === "result") {
      if (this.since > AGAIN_AT && Math.hypot(x - AGAIN[0], y - AGAIN[1]) <= AGAIN[2]) this.restart();
      return;
    }
    if (this.state === "after" && !this.score.done && this.since > REFILL) this.enter("hold"); // the next one is in the hand: no need to wait
    if (this.state !== "hold" || Math.hypot(x - HAND.x, y - HAND.y) > HAND.reach) return;
    this.finger = { id: e.getTouchId(), from: { x, y }, now: { x, y } };
  }

  private drag(e: TouchMoveEvent) {
    if (!this.finger || e.getTouchId() !== this.finger.id) return;
    const [x, y] = this.toStage(e.getTouchPosition());
    this.finger.now = { x, y };
  }

  private release(e: TouchEndEvent) {
    if (!this.finger || e.getTouchId() !== this.finger.id) return;
    const target = aim(this.finger.from, this.finger.now), faces = this.faces();
    this.finger = null;
    if (!target || !faces.length) return;
    const far = (f: Face) => { const m = toScreen(f, 0, 1); return Math.hypot(m.x - target.x, m.y - target.y); };
    this.size = endSize(faces.reduce((a, b) => (far(b) < far(a) ? b : a)).em);
    this.target = target;
    this.taught = true;
    this.enter("fly");
    this.play("throw");
  }

  /** The faces are asked now, not when the finger left: moving the head and opening the mouth in time is the game. */
  private arrive() {
    const here = this.players.map((_, i) => i).filter((i) => this.players[i].face), R = land(this.target, here.map((i) => this.players[i].face), here.map((i) => this.goo.filter((g) => g.player === i).map((g) => g.to)));
    if (R.kind !== "miss") R.face = here[R.face];
    if (R.kind === "stick") this.goo.push({ player: R.face, from: R.from, to: R.to, at: this.time });
    this.landing = R;
    this.landed = 0;
    if (R.kind === "hit") this.badge = this.freeSide(this.players[R.face].face);
    this.score.add(R.kind === "hit");
    this.play(R.kind === "hit" ? "hit_" + Math.min(5, this.score.streak) : R.kind);
    this.enter("after");
  }

  /** Where the big number stands on that side of a face, whole on the screen also beside a big face. */
  private badgeAt(f: Face, side: number): Point {
    const p = turned(side * BADGE[0] * f.em, BADGE[1] * f.em, f.turn);
    return { x: clamp(f.x + p[0], 100, 980), y: clamp(f.y + p[1], 460, 1100) };
  }

  /** Right of the face, or left when the friend's face is there. */
  private freeSide(f: Face): number {
    const room = (side: number) => Math.min(...this.faces().map((o) => { const b = this.badgeAt(f, side); return Math.hypot(b.x - o.x, b.y - o.y) / o.em; }));
    return room(1) >= 1.5 || room(1) >= room(-1) ? 1 : -1;
  }

  private restart() {
    this.play("again");
    this.score = new Score();
    this.goo = [];
    this.landing = null;
    this.landed = 9;
    this.enter("hold");
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last), was = this.since;
    this.last = now;
    this.time += dt;
    this.since += dt;
    this.landed += dt;
    this.layoutStage();
    for (const p of this.players) {
      const f = p.seen && now - p.at < 0.3 ? faceOf(p.marks) : null;
      if (f) {
        p.face = p.face ? towards(p.face, f, 1 - Math.exp(-dt * 25)) : f;
        p.good = now;
      } else if (now - p.good > GRACE) p.face = null;
    }
    if (this.state === "fly" && this.since >= TIME.flight) this.arrive();
    else if (this.state === "after" && this.since >= (this.landing.kind === "hit" ? TIME.afterHit : TIME.afterMiss)) this.enter(this.score.done ? "result" : "hold");
    if (this.state === "result") for (let i = 0; i < stars(this.score.hits); i++) if (this.since > i * STAR_STEP && was <= i * STAR_STEP) this.play("star_" + (i + 1));

    for (const k in this.sprites) this.sprites[k].on = false;
    this.drawGoo();
    if (this.state === "result") this.drawResult(this.since);
    else {
      this.drawBar();
      this.drawThrow();
      this.drawCheer();
      if (this.state === "hold" && !this.finger) this.drawHint();
    }
    if (this.label) this.writeNumbers(dt);
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.34, -0.12);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  /** For each face: where the eyes are, eyes to mouth, how open the mouth is by the points, and what the events say. */
  private writeNumbers(dt: number) {
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    this.label.text = this.players.map((p, i) => {
      const f = p.face;
      return "FACE " + (i + 1) + (f ? "  " + Math.round(f.x) + "," + Math.round(f.y) + "  EM " + Math.round(f.em) + "\n   GAP " + gapOf(p.marks).toFixed(2) + (f.open ? "  OPEN" : "") : "  -") + (p.events ? "  EVENT" : "");
    }).join("\n") + "\nLAST " + (this.landing ? this.landing.kind + (this.landing.kind === "miss" ? "" : " " + (this.landing.face + 1)) : "-") + "   FPS " + Math.round(this.fps);
  }

  // ---------------- drawing ----------------

  /** cx, cy: the middle; deg: clockwise. */
  private put(name: string, tex: Texture, cx: number, cy: number, w: number, h: number, deg = 0, alpha = 1) {
    if (alpha <= 0 || w <= 0 || h <= 0 || !tex) return;
    const s = this.sprites[name];
    s.on = true;
    s.img.mainPass.baseTex = tex;
    s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis((-deg * Math.PI) / 180, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  /** A picture whose own point (see BOX) lies at x, y, turned around that point. */
  private pin(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    const [l, t, w, h] = BOX[tex], c = turned((l + w / 2) * k, (t + h / 2) * k, deg);
    this.put(name, TEX[tex], x + c[0], y + c[1], w * k, h * k, deg, alpha);
  }

  private drawGoo() {
    this.goo.forEach((g, i) => {
      const f = this.players[g.player].face, t = this.time - g.at, k = slide(t);
      if (!f) return;
      const p = toScreen(f, g.from[0] + (g.to[0] - g.from[0]) * k, g.from[1] + (g.to[1] - g.from[1]) * k);
      this.pin("Goo" + i, "stuck", p.x, p.y, STUCK_SCALE * f.em * (0.8 + 0.2 * pop(t)), f.turn + (i % 2 ? 14 : -12));
    });
  }

  private drawBar() {
    this.pin("Bar", "bar", BAR[0], BAR[1]);
    MARKS.forEach((x, i) => {
      const hit = this.score.marks[i];
      if (hit === undefined) this.pin("Mark" + i, "mallow", x, BAR[1], MARK_MALLOW);
      else this.pin("Mark" + i, hit ? "mark_hit" : "mark_miss", x, BAR[1], i === this.score.marks.length - 1 ? pop(this.landed) : 1);
    });
  }

  private drawThrow() {
    if (this.state === "fly") {
      const p = flight(this.target, clamp(this.since / TIME.flight), this.size);
      this.pin("Mallow", "mallow", p.x, p.y, p.scale, p.turn);
    } else if (this.state === "after" && this.landing.kind === "miss" && this.landed < REFILL) { // beside the face: it falls on
      const t = this.landed;
      this.pin("Mallow", "mallow", this.target.x, this.target.y + 500 * t + 2600 * t * t, this.size, 400 + 500 * t, 1 - t / REFILL);
    } else if (!this.score.done) {
      this.pin("Mallow", "mallow", HAND.x, HAND.y, HELD * (this.landing ? pop(this.landed - REFILL) : 1));
      if (this.finger) this.drawDots(aim(this.finger.from, this.finger.now));
    }
  }

  private drawDots(target: Point) {
    if (!target) return;
    dots(this.score.marks.length).forEach((u, i) => {
      const p = flight(target, u, this.size);
      this.pin("Dot" + i, "dot", p.x, p.y, 0.5 + 0.5 * u);
    });
  }

  private drawCheer() {
    if (!this.landing || this.landing.kind !== "hit") return;
    const f = this.players[this.landing.face].face, k = f ? f.em / EM : 0, t = this.landed;
    if (!f || t > TIME.afterHit) return;
    const at = (u: number, v: number) => { const p = turned(u * f.em, v * f.em, f.turn); return [f.x + p[0], f.y + p[1]]; };
    SPARKS.forEach(([u, v, s], i) => { const p = at(u, v); this.pin("Spark" + i, "spark", p[0], p[1], s * k, 0, 1 - t / CHEER); });
    if (!this.score.badge) return;
    const size = BADGE_SCALE * clamp(k, 0.6, 1.2), p = this.badgeAt(f, this.badge);
    this.pin("Badge", "num_" + this.score.badge, p.x, p.y, size * pop(t), 10);
  }

  /** The open mouth and the finger, until the first throw. The open mouth also when nobody is there. */
  private drawHint() {
    const here = this.faces().length > 0;
    if (!here || !this.taught) this.pin("OpenHint", "open_hint", OPEN_HINT[0], OPEN_HINT[1]);
    if (!here || this.taught) return;
    const k = clamp((this.time % 1.3) / 0.8), now = { x: HAND.x + HINT_DRAG[0] * k, y: HAND.y + HINT_DRAG[1] * k };
    if (k > 0.15) this.drawDots(aim(HAND, now));
    this.pin("Finger", "finger", now.x + 10, now.y + 20);
  }

  private drawResult(t: number) {
    const hits = this.score.hits;
    STARS.forEach(([x, y, k, deg], i) => this.pin("Star" + i, i < stars(hits) ? "star_on" : "star_off", x, y, k * pop(t - i * STAR_STEP), deg));
    this.pin("Total", "num_" + hits, TOTAL[0], TOTAL[1], TOTAL[2] * pop(t - TOTAL_AT));
    this.pin("Again", "again", AGAIN[0], AGAIN[1], pop(t - AGAIN_AT));
  }
}
