// SheepTug.ts — tug of war with your mouth: every time you open it, you pull the rope.
//   One face: 10 s against a sheep. Two faces: against each other. No words anywhere.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head : a Head Binding object, under the main Camera Object. The script copies it for the second face.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Rules and the numbers to tune are in Game.ts.

import { Box, HUD, Pt, RESULT, SAFE_TOP, STAGE_H, STAGE_W, TUG, box, digitBoxes, inside, tapBoxes } from "./Layout";
import { Faces, Game } from "./Game";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ SheepTug: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  bar: load(() => requireAsset("../Textures/bar.png"), "bar.png") as Texture,
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  goal: load(() => requireAsset("../Textures/goal.png"), "goal.png") as Texture,
  grip_friend: load(() => requireAsset("../Textures/grip_friend.png"), "grip_friend.png") as Texture,
  grip_me: load(() => requireAsset("../Textures/grip_me.png"), "grip_me.png") as Texture,
  hint_0: load(() => requireAsset("../Textures/hint_0.png"), "hint_0.png") as Texture,
  hint_1: load(() => requireAsset("../Textures/hint_1.png"), "hint_1.png") as Texture,
  knot: load(() => requireAsset("../Textures/knot.png"), "knot.png") as Texture,
  pill: load(() => requireAsset("../Textures/pill.png"), "pill.png") as Texture,
  replay: load(() => requireAsset("../Textures/replay.png"), "replay.png") as Texture,
  rope: load(() => requireAsset("../Textures/rope.png"), "rope.png") as Texture,
  sheep_lose: load(() => requireAsset("../Textures/sheep_lose.png"), "sheep_lose.png") as Texture,
  sheep_pull: load(() => requireAsset("../Textures/sheep_pull.png"), "sheep_pull.png") as Texture,
  sheep_win: load(() => requireAsset("../Textures/sheep_win.png"), "sheep_win.png") as Texture,
};
const DIGIT: Texture[] = [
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
const SND: { [k: string]: AudioTrackAsset } = {
  tick: load(() => requireAsset("../Audio/tick.wav"), "tick.wav"),
  go: load(() => requireAsset("../Audio/go.wav"), "go.wav"),
  pull: load(() => requireAsset("../Audio/pull.wav"), "pull.wav"),
  baa: load(() => requireAsset("../Audio/baa.wav"), "baa.wav"),
  win: load(() => requireAsset("../Audio/win.wav"), "win.wav"),
  lose: load(() => requireAsset("../Audio/lose.wav"), "lose.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const HINT_SECONDS = 0.4;
const CROWN_CM = 17; // the crown sits this far above the middle of the head
const CROWN_WIDTH_CM = 17;

@component
export class SheepTug extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("للتصوير والتجربة بس: يفتح الفم لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private faceCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: Sprite[] = [];
  private s: { [k: string]: Sprite } = {};
  private digits: Sprite[] = [];
  private sounds: { [k: string]: AudioComponent } = {};

  private game = new Game();
  private heads: SceneObject[] = [null, null];
  private visible = [false, false];
  private opened = [0, 0];
  private knot = 0; // the pull as drawn, slides after the real one
  private last = -1;
  private demoNext = 0;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template) {
      print("❌ SheepTug: حط Screen Image في خانة Ui");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    this.faceCam = this.head ? this.findCamera(this.head) : null;
    if (!this.faceCam) {
      print("❌ SheepTug: حط Head Binding في خانة Head، وخله تحت Camera Object");
      if (!this.demo) return;
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }

    this.build();
    this.buildAudio();
    this.blockCameraFlip();
    if (this.faceCam) this.buildHeads();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));
    for (const i of [0, 1]) {
      this.face("FaceFoundEvent", i, () => (this.visible[i] = true));
      this.face("FaceLostEvent", i, () => (this.visible[i] = false));
      this.face("MouthOpenedEvent", i, () => {
        this.visible[i] = true; // also proves a face is there, in case FaceFoundEvent fired before we listened
        this.opened[i]++;
      });
    }
  }

  /** Snapchat flips the camera on a double tap, which is easy to do on the replay button. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ SheepTug touch: " + e);
    }
  }

  private face(name: string, index: number, cb: () => void) {
    const ev = this.createEvent(name as any) as any;
    ev.faceIndex = index;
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

  /** Lens Studio's own way for two faces: duplicate the Head Binding and give the copy Face Index 1. */
  private buildHeads() {
    this.heads[0] = this.head;
    try {
      const copy = this.head.getParent().copyWholeHierarchy(this.head);
      (copy.getComponent("Component.Head") as Head).faceIndex = 1;
      this.heads[1] = copy;
    } catch (e) {
      print("⚠️ SheepTug: ما قدرت أجهز الوجه الثاني، اللعب ضد الخروف بس: " + e);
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

  private sprite(name: string, tex: Texture): Sprite {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const st = obj.getComponent("Component.ScreenTransform") as ScreenTransform;
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    const s: Sprite = { obj, st, img, on: false };
    this.sprites.push(s);
    this.s[name] = s;
    return s;
  }

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "SheepTugStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    // back to front
    this.sprite("LineLeft", TEX.goal);
    this.sprite("LineRight", TEX.goal);
    this.sprite("Rope", TEX.rope);
    this.sprite("Knot", TEX.knot);
    this.sprite("Sheep", TEX.sheep_pull);
    this.sprite("GripFriend", TEX.grip_friend);
    this.sprite("GripMe", TEX.grip_me);
    this.sprite("Time", TEX.bar);
    this.sprite("Hint", TEX.hint_0);
    this.sprite("Crown", TEX.crown);
    this.sprite("Pill", TEX.pill);
    this.sprite("Replay", TEX.replay);
    for (let i = 0; i < 3; i++) this.digits.push(this.sprite("Digit" + i, DIGIT[0]));
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("SheepTugAudio");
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
    const c = this.sounds[k];
    if (!c) return;
    try {
      if (c.isPlaying()) c.stop(false);
      c.play(1);
    } catch (e) {
      print("⚠️ SheepTug audio: " + e);
    }
  }

  // ---------------- stage <-> screen ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16;
    const want = STAGE_W / STAGE_H;
    this.stage = aspect < want ? { hw: 1, hh: aspect / want } : { hw: want / aspect, hh: 1 };
    this.stageST.anchors = Rect.create(-this.stage.hw, this.stage.hw, -this.stage.hh, this.stage.hh);
  }

  /** Screen fraction (0..1 from the top-left) -> stage design pixels. */
  private toStage(p: vec2): Pt {
    return {
      x: (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W,
      y: (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H,
    };
  }

  /** A point of a head (cm from its middle) on the stage. Same method as the Face Band lens. */
  private headPoint(i: number, x: number, y: number): Pt {
    const m = this.heads[i].getTransform().getWorldTransform();
    return this.toStage(this.faceCam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(x, y, 0))));
  }

  private readFaces(): Faces {
    if (this.demo) return [STAGE_W / 2, null];
    return this.heads.map((h, i) => (h && this.visible[i] ? this.headPoint(i, 0, 0).x : null));
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime();
    const dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    if (this.demo) this.demoTick(now);
    const opened = this.opened;
    this.opened = [0, 0];
    for (const s of this.game.update(dt, this.readFaces(), opened)) this.play(s);
    this.knot += (this.game.pull - this.knot) * (1 - Math.exp(-dt * 14));

    for (const s of this.sprites) s.on = false;
    this.draw(now);
    for (const s of this.sprites) if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
  }

  /** Demo: opens the mouth about 3 times a second, enough to beat the sheep. */
  private demoTick(now: number) {
    this.opened = [0, 0];
    if (this.game.phase !== "play" || now < this.demoNext) return;
    this.opened[0] = 1;
    this.demoNext = now + 0.27 + 0.07 * Math.sin(now * 3);
  }

  private show(name: string, b: Box, tex: Texture = null) {
    const s = this.s[name];
    s.on = true;
    if (tex) s.img.mainPass.baseTex = tex;
    s.st.anchors = Rect.create(
      (b.x / STAGE_W) * 2 - 1, ((b.x + b.w) / STAGE_W) * 2 - 1,
      1 - ((b.y + b.h) / STAGE_H) * 2, 1 - (b.y / STAGE_H) * 2);
  }

  private drawNumber(n: number, b: Box, h: number) {
    const text = String(Math.min(999, n));
    digitBoxes(b, text, h).forEach((o, i) => this.show("Digit" + i, o, DIGIT[Number(text.charAt(i))]));
  }

  private draw(now: number) {
    const G = this.game, dx = this.knot * TUG.halfRange;
    const slide = (b: Box) => box(b.x + dx, b.y, b.w, b.h);
    const lips = Math.floor(now / HINT_SECONDS) % 2 ? TEX.hint_1 : TEX.hint_0;

    this.show("LineLeft", TUG.lineLeft);
    this.show("LineRight", TUG.lineRight);
    this.show("Rope", slide(TUG.rope));
    this.show("Knot", slide(TUG.knot));
    this.show("GripMe", TUG.grip);
    const over = G.phase === "end";
    if (G.two && G.phase !== "wait") this.show("GripFriend", TUG.gripFriend);
    else this.show("Sheep", TUG.sheep, !over ? TEX.sheep_pull : G.winner === "sheep" ? TEX.sheep_win : TEX.sheep_lose);

    if (G.phase === "wait" || G.paused) this.show("Hint", HUD.findFace, lips);
    else if (G.phase === "count") this.drawNumber(G.countDigit(), HUD.countdown, HUD.countdown.h);
    if (G.phase === "play") {
      const t = HUD.time;
      this.show("Time", box(t.x, t.y, t.w * Math.max(0.01, G.timeLeft()), t.h));
      if (!G.paused && !G.two) this.show("Hint", HUD.hint, lips); // with two players it would cover the one on the right
    }
    if (over) {
      this.show("Crown", this.crownBox());
      this.show("Pill", RESULT.pill);
      this.drawNumber(G.score(), RESULT.score, 100);
      this.show("Replay", RESULT.replay);
    }
  }

  /** On the winner's head when it is tracked, else a fixed place on the winner's side. */
  private crownBox(): Box {
    const G = this.game, F = RESULT.crown;
    if (G.winner === "sheep") return RESULT.crownSheep;
    const i = G.winner === "left" ? G.left : G.right;
    if (this.heads[i] && this.visible[i]) {
      const top = this.headPoint(i, 0, CROWN_CM), a = this.headPoint(i, -8, 0), b = this.headPoint(i, 8, 0);
      const w = Math.max(120, Math.min(420, (Math.hypot(b.x - a.x, b.y - a.y) / 16) * CROWN_WIDTH_CM)), h = (w * F.h) / F.w;
      return box(
        Math.max(0, Math.min(STAGE_W - w, top.x - w / 2)),
        Math.max(SAFE_TOP, Math.min(TUG.sheep.y - h, top.y - h / 2)), w, h);
    }
    return G.two ? box(F.x + (G.winner === "left" ? -250 : 250), F.y, F.w, F.h) : F;
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    if (this.game.phase !== "end") return;
    const p = this.toStage(e.getTapPosition());
    if (!tapBoxes().some((b) => inside(b, p.x, p.y))) return;
    this.play("tick");
    this.game.restart();
  }
}
