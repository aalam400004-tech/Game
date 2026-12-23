// SneakyLegs.ts — a serious meeting above the table, a wild dance under it. Two fingers, one for each leg.
// Three misses and the boss catches you; last until the end of the song and the table flies. No words.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Face : a Face Crop Texture. It is drawn behind a hole in the art (Snap's "Face in Picture" method).
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.
// Rules and the numbers to tune: Game.ts. Places: Layout.ts. Note times: Chart.ts.

import { BPM, LOOPS, TRAVEL_SECONDS } from "./Chart";
import { Game, MAX_MISSES, ROUND_SECONDS, SongClock, SoundName } from "./Game";
import {
  ART, Box, FACE_HOLE, FACE_SIZE, FLOWN_TABLE, LEG_POSES, LegPose, PLAY, RESULT, SPARKS, STAGE_H, STAGE_W, SWEAT, Turned,
  box, digitBoxes, inside, legParts, sideAt, turn,
} from "./Layout";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ SneakyLegs: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  party: load(() => requireAsset("../Textures/party.png"), "party.png") as Texture,
  worker_face: load(() => requireAsset("../Textures/worker_face.png"), "worker_face.png") as Texture,
  bg: load(() => requireAsset("../Textures/bg.png"), "bg.png") as Texture,
  boss_read: load(() => requireAsset("../Textures/boss_read.png"), "boss_read.png") as Texture,
  boss_sus: load(() => requireAsset("../Textures/boss_sus.png"), "boss_sus.png") as Texture,
  boss_angry: load(() => requireAsset("../Textures/boss_angry.png"), "boss_angry.png") as Texture,
  worker: load(() => requireAsset("../Textures/worker.png"), "worker.png") as Texture,
  sweat: load(() => requireAsset("../Textures/sweat.png"), "sweat.png") as Texture,
  thigh: load(() => requireAsset("../Textures/thigh.png"), "thigh.png") as Texture,
  shin: load(() => requireAsset("../Textures/shin.png"), "shin.png") as Texture,
  shoeL: load(() => requireAsset("../Textures/shoeL.png"), "shoeL.png") as Texture,
  shoeR: load(() => requireAsset("../Textures/shoeR.png"), "shoeR.png") as Texture,
  table: load(() => requireAsset("../Textures/table.png"), "table.png") as Texture,
  paper: load(() => requireAsset("../Textures/paper.png"), "paper.png") as Texture,
  cup: load(() => requireAsset("../Textures/cup.png"), "cup.png") as Texture,
  lane_l: load(() => requireAsset("../Textures/lane_l.png"), "lane_l.png") as Texture,
  lane_r: load(() => requireAsset("../Textures/lane_r.png"), "lane_r.png") as Texture,
  note_l: load(() => requireAsset("../Textures/note_l.png"), "note_l.png") as Texture,
  note_r: load(() => requireAsset("../Textures/note_r.png"), "note_r.png") as Texture,
  note_pair_l: load(() => requireAsset("../Textures/note_pair_l.png"), "note_pair_l.png") as Texture,
  note_pair_r: load(() => requireAsset("../Textures/note_pair_r.png"), "note_pair_r.png") as Texture,
  pair_line: load(() => requireAsset("../Textures/pair_line.png"), "pair_line.png") as Texture,
  pad_l: load(() => requireAsset("../Textures/pad_l.png"), "pad_l.png") as Texture,
  pad_l_hit: load(() => requireAsset("../Textures/pad_l_hit.png"), "pad_l_hit.png") as Texture,
  pad_r: load(() => requireAsset("../Textures/pad_r.png"), "pad_r.png") as Texture,
  pad_r_hit: load(() => requireAsset("../Textures/pad_r_hit.png"), "pad_r_hit.png") as Texture,
  bar_back: load(() => requireAsset("../Textures/bar_back.png"), "bar_back.png") as Texture,
  bar: load(() => requireAsset("../Textures/bar.png"), "bar.png") as Texture,
  eye_off: load(() => requireAsset("../Textures/eye_off.png"), "eye_off.png") as Texture,
  eye_on: load(() => requireAsset("../Textures/eye_on.png"), "eye_on.png") as Texture,
  circle: load(() => requireAsset("../Textures/circle.png"), "circle.png") as Texture,
  alert: load(() => requireAsset("../Textures/alert.png"), "alert.png") as Texture,
  red: load(() => requireAsset("../Textures/red.png"), "red.png") as Texture,
  star: load(() => requireAsset("../Textures/star.png"), "star.png") as Texture,
  swoosh: load(() => requireAsset("../Textures/swoosh.png"), "swoosh.png") as Texture,
  lane_glow: load(() => requireAsset("../Textures/lane_glow.png"), "lane_glow.png") as Texture,
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  confetti: load(() => requireAsset("../Textures/confetti.png"), "confetti.png") as Texture,
  pill: load(() => requireAsset("../Textures/pill.png"), "pill.png") as Texture,
  replay: load(() => requireAsset("../Textures/replay.png"), "replay.png") as Texture,
};
const DIGIT: { [ch: string]: Texture } = {
  "0": load(() => requireAsset("../Textures/d0.png"), "d0.png") as Texture,
  "1": load(() => requireAsset("../Textures/d1.png"), "d1.png") as Texture,
  "2": load(() => requireAsset("../Textures/d2.png"), "d2.png") as Texture,
  "3": load(() => requireAsset("../Textures/d3.png"), "d3.png") as Texture,
  "4": load(() => requireAsset("../Textures/d4.png"), "d4.png") as Texture,
  "5": load(() => requireAsset("../Textures/d5.png"), "d5.png") as Texture,
  "6": load(() => requireAsset("../Textures/d6.png"), "d6.png") as Texture,
  "7": load(() => requireAsset("../Textures/d7.png"), "d7.png") as Texture,
  "8": load(() => requireAsset("../Textures/d8.png"), "d8.png") as Texture,
  "9": load(() => requireAsset("../Textures/d9.png"), "d9.png") as Texture,
  "%": load(() => requireAsset("../Textures/dp.png"), "dp.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  music: load(() => requireAsset("../Audio/music.wav"), "music.wav"),
  tick: load(() => requireAsset("../Audio/tick.wav"), "tick.wav"),
  hit: load(() => requireAsset("../Audio/hit.wav"), "hit.wav"),
  miss: load(() => requireAsset("../Audio/miss.wav"), "miss.wav"),
  caught: load(() => requireAsset("../Audio/caught.wav"), "caught.wav"),
  win: load(() => requireAsset("../Audio/win.wav"), "win.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }

const POSES = ["out", "up", "cross"];
const POSE_SECONDS = 0.25;
const GLOW_SECONDS = 0.18;
const SUSPICIOUS_SECONDS = 1;
const FLIGHT_SECONDS = 0.9; // the table on a win
const MAX_NOTES = 12; // on screen at once
const REPLAY_AFTER = { caught: 0.8, win: 2 }; // fingers are still hammering when the round ends
const YELLOW = new vec4(1, 0.824, 0.247, 1);
const PINK = new vec4(1, 0.239, 0.796, 1);
const CYAN = new vec4(0.133, 0.89, 1, 1);

const mirror = (p: LegPose): LegPose => {
  const m = (q: number[]) => [STAGE_W - q[0], q[1]];
  return { hip: m(p.hip), knee: m(p.knee), ankle: m(p.ankle) };
};
const poseFor = (side: number, name: string) => (side ? mirror(LEG_POSES[name]) : LEG_POSES[name]);
const still = (b: Box): Turned => ({ box: b, deg: 0 });

@component
export class SneakyLegs extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Face Crop Texture")
  face: Texture;

  @input
  @hint("حجم وجه اللاعب داخل الفتحة. 1 = عادي")
  faceZoom: number = 1.0;

  @input
  @hint("يرفع وجه اللاعب أو ينزله داخل الفتحة (مثلاً 20 أو -20)")
  faceUp: number = 0;

  @input
  @hint("لو الموسيقى تتأخر عن النوتات على الجوال، جرّب 0.05 أو 0.1")
  audioDelay: number = 0;

  @input
  @hint("للتصوير والتجربة بس: يرقص لحاله ويفوز. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private sprites: Sprite[] = [];
  private s: { [k: string]: Sprite } = {};
  private sounds: { [k: string]: AudioComponent } = {};

  private game = new Game();
  private clock = new SongClock();
  private song = 0; // the time of the music the player hears
  private seen = false; // a face is tracked
  private last = -1;
  private since = 0; // when this phase started
  private legs: LegPose[] = [poseFor(0, "rest"), poseFor(1, "rest")]; // as drawn, slides to the pose
  private pose = ["rest", "rest"];
  private poseUntil = [-9, -9];
  private glowUntil = [-9, -9];
  private suspiciousUntil = -9;
  private demoNext = 0;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template) {
      print("❌ SneakyLegs: حط Screen Image في خانة Ui");
      return;
    }
    if (!this.face) print("⚠️ SneakyLegs: خانة Face فاضية، حط فيها Face Crop Texture. الحين يطلع الوجه المرسوم");
    let o = this.ui;
    while (o && !this.cam) {
      this.cam = o.getComponent("Component.Camera") as Camera;
      o = o.getParent();
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }

    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(false);

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onTouch(e)); // once for every finger
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
  }

  /** Fast presses must not flip the camera; while dancing they must not swipe to another lens either. */
  private blockTouches(dancing: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !dancing);
    } catch (e) {
      print("⚠️ SneakyLegs touch: " + e);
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
    const stage = this.makeObject(this.ui.getParent(), "SneakyStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    // back to front
    this.sprite("Face", this.face);
    this.sprite("DrawnFace", TEX.worker_face);
    this.sprite("Bg", TEX.bg);
    this.sprite("Party", TEX.party);
    this.sprite("Boss", TEX.boss_read);
    this.sprite("Worker", TEX.worker);
    SWEAT.forEach((_, i) => this.sprite("Sweat" + i, TEX.sweat));
    for (const kind of ["Ghost", ""]) // the ghost is a faint leg left behind while the real one kicks
      for (const part of ["Thigh", "Shin", "Shoe"])
        for (const i of [0, 1]) this.sprite(kind + part + i, part === "Thigh" ? TEX.thigh : part === "Shin" ? TEX.shin : i ? TEX.shoeR : TEX.shoeL);
    for (const i of [0, 1]) this.sprite("Swoosh" + i, TEX.swoosh);
    SPARKS.stars.forEach((_, i) => {
      this.sprite("Star" + i, TEX.star);
      this.s["Star" + i].img.mainPass.baseColor = [CYAN, YELLOW, new vec4(1, 1, 1, 1)][i];
    });
    this.sprite("Table", TEX.table);
    this.sprite("Paper", TEX.paper);
    this.sprite("Cup", TEX.cup);
    this.sprite("LaneL", TEX.lane_l);
    this.sprite("LaneR", TEX.lane_r);
    for (const i of [0, 1]) {
      this.sprite("LaneGlow" + i, TEX.lane_glow);
      this.s["LaneGlow" + i].img.mainPass.baseColor = i ? CYAN : PINK;
    }
    this.sprite("Pad0", TEX.pad_l);
    this.sprite("Pad1", TEX.pad_r);
    for (let i = 0; i < MAX_NOTES; i++) this.sprite("PairLine" + i, TEX.pair_line);
    for (let i = 0; i < MAX_NOTES; i++) for (const k of [0, 1]) this.sprite("Note" + i + "_" + k, TEX.note_l);
    this.sprite("TimerBack", TEX.bar_back);
    this.sprite("Timer", TEX.bar);
    this.s.Timer.img.mainPass.baseColor = YELLOW;
    this.sprite("Red", TEX.red, this.ui.getParent()); // the whole screen, on every phone
    for (let i = 0; i < MAX_MISSES; i++) this.sprite("Eye" + i, TEX.eye_off);
    this.sprite("Alert", TEX.alert);
    this.sprite("Crown", TEX.crown);
    this.sprite("Confetti", TEX.confetti);
    this.sprite("Circle", TEX.circle);
    this.sprite("Pill", TEX.pill);
    this.sprite("Replay", TEX.replay);
    for (let i = 0; i < 4; i++) this.sprite("Digit" + i, null);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("SneakyAudio");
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
      print("⚠️ SneakyLegs audio: " + e);
    }
  }

  private musicPosition(): number {
    const c = this.sounds.music;
    try {
      return c && c.isPlaying() ? c.position : -1;
    } catch (e) {
      return -1;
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
    const dt = this.last < 0 ? 0 : Math.min(0.5, now - this.last);
    this.last = now;
    this.layoutStage();
    const G = this.game;
    if (G.phase === "wait" && (this.seen || this.demo)) this.start();
    if (G.phase === "play") this.song = this.clock.tick(dt, this.musicPosition()) - this.audioDelay;
    const before = G.phase;
    this.react(G.update(dt, this.song));
    if (before === "count" && G.phase === "play") {
      this.play("music", LOOPS);
      this.clock.start();
      this.song = -this.audioDelay;
      this.demoNext = 0;
    }
    if (this.demo && G.phase === "play") this.demoTick();
    this.moveLegs(now, dt);

    for (const s of this.sprites) s.on = false;
    this.draw(now);
    for (const s of this.sprites) if (s.obj.enabled !== s.on) s.obj.enabled = s.on;
  }

  private start() {
    this.game.start();
    this.suspiciousUntil = -9;
    this.blockTouches(true);
  }

  private react(sounds: SoundName[]) {
    for (const k of sounds) {
      this.play(k);
      if (k === "miss") this.suspiciousUntil = getTime() + SUSPICIOUS_SECONDS;
      if (k !== "caught" && k !== "win") continue;
      this.since = getTime();
      this.blockTouches(false);
      const m = this.sounds.music;
      try { if (m && m.isPlaying()) m.stop(false); } catch (e) { /* already over */ }
    }
  }

  private demoTick() {
    const n = this.game.notes[this.demoNext];
    if (!n || this.song < n.t) return;
    this.demoNext++;
    if (n.lane !== 1) this.press(0);
    if (n.lane !== 0) this.press(1);
  }

  private moveLegs(now: number, dt: number) {
    const k = 1 - Math.exp(-dt * 28), G = this.game;
    const bounce = G.phase === "play" ? 14 * Math.abs(Math.sin((Math.PI * this.song * BPM) / 60)) : 0; // on the beat
    for (const i of [0, 1]) {
      const name = G.phase === "win" ? "win" : G.phase === "caught" ? "cross" : now < this.poseUntil[i] ? this.pose[i] : "rest";
      const to = poseFor(i, name), at = this.legs[i];
      const slide = (a: number[], b: number[], up: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - up - a[1]) * k];
      this.legs[i] = { hip: slide(at.hip, to.hip, 0), knee: slide(at.knee, to.knee, bounce), ankle: slide(at.ankle, to.ankle, 0) };
    }
  }

  // ---------------- drawing ----------------

  private show(name: string, t: Turned, tex: Texture = null, alpha = -1) {
    const s = this.s[name], b = t.box;
    s.on = true;
    if (tex) s.img.mainPass.baseTex = tex;
    if (alpha >= 0) s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(
      (b.x / STAGE_W) * 2 - 1, ((b.x + b.w) / STAGE_W) * 2 - 1,
      1 - ((b.y + b.h) / STAGE_H) * 2, 1 - (b.y / STAGE_H) * 2);
    // Layout angles are clockwise; a turn about +z is counterclockwise
    s.st.rotation = quat.angleAxis((-t.deg * Math.PI) / 180, new vec3(0, 0, 1));
  }

  private drawText(text: string, b: Box, h: number) {
    digitBoxes(b, text, h).forEach((o, i) => this.show("Digit" + i, still(o), DIGIT[text.charAt(i)]));
  }

  private draw(now: number) {
    const G = this.game, playing = G.phase === "play", caught = G.phase === "caught", won = G.phase === "win";
    const t = now - this.since; // only used after the round

    if (this.face && this.seen) this.show("Face", still(this.faceBox()));
    else {
      const H = FACE_HOLE;
      this.show("DrawnFace", still(box(H.cx - H.rx - 12, H.cy - H.ry - 12, H.rx * 2 + 24, H.ry * 2 + 24)));
    }
    this.show("Bg", still(ART.bg));
    if (playing || won) this.show("Party", still(ART.party), null, 0.7 + 0.3 * Math.cos((2 * Math.PI * (playing ? this.song : t) * BPM) / 60));
    this.show("Boss", still(ART.boss), caught ? TEX.boss_angry : !won && now < this.suspiciousUntil ? TEX.boss_sus : TEX.boss_read);
    this.show("Worker", still(ART.worker));
    if (playing || caught) SWEAT.forEach((b, i) => this.show("Sweat" + i, still(b)));
    for (const i of [0, 1]) {
      if (!playing || now >= this.poseUntil[i]) continue;
      const p = legParts(poseFor(i, "rest"), i);
      this.show("GhostThigh" + i, p.thigh, null, 0.2);
      this.show("GhostShin" + i, p.shin, null, 0.2);
      this.show("GhostShoe" + i, p.shoe, null, 0.2);
    }
    for (const i of [0, 1]) {
      const p = legParts(this.legs[i], i);
      this.show("Thigh" + i, p.thigh);
      this.show("Shin" + i, p.shin);
      this.show("Shoe" + i, p.shoe);
    }
    const glow = [0, 1].map((i) => playing && now < this.glowUntil[i]);
    for (const i of [0, 1]) if (glow[i]) this.show("Swoosh" + i, { box: SPARKS.swoosh[i], deg: i * 180 });
    if (glow[0] || glow[1]) SPARKS.stars.forEach((b, i) => this.show("Star" + i, still(b)));
    this.drawTable(won ? Math.min(1, t / FLIGHT_SECONDS) : 0);

    if (!won) this.drawLanes(now, caught ? 0.45 : 1);
    if (playing || caught) for (let i = 0; i < MAX_MISSES; i++) this.show("Eye" + i, still(PLAY.eyes[i]), i < G.misses ? TEX.eye_on : TEX.eye_off);
    if (playing) {
      const b = PLAY.timer, w = (b.w - 12) * Math.max(0.03, Math.min(1, 1 - G.time / ROUND_SECONDS));
      this.show("TimerBack", still(b));
      this.show("Timer", still(box(b.x + 6, b.y + 6, w, b.h - 12)));
    }
    if (G.phase === "count") {
      this.show("Circle", still(RESULT.countdown));
      this.drawText(String(G.countDigit()), RESULT.countdown, 120);
    }
    if (caught) {
      this.show("Red", still(box(0, 0, STAGE_W, STAGE_H)));
      const k = 1 + 0.12 * Math.max(0, 1 - t) * Math.sin(t * 40), b = RESULT.alert; // shakes, then stops
      this.show("Alert", still(box(b.x + (b.w * (1 - k)) / 2, b.y + (b.h * (1 - k)) / 2, b.w * k, b.h * k)));
    }
    if (won) {
      this.show("Crown", still(RESULT.crown));
      this.show("Confetti", still(box(0, 200 + 25 * Math.sin(t * 2), STAGE_W, 1720)));
      if (t < REPLAY_AFTER.win) {
        this.show("Pill", still(RESULT.score));
        this.drawText(G.score() + "%", RESULT.score, 90);
      } else {
        const up = -190; // the score moves up and leaves its place to the button
        const b = RESULT.score, a = box(b.x, b.y + up, b.w, b.h);
        this.show("Pill", still(a));
        this.drawText(G.score() + "%", a, 90);
      }
    }
    if (this.canReplay(now)) this.show("Replay", still(RESULT.replay));
  }

  private faceBox(): Box {
    const H = FACE_HOLE;
    const w = Math.max(H.ry * 2 + 30, FACE_SIZE * (this.faceZoom > 0 ? this.faceZoom : 1)); // always covers the hole
    let h = w;
    try {
      const r = this.face.getHeight() / this.face.getWidth();
      if (r > 1 && r < 3) h = w * r;
    } catch (e) { /* square */ }
    return box(H.cx - w / 2, H.cy - h / 2 - this.faceUp, w, h);
  }

  /** k = 0 in its place, 0..1 flying with one full flip, 1 = lying across. */
  private drawTable(k: number) {
    const F = FLOWN_TABLE, T = ART.table, cx = T.x + T.w / 2, cy = T.y + T.h / 2;
    const deg = k === 0 ? 0 : F.deg - 360 * (1 - k), dy = F.dy * k - 620 * Math.sin(Math.PI * k);
    for (const [name, b] of [["Table", T], ["Paper", ART.paper], ["Cup", ART.cup]] as [string, Box][])
      this.show(name, turn(b, cx, cy, deg, F.dx * k, dy));
  }

  private drawLanes(now: number, alpha: number) {
    const G = this.game, lanes = [PLAY.laneLeft, PLAY.laneRight], pads = [PLAY.padLeft, PLAY.padRight], size = PLAY.noteSize;
    this.show("LaneL", still(lanes[0]), null, alpha);
    this.show("LaneR", still(lanes[1]), null, alpha);
    for (const i of [0, 1]) {
      const glow = now < this.glowUntil[i];
      if (glow && G.phase === "play") this.show("LaneGlow" + i, still(SPARKS.laneGlow[i]));
      this.show("Pad" + i, still(pads[i]), i ? (glow ? TEX.pad_r_hit : TEX.pad_r) : glow ? TEX.pad_l_hit : TEX.pad_l, alpha);
    }
    if (G.phase !== "play" && G.phase !== "caught") return;
    const x = lanes.map((l) => l.x + l.w / 2);
    let slot = 0;
    for (const n of G.notes) {
      const left = n.t - this.song;
      if (n.state !== "open" || left > TRAVEL_SECONDS || slot >= MAX_NOTES) continue;
      const y = PLAY.hitY - (left / TRAVEL_SECONDS) * (PLAY.hitY - PLAY.noteStartY);
      if (n.lane === 2) this.show("PairLine" + slot, still(box(x[0] + size / 2, y - 5, x[1] - x[0] - size, 10)), null, alpha);
      for (const k of [0, 1])
        if (n.need[k]) // a double note keeps only the side that is still missing
          this.show("Note" + slot + "_" + k, still(box(x[k] - size / 2, y - size / 2, size, size)),
            n.lane === 2 ? (k ? TEX.note_pair_r : TEX.note_pair_l) : k ? TEX.note_r : TEX.note_l, alpha);
      slot++;
    }
  }

  // ---------------- input ----------------

  private canReplay(now: number): boolean {
    const p = this.game.phase;
    return (p === "caught" || p === "win") && now - this.since >= REPLAY_AFTER[p];
  }

  private onTouch(e: TouchStartEvent) {
    const p = e.getTouchPosition(); // 0..1 from the top-left -> stage design pixels
    const x = (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W;
    const y = (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H;
    const G = this.game;
    if (G.phase === "wait") this.start(); // no face in the camera: the drawn worker plays
    else if (G.phase === "caught" || G.phase === "win") {
      if (this.canReplay(getTime()) && inside(RESULT.replay, x, y)) {
        this.play("tick");
        this.start();
      }
    } else {
      const side = sideAt(x, y);
      if (side >= 0) this.press(side);
    }
  }

  private press(side: number) {
    const now = getTime(), r = this.game.press(side, this.song);
    const others = POSES.filter((n) => n !== this.pose[side]);
    this.pose[side] = others[Math.floor(Math.random() * others.length)];
    this.poseUntil[side] = now + POSE_SECONDS;
    if (r.good) this.glowUntil[side] = now + GLOW_SECONDS;
    this.react(r.sounds);
  }
}
