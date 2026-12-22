// NoseDraw.ts — draw a circle, heart, star and moon with your nose; 5 s each, then a score.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head : a Head Binding object, under the main Camera Object.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Rules and scoring are in Game.ts.

import { Box, HUD, Pt, RESULT, STAGE_H, STAGE_W, box, digitBoxes, inside, tapBoxes } from "./Layout";
import { DRAW_SECONDS, Game, Nose, average, medalFor } from "./Game";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ NoseDraw: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  face: load(() => requireAsset("../Textures/face.png"), "face.png") as Texture,
  cursor: load(() => requireAsset("../Textures/cursor.png"), "cursor.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  bar: load(() => requireAsset("../Textures/bar.png"), "bar.png") as Texture,
  pill: load(() => requireAsset("../Textures/pill.png"), "pill.png") as Texture,
  result_top: load(() => requireAsset("../Textures/result_top.png"), "result_top.png") as Texture,
  result_bottom: load(() => requireAsset("../Textures/result_bottom.png"), "result_bottom.png") as Texture,
  replay: load(() => requireAsset("../Textures/replay.png"), "replay.png") as Texture,
  pct: load(() => requireAsset("../Textures/pct.png"), "pct.png") as Texture,
};
const GUIDE: Texture[] = [
  load(() => requireAsset("../Textures/guide_circle.png"), "guide_circle.png"),
  load(() => requireAsset("../Textures/guide_heart.png"), "guide_heart.png"),
  load(() => requireAsset("../Textures/guide_star.png"), "guide_star.png"),
  load(() => requireAsset("../Textures/guide_moon.png"), "guide_moon.png"),
];
const SHAPE: Texture[] = [
  load(() => requireAsset("../Textures/shape_circle.png"), "shape_circle.png"),
  load(() => requireAsset("../Textures/shape_heart.png"), "shape_heart.png"),
  load(() => requireAsset("../Textures/shape_star.png"), "shape_star.png"),
  load(() => requireAsset("../Textures/shape_moon.png"), "shape_moon.png"),
];
const MEDAL: Texture[] = [
  load(() => requireAsset("../Textures/medal_0.png"), "medal_0.png"),
  load(() => requireAsset("../Textures/medal_1.png"), "medal_1.png"),
  load(() => requireAsset("../Textures/medal_2.png"), "medal_2.png"),
];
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
  good: load(() => requireAsset("../Audio/good.wav"), "good.wav"),
  meh: load(() => requireAsset("../Audio/meh.wav"), "meh.wav"),
  end: load(() => requireAsset("../Audio/end.wav"), "end.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const DOTS = 200; // pictures in the trail; a longer trail reuses the oldest ones
const DOT_EVERY = 1.6; // one picture per 1.6 scored points (~22 px)

@component
export class NoseDraw extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("حساسية الخشم: كبّرها لو تحتاج تلف راسك كثير، وصغّرها لو المؤشر سريع")
  sensitivity: number = 1.0;

  @input
  @hint("للتصوير والتجربة بس: يرسم لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private faceCam: Camera;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: Sprite[] = [];

  private faceHint: Sprite;
  private progress: Sprite[] = [];
  private guide: Sprite;
  private dots: Sprite[] = [];
  private cursor: Sprite;
  private bar: Sprite;
  private pill: Sprite;
  private top: Sprite;
  private medal: Sprite;
  private bottom: Sprite;
  private rowShapes: Sprite[] = [];
  private replay: Sprite;
  private big: Sprite[] = []; // countdown, stage score or total
  private rows: Sprite[][] = [];

  private sounds: { [k: string]: AudioComponent } = {};
  private game: Game;
  private faceVisible = false;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template) {
      print("❌ NoseDraw: حط Screen Image في خانة Ui");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    this.faceCam = this.head ? this.findCamera(this.head) : null;
    if (!this.faceCam) {
      print("❌ NoseDraw: حط Head Binding في خانة Head، وخله تحت Camera Object");
      if (!this.demo) return;
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.game = new Game(this.sensitivity > 0 ? this.sensitivity : 1);

    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));
    this.face("FaceFoundEvent", true);
    this.face("FaceLostEvent", false);
    // any expression also proves a face is there (in case FaceFoundEvent fired before we listened)
    this.face("MouthOpenedEvent", true);
    this.face("SmileStartedEvent", true);
    this.face("BrowsRaisedEvent", true);
  }

  private face(name: string, visible: boolean) {
    const ev = this.createEvent(name as any) as any;
    ev.faceIndex = 0;
    ev.bind(() => (this.faceVisible = visible));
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

  private sprite(name: string, tex: Texture, b: Box = null, material: Material = null): Sprite {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const st = obj.getComponent("Component.ScreenTransform") as ScreenTransform;
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = material || this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    const s: Sprite = { obj, st, img, on: false };
    if (b) this.place(s, b);
    obj.enabled = false;
    this.sprites.push(s);
    return s;
  }

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "NoseDrawStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;

    this.faceHint = this.sprite("FaceHint", TEX.face, HUD.findFace);
    this.guide = this.sprite("Guide", GUIDE[0], HUD.guide);
    HUD.progress.forEach((b, i) => this.progress.push(this.sprite("Progress" + i, SHAPE[i], b)));
    const dotMaterial = this.template.mainMaterial.clone(); // shared: the dots all look the same
    for (let i = 0; i < DOTS; i++) this.dots.push(this.sprite("Dot" + i, TEX.dot, null, dotMaterial));
    this.cursor = this.sprite("Cursor", TEX.cursor);
    this.bar = this.sprite("TimeBar", TEX.bar);
    this.pill = this.sprite("ScorePill", TEX.pill, HUD.scorePill);

    this.top = this.sprite("ResultTop", TEX.result_top, RESULT.top);
    this.medal = this.sprite("Medal", MEDAL[0], RESULT.medal);
    this.bottom = this.sprite("ResultBottom", TEX.result_bottom, RESULT.bottom);
    RESULT.rows.forEach((r, i) => {
      this.rowShapes.push(this.sprite("RowShape" + i, SHAPE[i], box(r.x + 30, r.y, 100, 100)));
      this.rows.push(this.digits("Row" + i));
    });
    this.replay = this.sprite("Replay", TEX.replay, RESULT.replay);
    this.big = this.digits("Big");
  }

  private digits(name: string): Sprite[] {
    return [0, 1, 2, 3].map((i) => this.sprite(name + "_" + i, DIGIT[0])); // "100%" is the longest
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("NoseDrawAudio");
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
      print("⚠️ NoseDraw audio: " + e);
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

  private place(s: Sprite, b: Box) {
    s.st.anchors = Rect.create(
      (b.x / STAGE_W) * 2 - 1, ((b.x + b.w) / STAGE_W) * 2 - 1,
      1 - ((b.y + b.h) / STAGE_H) * 2, 1 - (b.y / STAGE_H) * 2);
  }

  // ---------------- nose ----------------

  /** Same method as the Face Band lens: Head Binding position -> screen, with the main camera. */
  private readNose(): Nose {
    if (this.demo) return this.game.demoNose();
    if (!this.faceVisible) return null;
    const m = this.head.getTransform().getWorldTransform();
    const cam = this.faceCam;
    const camPos = cam.getSceneObject().getTransform().getWorldPosition();
    // Head Binding units are ~cm. The local z that points at the camera is the nose side.
    const front = m.multiplyPoint(new vec3(0, 0, 10)), back = m.multiplyPoint(new vec3(0, 0, -10));
    const tip = this.toStage(cam.worldSpaceToScreenSpace(front.distance(camPos) < back.distance(camPos) ? front : back));
    const a = this.toStage(cam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(-8, 0, 0))));
    const b = this.toStage(cam.worldSpaceToScreenSpace(m.multiplyPoint(new vec3(8, 0, 0))));
    return { x: tip.x, y: tip.y, pxPerCm: Math.max(5, Math.hypot(b.x - a.x, b.y - a.y) / 16) };
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime();
    const dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    for (const s of this.game.update(dt, this.readNose())) this.play(s);
    for (const s of this.sprites) s.on = false;
    this.draw(now);
    for (const s of this.sprites) if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
  }

  private show(s: Sprite, alpha = 1) {
    s.on = true;
    s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
  }

  private drawNumber(list: Sprite[], text: string, b: Box, h: number) {
    digitBoxes(b, text, h).forEach((o, i) => {
      const c = text.charAt(i);
      list[i].img.mainPass.baseTex = c === "%" ? TEX.pct : DIGIT[Number(c)];
      this.place(list[i], o);
      this.show(list[i]);
    });
  }

  private draw(now: number) {
    const G = this.game;
    if (G.phase === "end") {
      const total = average(G.scores);
      this.show(this.top);
      this.medal.img.mainPass.baseTex = MEDAL[medalFor(total)];
      this.show(this.medal);
      this.drawNumber(this.big, total + "%", RESULT.total, 160);
      this.show(this.bottom);
      RESULT.rows.forEach((r, i) => {
        this.show(this.rowShapes[i]);
        this.drawNumber(this.rows[i], G.scores[i] + "%", box(r.x, r.y + 105, r.w, 56), 50);
      });
      this.show(this.replay);
      return;
    }

    if (G.phase === "wait") {
      this.show(this.faceHint, 0.7 + 0.3 * Math.sin(now * 4));
      return;
    }

    this.progress.forEach((s, i) => this.show(s, i === G.stage ? 1 : 0.4));
    this.guide.img.mainPass.baseTex = GUIDE[G.stage];
    this.show(this.guide);

    if (G.phase === "count") {
      const pop = Math.max(0, 1 - (G.time % G.digitSeconds()) / 0.25);
      this.drawNumber(this.big, String(G.countDigit()), HUD.countdown, 280 * (1 + 0.2 * pop));
      return;
    }

    const n = Math.ceil(G.trail.length / DOT_EVERY);
    const d = HUD.trailDot;
    for (let k = Math.max(0, n - DOTS); k < n; k++) {
      const p = G.trail[Math.floor(k * DOT_EVERY)], s = this.dots[k % DOTS];
      this.place(s, box(p.x - d.w / 2, p.y - d.h / 2, d.w, d.h));
      s.on = true;
    }
    if (G.phase === "draw") {
      const c = HUD.cursor, t = HUD.timeTrack;
      this.place(this.cursor, box(G.cursor.x - c.w / 2, G.cursor.y - c.h / 2, c.w, c.h));
      this.show(this.cursor);
      this.place(this.bar, box(t.x, t.y, t.w * Math.max(0.01, 1 - G.drawTime / DRAW_SECONDS), t.h));
      this.show(this.bar);
    } else {
      this.show(this.pill);
      this.drawNumber(this.big, G.scores[G.stage] + "%", HUD.scorePill, 120);
    }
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
