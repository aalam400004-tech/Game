// MyName2027.ts — My Name 2027: type your name, a rocket flies up, and the name bursts into the night sky made of lights, with 2027. Every open mouth shoots a firework.
//
// Inspector (4 slots, and two checkboxes that stay off):
//   Ui        : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font      : QamoosTajawal-ExtraBold.ttf
//   Head      : a Head Binding under the Camera Object.
//   Background: a Segmentation Texture (Portrait Segmentation, Invert off). Then the night is behind the person. Empty: a thin night over everything.
//   Arabic Fallback: only when the Arabic letters on the plate come out apart or backwards.
//   Numbers        : for testing only, writes what is going on on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio, Fonts. Their list stays in this file (in a file of its own they were missing on the phone).
// Typing, the places of the lights, the show and the fireworks: Rules.ts. The letters as lights: Letters.ts. Lights as a mesh: Lights.ts. Places and keys: Layout.ts. The face: Face.ts.

import { toVisual } from "./ArabicText";
import { Face, faceOf, towards } from "./Face";
import { AGAIN, BOX, COLOURS, DIM, HINT, KB_AT, Key, KEY_DELETE, KEY_GO, KEY_LANG, KEY_SPACE, KEYS, LAMP, NAME_COLOR, NAME_SIZE, PLATES, ROCKET, SHINE, TAG, YEAR_LAMP } from "./Layout";
import { CORNER, Lights } from "./Lights";
import { BURST, ease, Event, fly, keyboardScale, NameEntry, places, plateFor, pop, ray, Show, TIME, Word } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ MyName2027: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  flame: load(() => requireAsset("../Textures/flame.png"), "flame.png") as Texture,
  flash: load(() => requireAsset("../Textures/flash.png"), "flash.png") as Texture,
  glow: load(() => requireAsset("../Textures/glow.png"), "glow.png") as Texture,
  kb_ar: load(() => requireAsset("../Textures/kb_ar.png"), "kb_ar.png") as Texture,
  kb_en: load(() => requireAsset("../Textures/kb_en.png"), "kb_en.png") as Texture,
  key_down: load(() => requireAsset("../Textures/key_down.png"), "key_down.png") as Texture,
  lights: load(() => requireAsset("../Textures/lights.png"), "lights.png") as Texture,
  mouth: load(() => requireAsset("../Textures/mouth.png"), "mouth.png") as Texture,
  night: load(() => requireAsset("../Textures/night.png"), "night.png") as Texture,
  night_soft: load(() => requireAsset("../Textures/night_soft.png"), "night_soft.png") as Texture,
  plate_1: load(() => requireAsset("../Textures/plate_1.png"), "plate_1.png") as Texture,
  plate_2: load(() => requireAsset("../Textures/plate_2.png"), "plate_2.png") as Texture,
  plate_3: load(() => requireAsset("../Textures/plate_3.png"), "plate_3.png") as Texture,
  rocket: load(() => requireAsset("../Textures/rocket.png"), "rocket.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  again: load(() => requireAsset("../Audio/again.wav"), "again.wav"),
  boom: load(() => requireAsset("../Audio/boom.wav"), "boom.wav"),
  burst_1: load(() => requireAsset("../Audio/burst_1.wav"), "burst_1.wav"),
  burst_2: load(() => requireAsset("../Audio/burst_2.wav"), "burst_2.wav"),
  burst_3: load(() => requireAsset("../Audio/burst_3.wav"), "burst_3.wav"),
  fuse: load(() => requireAsset("../Audio/fuse.wav"), "fuse.wav"),
  key: load(() => requireAsset("../Audio/key.wav"), "key.wav"),
  launch: load(() => requireAsset("../Audio/launch.wav"), "launch.wav"),
  shot: load(() => requireAsset("../Audio/shot.wav"), "shot.wav"),
  year: load(() => requireAsset("../Audio/year.wav"), "year.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/** Many lights: one mesh. */
interface Layer { lights: Lights; builder: MeshBuilder; obj: SceneObject; }
/** Something to draw on, with its own camera: the night is painted before everything else, and only where the background is. */
interface Scene { stage: ScreenTransform; layer: any; world: number[][]; }

const STAGE_W = 1080;
const STAGE_H = 1920;
const PX_TO_SIZE = 0.465; // design pixels -> Lens text size, measured in Lens Studio
const TEXT_DOWN = { ar: 13, en: 17 }; // Lens Studio puts the letters this much too high on the plate
const GRACE = 0.3; // a face lost for a moment stays where it was
const KEY_GAP = 5; // a touch between two keys belongs to the nearer one
const KEY_LIT = 0.14; // seconds a key stays lit
const KB_STEP = 0.05; // the keyboard only changes its size for a real change, so that the keys do not swim under the finger
const YEAR = "2027", BUTTONS = 1.2; // seconds in the sky until the buttons come
const CALM = 1.3, TWINKLE = 3; // seconds until every light is in its place; then the name is made new in every third frame

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const over = (k: number[], x: number, y: number, more = KEY_GAP) => Math.abs(x - k[0]) <= k[2] / 2 + more && Math.abs(y - k[1]) <= k[3] / 2 + more;
const rgb = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

@component
export class MyName2027 extends BaseScriptComponent {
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
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("للتجربة بس: يكتب معلومات الفلتر على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private front: Scene; // everything before the person
  private back: Scene; // the night behind
  private dim: Scene; // under both: makes the person darker
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private layers: { [k: string]: Layer } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private nameText: Text;
  private label: Text = null;
  private fps = 30;
  private worst = 99;

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private face: Face = null;
  private faceAt = -9;
  private open: number = null; // gap between the lips, in eye-to-mouth distances
  private mouth: [number, number] = null;
  private kb = 1; // size of the keyboard
  private kbTo = 1;

  private entry = new NameEntry();
  private show = new Show();
  private words: { name: Word; year: Word } = null; // the lights, asked once when the rocket starts
  private shot = false; // a ball came out of the mouth: the hint is not needed any more
  private booms = 0;
  private lit: Key = null; // the key pressed last
  private litAt = -9;
  private frame = 0;
  private time = 0;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head || !this.font) {
      print("❌ MyName2027: حط Screen Image في خانة Ui، والخط في خانة Font، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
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

  /** Fast typing looks like a double tap, and Snapchat flips the camera on a double tap. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ MyName2027 touch: " + e);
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
  private layer(on: Scene, name: string) {
    const obj = global.scene.createSceneObject(name), builder = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]), mat = this.material();
    obj.layer = on.layer;
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    if (TEX.lights) mat.mainPass.baseTex = TEX.lights;
    try { mat.mainPass.twoSided = true; mat.mainPass.depthTest = false; mat.mainPass.depthWrite = false; } catch (e) { /* as it is */ }
    const visual = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = mat;
    visual.setRenderOrder(this.order++);
    obj.enabled = false;
    this.layers[name] = { obj, builder, lights: new Lights((x, y) => [0, 1, 2].map((k) => on.world[0][k] + x * on.world[1][k] + y * on.world[2][k])) };
  }

  /** Everything on the screen, back to front. */
  private build() {
    this.dim = this.scene("Dim", 2, null);
    this.back = this.scene("Night", 1, this.background);
    this.front = this.scene("Name", 0, null);
    this.sprite(this.dim, "Dark");
    this.sprite(this.back, "Night");
    for (let i = 0; i < 5; i++) this.sprite(this.back, "Flash" + i);
    this.layer(this.back, "Fireworks");
    this.sprite(this.front, "Glow");
    for (const n of ["Keyboard", "KeyDown", "Plate", "Flame", "Rocket", "Boom", "YearBoom"]) this.sprite(this.front, n);
    for (const n of ["Rays", "Words"]) this.layer(this.front, n);
    for (const n of ["Again", "Mouth"]) this.sprite(this.front, n);
    const o = this.makeObject(this.front.stage.getSceneObject(), "Name", this.front.layer), t = (this.nameText = o.createComponent("Component.Text") as Text), c = rgb(NAME_COLOR);
    t.font = this.font;
    t.textFill.color = new vec4(c[0], c[1], c[2], 1);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Shrink; // plateFor() makes it fit, and this never lets it over the edge
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    o.enabled = false;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("NameAudio");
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
      print("⚠️ MyName2027 audio: " + e);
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
    const [x, y] = this.toStage(e.getTouchPosition()), S = this.show, out: Event[] = [];
    if (S.state === "type") this.press(KB_AT[0] + (x - KB_AT[0]) / this.kb, KB_AT[1] + (y - KB_AT[1]) / this.kb); // the keys shrink with the picture
    else if (S.state === "sky" && S.time > BUTTONS && Math.hypot(x - AGAIN[0], y - AGAIN[1]) <= AGAIN[2]) this.restart();
    else S.touch(x, y, out);
    this.heed(out);
  }

  private press(x: number, y: number) {
    const E = this.entry, out: Event[] = [];
    if (over(KEY_GO, x, y)) {
      if (!E.ready) return;
      this.play("key");
      this.shot = false;
      this.show.go(out);
      this.heed(out);
    } else if (over(KEY_LANG, x, y)) { E.lang = E.lang === "ar" ? "en" : "ar"; this.play("key"); }
    else if (over(KEY_DELETE, x, y)) { E.erase(); this.play("key"); }
    else if (over(KEY_SPACE, x, y)) { E.type(" "); this.play("key"); }
    else {
      const k = KEYS[E.lang].filter((q) => over([q[1], q[2], q[3], q[4]], x, y)).sort((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y))[0];
      if (!k) return;
      this.lit = k;
      this.litAt = this.time;
      this.play("key");
      E.type(k[0]);
    }
  }

  /** Another name: an empty plate, and always in English again. */
  private restart() {
    this.play("again");
    this.show.again();
    this.entry = new NameEntry();
    this.words = null;
    this.lit = null;
  }

  private heed(events: Event[]) {
    for (const e of events) {
      if (e === "aim") this.play("fuse");
      else if (e === "burst") this.play("burst_" + (1 + (this.booms++ % 3)));
      else this.play(e);
      if (e === "shot") this.shot = true;
      if (e !== "launch") continue;
      this.hush("fuse");
      this.words = places(this.entry.text, YEAR, this.face);
    }
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last), out: Event[] = [];
    this.last = now;
    this.time += dt;
    this.frame++;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.time > 3) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.watchFace(now, dt);
    this.fitKeyboard(dt);
    this.show.step(dt, this.open, this.mouth, out);
    this.heed(out);

    for (const k in this.sprites) this.sprites[k].on = false;
    const S = this.show, still = S.state === "sky" && S.time > CALM && this.frame % TWINKLE !== 0;
    for (const k in this.layers) if (k !== "Words" || !still) this.layers[k].lights.clear();
    this.drawNight();
    const named = S.state === "type" && this.drawTyping(), o = this.nameText.getSceneObject();
    if (S.state === "aim" || S.state === "fly") this.drawRocket();
    if (S.state === "sky") this.drawSky(still);
    this.drawBursts();
    if (o.enabled !== named) o.enabled = named;
    for (const k in this.layers) if (k !== "Words" || !still) this.send(this.layers[k]);
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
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
      this.mouth = [(up[0] + low[0]) / 2, (up[1] + low[1]) / 2];
    } else if (now - this.faceAt > GRACE) this.face = this.open = this.mouth = null;
  }

  private fitKeyboard(dt: number) {
    const to = keyboardScale(this.face ? this.face.lip : null);
    if (Math.abs(to - this.kbTo) > KB_STEP || to === 1) this.kbTo = to;
    this.kb = mix(this.kb, this.kbTo, 1 - Math.exp(-dt * 10));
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
    const count = Object.keys(this.layers).reduce((s, k) => s + this.layers[k].lights.v.length / CORNER / 4, 0);
    this.label.text = this.show.state.toUpperCase() + "  FPS " + Math.round(this.fps) + " / " + Math.round(this.worst)
      + "\nMOUTH " + (this.open === null ? "-" : this.open.toFixed(2)) + "  LIGHTS " + count + "\nMASK " + (this.background ? "YES" : "NO") + "  KB " + this.kb.toFixed(2);
  }

  // ---------------- drawing ----------------

  /** A picture at its own point (BOX, in pixels). tint: its colour. */
  private pin(name: string, tex: string, x: number, y: number, kx = 1, alpha = 1, ky = kx, tint = [1, 1, 1]) {
    if (kx <= 0 || ky <= 0) return;
    const [l, t, bw, bh] = BOX[tex], w = bw * kx, h = bh * ky;
    this.put(name, tex, this.rect(x + (l + bw / 2) * kx, y + (t + bh / 2) * ky, w, h), alpha, tint);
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
    if (S.light > 0.02) this.cover("Glow", "glow", S.light * SHINE, rgb(COLOURS[S.hue]));
  }

  /** True when the name is on the plate. */
  private drawTyping(): boolean {
    const E = this.entry, k = this.kb, at = (x: number, y: number) => [KB_AT[0] + (x - KB_AT[0]) * k, KB_AT[1] + (y - KB_AT[1]) * k];
    this.pin("Keyboard", "kb_" + E.lang, KB_AT[0], KB_AT[1], k);
    if (this.lit && this.time - this.litAt < KEY_LIT) { const p = at(this.lit[1], this.lit[2]); this.pin("KeyDown", "key_down", p[0], p[1], (this.lit[3] / 105) * k); }
    const name = E.text, [x, y] = at(TAG[0], TAG[1]), z = TAG[2] * k;
    if (!name.trim()) return false;
    const f = plateFor(name, PLATES, NAME_SIZE), t = this.nameText, arabic = /[\u0600-\u06FF]/.test(name);
    this.pin("Plate", "plate_" + (f.plate + 1), x, y, z);
    (t.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform).anchors = this.rect(x, y + (arabic ? TEXT_DOWN.ar : TEXT_DOWN.en) * z, (PLATES[f.plate] - 40) * z, 142 * z);
    t.size = f.size * z * PX_TO_SIZE;
    const text = this.arabicFallback ? toVisual(name, 0) : name;
    if (t.text !== text) t.text = text;
    return true;
  }

  private drawRocket() {
    const t = this.show.time, f = this.face, S = ROCKET.scale, x = f ? f.x : 540, rest = f ? Math.min(ROCKET.y + 100, f.lip + ROCKET.gap + 150 * S) : ROCKET.y;
    if (this.show.state === "aim") {
      const j = 3 * Math.sin(t * 70);
      this.pin("Flame", "flame", x + j, rest + 116 * S, 0.5 * pop(t), 1, 0.4 + 0.1 * Math.sin(t * 50));
      this.pin("Rocket", "rocket", x + j, rest + 260 * (1 - ease(t / TIME.arrive)), S);
      return;
    }
    const u = Math.pow(Math.min(1, t / TIME.fly), 1.7), k = S * (1 - 0.45 * u), px = mix(x, 540, u), y = mix(rest, this.middle(this.words.name), u);
    for (let i = 1; i <= 6; i++) this.layers.Rays.lights.lamp(px + 14 * Math.sin(i * 9 + t * 40), y + 130 * k + i * 42 * u * 1.6, i % 2 ? 1 : 2, 0.8 - i * 0.1, 0.9 - i * 0.13);
    this.pin("Flame", "flame", px, y + 112 * k, k, 1, k * (1.5 + 0.3 * Math.sin(t * 60)));
    this.pin("Rocket", "rocket", px, y, k);
  }

  private middle(w: Word): number {
    const y = w.lights.map((l) => l.y);
    return y.length ? (Math.min(...y) + Math.max(...y)) / 2 : 400;
  }

  /** The lights fly out of cx, cy to their places and twinkle there. */
  private drawWord(w: Word, t: number, cx: number, cy: number, year: boolean) {
    w.lights.forEach((l, i) => {
      const f = fly(t, i);
      if (f.bright > 0) this.layers.Words.lights.lamp(cx + (l.x - cx) * f.far, cy + (l.y - cy) * f.far, year ? YEAR_LAMP - 1 : Math.min(4, Math.floor(l.u * 5)), ((LAMP * w.size) / 60) * (0.75 + 0.25 * Math.min(1.6, f.bright)), f.bright);
    });
  }

  private drawSky(still: boolean) {
    const t = this.show.time, W = this.words, cy = this.middle(W.name), yy = this.middle(W.year), ty = t - TIME.year;
    this.pin("Boom", "flash", 540, cy, 2.2 * pop(t + 0.1), 1 - t / 0.35);
    for (let i = 0; i < 22 && t < BURST.life; i++) {
      const r = ray({ x: 3, y: 0, size: 460, hue: 0, at: 0, from: null }, i, t);
      this.layers.Rays.lights.ray(540 + r[0], cy + r[1], i % 5, r[3] / 50, r[2], r[4], 1);
    }
    if (ty > 0) this.pin("YearBoom", "flash", 540, yy, 1.3 * pop(ty + 0.1), 1 - ty / 0.3);
    if (!still) {
      if (ty > 0) this.drawWord(W.year, ty, 540, yy, true);
      this.drawWord(W.name, t, 540, cy, false);
    }
    this.pin("Again", "again", AGAIN[0], AGAIN[1], 0.8 * pop(t - BUTTONS));
    if (t < 5 && !this.shot && this.face) this.pin("Mouth", "mouth", HINT[0], HINT[1], HINT[2] * pop(t - BUTTONS) * (1 + 0.07 * Math.sin(t * 7)));
  }

  /** The small fireworks: the ball from the mouth before the person, the burst behind. */
  private drawBursts() {
    this.show.bursts.forEach((b, n) => {
      const age = this.show.time - b.at, a = age - (b.from ? BURST.climb : 0);
      if (a < 0) {
        for (let k = 4; k >= 0; k--) {
          const u = ease((age - k * 0.025) / BURST.climb);
          this.layers.Rays.lights.lamp(mix(b.from[0], b.x, u), mix(b.from[1], b.y, u) - 90 * Math.sin(Math.PI * u), b.hue, k ? 0.6 - k * 0.1 : 0.75, k ? 0.8 - k * 0.15 : 1);
        }
        return;
      }
      if (n < 5) this.pin("Flash" + n, "flash", b.x, b.y, b.size / 420, 1 - a / 0.25);
      for (let i = 0; i < BURST.rays; i++) {
        const r = ray(b, i, a);
        this.layers.Fireworks.lights.ray(b.x + r[0], b.y + r[1], b.hue, r[3] / 60, r[2], r[4], 0.8);
      }
    });
  }

  private send(l: Layer) {
    const { lights, builder } = l, some = lights.i.length > 0;
    if (some) {
      if (builder.getIndicesCount() > 0) builder.eraseIndices(0, builder.getIndicesCount()); // Lens Studio refuses to erase nothing
      if (builder.getVerticesCount() > 0) builder.eraseVertices(0, builder.getVerticesCount());
      builder.appendVerticesInterleaved(lights.v);
      builder.appendIndices(lights.i);
      builder.updateMesh();
    }
    if (l.obj.enabled !== some) l.obj.enabled = some;
  }
}
