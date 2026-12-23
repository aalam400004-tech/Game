// PillowLaunch.ts — point the camera at a friend, flick the pillow, and his real head flies over the town. No words.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Face : a Face Crop Texture whose Input Texture is the Device Camera Texture.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.
// Rules and the numbers to tune: Game.ts. Places: Layout.ts. The still picture of the face: FaceCut.ts.

import { cutFace } from "./FaceCut";
import { Phase, SoundName, Swipe, TIMES, Toss } from "./Game";
import {
  BG, BODY_FLY, BODY_SIT, CROP, FLY, HEAD, HIT, LAND, OVAL, PATCH, Placed, SAFE_BOTTOM, SAFE_TOP, SIT, STAGE_H, STAGE_W, Spot,
  at, box, hang, inside, metres, mix, mixSpot, neckOf,
} from "./Layout";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ PillowLaunch: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  majlis: load(() => requireAsset("../Textures/majlis.png"), "majlis.png") as Texture,
  majlis_patch: load(() => requireAsset("../Textures/majlis_patch.png"), "majlis_patch.png") as Texture,
  body_sit: load(() => requireAsset("../Textures/body_sit.png"), "body_sit.png") as Texture,
  body_fly: load(() => requireAsset("../Textures/body_fly.png"), "body_fly.png") as Texture,
  head_default: load(() => requireAsset("../Textures/head_default.png"), "head_default.png") as Texture,
  ring: load(() => requireAsset("../Textures/ring.png"), "ring.png") as Texture,
  pillow: load(() => requireAsset("../Textures/pillow.png"), "pillow.png") as Texture,
  finger: load(() => requireAsset("../Textures/finger.png"), "finger.png") as Texture,
  arrow: load(() => requireAsset("../Textures/arrow.png"), "arrow.png") as Texture,
  burst: load(() => requireAsset("../Textures/burst.png"), "burst.png") as Texture,
  feather: load(() => requireAsset("../Textures/feather.png"), "feather.png") as Texture,
  star: load(() => requireAsset("../Textures/star.png"), "star.png") as Texture,
  city: load(() => requireAsset("../Textures/city.png"), "city.png") as Texture,
  ground: load(() => requireAsset("../Textures/ground.png"), "ground.png") as Texture,
  speed: load(() => requireAsset("../Textures/speed.png"), "speed.png") as Texture,
  sand_front: load(() => requireAsset("../Textures/sand_front.png"), "sand_front.png") as Texture,
  confetti: load(() => requireAsset("../Textures/confetti.png"), "confetti.png") as Texture,
  replay: load(() => requireAsset("../Textures/replay.png"), "replay.png") as Texture,
  sky: load(() => requireAsset("../Textures/sky.jpg"), "sky.jpg") as Texture,
  land: load(() => requireAsset("../Textures/land.jpg"), "land.jpg") as Texture,
};
const DIGIT_TEX: { [ch: string]: Texture } = {
  "0": load(() => requireAsset("../Textures/digit_0.png"), "digit_0.png") as Texture,
  "1": load(() => requireAsset("../Textures/digit_1.png"), "digit_1.png") as Texture,
  "2": load(() => requireAsset("../Textures/digit_2.png"), "digit_2.png") as Texture,
  "3": load(() => requireAsset("../Textures/digit_3.png"), "digit_3.png") as Texture,
  "4": load(() => requireAsset("../Textures/digit_4.png"), "digit_4.png") as Texture,
  "5": load(() => requireAsset("../Textures/digit_5.png"), "digit_5.png") as Texture,
  "6": load(() => requireAsset("../Textures/digit_6.png"), "digit_6.png") as Texture,
  "7": load(() => requireAsset("../Textures/digit_7.png"), "digit_7.png") as Texture,
  "8": load(() => requireAsset("../Textures/digit_8.png"), "digit_8.png") as Texture,
  "9": load(() => requireAsset("../Textures/digit_9.png"), "digit_9.png") as Texture,
  m: load(() => requireAsset("../Textures/digit_m.png"), "digit_m.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  whoosh: load(() => requireAsset("../Audio/whoosh.wav"), "whoosh.wav"),
  hit: load(() => requireAsset("../Audio/hit.wav"), "hit.wav"),
  wind: load(() => requireAsset("../Audio/wind.wav"), "wind.wav"),
  land: load(() => requireAsset("../Audio/land.wav"), "land.wav"),
  result: load(() => requireAsset("../Audio/result.wav"), "result.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const FEATHERS = 12;
const TILES = [-1, 0, 1]; // every tile is as wide as the stage; three cover a tablet too
const FAR = 0.35; // the town moves slower than the ground
const PIXELS_PER_METRE = 62; // how fast the ground runs for the distance
const HEAD_IN_CROP = 1.25; // textureScale: 1 cuts close to the hair, 1.4 leaves a wide margin (tried in Lens Studio)
const ease = (k: number) => 1 - (1 - k) * (1 - k);

@component
export class PillowLaunch extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Face Crop Texture، و Input Texture فيه = Device Camera Texture")
  face: Texture;

  @input
  @hint("حجم الوجه داخل الإطار. 1 = عادي، 1.2 = يقرّب، 0.8 = يبعّد")
  faceZoom: number = 1.0;

  @input
  @hint("يرفع الوجه أو ينزله داخل الإطار (مثلاً 20 أو -20)")
  faceUp: number = 0;

  @input
  @hint("للتصوير والتجربة بس: يرمي لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: Sprite[] = [];
  private s: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};

  private toss = new Toss();
  private swipe = new Swipe();
  private seen = false; // a face is tracked
  private still: Texture = null; // the face of this throw
  private takeStill = false;
  private pillowFrom: Spot = SIT.pillow;
  private last = -1;
  private hinted = true; // the finger shows until the first throw

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template) {
      print("❌ PillowLaunch: حط Screen Image في خانة Ui");
      return;
    }
    if (!this.face) print("⚠️ PillowLaunch: خانة Face فاضية، حط فيها Face Crop Texture. الحين يطلع الوجه المرسوم");
    else {
      try {
        const k = HEAD_IN_CROP / (this.faceZoom > 0 ? this.faceZoom : 1);
        (this.face.control as FaceCropTextureProvider).textureScale = new vec2(k, k);
      } catch (e) {
        print("⚠️ PillowLaunch: خانة Face لازم تكون Face Crop Texture. " + e);
      }
    }
    let o = this.ui;
    while (o && !this.cam) {
      this.cam = o.getComponent("Component.Camera") as Camera;
      o = o.getParent();
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }

    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(true);

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onStart(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.onMove(e));
    this.createEvent("TouchEndEvent").bind((e) => this.onEnd(e)); // isCancelled() is also true far from the start, so it is not used
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
  }

  /** The camera never flips on fast taps. While a throw is possible or running, swipes are ours too. */
  private blockTouches(ours: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !ours);
    } catch (e) {
      print("⚠️ PillowLaunch touch: " + e);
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

  private sprite(name: string, tex: Texture, parent: SceneObject = this.stageST.getSceneObject()) {
    const obj = this.makeObject(parent, name);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    const s: Sprite = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false };
    this.sprites.push(s);
    this.s[name] = s;
  }

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "PillowStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    // back to front
    this.sprite("Sky", TEX.sky);
    for (const i of TILES) this.sprite("City" + i, TEX.city);
    for (const i of TILES) this.sprite("Ground" + i, TEX.ground);
    this.sprite("Land", TEX.land);
    this.sprite("Live", this.face); // behind the hole of the majlis
    this.sprite("Patch", TEX.majlis_patch);
    this.sprite("Majlis", TEX.majlis);
    this.sprite("Burst", TEX.burst);
    for (let i = 0; i < 5; i++) this.sprite("Speed" + i, TEX.speed);
    this.sprite("Body", TEX.body_sit);
    this.sprite("Head", TEX.head_default); // the still face, or the drawn one
    this.sprite("Ring", TEX.ring);
    this.sprite("Sand", TEX.sand_front);
    this.sprite("Arrow", TEX.arrow);
    this.sprite("Pillow", TEX.pillow);
    this.sprite("Finger", TEX.finger);
    for (let i = 0; i < FEATHERS; i++) this.sprite("Feather" + i, TEX.feather);
    for (let i = 0; i < 3; i++) this.sprite("Star" + i, TEX.star);
    this.sprite("Confetti", TEX.confetti);
    for (let i = 0; i < 4; i++) this.sprite("Digit" + i, null);
    this.sprite("Replay", TEX.replay);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("PillowAudio");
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
    const c = this.sounds[k];
    if (!c) return;
    try {
      if (c.isPlaying()) c.stop(false);
      c.play(loops);
    } catch (e) {
      print("⚠️ PillowLaunch audio: " + e);
    }
  }

  // ---------------- frame loop ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    const aspect = this.cam ? this.cam.aspect : 9 / 16;
    const want = STAGE_W / STAGE_H;
    this.stage = aspect < want ? { hw: 1, hh: aspect / want } : { hw: want / aspect, hh: 1 };
    this.stageST.anchors = Rect.create(-this.stage.hw, this.stage.hw, -this.stage.hh, this.stage.hh);
  }

  private update() {
    const now = getTime();
    const dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    const T = this.toss;
    if (this.takeStill) {
      this.takeStill = false;
      this.still = this.face && this.seen ? cutFace(this.face, OVAL.rx / this.cropSide(), OVAL.ry / this.cropSide(), 0.5, 0.5 - this.faceUp / this.cropSide()) : null;
    }
    if (this.demo && T.phase === "wait" && T.t > 1.5) this.launch(0.55, SIT.pillow);
    const before = T.phase;
    this.react(T.update(dt), before);

    for (const s of this.sprites) s.on = false;
    this.draw(now);
    for (const s of this.sprites) if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
  }

  private react(sounds: SoundName[], before: Phase) {
    const T = this.toss, wind = this.sounds.wind;
    if (before === "fly" && T.phase === "land") {
      try { if (wind && wind.isPlaying()) wind.stop(true); } catch (e) { /* already over */ }
    }
    for (const k of sounds) {
      this.play(k, k === "wind" ? -1 : 1);
      if (k === "result") this.blockTouches(false);
    }
  }

  private launch(power: number, from: Spot) {
    const sounds = this.toss.launch(power, Math.random());
    if (!sounds.length) return;
    this.pillowFrom = from;
    this.takeStill = true; // in the next UpdateEvent, while the face is still in the camera
    this.hinted = false;
    this.react(sounds, "wait");
  }

  // ---------------- drawing ----------------

  private show(name: string, p: Placed, tex: Texture = null, alpha = -1) {
    const s = this.s[name];
    s.on = true;
    if (tex) s.img.mainPass.baseTex = tex;
    if (alpha >= 0) s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(
      ((p.x - p.w / 2) / STAGE_W) * 2 - 1, ((p.x + p.w / 2) / STAGE_W) * 2 - 1,
      1 - ((p.y + p.h / 2) / STAGE_H) * 2, 1 - ((p.y - p.h / 2) / STAGE_H) * 2);
    // Layout angles are clockwise; a turn about +z is counterclockwise
    s.st.rotation = quat.angleAxis((-p.deg * Math.PI) / 180, new vec3(0, 0, 1));
  }

  /** Side of the square crop at head scale 1. It always covers the oval. */
  private cropSide(): number {
    return CROP + 2 * Math.abs(this.faceUp);
  }

  /** The head of the throw: the still face or the drawn one, with its ring. kx, ky squash it. */
  private head(p: Spot, kx = 1, ky = 1) {
    if (this.still) {
      const c = this.cropSide(), g = { w: c, h: c, px: c / 2, py: c / 2 + this.faceUp };
      this.show("Head", hang(g, p, kx, ky), this.still);
    } else this.show("Head", hang(HEAD, p, kx, ky), TEX.head_default);
    this.show("Ring", hang(HEAD, p, kx, ky));
  }

  private picture(name: string, w: number, h: number, x: number, y: number, s: number, deg: number, alpha = -1) {
    this.show(name, { x, y, w: w * s, h: h * s, deg }, null, alpha);
  }

  private pillow(p: Spot) {
    this.picture("Pillow", 400, 280, p.x, p.y, p.s, p.deg);
  }

  private draw(now: number) {
    const p = this.toss.phase;
    if (p === "wait" || p === "throw") this.drawSitting(now);
    else if (p === "hit") this.drawHit();
    else if (p === "fly") this.drawFlight(now);
    else this.drawLanding(now);
  }

  private drawSitting(now: number) {
    const T = this.toss, live = this.face && this.seen;
    if (live) {
      const c = this.cropSide();
      this.show("Live", hang({ w: c, h: c, px: c / 2, py: c / 2 + this.faceUp }, SIT.head));
    } else {
      this.show("Patch", at(PATCH));
      this.show("Head", hang(HEAD, SIT.head), TEX.head_default);
    }
    this.show("Majlis", at(BG));
    this.show("Body", hang(BODY_SIT, SIT.body), TEX.body_sit);
    this.show("Ring", hang(HEAD, SIT.head));
    if (T.phase === "throw") {
      const k = T.t / TIMES.throw, at0 = this.pillowFrom;
      this.pillow({ ...mixSpot(at0, { ...HIT.pillow, deg: at0.deg - 290 }, k), y: mix(at0.y, HIT.pillow.y, k) - 160 * Math.sin(Math.PI * k) });
      return;
    }
    const held = this.swipe.id >= 0;
    this.pillow(held ? this.heldPillow() : { ...SIT.pillow, s: SIT.pillow.s * (1 + 0.03 * Math.sin(now * 5)) });
    if (this.hinted && !held) {
      const k = (now % 1.4) / 1.4, up = 300 * ease(Math.min(1, k * 1.5)); // the finger shows the flick
      this.show("Arrow", at(SIT.arrow), null, 0.55 + 0.45 * Math.sin(now * 6));
      this.picture("Finger", 240, 290, SIT.finger.x, SIT.finger.y - up, 0.75, 0, k > 0.8 ? (1 - k) * 5 : 1);
    }
  }

  private heldPillow(): Spot {
    const S = SIT.pillow, w = this.swipe;
    return { x: Math.max(120, Math.min(960, S.x + w.dx)), y: Math.max(420, Math.min(1500, S.y + w.dy)), s: S.s * 1.08, deg: S.deg + w.dx * 0.03 };
  }

  private drawHit() {
    const t = this.toss.t, k = ease(Math.min(1, t / 0.12)), q = HIT.squash * Math.cos(t * 22) * Math.exp(-t * 4);
    this.show("Patch", at(PATCH));
    this.show("Majlis", at(BG));
    const grow = 0.7 + 0.3 * k, B = HIT.burst;
    this.picture("Burst", B.w, B.h, B.x + B.w / 2, B.y + B.h / 2, grow, t * 40, Math.min(1, (TIMES.hit - t) * 6));
    const h = mixSpot(SIT.head, HIT.head, k);
    this.show("Body", hang(BODY_FLY, mixSpot(SIT.body, HIT.body, k)), TEX.body_fly);
    this.head(h, 1 + q, 1 - q);
    this.pillow({ ...HIT.pillow, x: HIT.pillow.x + 260 * Math.max(0, t - 0.15), y: HIT.pillow.y + 900 * Math.max(0, t - 0.15) ** 2, deg: HIT.pillow.deg + 200 * Math.max(0, t - 0.15) });
    for (let i = 0; i < FEATHERS; i++) {
      const a = i * 2.4, v = 500 + ((i * 173) % 500);
      this.picture("Feather" + i, 100, 40, 640 + Math.cos(a) * v * t * 1.6, 600 + Math.sin(a) * v * t * 1.6 + 500 * t * t, 0.9, a * 57 + t * 300);
    }
    for (let i = 0; i < 3; i++) this.picture("Star" + i, 100, 100, [150, 960, 300][i], [420, 380, 1040][i], (1 + (i === 0 ? 0.4 : 0)) * k, t * 90);
  }

  private drawFlight(now: number) {
    const T = this.toss, u = T.along(), high = Math.sin(Math.PI * u) * (150 + 420 * T.power);
    const run = T.sofar() * PIXELS_PER_METRE;
    this.show("Sky", at(BG));
    this.tiles("City", box(FLY.city.x, FLY.city.y + high * 0.6, FLY.city.w, FLY.city.h), run * FAR);
    this.tiles("Ground", box(FLY.ground.x, FLY.ground.y + high, FLY.ground.w, FLY.ground.h), run);
    for (let i = 0; i < 5; i++) {
      const x = 1300 - ((now * (1500 + i * 230) + i * 420) % 1700);
      this.picture("Speed" + i, 300, 40, x, [500, 640, 800, 960, 1090][i], 0.8 + 0.1 * (i % 3), 0);
    }
    // one or two full turns that end as they began, and a wobble
    const turns = 360 * Math.max(1, Math.round(T.power * 2)), from = Math.min(1, T.t / 0.25);
    const p = mixSpot(HIT.head, { ...FLY.head, y: FLY.head.y - 60 * Math.sin(Math.PI * u), deg: FLY.head.deg + turns * (u - Math.sin(4 * Math.PI * u) / (4 * Math.PI)) + 7 * Math.sin(T.t * 7) }, from);
    const q = 0.1 * Math.sin(T.t * 10), kx = 1 + q, ky = 1 - q;
    const n = neckOf(p, ky);
    this.show("Body", hang(BODY_FLY, { ...n, s: 0.95, deg: p.deg + FLY.bodyTurn + 8 * Math.sin(T.t * 9) }), TEX.body_fly);
    this.head(p, kx, ky);
    this.pillow({ x: 200 - 40 * T.t, y: 1080 + 60 * Math.sin(T.t * 4), s: 0.5, deg: -25 + T.t * 120 });
    for (let i = 0; i < 4; i++) {
      const k = (T.t * 0.9 + i / 4) % 1;
      this.picture("Feather" + i, 100, 40, 520 - 700 * k, 900 + 60 * i + 60 * Math.sin(k * 9 + i), 0.7, k * 300 + i * 70);
    }
    this.number(Math.round(T.sofar()), FLY.number);
  }

  /** Three copies side by side, running to the left. */
  private tiles(name: string, b: { x: number; y: number; w: number; h: number }, run: number) {
    const x = -(run % STAGE_W);
    // 2 px wider, so no gap shows between two tiles. The third one covers whichever side is empty.
    for (const i of TILES) this.show(name + i, at(box(x + (i + (x < -STAGE_W / 2 ? 1 : 0)) * STAGE_W - 1, b.y, STAGE_W + 2, b.h)));
  }

  private drawLanding(now: number) {
    const T = this.toss, t = T.t, down = Math.min(1, t / TIMES.fall), after = Math.max(0, t - TIMES.fall);
    const q = after > 0 ? 0.24 * Math.cos(after * 18) * Math.exp(-after * 5) : -0.1;
    const y = mix(-420, LAND.head.y, down * down);
    this.show("Land", at(BG));
    this.show("Body", hang(BODY_FLY, { ...LAND.body, y: y + LAND.body.y - LAND.head.y, deg: LAND.body.deg + (after > 0 ? 8 * Math.sin(now * 6) * Math.exp(-after) : 0) }), TEX.body_fly);
    this.head({ ...LAND.head, y }, 1 + q, 1 - q);
    this.show("Sand", at(LAND.sand));
    if (after <= 0) return;
    this.pillow({ ...LAND.pillow, y: mix(-100, LAND.pillow.y, Math.min(1, after / 0.4) ** 2) });
    for (let i = 0; i < 3; i++) { // dizzy
      const a = now * 3 + (i * 2 * Math.PI) / 3;
      this.picture("Star" + i, 100, 100, LAND.head.x + 250 * Math.cos(a), LAND.head.y - 270 + 50 * Math.sin(a), 0.75 + 0.2 * Math.sin(a), now * 80);
    }
    if (t < TIMES.result) return;
    const pop = Math.min(1, (t - TIMES.result) / 0.2);
    this.show("Confetti", at(box(LAND.confetti.x, LAND.confetti.y + 20 * Math.sin(now * 2), LAND.confetti.w, LAND.confetti.h)));
    this.number(T.metres, { ...LAND.number, s: LAND.number.s * (pop < 1 ? 1.15 - 0.15 * pop : 1) });
    if (T.canReplay()) this.show("Replay", at(LAND.replay));
  }

  private number(n: number, c: { x: number; y: number; s: number }) {
    metres(n, c).forEach(([ch, p], i) => this.show("Digit" + i, p, DIGIT_TEX[ch]));
  }

  // ---------------- input ----------------

  private point(e: any): { x: number; y: number } {
    const p = e.getTouchPosition(); // 0..1 from the top-left -> stage design pixels
    return { x: (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, y: (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H };
  }

  private onStart(e: any) {
    const { x, y } = this.point(e), T = this.toss;
    if (T.canReplay() && inside(LAND.replay, x, y)) {
      T.replay();
      this.still = null;
      this.blockTouches(true);
    } else if (T.phase === "wait" && y >= SAFE_TOP && y <= SAFE_BOTTOM + 60) this.swipe.begin(e.getTouchId(), getTime(), x, y);
  }

  private onMove(e: any) {
    const { x, y } = this.point(e);
    if (this.toss.phase === "wait") this.swipe.move(e.getTouchId(), getTime(), x, y);
  }

  private onEnd(e: any) {
    if (this.toss.phase !== "wait") return;
    const { x, y } = this.point(e), held = this.heldPillow();
    const power = this.swipe.end(e.getTouchId(), getTime(), x, y);
    if (power >= 0) this.launch(power, held);
  }
}
