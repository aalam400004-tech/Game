// FaceBand.ts — "Face Band": your face is the instrument.
//
//   brows up      -> kick   (cyan ring above the brows)
//   mouth open    -> crash  (yellow stars from the mouth)
//   smile         -> bell   (pink star, next note on a pentatonic scale)
//   head turn L/R -> snare / clap (lime / orange, beside the cheek)
//   kiss / pucker -> hi-hat (violet dots at the lips)   [stands in for blink: no official blink event]
//
//   ⏺ button (right, middle): tap -> records 4 s -> loops it, you keep adding on top.
//   Tap again -> wipes the loop and records a fresh one. Flipping to the back camera stops it.
//   Combo number on top: grows while you keep hitting in rhythm.
//   No words anywhere: icons, numbers, colours only.
//
// Inspector (only 2 required slots):
//   Ui    : any Screen Image (Lens Studio makes the Orthographic Camera for it). Used as the template.
//   Head  : a Head Binding object (so the bursts follow the face and head turns work). Optional.
// All pictures and sounds are loaded by the script itself with requireAsset() from
// ../Textures and ../Audio, so keep the folder names: Scripts, Textures, Audio.

import {
  BEAT_DOT, BEAT_SPACING, BUTTON, COMBO, COMBO_DIGIT_W, FacePoints, HINT, LEGEND_SIZE, LEGEND_STEP,
  LEGEND_X, LEGEND_Y0, RING_DOT, RING_DOTS, anchorsFor, beatsY, defaultFacePoints, hitButton, ringDot,
} from "./Layout";
import { BELL_NOTES, Combo, INST_COLOR, Inst, Looper, Note, TurnDetector, nextNote } from "./Music";

// ---------------- assets (loaded by path, no Inspector slots) ----------------

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ FaceBand: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  white: load(() => requireAsset("../Textures/white.png"), "white.png") as Texture,
  ring: load(() => requireAsset("../Textures/ring.png"), "ring.png") as Texture,
  star: load(() => requireAsset("../Textures/star.png"), "star.png") as Texture,
  glow: load(() => requireAsset("../Textures/glow.png"), "glow.png") as Texture,
  button: load(() => requireAsset("../Textures/button.png"), "button.png") as Texture,
  iconRec: load(() => requireAsset("../Textures/icon_rec.png"), "icon_rec.png") as Texture,
  iconLoop: load(() => requireAsset("../Textures/icon_loop.png"), "icon_loop.png") as Texture,
  flip: load(() => requireAsset("../Textures/flip.png"), "flip.png") as Texture,
  face: load(() => requireAsset("../Textures/face.png"), "face.png") as Texture,
  times: load(() => requireAsset("../Textures/times.png"), "times.png") as Texture,
};

const DIGITS: Texture[] = [
  load(() => requireAsset("../Textures/d0.png"), "d0.png"),
  load(() => requireAsset("../Textures/d1.png"), "d1.png"),
  load(() => requireAsset("../Textures/d2.png"), "d2.png"),
  load(() => requireAsset("../Textures/d3.png"), "d3.png"),
  load(() => requireAsset("../Textures/d4.png"), "d4.png"),
  load(() => requireAsset("../Textures/d5.png"), "d5.png"),
  load(() => requireAsset("../Textures/d6.png"), "d6.png"),
  load(() => requireAsset("../Textures/d7.png"), "d7.png"),
  load(() => requireAsset("../Textures/d8.png"), "d8.png"),
  load(() => requireAsset("../Textures/d9.png"), "d9.png"),
];

/** Legend order: brows, mouth, smile, turn, kiss. */
const LEGEND: Texture[] = [
  load(() => requireAsset("../Textures/legend_brows.png"), "legend_brows.png"),
  load(() => requireAsset("../Textures/legend_mouth.png"), "legend_mouth.png"),
  load(() => requireAsset("../Textures/legend_smile.png"), "legend_smile.png"),
  load(() => requireAsset("../Textures/legend_turn.png"), "legend_turn.png"),
  load(() => requireAsset("../Textures/legend_kiss.png"), "legend_kiss.png"),
];
const LEGEND_OF: number[] = [0, 1, 2, 3, 3, 4]; // Inst -> legend row

const SND: { [k: string]: AudioTrackAsset } = {
  kick: load(() => requireAsset("../Audio/kick.wav"), "kick.wav"),
  crash: load(() => requireAsset("../Audio/crash.wav"), "crash.wav"),
  snare: load(() => requireAsset("../Audio/snare.wav"), "snare.wav"),
  clap: load(() => requireAsset("../Audio/clap.wav"), "clap.wav"),
  hat: load(() => requireAsset("../Audio/hat.wav"), "hat.wav"),
  bell0: load(() => requireAsset("../Audio/bell0.wav"), "bell0.wav"),
  bell1: load(() => requireAsset("../Audio/bell1.wav"), "bell1.wav"),
  bell2: load(() => requireAsset("../Audio/bell2.wav"), "bell2.wav"),
  bell3: load(() => requireAsset("../Audio/bell3.wav"), "bell3.wav"),
  bell4: load(() => requireAsset("../Audio/bell4.wav"), "bell4.wav"),
  bell5: load(() => requireAsset("../Audio/bell5.wav"), "bell5.wav"),
  bell6: load(() => requireAsset("../Audio/bell6.wav"), "bell6.wav"),
  bell7: load(() => requireAsset("../Audio/bell7.wav"), "bell7.wav"),
};
const INST_SOUND = ["kick", "crash", "bell", "snare", "clap", "hat"];
const VOICES = [2, 2, 1, 2, 2, 3]; // overlapping copies per instrument (bells: 1 per note)

// ---------------- helpers ----------------

interface Sprite {
  obj: SceneObject; st: ScreenTransform; img: Image;
  busy: boolean; t0: number; dur: number;
  x: number; y: number; vx: number; vy: number; // screen fractions, per second
  s0: number; s1: number; spin: number;
  rgb: number[];
}

interface Voice { comp: AudioComponent; }

const NAVY = [0.07, 0.09, 0.23];
const REC_RED = [1.0, 0.23, 0.36];
const CYAN = INST_COLOR[Inst.Kick];
const COOLDOWN = 0.14;
const FX_POOL = 28;

function easeOut(p: number): number { return 1 - (1 - p) * (1 - p); }

@component
export class FaceBand extends BaseScriptComponent {
  @input
  @hint("أي Screen Image (القالب). السكربت يسوي كل الأشكال بنفسه")
  ui: SceneObject;

  @input
  @hint("Head Binding — عشان الانفجارات تطلع على الوجه ويشتغل لف الراس. اختياري")
  head: SceneObject;

  @input
  @hint("مستوى الصوت العام")
  volume: number = 1.0;

  @input
  @hint("المسافة بين الانفجارات والوجه (كبّرها لو طالعة داخل الوجه)")
  fxSpread: number = 1.0;

  @input
  @hint("للتجربة بس: يعزف إيقاع تلقائي. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 10;
  private root: SceneObject;
  private uiCam: Camera = null;
  private faceCam: Camera = null;
  private aspect = 9 / 16;

  private button: Sprite;
  private icon: Sprite;
  private ring: Sprite[] = [];
  private beats: Sprite[] = [];
  private digits: Sprite[] = [];
  private times: Sprite;
  private legend: Sprite[] = [];
  private legendFlash: number[] = [-9, -9, -9, -9, -9];
  private overlay: Sprite;
  private flipHint: Sprite;
  private faceHint: Sprite;
  private fx: Sprite[] = [];

  private voices: { [k: string]: Voice[] } = {};
  private voiceNext: { [k: string]: number } = {};

  private frontCamera = true;
  private faceVisible = false;
  private lastHit: number[] = [-9, -9, -9, -9, -9, -9];
  private bellNote = 2;
  private combo = new Combo();
  private comboShown = 0;
  private comboPop = -9;
  private turn = new TurnDetector();
  private looper = new Looper();
  private buttonPop = -9;
  private demoNext = 1;
  private demoStep = 0;

  // face points in screen fractions (from top-left), refreshed each frame
  private pts: FacePoints = defaultFacePoints(9 / 16, 1);
  private yaw = 0;

  onAwake() {
    if (!this.ui) {
      print("❌ FaceBand: حط Screen Image في خانة Ui");
      return;
    }
    this.template = this.ui.getComponent("Component.Image") as Image;
    if (!this.template) {
      print("❌ FaceBand: خانة Ui لازم تكون Screen Image");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    if (this.head) this.faceCam = this.findCamera(this.head);
    else print("ℹ️ FaceBand: ما فيه Head Binding — الانفجارات بتطلع بمكان ثابت ولف الراس ما يشتغل");

    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));
    this.createEvent("CameraFrontEvent").bind(() => (this.frontCamera = true));
    this.createEvent("CameraBackEvent").bind(() => {
      this.frontCamera = false;
      this.looper.clear();
    });
    this.face("FaceFoundEvent", () => (this.faceVisible = true));
    this.face("FaceLostEvent", () => (this.faceVisible = false));
    // any expression also proves a face is there (in case FaceFoundEvent fired before we listened)
    this.face("BrowsRaisedEvent", () => this.expression(Inst.Kick));
    this.face("MouthOpenedEvent", () => this.expression(Inst.Crash));
    this.face("SmileStartedEvent", () => this.expression(Inst.Bell));
    this.face("KissStartedEvent", () => this.expression(Inst.Hat));
  }

  private expression(inst: Inst) {
    this.faceVisible = true;
    this.live(inst);
  }

  private face(name: string, cb: () => void) {
    const ev = this.createEvent(name as any) as any;
    ev.faceIndex = 0;
    ev.bind(cb);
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

  private build() {
    const parent = this.ui.getParent();
    this.root = global.scene.createSceneObject("FaceBandUI");
    if (parent) this.root.setParent(parent);
    this.root.layer = this.ui.layer;
    const st = this.root.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);

    for (let i = 0; i < FX_POOL; i++) this.fx.push(this.sprite("Fx" + i, TEX.ring, false));
    for (let i = 0; i < 5; i++) this.legend.push(this.sprite("Legend" + i, LEGEND[i], true));
    for (let i = 0; i < RING_DOTS; i++) this.ring.push(this.sprite("RingDot" + i, TEX.glow, true));
    this.button = this.sprite("LoopButton", TEX.button, true);
    this.icon = this.sprite("LoopIcon", TEX.iconRec, true);
    for (let i = 0; i < 4; i++) this.beats.push(this.sprite("Beat" + i, TEX.glow, true));
    this.times = this.sprite("ComboX", TEX.times, false);
    for (let i = 0; i < 3; i++) this.digits.push(this.sprite("Digit" + i, DIGITS[0], false));
    this.faceHint = this.sprite("FaceHint", TEX.face, false);
    this.overlay = this.sprite("BackCamDim", TEX.white, false);
    this.flipHint = this.sprite("FlipHint", TEX.flip, false);
  }

  private sprite(name: string, tex: Texture, on: boolean): Sprite {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(this.root);
    obj.layer = this.root.layer;
    const st = obj.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.offsets = Rect.create(0, 0, 0, 0);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    try { img.setRenderOrder(this.template.getRenderOrder() + this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = on;
    return { obj, st, img, busy: false, t0: 0, dur: 1, x: 0, y: 0, vx: 0, vy: 0, s0: 0, s1: 0, spin: 0, rgb: [1, 1, 1] };
  }

  /** Centre (screen fractions) + size (width units, square unless h given). */
  private place(s: Sprite, x: number, y: number, w: number, h = w) {
    const a = anchorsFor(x, y, w, h, this.aspect);
    s.st.anchors = Rect.create(a.l, a.r, a.b, a.t);
  }

  private tint(s: Sprite, rgb: number[], a: number) {
    s.img.mainPass.baseColor = new vec4(rgb[0], rgb[1], rgb[2], a);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("FaceBandAudio");
    holder.setParent(this.getSceneObject());
    const add = (key: string, copies: number) => {
      const track = SND[key];
      if (!track) return;
      this.voices[key] = [];
      this.voiceNext[key] = 0;
      for (let i = 0; i < copies; i++) {
        const o = global.scene.createSceneObject("Snd_" + key + i);
        o.setParent(holder);
        const comp = o.createComponent("Component.AudioComponent") as AudioComponent;
        comp.audioTrack = track;
        try { comp.playbackMode = Audio.PlaybackMode.LowLatency; } catch (e) { /* older runtime */ }
        this.voices[key].push({ comp });
      }
    };
    for (let i = 0; i < INST_SOUND.length; i++) {
      if (i === Inst.Bell) BELL_NOTES.forEach((_, n) => add("bell" + n, VOICES[i]));
      else add(INST_SOUND[i], VOICES[i]);
    }
  }

  private sound(n: Note, vol: number) {
    const key = n.inst === Inst.Bell ? "bell" + n.note : INST_SOUND[n.inst];
    const pool = this.voices[key];
    if (!pool || pool.length === 0) return;
    const i = this.voiceNext[key];
    this.voiceNext[key] = (i + 1) % pool.length;
    const v = pool[i].comp;
    try {
      if (v.isPlaying()) v.stop(false);
      v.volume = Math.max(0, Math.min(1, vol * this.volume));
      v.play(1);
    } catch (e) {
      print("⚠️ FaceBand audio: " + e);
    }
  }

  // ---------------- playing ----------------

  /** A face move happened (or demo). */
  private live(inst: Inst) {
    if (!this.frontCamera) return;
    const t = getTime();
    if (t - this.lastHit[inst] < COOLDOWN) return;
    this.lastHit[inst] = t;
    let note = 0;
    if (inst === Inst.Bell) {
      this.bellNote = nextNote(this.bellNote, Math.random);
      note = this.bellNote;
    }
    const n: Note = { inst, note };
    this.sound(n, 1);
    this.burst(inst, t, 1);
    this.looper.add(n, t);
    const c = this.combo.hit(t);
    if (c >= 2) this.comboPop = t;
  }

  /** Loop playback of a recorded note: same sound, smaller burst, no combo. */
  private replay(n: Note, t: number) {
    this.sound(n, 0.85);
    this.burst(n.inst, t, 0.6);
  }

  private take(): Sprite {
    for (const s of this.fx) if (!s.busy) return s;
    let old = this.fx[0];
    for (const s of this.fx) if (s.t0 < old.t0) old = s;
    return old;
  }

  private emit(tex: Texture, rgb: number[], t: number, x: number, y: number, vx: number, vy: number, s0: number, s1: number, dur: number, spin = 0) {
    const s = this.take();
    s.busy = true;
    s.img.mainPass.baseTex = tex;
    s.t0 = t; s.dur = dur; s.x = x; s.y = y; s.vx = vx; s.vy = vy; s.s0 = s0; s.s1 = s1; s.spin = spin; s.rgb = rgb;
    s.obj.enabled = true;
    this.drawFx(s, t);
  }

  private burst(inst: Inst, t: number, k: number) {
    this.legendFlash[LEGEND_OF[inst]] = t;
    const col = INST_COLOR[inst];
    const P = this.pts;
    const w = P.faceW * k;
    const spread = this.fxSpread > 0 ? this.fxSpread : 1;
    switch (inst) {
      case Inst.Kick: {
        const p = P.brow;
        this.emit(TEX.ring, col, t, p.x, p.y - 0.02 * spread, 0, -0.03, w * 0.3, w * 1.3, 0.55);
        this.emit(TEX.glow, col, t, p.x, p.y - 0.02 * spread, 0, -0.02, w * 0.5, w * 0.9, 0.3);
        break;
      }
      case Inst.Crash: {
        const p = P.mouth;
        this.emit(TEX.ring, col, t, p.x, p.y, 0, 0, w * 0.2, w * 1.0, 0.5);
        const n = k < 1 ? 4 : 7;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + t;
          this.emit(TEX.star, col, t, p.x, p.y, Math.cos(a) * 0.35 * k * spread, Math.sin(a) * 0.35 * k * spread, w * 0.22, w * 0.08, 0.7, 4);
        }
        break;
      }
      case Inst.Bell: {
        const side = this.bellNote % 2 === 0 ? P.cheekL : P.cheekR;
        this.emit(TEX.star, col, t, side.x, side.y, 0, -0.22 * k, w * 0.32, w * 0.18, 0.9, 1.5);
        this.emit(TEX.ring, col, t, side.x, side.y, 0, 0, w * 0.15, w * 0.6, 0.45);
        break;
      }
      case Inst.Snare:
      case Inst.Clap: {
        const left = inst === Inst.Snare;
        const p = left ? P.cheekL : P.cheekR;
        const dir = left ? -1 : 1;
        const x = p.x + dir * 0.06 * spread;
        this.emit(TEX.ring, col, t, x, p.y, dir * 0.05, 0, w * 0.2, w * 0.85, 0.45);
        for (let i = -1; i <= 1; i++) {
          this.emit(TEX.glow, col, t, x, p.y, dir * 0.4 * k, i * 0.18 * k, w * 0.16, w * 0.05, 0.5);
        }
        break;
      }
      case Inst.Hat: {
        const p = P.lips;
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + (i - 1) * 0.6;
          this.emit(TEX.glow, col, t, p.x, p.y, Math.cos(a) * 0.18 * k, Math.sin(a) * 0.18 * k, w * 0.12, w * 0.04, 0.4);
        }
        this.emit(TEX.ring, col, t, p.x, p.y, 0, 0, w * 0.1, w * 0.4, 0.3);
        break;
      }
    }
  }

  private drawFx(s: Sprite, t: number) {
    const p = Math.min(1, (t - s.t0) / s.dur);
    if (p >= 1) {
      s.busy = false;
      s.obj.enabled = false;
      return;
    }
    const e = easeOut(p);
    const dt = t - s.t0;
    const size = s.s0 + (s.s1 - s.s0) * e;
    this.place(s, s.x + s.vx * dt * (1 - p * 0.5), s.y + s.vy * dt * (1 - p * 0.5), size);
    if (s.spin) s.st.rotation = quat.fromEulerAngles(0, 0, s.spin * dt);
    this.tint(s, s.rgb, 1 - p * p);
  }

  // ---------------- face tracking ----------------

  private updateFace() {
    const P = this.pts;
    const spread = this.fxSpread > 0 ? this.fxSpread : 1;
    if (!this.head || !this.faceCam || !this.faceVisible) {
      this.pts = defaultFacePoints(this.aspect, spread);
      this.yaw = 0;
      return;
    }
    const m = this.head.getTransform().getWorldTransform();
    const cam = this.faceCam;
    const camPos = cam.getSceneObject().getTransform().getWorldPosition();
    // Head Binding local units are ~cm. Pick the local z that points at the camera = the nose side.
    const zf = m.multiplyPoint(new vec3(0, 0, 10)).distance(camPos) < m.multiplyPoint(new vec3(0, 0, -10)).distance(camPos) ? 1 : -1;
    const S = (x: number, y: number, z: number) => {
      const v = cam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(x, y, z * zf)));
      return { x: v.x, y: v.y };
    };
    const c = S(0, 0, 0);
    const r = S(8, 0, 0);
    const n = S(0, 0, 10);
    const dx = r.x - c.x, dy = (r.y - c.y) / this.aspect;
    const half = Math.max(0.02, Math.sqrt(dx * dx + dy * dy)); // 8 cm in width units
    P.faceW = half * 2;
    this.yaw = (n.x - c.x) / (half * 1.25); // ~sin(yaw)
    P.brow = S(0, 7 * spread, 6);
    P.mouth = S(0, -8 * spread, 7);
    P.lips = S(0, -6.5, 8);
    const a = S(-9 * spread, -1, 4), b = S(9 * spread, -1, 4);
    P.cheekL = a.x < b.x ? a : b; // left on SCREEN
    P.cheekR = a.x < b.x ? b : a;
  }

  // ---------------- frame loop ----------------

  private update() {
    if (!this.root) return;
    const t = getTime();
    if (this.uiCam) this.aspect = this.uiCam.aspect;

    this.updateFace();
    if (this.frontCamera && this.faceVisible) {
      const turn = this.turn.update(this.yaw);
      if (turn) this.live(turn === "L" ? Inst.Snare : Inst.Clap);
    }
    if (this.demo && t >= this.demoNext) this.demoTick(t);

    const loop = this.looper.update(t);
    for (const n of loop.play) this.replay(n, t);
    if (loop.tick >= 0) this.sound({ inst: Inst.Hat, note: 0 }, loop.tick === 0 ? 0.55 : 0.3);

    for (const s of this.fx) if (s.busy) this.drawFx(s, t);
    this.drawLoopUi(t);
    this.drawCombo(t);
    this.drawLegend(t);
    this.drawHints(t);
  }

  private demoTick(t: number) {
    const pattern = [Inst.Kick, Inst.Hat, Inst.Snare, Inst.Bell, Inst.Kick, Inst.Bell, Inst.Clap, Inst.Crash];
    this.demoNext = t + 0.5;
    this.lastHit[pattern[this.demoStep % pattern.length]] = -9;
    this.live(pattern[this.demoStep++ % pattern.length]);
  }

  private drawLoopUi(t: number) {
    const st = this.looper.state;
    const on = this.frontCamera;
    const B = BUTTON;
    const pop = Math.max(0, 1 - (t - this.buttonPop) / 0.25);
    this.button.obj.enabled = on;
    this.icon.obj.enabled = on;
    this.place(this.button, B.x, B.y, B.size * (1 + 0.12 * pop));
    this.tint(this.button, [1, 1, 1], 1);
    if (st === "looping") {
      this.icon.img.mainPass.baseTex = TEX.iconLoop;
      this.place(this.icon, B.x, B.y, B.size * 0.55);
      this.tint(this.icon, [1, 1, 1], 1);
    } else {
      this.icon.img.mainPass.baseTex = TEX.iconRec;
      const pulse = st === "recording" ? 0.85 + 0.15 * Math.sin(t * 12) : 1;
      this.place(this.icon, B.x, B.y, B.size * 0.5 * pulse);
      this.tint(this.icon, [1, 1, 1], 1);
    }

    // progress ring
    const prog = this.looper.progress(t);
    const lit = Math.floor(prog * RING_DOTS + 0.0001);
    const ringCol = st === "recording" ? REC_RED : CYAN;
    for (let i = 0; i < RING_DOTS; i++) {
      const d = this.ring[i];
      d.obj.enabled = on;
      const o = ringDot(i);
      this.place(d, B.x + o.x, B.y + o.y * this.aspect, RING_DOT);
      if (st === "idle") this.tint(d, [1, 1, 1], 0.28);
      else if (i < lit) this.tint(d, ringCol, 1);
      else if (i === lit) this.tint(d, [1, 1, 1], 1);
      else this.tint(d, [1, 1, 1], 0.28);
    }

    // 4 beat dots
    const beat = this.looper.beat(t);
    const by = beatsY(this.aspect);
    for (let i = 0; i < 4; i++) {
      const d = this.beats[i];
      d.obj.enabled = on;
      const active = i === beat;
      const x = B.x + (i - 1.5) * BEAT_SPACING;
      this.place(d, x, by, BEAT_DOT * (active ? 1.35 : 1));
      if (st === "idle") this.tint(d, [1, 1, 1], 0.3);
      else this.tint(d, active ? ringCol : [1, 1, 1], active ? 1 : 0.4);
    }
  }

  private drawCombo(t: number) {
    const n = this.frontCamera ? this.combo.shown(t) : 0;
    if (n !== this.comboShown) this.comboShown = n;
    const str = n > 0 ? String(Math.min(n, 999)) : "";
    const pop = Math.max(0, 1 - (t - this.comboPop) / 0.2);
    const h = COMBO.size * (1 + 0.25 * pop);
    const dw = h * COMBO_DIGIT_W;
    const total = dw * (str.length + 0.8);
    let x = COMBO.x - total / 2 + dw * 0.4;
    this.times.obj.enabled = str.length > 0;
    if (str.length > 0) {
      this.place(this.times, x, COMBO.y, dw * 0.8, h * 0.8);
      this.tint(this.times, [1, 1, 1], 1);
      x += dw * 0.9;
    }
    for (let i = 0; i < 3; i++) {
      const d = this.digits[i];
      if (i >= str.length) {
        d.obj.enabled = false;
        continue;
      }
      d.obj.enabled = true;
      d.img.mainPass.baseTex = DIGITS[str.charCodeAt(i) - 48];
      this.place(d, x, COMBO.y, dw, h);
      this.tint(d, [1, 1, 1], 1);
      x += dw;
    }
  }

  private drawLegend(t: number) {
    for (let i = 0; i < 5; i++) {
      const s = this.legend[i];
      s.obj.enabled = this.frontCamera;
      const f = Math.max(0, 1 - (t - this.legendFlash[i]) / 0.35);
      this.place(s, LEGEND_X, LEGEND_Y0 + i * LEGEND_STEP, LEGEND_SIZE * (1 + 0.3 * f));
      this.tint(s, [1, 1, 1], 0.75 + 0.25 * f);
    }
  }

  private drawHints(t: number) {
    const back = !this.frontCamera;
    this.overlay.obj.enabled = back;
    this.flipHint.obj.enabled = back;
    if (back) {
      this.place(this.overlay, 0.5, 0.5, 1, 1 / this.aspect);
      this.tint(this.overlay, NAVY, 0.6);
      const bob = Math.sin(t * 3) * 0.04;
      this.place(this.flipHint, HINT.x, HINT.y, HINT.size * (1 + bob));
      this.flipHint.st.rotation = quat.fromEulerAngles(0, 0, Math.sin(t * 2) * 0.15);
      this.tint(this.flipHint, [1, 1, 1], 1);
    }
    const noFace = this.frontCamera && !this.faceVisible && !this.demo;
    this.faceHint.obj.enabled = noFace;
    if (noFace) {
      this.place(this.faceHint, HINT.x, HINT.y, HINT.size * 1.2);
      this.tint(this.faceHint, [1, 1, 1], 0.55 + 0.35 * Math.abs(Math.sin(t * 2.5)));
    }
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    if (!this.frontCamera) return;
    const p = e.getTapPosition(); // 0..1 from the top-left
    if (!hitButton(p.x, p.y, this.aspect)) return;
    const t = getTime();
    this.buttonPop = t;
    // idle -> record. Recording / looping -> wipe it and record a fresh 4 s right away.
    this.looper.start(t);
  }
}
