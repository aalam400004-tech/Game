// SurpriseEyes.ts — raise your brows: your eyes grow and your mouth shrinks, moment by moment. Lower them and the face snaps back. No words, no taps.
//
// Inspector (3 slots, and a checkbox that stays off):
//   Ui       : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head     : a Head Binding under the Camera Object.
//   Face Mesh: a Face Mesh of the Asset Browser. It measures the brows; it is never drawn.
//   Numbers  : for testing only, writes the brow reading on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The brows, the spring and the sizes: Rules.ts. Eyes, mouth and chin: Face.ts. Places: Layout.ts.

import { browHeight, eyesOf, Face, fromPoints, towards } from "./Face";
import { BOX, hintFrame, RAYS, RAY_AT, RAY_UNIT, RAY_UP } from "./Layout";
import { Brow, hintPlace, look, Moments, REACH, Springy } from "./Rules";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ SurpriseEyes: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  hint_1: load(() => requireAsset("../Textures/hint_1.png"), "hint_1.png") as Texture,
  hint_2: load(() => requireAsset("../Textures/hint_2.png"), "hint_2.png") as Texture,
  hint_3: load(() => requireAsset("../Textures/hint_3.png"), "hint_3.png") as Texture,
  hint_4: load(() => requireAsset("../Textures/hint_4.png"), "hint_4.png") as Texture,
  hint_5: load(() => requireAsset("../Textures/hint_5.png"), "hint_5.png") as Texture,
  ray_long: load(() => requireAsset("../Textures/ray_long.png"), "ray_long.png") as Texture,
  ray_short: load(() => requireAsset("../Textures/ray_short.png"), "ray_short.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  back: load(() => requireAsset("../Audio/back.wav"), "back.wav"),
  rise_1: load(() => requireAsset("../Audio/rise_1.wav"), "rise_1.wav"),
  rise_2: load(() => requireAsset("../Audio/rise_2.wav"), "rise_2.wav"),
  rise_3: load(() => requireAsset("../Audio/rise_3.wav"), "rise_3.wav"),
  wobble: load(() => requireAsset("../Audio/wobble.wav"), "wobble.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const STAGE_W = 1080;
const STAGE_H = 1920;
/** The brow height of the landmarks (.25 at rest, .39 raised), brought to what the Face Mesh reads (.18, .5). */
const BROW_LOW = 0.17, BROW_GAIN = 2.3;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const turned = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

@component
export class SurpriseEyes extends BaseScriptComponent {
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
  @hint("للتجربة بس: يكتب قراءة الحواجب على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private faceCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private bends: LiquifyVisual[] = [];

  private brow = new Brow();
  private spring = new Springy();
  private moments = new Moments();
  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private meshRaw = 0;
  private meshAt = -9;
  private face: Face = null;
  private gap = 0; // between the two eyes
  private hintLeft = 1;
  private hintTime = 0;
  private rises = 0;
  private label: Text;
  private range = [9, -9, 9, -9];
  private fps = 30;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    this.faceCam = this.head ? this.findCamera(this.head) : null;
    if (!this.template || !this.faceCam) {
      print("❌ SurpriseEyes: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => this.lose());
    try { // 93 points on the face, 0..1 from the top left. They may also come with nobody there
      (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => {
        this.marks = points.map((p) => this.toStage(p));
        this.marksAt = getTime();
      });
    } catch (e) {
      print("⚠️ SurpriseEyes landmarks: " + e);
    }
    try {
      (this.faceMesh.control as FaceRenderObjectProvider).onExpressionWeightsUpdate.add((w: NamedValues) => {
        const raw = (w.values[w.names.indexOf("BrowsUpLeft")] + w.values[w.names.indexOf("BrowsUpRight")]) / 2;
        if (!isFinite(raw)) return;
        this.meshRaw = raw;
        this.meshAt = getTime();
      });
    } catch (e) {
      print("⚠️ SurpriseEyes: خانة Face Mesh فاضية، بنقرأ الحواجب من نقاط الوجه. " + e);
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
    this.stageST = this.makeObject(this.ui.getParent(), "EyesStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    RAYS.forEach(([, tex], i) => this.sprite("Ray" + i, TEX[tex]));
    this.sprite("Hint", TEX.hint_1);
    // Each circle bends all that is drawn before it: the two eyes, the mouth, then the whole upper half over them.
    for (const n of ["BendLeft", "BendRight", "BendMouth", "BendTop"]) {
      const o = global.scene.createSceneObject(n);
      o.setParent(this.faceCam.getSceneObject());
      o.layer = this.head.layer;
      const v = o.createComponent("Component.LiquifyVisual") as LiquifyVisual;
      v.intensity = 1; // changes nothing
      v.enabled = false;
      try { v.setRenderOrder(50 + this.bends.length); } catch (e) { /* hierarchy order */ }
      this.bends.push(v);
    }
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("EyesAudio");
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
      print("⚠️ SurpriseEyes audio: " + e);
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

  /** The opposite of toStage. */
  private toScreen(x: number, y: number): vec2 {
    return new vec2((((x / STAGE_W) * 2 - 1) * this.stage.hw + 1) / 2, (((y / STAGE_H) * 2 - 1) * this.stage.hh + 1) / 2);
  }

  // ---------------- the face ----------------

  private lose() {
    this.seen = false;
    this.face = null;
    this.brow.reset();
    this.moments.reset();
    this.spring = new Springy();
    this.hush("wobble");
  }

  private readFace(dt: number) {
    const f = this.seen && getTime() - this.marksAt < 0.3 ? fromPoints(this.marks) : null;
    if (!f) return;
    const [l, r] = eyesOf(this.marks), gap = Math.hypot(r[0] - l[0], r[1] - l[1]), k = this.face ? 1 - Math.exp(-dt * 25) : 1;
    this.gap += (gap - this.gap) * k;
    this.face = this.face ? towards(this.face, f, k) : f;
  }

  /** The brows, about 0..1. */
  private readBrows(): number {
    return getTime() - this.meshAt < 0.3 ? this.meshRaw : clamp((browHeight(this.marks) - BROW_LOW) * BROW_GAIN);
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    this.readFace(dt);
    for (const k in this.sprites) this.sprites[k].on = false;
    if (this.face) {
      const M = this.moments, level = this.spring.step(this.brow.read(this.readBrows(), dt), dt);
      for (const s of M.step(level, dt)) this.play(s === "rise" ? "rise_" + ((this.rises++ % 3) + 1) : s);
      if (M.held === 0) this.hush("wobble");
      this.bend(level);
      this.drawRays(look(level, M.held).rays);
      this.drawHint(dt);
      if (this.label) this.writeNumbers(level, dt);
    } else for (const b of this.bends) b.enabled = false;
    for (const k in this.sprites) {
      const s = this.sprites[k];
      if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
    }
  }

  // ---------------- what is on the screen ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, 0.5, 0.74);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 36;
    this.label.setRenderOrder(this.order++);
  }

  /** A: the Face Mesh, B: the landmarks; now, and the lowest and highest so far. */
  private writeNumbers(level: number, dt: number) {
    const a = this.meshRaw, b = browHeight(this.marks), R = this.range, f = (v: number) => v.toFixed(2);
    this.range = [Math.min(R[0], a), Math.max(R[1], a), Math.min(R[2], b), Math.max(R[3], b)];
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    this.label.text = "A " + f(a) + " (" + this.range.slice(0, 2).map(f).join(" - ") + ")\nB " + f(b) + " (" + this.range.slice(2).map(f).join(" - ") + ")\nLEVEL " + f(level) + "   FPS " + Math.round(this.fps);
  }

  /** Places the four circles on the face and sets how strong they are. */
  private bend(level: number) {
    const f = this.face, g = this.gap, k = look(level, this.moments.held), at = (x: number, y: number, from = f.eyes) => {
      const p = turned(x * g, y * g, f.lean);
      return [from[0] + p[0], from[1] + p[1]];
    };
    this.circle(0, at(-0.5, -REACH.eyeUp), REACH.eye * g, k.left);
    this.circle(1, at(0.5, -REACH.eyeUp), REACH.eye * g, k.right);
    this.circle(2, f.mouth, REACH.mouth * g, k.mouth);
    this.circle(3, at(0, -REACH.topUp), REACH.top * g, k.top);
  }

  private circle(i: number, [x, y]: number[], r: number, power: number) {
    const v = this.bends[i], still = Math.abs(power - 1) < 0.005;
    if (v.enabled === still) v.enabled = !still;
    if (still) return;
    // the same place on the screen, as far away as the head
    const depth = -this.faceCam.getTransform().getInvertedWorldTransform().multiplyPoint(this.head.getTransform().getWorldPosition()).z;
    const c = this.faceCam.screenSpaceToWorldSpace(this.toScreen(x, y), depth);
    v.getSceneObject().getTransform().setWorldPosition(c);
    v.radius = c.distance(this.faceCam.screenSpaceToWorldSpace(this.toScreen(x + r, y), depth));
    v.intensity = power;
  }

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

  /** A picture whose own point (see BOX) lies at x, y, turned around that point. */
  private pin(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    const [l, t, w, h] = BOX[tex], c = turned((l + w / 2) * k, (t + h / 2) * k, deg);
    this.put(name, x + c[0], y + c[1], w * k, h * k, deg, alpha, TEX[tex]);
  }

  private drawRays(alpha: number) {
    const f = this.face, g = this.gap;
    RAYS.forEach(([deg, tex], i) => {
      const p = turned(0, -(RAY_AT + 0.12 * alpha) * g, deg), q = turned(p[0], p[1] - RAY_UP * g, f.lean);
      this.pin("Ray" + i, tex, f.eyes[0] + q[0], f.eyes[1] + q[1], g / RAY_UNIT, deg + f.lean, alpha);
    });
  }

  /** A small yellow face under the chin shows what to do, until the first full surprise. */
  private drawHint(dt: number) {
    if (this.moments.learned) this.hintLeft = Math.max(0, this.hintLeft - dt / 0.25);
    this.hintTime += dt;
    const h = hintPlace(this.face.chin[1]);
    this.pin("Hint", "hint_" + hintFrame(this.hintTime), h.x, h.y, h.scale, 0, this.hintLeft);
  }
}
