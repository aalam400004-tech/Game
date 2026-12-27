// NameEgg.ts — Name Egg: type your name, the egg wobbles and cracks, and out comes the creature of your name. It jumps on your shoulder and dances.
//
// Inspector (4 slots, and two checkboxes that stay off):
//   Ui      : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font    : QamoosTajawal-ExtraBold.ttf
//   Head    : a Head Binding under the Camera Object.
//   Shoulder: Snap's Shoulder tracking. May stay empty: then the creature stands beside the face.
//   Arabic Fallback: only when the Arabic letters come out apart or backwards.
//   Numbers : for testing only, writes what is known of the face and the shoulder on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio, Fonts. Their list stays in this file (in a file of its own they were missing on the phone).
// The name, its creature, the hatching and the dance: Rules.ts. Places and keys: Layout.ts. The face: Face.ts.

import { toVisual } from "./ArabicText";
import { Face, faceOf, towards } from "./Face";
import { AGAIN, ART, BOX, GLOW, KB_AT, Key, KEY_DELETE, KEY_EGG, KEY_LANG, KEY_SPACE, KEYS, NAME_COLOR, NAME_SIZE, PLATES, SHOULDER, SPARKS, TAG_END, TAG_REVEAL, TAG_TYPE } from "./Layout";
import { besideFace, creatureOf, CREATURES, dance, EGG_UNIT, HATCH, hatchling, jump, keyboardScale, lid, LOOP, NameEntry, NEST, plateFor, pop, Pose, SHOULDER_UNIT, shut, wobble } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ NameEgg: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  blink_aura: load(() => requireAsset("../Textures/blink_aura.png"), "blink_aura.png") as Texture,
  blink_blaze: load(() => requireAsset("../Textures/blink_blaze.png"), "blink_blaze.png") as Texture,
  blink_bubu: load(() => requireAsset("../Textures/blink_bubu.png"), "blink_bubu.png") as Texture,
  blink_bun: load(() => requireAsset("../Textures/blink_bun.png"), "blink_bun.png") as Texture,
  blink_inki: load(() => requireAsset("../Textures/blink_inki.png"), "blink_inki.png") as Texture,
  blink_koko: load(() => requireAsset("../Textures/blink_koko.png"), "blink_koko.png") as Texture,
  blink_lumi: load(() => requireAsset("../Textures/blink_lumi.png"), "blink_lumi.png") as Texture,
  blink_nuvo: load(() => requireAsset("../Textures/blink_nuvo.png"), "blink_nuvo.png") as Texture,
  blink_pip: load(() => requireAsset("../Textures/blink_pip.png"), "blink_pip.png") as Texture,
  blink_roro: load(() => requireAsset("../Textures/blink_roro.png"), "blink_roro.png") as Texture,
  blink_sunny: load(() => requireAsset("../Textures/blink_sunny.png"), "blink_sunny.png") as Texture,
  blink_tango: load(() => requireAsset("../Textures/blink_tango.png"), "blink_tango.png") as Texture,
  crack_1: load(() => requireAsset("../Textures/crack_1.png"), "crack_1.png") as Texture,
  crack_2: load(() => requireAsset("../Textures/crack_2.png"), "crack_2.png") as Texture,
  crack_3: load(() => requireAsset("../Textures/crack_3.png"), "crack_3.png") as Texture,
  creature_aura: load(() => requireAsset("../Textures/creature_aura.png"), "creature_aura.png") as Texture,
  creature_blaze: load(() => requireAsset("../Textures/creature_blaze.png"), "creature_blaze.png") as Texture,
  creature_bubu: load(() => requireAsset("../Textures/creature_bubu.png"), "creature_bubu.png") as Texture,
  creature_bun: load(() => requireAsset("../Textures/creature_bun.png"), "creature_bun.png") as Texture,
  creature_inki: load(() => requireAsset("../Textures/creature_inki.png"), "creature_inki.png") as Texture,
  creature_koko: load(() => requireAsset("../Textures/creature_koko.png"), "creature_koko.png") as Texture,
  creature_lumi: load(() => requireAsset("../Textures/creature_lumi.png"), "creature_lumi.png") as Texture,
  creature_nuvo: load(() => requireAsset("../Textures/creature_nuvo.png"), "creature_nuvo.png") as Texture,
  creature_pip: load(() => requireAsset("../Textures/creature_pip.png"), "creature_pip.png") as Texture,
  creature_roro: load(() => requireAsset("../Textures/creature_roro.png"), "creature_roro.png") as Texture,
  creature_sunny: load(() => requireAsset("../Textures/creature_sunny.png"), "creature_sunny.png") as Texture,
  creature_tango: load(() => requireAsset("../Textures/creature_tango.png"), "creature_tango.png") as Texture,
  egg: load(() => requireAsset("../Textures/egg.png"), "egg.png") as Texture,
  glow_gold: load(() => requireAsset("../Textures/glow_gold.png"), "glow_gold.png") as Texture,
  glow_white: load(() => requireAsset("../Textures/glow_white.png"), "glow_white.png") as Texture,
  gold_1: load(() => requireAsset("../Textures/gold_1.png"), "gold_1.png") as Texture,
  gold_2: load(() => requireAsset("../Textures/gold_2.png"), "gold_2.png") as Texture,
  gold_3: load(() => requireAsset("../Textures/gold_3.png"), "gold_3.png") as Texture,
  kb_ar: load(() => requireAsset("../Textures/kb_ar.png"), "kb_ar.png") as Texture,
  kb_en: load(() => requireAsset("../Textures/kb_en.png"), "kb_en.png") as Texture,
  key_down: load(() => requireAsset("../Textures/key_down.png"), "key_down.png") as Texture,
  plate_1: load(() => requireAsset("../Textures/plate_1.png"), "plate_1.png") as Texture,
  plate_2: load(() => requireAsset("../Textures/plate_2.png"), "plate_2.png") as Texture,
  plate_3: load(() => requireAsset("../Textures/plate_3.png"), "plate_3.png") as Texture,
  rays: load(() => requireAsset("../Textures/rays.png"), "rays.png") as Texture,
  shell_front: load(() => requireAsset("../Textures/shell_front.png"), "shell_front.png") as Texture,
  shell_low: load(() => requireAsset("../Textures/shell_low.png"), "shell_low.png") as Texture,
  shell_top: load(() => requireAsset("../Textures/shell_top.png"), "shell_top.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  tap_lines: load(() => requireAsset("../Textures/tap_lines.png"), "tap_lines.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  crack_1: load(() => requireAsset("../Audio/crack_1.wav"), "crack_1.wav"),
  crack_2: load(() => requireAsset("../Audio/crack_2.wav"), "crack_2.wav"),
  crack_3: load(() => requireAsset("../Audio/crack_3.wav"), "crack_3.wav"),
  dance: load(() => requireAsset("../Audio/dance.wav"), "dance.wav"),
  hatch: load(() => requireAsset("../Audio/hatch.wav"), "hatch.wav"),
  jump: load(() => requireAsset("../Audio/jump.wav"), "jump.wav"),
  key: load(() => requireAsset("../Audio/key.wav"), "key.wav"),
  rare: load(() => requireAsset("../Audio/rare.wav"), "rare.wav"),
  squeak: load(() => requireAsset("../Audio/squeak.wav"), "squeak.wav"),
  wobble: load(() => requireAsset("../Audio/wobble.wav"), "wobble.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/** Where the feet stand on the shoulder, and how big: 1 = SHOULDER_UNIT. */
interface Place { x: number; y: number; scale: number; }
/** type: the keyboard. arrive: the egg moves to the middle. crack: a tap for every crack. hatch: out of the shell. jump: to the shoulder. dance: the end. */
type State = "type" | "arrive" | "crack" | "hatch" | "jump" | "dance";

const STAGE_W = 1080;
const STAGE_H = 1920;
const PX_TO_SIZE = 0.465; // design pixels -> Lens text size, measured in Lens Studio
const TEXT_DOWN = { ar: 13, en: 17 }; // Lens Studio puts the letters this much too high on the plate
const STILL: Pose = { x: 0, y: 0, turn: 0, sx: 1, sy: 1 };
const GRACE = 0.3; // a face lost for a moment stays where it was
const FOLLOW = 7; // how fast the creature goes after the shoulder, higher is faster
const JOINT = 0.42; // the tracked point is the joint; the top of the shoulder is this much higher, in eye-to-mouth distances. Measured in Lens Studio on two people
const EDGE = 30, SMALLEST = 0.75; // free pixels at the edge of the screen for the dance; the smallest creature there
const KEY_GAP = 5; // a touch between two keys belongs to the nearer one
const KEY_LIT = 0.14; // seconds a key stays lit
const TAP_REST = 0.15; // two cracks need two taps
const KB_STEP = 0.05; // the keyboard only changes its size for a real change, so that the keys do not swim under the finger

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const over = (k: number[], x: number, y: number, more = KEY_GAP) => Math.abs(x - k[0]) <= k[2] / 2 + more && Math.abs(y - k[1]) <= k[3] / 2 + more;

@component
export class NameEgg extends BaseScriptComponent {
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
  @hint("تتبع الكتف Shoulder. لو فاضي، المخلوق يوقف جنب الوجه")
  shoulder: SceneObject;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("للتجربة بس: يكتب معلومات الوجه والكتف على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private nameText: Text;
  private label: Text = null;
  private fps = 30;

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private face: Face = null;
  private faceAt = -9;
  private side = 1; // the creature stands right (1) or left (-1) of the face
  private tracker: ObjectTracking = null;
  private tracked = false;
  private place: Place = { x: SHOULDER[0], y: SHOULDER[1], scale: 1 };
  private kb = 1; // size of the keyboard
  private kbTo = 1;

  private entry = new NameEntry();
  private typed = ""; // the name of this egg ("name" belongs to Lens Studio)
  private creature = 0;
  private rare = false;
  private state: State = "type";
  private since = 0; // seconds in this state
  private lit: Key = null; // the key pressed last
  private litAt = -9;
  private shakeAt = -9;
  private shakeWay = 1;
  private cracks = 0;
  private crackAt = 0;
  private squeaked = false;
  private beat = 0; // seconds of dance.wav
  private heard = -1; // where dance.wav was a frame ago
  private triedAt = -9; // when dance.wav was started last
  private time = 0;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head || !this.font) {
      print("❌ NameEgg: حط Screen Image في خانة Ui، والخط في خانة Font، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockCameraFlip();
    this.tracker = this.shoulder ? this.findTracker(this.shoulder) : null;
    if (this.shoulder && !this.tracker) print("⚠️ NameEgg: خانة Shoulder ما فيها تتبع، المخلوق يوقف جنب الوجه");

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      this.marks = points.map((p) => this.toStage(p));
      this.marksAt = getTime();
    });
  }

  /** Fast typing looks like a double tap, and Snapchat flips the camera on a double tap. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ NameEgg touch: " + e);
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

  /** The tracking on this object or on one inside it. */
  private findTracker(o: SceneObject): ObjectTracking {
    const t = o.getComponent("Component.ObjectTracking") as ObjectTracking;
    if (t) return t;
    for (let i = 0; i < o.getChildrenCount(); i++) {
      const c = this.findTracker(o.getChild(i));
      if (c) return c;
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

  private sprite(name: string) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (TEX.spark) img.mainPass.baseTex = TEX.spark;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false };
  }

  /** Everything on the screen, back to front. The creature is there twice: inside the shell and in front of it. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "EggStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    for (const n of ["Rays", "Glow", "ShellLow", "PetIn", "BlinkIn", "ShellFront", "Pet", "Blink", "Egg", "Crack", "ShellTop", ...SPARKS.map((_, i) => "Spark" + i), "TapLines", "Keyboard", "KeyDown", "Plate", "Again"]) this.sprite(n);
    const o = this.makeObject(this.stageST.getSceneObject(), "Name"), t = (this.nameText = o.createComponent("Component.Text") as Text), n = parseInt(NAME_COLOR.slice(1), 16);
    t.font = this.font;
    t.textFill.color = new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Shrink; // plateFor() makes it fit, and this never lets it over the edge
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    o.enabled = false;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("EggAudio");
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
      print("⚠️ NameEgg audio: " + e);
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

  // ---------------- the player ----------------

  private enter(state: State) {
    this.state = state;
    this.since = 0;
  }

  private touch(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition());
    if (this.state === "type") this.press(KB_AT[0] + (x - KB_AT[0]) / this.kb, KB_AT[1] + (y - KB_AT[1]) / this.kb); // the keys shrink with the picture
    else if (this.state === "crack" && this.cracks < HATCH.cracks && (!this.cracks || this.since - this.crackAt > TAP_REST)) this.crack();
    else if (this.state === "dance" && this.since > 0.3 && Math.hypot(x - AGAIN[0], y - AGAIN[1]) <= AGAIN[2]) this.restart();
  }

  private press(x: number, y: number) {
    const E = this.entry;
    if (over(KEY_EGG, x, y)) { if (E.ready) this.toEgg(); }
    else if (over(KEY_LANG, x, y)) { E.lang = E.lang === "ar" ? "en" : "ar"; this.play("key"); }
    else if (over(KEY_DELETE, x, y)) { E.erase(); this.play("key"); }
    else if (over(KEY_SPACE, x, y)) { E.type(" "); this.play("key"); }
    else {
      const k = KEYS[E.lang].filter((q) => over([q[1], q[2], q[3], q[4]], x, y)).sort((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y))[0];
      if (!k) return;
      this.lit = k;
      this.litAt = this.time;
      this.play("key");
      if (!E.type(k[0])) return; // full
      this.shakeAt = this.time;
      this.shakeWay = -this.shakeWay;
      this.play("wobble");
    }
  }

  private toEgg() {
    this.typed = this.entry.text.trim();
    const c = creatureOf(this.typed);
    this.creature = c.index;
    this.rare = c.rare;
    this.cracks = 0;
    this.crackAt = 0;
    this.squeaked = false;
    this.play("key");
    this.play("jump");
    this.enter("arrive");
  }

  private crack() {
    this.cracks++;
    this.crackAt = this.since;
    this.play("crack_" + this.cracks);
  }

  private restart() {
    this.hush("dance");
    this.play("key");
    this.entry.text = "";
    this.lit = null;
    this.enter("type");
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.time += dt;
    this.since += dt;
    this.layoutStage();
    this.watchFace(now, dt);
    this.follow(dt);
    this.fitKeyboard(dt);
    this.advance(dt);

    for (const k in this.sprites) this.sprites[k].on = false;
    const named = this.draw(), o = this.nameText.getSceneObject();
    if (this.label) this.writeNumbers(dt);
    if (o.enabled !== named) o.enabled = named;
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
  }

  private watchFace(now: number, dt: number) {
    const f = this.seen && now - this.marksAt < 0.3 ? faceOf(this.marks) : null;
    if (f) {
      this.face = this.face ? towards(this.face, f, 1 - Math.exp(-dt * 25)) : f;
      this.faceAt = now;
    } else if (now - this.faceAt > GRACE) this.face = null;
  }

  /** The place on the shoulder: tracked when that makes sense next to the face and is on the side of the creature, or beside the face. Without a face it stays where it was. */
  private follow(dt: number) {
    const f = this.face;
    this.tracked = false;
    if (!f) return;
    if (this.side * (f.x - 560) > 80) this.side = -this.side; // it only changes sides when the face has really moved over
    const to: Place = besideFace(f.x, f.y, f.em, this.side), s = this.trackedPoint();
    if (s) {
      const dx = (this.side * (s[0] - f.x)) / f.em, dy = (s[1] - f.y) / f.em;
      if (dx > 0.8 && dx < 4 && dy > 1 && dy < 4) {
        this.tracked = true;
        to.x = clamp(s[0], 190, 890);
        to.y = clamp(s[1] - JOINT * f.em, 620, 1080);
      }
    }
    // the whole creature stays on the screen: a bit smaller near the edge, so that it is not pushed over the face
    const a = ART["creature_" + CREATURES[this.creature]], left = -a[0] * SHOULDER_UNIT, right = (a[0] + a[2]) * SHOULDER_UNIT, room = this.side > 0 ? (STAGE_W - EDGE - to.x) / right : (to.x - EDGE) / left;
    to.scale = Math.min(to.scale, Math.max(SMALLEST, room));
    to.x = clamp(to.x, EDGE + left * to.scale, STAGE_W - EDGE - right * to.scale);
    const k = 1 - Math.exp(-dt * FOLLOW), P = this.place;
    P.x = mix(P.x, to.x, k);
    P.y = mix(P.y, to.y, k);
    P.scale = mix(P.scale, to.scale, k);
  }

  private trackedPoint(): number[] {
    try {
      if (!this.tracker || !this.tracker.isTracking()) return null;
      const p = this.toStage((this.tracker.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform).localPointToScreenPoint(new vec2(0, 0)));
      return isFinite(p[0] + p[1]) ? p : null;
    } catch (e) {
      print("⚠️ NameEgg shoulder: " + e);
      this.tracker = null;
      return null;
    }
  }

  private fitKeyboard(dt: number) {
    const to = keyboardScale(this.face ? this.face.lip : null);
    if (Math.abs(to - this.kbTo) > KB_STEP || to === 1) this.kbTo = to;
    this.kb = mix(this.kb, this.kbTo, 1 - Math.exp(-dt * 10));
  }

  private advance(dt: number) {
    if (this.state === "arrive" && this.since >= HATCH.arrive) this.enter("crack");
    else if (this.state === "crack") {
      if (this.cracks >= HATCH.cracks) {
        if (this.since - this.crackAt < HATCH.open) return;
        this.enter("hatch");
        this.play(this.rare ? "rare" : "hatch");
      } else if (this.since - this.crackAt >= HATCH.wait) this.crack();
    } else if (this.state === "hatch") {
      if (!this.squeaked && this.since >= HATCH.peek + 0.05) { this.squeaked = true; this.play("squeak"); }
      if (this.since >= HATCH.peek + HATCH.show) { this.enter("jump"); this.play("jump"); }
    } else if (this.state === "jump" && this.since >= HATCH.jump) {
      this.enter("dance");
      this.play("dance", -1);
      this.beat = 0;
      this.heard = -1;
      this.triedAt = this.time;
    } else if (this.state === "dance") this.listen(dt);
  }

  /** The dance goes by dance.wav itself: our own clock runs between two readings of it and is pulled to it. */
  private listen(dt: number) {
    this.beat += dt;
    try {
      const c = this.sounds.dance;
      if (!c) return;
      if (!c.isPlaying()) { // it was cut off, or never began: the dance goes on, and the sound pulls it back when it is there
        this.heard = -1;
        if (this.time - this.triedAt > 1) { this.triedAt = this.time; c.play(-1); }
        return;
      }
      const p = c.position;
      if (this.heard >= 0 && p !== this.heard && isFinite(p)) {
        const off = ((((p - this.beat) % LOOP) + LOOP * 1.5) % LOOP) - LOOP / 2; // the short way round
        this.beat += Math.abs(off) > 0.25 ? off : off * 0.15;
        if (this.beat < 0) this.beat += LOOP;
      }
      this.heard = p;
    } catch (e) { /* the clock alone */ }
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, 0.5, 0.76);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  private writeNumbers(dt: number) {
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    const f = this.face, P = this.place, s = this.trackedPoint(), n = (v: number[]) => v.map(Math.round).join(",");
    this.label.text = this.state.toUpperCase() + "  " + CREATURES[this.creature] + (this.rare ? " RARE" : "") + "   FPS " + Math.round(this.fps)
      + "\nFACE " + (f ? n([f.x, f.y]) + "  EM " + Math.round(f.em) + "  LIP " + Math.round(f.lip) : "-") + "  KB " + this.kb.toFixed(2)
      + "\nSHOULDER " + (!this.tracker ? "none" : s ? n(s) + (this.tracked ? " USED" : " too far off") : "-") + "  PLACE " + n([P.x, P.y]) + " x" + P.scale.toFixed(2)
      + "\nBEAT " + (this.beat % LOOP).toFixed(2) + "  WAV " + (this.heard < 0 ? "-" : this.heard.toFixed(2));
  }

  // ---------------- drawing ----------------

  /** A picture at its own point (BOX in pixels, or ART in units with kx, ky = pixels for one unit), turned around that point, clockwise. */
  private pin(name: string, tex: string, x: number, y: number, kx = 1, deg = 0, alpha = 1, ky = kx) {
    if (alpha <= 0 || kx <= 0 || ky <= 0 || !TEX[tex]) return;
    const [l, t, bw, bh] = ART[tex] || BOX[tex], w = bw * kx, h = bh * ky, a = (deg * Math.PI) / 180, u = (l + bw / 2) * kx, v = (t + bh / 2) * ky, s = this.sprites[name];
    const cx = x + u * Math.cos(a) - v * Math.sin(a), cy = y + u * Math.sin(a) + v * Math.cos(a);
    s.on = true;
    s.img.mainPass.baseTex = TEX[tex];
    s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = this.rect(cx, cy, w, h);
    s.st.rotation = quat.angleAxis(-a, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  private rect(cx: number, cy: number, w: number, h: number): Rect {
    return Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
  }

  /** The creature with its feet at x, y. unit: pixels for one unit. */
  private drawPet(x: number, y: number, unit: number, pose: Pose, blink: boolean, inside = false) {
    const n = CREATURES[this.creature], at: [number, number, number, number, number, number] = [x + pose.x * 2 * unit, y - pose.y * 2 * unit, unit * pose.sx, pose.turn, 1, unit * pose.sy];
    this.pin(inside ? "PetIn" : "Pet", "creature_" + n, ...at);
    if (blink) this.pin(inside ? "BlinkIn" : "Blink", "blink_" + n, ...at);
  }

  /** The name on its plate, as wide as the name. True when it is there. */
  private drawTag(name: string, x: number, y: number, k: number, gold: boolean): boolean {
    if (k <= 0 || !name.trim()) return false;
    const f = plateFor(name, PLATES, NAME_SIZE), t = this.nameText, arabic = /[\u0600-\u06FF]/.test(name);
    this.pin("Plate", (gold ? "gold_" : "plate_") + (f.plate + 1), x, y, k);
    (t.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform).anchors = this.rect(x, y + (arabic ? TEXT_DOWN.ar : TEXT_DOWN.en) * k, (PLATES[f.plate] - 40) * k, 142 * k);
    t.size = f.size * k * PX_TO_SIZE;
    const text = this.arabicFallback ? toVisual(name, 0) : name;
    if (t.text !== text) t.text = text;
    return true;
  }

  /** True when the name is on the screen. */
  private draw(): boolean {
    const t = this.since, P = this.place;
    switch (this.state) {
      case "type": return this.drawTyping();
      case "arrive": {
        const [u, up] = jump(t / HATCH.arrive), from = this.eggAt();
        this.pin("Glow", "glow_white", GLOW[0], GLOW[1], u);
        this.pin("Egg", "egg", mix(from.x, NEST.x, u), mix(from.y, NEST.y, u) - up * 0.4, mix(EGG_UNIT * from.scale, NEST.unit, u));
        return false;
      }
      case "crack": {
        const n = this.cracks, c = t - this.crackAt, turn = n ? wobble(c, n) : 0;
        this.pin("Glow", "glow_white", GLOW[0], GLOW[1], 1 + 0.06 * n);
        this.pin("Egg", "egg", NEST.x, NEST.y, NEST.unit, turn);
        if (!n) return false;
        this.pin("Crack", "crack_" + n, NEST.x, NEST.y, 1, turn);
        this.pin("TapLines", "tap_lines", 540, 1100, 1, 0, 1 - c / 0.25);
        return false;
      }
      case "hatch": return this.drawHatching(t);
      case "jump": {
        const [u, up] = jump(t / HATCH.jump), h = hatchling(9), unit = SHOULDER_UNIT * P.scale;
        if (this.rare) this.pin("Glow", "glow_gold", mix(GLOW[0], P.x, u), mix(GLOW[1], P.y - 160 * P.scale, u), mix(1.15, 0.9 * P.scale, u));
        else this.pin("Glow", "glow_white", GLOW[0], GLOW[1], 1 - u);
        this.drawPet(mix(NEST.x, P.x, u), mix(h.y, P.y, u) - up, mix(NEST.unit * h.scale, unit, u), { ...STILL, turn: 24 * Math.sin(Math.PI * u) }, false);
        return this.drawTag(this.typed, TAG_END[0], mix(TAG_REVEAL[1], TAG_END[1], u), mix(TAG_REVEAL[2], TAG_END[2], u), this.rare);
      }
      case "dance":
        if (this.rare) this.pin("Glow", "glow_gold", P.x, P.y - 160 * P.scale, (0.9 + 0.06 * Math.sin(t * 5)) * P.scale);
        this.drawPet(P.x, P.y, SHOULDER_UNIT * P.scale, dance(this.beat), shut(this.beat));
        this.pin("Again", "again", AGAIN[0], AGAIN[1], pop(t));
        return this.drawTag(this.typed, TAG_END[0], TAG_END[1], TAG_END[2], this.rare);
    }
  }

  /** The egg on the shoulder. The keyboard may only cover its lower edge. */
  private eggAt(): Place {
    const P = this.place;
    return { x: P.x, y: Math.min(P.y + 14, KB_AT[1] + (BOX.kb_ar[1] + 14) * this.kb), scale: P.scale };
  }

  private drawTyping(): boolean {
    const E = this.entry, k = this.kb, egg = this.eggAt(), at = (x: number, y: number) => [KB_AT[0] + (x - KB_AT[0]) * k, KB_AT[1] + (y - KB_AT[1]) * k];
    this.pin("Egg", "egg", egg.x, egg.y, EGG_UNIT * egg.scale, this.shakeWay * wobble(this.time - this.shakeAt, 0));
    this.pin("Keyboard", "kb_" + E.lang, KB_AT[0], KB_AT[1], k);
    if (this.lit && this.time - this.litAt < KEY_LIT) { const p = at(this.lit[1], this.lit[2]); this.pin("KeyDown", "key_down", p[0], p[1], 0.8 * k); }
    const tag = at(TAG_TYPE[0], TAG_TYPE[1]);
    return this.drawTag(E.text, tag[0], tag[1], TAG_TYPE[2] * k, false);
  }

  private drawHatching(t: number): boolean {
    const h = hatchling(t), top = lid(t), g = t - HATCH.peek;
    if (this.rare) {
      this.pin("Rays", "rays", GLOW[0], GLOW[1], 1, t * 14);
      this.pin("Glow", "glow_gold", GLOW[0], GLOW[1], 1.15);
    } else this.pin("Glow", "glow_white", GLOW[0], GLOW[1]);
    this.pin("ShellLow", "shell_low", NEST.x, NEST.y, NEST.unit, 0, h.shell);
    this.drawPet(NEST.x, h.y, NEST.unit * h.scale, STILL, (t > 0.72 && t < 0.85) || (g > 1 && g < 1.15), !h.front);
    this.pin("ShellFront", "shell_front", NEST.x, NEST.y, NEST.unit, 0, h.shell);
    this.pin("ShellTop", "shell_top", NEST.x + top[0], NEST.y + top[1], NEST.unit, top[2], top[3]);
    SPARKS.forEach(([x, y, k], i) => this.pin("Spark" + i, "spark", x, y, k * pop(t - 0.08 * i), 0, 1 - Math.max(0, t - 0.9) / 0.4));
    return this.drawTag(this.typed, TAG_REVEAL[0], TAG_REVEAL[1], TAG_REVEAL[2] * pop(g - 0.15), this.rare);
  }
}
