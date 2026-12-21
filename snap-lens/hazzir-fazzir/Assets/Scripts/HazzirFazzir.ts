// HazzirFazzir.ts — "حزّر فزّر": 10 Arabic riddles, 4 choices each, tap to answer.
//
// Screens:
//   1) start   : card "حزّر فزّر" + button "ابدأ التحدي"
//   2) question: score + "سؤال ٣ من ١٠" + timer bar + riddle card + 4 answer buttons (2x2).
//                Tap = answer. Right turns green, wrong turns red and the right one shows green.
//                15 s per riddle; time up counts as wrong.
//   3) result  : "٧ من ١٠" + a rank picture + "العب مرة ثانية".
// The camera stays visible between the cards, so the player's face is in the snap.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font : HazzirTajawal-ExtraBold.ttf
// Pictures and sounds are loaded by the script with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.

import { toVisual } from "./ArabicText";
import { Box, GAME, RESULT, START, STAGE_H, STAGE_W, inside } from "./Layout";
import { Question, arNum, makeRound, progressLabel, rankFor, scoreLabel } from "./Quiz";
import { RANKS, ROUND_SIZE, SECONDS_PER_RIDDLE } from "./RiddleData";

// ---------------- assets (loaded by path, no Inspector slots) ----------------

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ HazzirFazzir: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  start: load(() => requireAsset("../Textures/start.png"), "start.png") as Texture,
  startBtn: load(() => requireAsset("../Textures/start_btn.png"), "start_btn.png") as Texture,
  hud: load(() => requireAsset("../Textures/hud.png"), "hud.png") as Texture,
  white: load(() => requireAsset("../Textures/white.png"), "white.png") as Texture,
  card: load(() => requireAsset("../Textures/card.png"), "card.png") as Texture,
  ans: load(() => requireAsset("../Textures/ans.png"), "ans.png") as Texture,
  ansOk: load(() => requireAsset("../Textures/ans_ok.png"), "ans_ok.png") as Texture,
  ansBad: load(() => requireAsset("../Textures/ans_bad.png"), "ans_bad.png") as Texture,
  fbOk: load(() => requireAsset("../Textures/fb_ok.png"), "fb_ok.png") as Texture,
  fbBad: load(() => requireAsset("../Textures/fb_bad.png"), "fb_bad.png") as Texture,
  fbTime: load(() => requireAsset("../Textures/fb_time.png"), "fb_time.png") as Texture,
  result: load(() => requireAsset("../Textures/result.png"), "result.png") as Texture,
  againBtn: load(() => requireAsset("../Textures/again_btn.png"), "again_btn.png") as Texture,
};

// one picture per rank, same order as RANKS in RiddleData.ts
const RANK_TEX: Texture[] = [
  load(() => requireAsset("../Textures/rank_r0.png"), "rank_r0.png"),
  load(() => requireAsset("../Textures/rank_r1.png"), "rank_r1.png"),
  load(() => requireAsset("../Textures/rank_r2.png"), "rank_r2.png"),
  load(() => requireAsset("../Textures/rank_r3.png"), "rank_r3.png"),
  load(() => requireAsset("../Textures/rank_r4.png"), "rank_r4.png"),
];

const SND: { [k: string]: AudioTrackAsset } = {
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
  right: load(() => requireAsset("../Audio/right.wav"), "right.wav"),
  wrong: load(() => requireAsset("../Audio/wrong.wav"), "wrong.wav"),
  tick: load(() => requireAsset("../Audio/tick.wav"), "tick.wav"),
  end: load(() => requireAsset("../Audio/end.wav"), "end.wav"),
};

// ---------------- helpers ----------------

const INK = "#1D2B3A";
const WHITE = "#FFFFFF";
const YELLOW = "#FFC93C";
const RED = "#E5484D";
const PX_TO_SIZE = 0.8; // design pixels -> Lens text size (fine-tune with Text Scale)
const REVEAL_SECONDS = 1.4;
const WARN_SECONDS = 5;

type Screen = "start" | "question" | "result";
interface Anim { t0: number; dur: number; step: (p: number) => void; done?: () => void; }

function hex(c: string, alpha = 1): vec4 {
  const n = parseInt(c.replace("#", ""), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha);
}

function easeOutBack(p: number): number {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

@component
export class HazzirFazzir extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط العربي: HazzirTajawal-ExtraBold")
  font: Font;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("تكبير/تصغير نص الألغاز والاختيارات")
  textScale: number = 1.0;

  @input
  @hint("الصوت (0 = بدون صوت)")
  volume: number = 0.9;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stageRect = { hw: 1, hh: 1 };

  private groups: { [k: string]: SceneObject } = {};
  private questionCard: SceneObject;
  private questionText: Text;
  private progressText: Text;
  private scoreText: Text;
  private timerFill: Image;
  private answerImgs: Image[] = [];
  private answerTexts: Text[] = [];
  private feedback: Image;
  private resultScore: Text;
  private rankImg: Image;
  private sounds: { [k: string]: AudioComponent } = {};

  private screen: Screen = "start";
  private round: Question[] = [];
  private seen: { [id: number]: boolean } = {};
  private index = 0;
  private score = 0;
  private qStart = 0;
  private revealing = false;
  private revealEnds = 0;
  private lastTick = -1;
  private anims: Anim[] = [];

  onAwake() {
    if (!this.ui || !this.font) {
      print("❌ HazzirFazzir: لازم تحط Ui و Font في الـ Inspector");
      return;
    }
    this.template = this.ui.getComponent("Component.Image") as Image;
    if (!this.template) {
      print("❌ HazzirFazzir: خانة Ui لازم تكون Screen Image");
      return;
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }

    this.build();
    this.buildAudio();
    try { this.template.enabled = false; } catch (e) { /* stays visible: give it a transparent texture */ }
    this.layoutStage();
    this.show("start");
    this.popIn(this.groups["start"], 0);

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));
  }

  // ---------------- building ----------------

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "HazzirStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;
    for (const g of ["start", "question", "result"]) {
      this.groups[g] = this.makeObject(stage, "Screen_" + g);
    }

    // start
    const s = this.groups["start"];
    this.makeImage(s, "StartCard", START.card, TEX.start);
    this.makeImage(s, "StartButton", START.button, TEX.startBtn);

    // question
    const g = this.groups["question"];
    this.makeImage(g, "Hud", GAME.hud, TEX.hud);
    this.progressText = this.makeText(g, "Progress", GAME.progress, 40, INK);
    this.scoreText = this.makeText(g, "Score", GAME.score, 50, INK);
    const track = this.makeImage(g, "TimerTrack", GAME.timerTrack, TEX.white);
    track.mainPass.baseColor = hex(WHITE, 0.45);
    this.timerFill = this.makeImage(g, "TimerFill", GAME.timerTrack, TEX.white);
    this.timerFill.mainPass.baseColor = hex(YELLOW);
    // card and buttons sit in a holder the size of their box, so they pop from their own centre
    this.questionCard = this.makeObject(g, "QuestionCard");
    this.place(this.questionCard, GAME.card);
    this.makeImage(this.questionCard, "Card", GAME.card, TEX.card, GAME.card);
    this.questionText = this.makeText(this.questionCard, "Question", GAME.question, 68, INK, GAME.card);
    GAME.answers.forEach((b, i) => {
      const holder = this.makeObject(g, "Answer" + i);
      this.place(holder, b);
      this.answerImgs.push(this.makeImage(holder, "Button", b, TEX.ans, b));
      this.answerTexts.push(this.makeText(holder, "Label", GAME.answerText(b), 54, INK, b));
    });
    this.feedback = this.makeImage(g, "Feedback", GAME.feedback, TEX.fbOk);
    this.feedback.getSceneObject().enabled = false;

    // result
    const r = this.groups["result"];
    this.makeImage(r, "ResultCard", RESULT.card, TEX.result);
    this.resultScore = this.makeText(r, "ResultScore", RESULT.score, 150, INK);
    this.rankImg = this.makeImage(r, "Rank", RESULT.rank, RANK_TEX[0]);
    this.makeImage(r, "AgainButton", RESULT.button, TEX.againBtn);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("HazzirAudio");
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
    if (!c || this.volume <= 0) return;
    try {
      if (c.isPlaying()) c.stop(false);
      c.volume = Math.min(1, this.volume);
      c.play(1);
    } catch (e) {
      print("⚠️ HazzirFazzir audio: " + e);
    }
  }

  private makeObject(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    if (parent) o.setParent(parent);
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  /**
   * Box in stage design pixels -> anchors inside its parent.
   * The parent is the full stage, or (when `within` is given) an object placed at `within`.
   */
  private place(o: SceneObject, b: Box, within: Box = null) {
    const st = o.getComponent("Component.ScreenTransform") as ScreenTransform;
    const P = within || { x: 0, y: 0, w: STAGE_W, h: STAGE_H };
    const l = ((b.x - P.x) / P.w) * 2 - 1;
    const r = ((b.x + b.w - P.x) / P.w) * 2 - 1;
    const t = 1 - ((b.y - P.y) / P.h) * 2;
    const bot = 1 - ((b.y + b.h - P.y) / P.h) * 2;
    st.anchors = Rect.create(l, r, bot, t);
    st.offsets = Rect.create(0, 0, 0, 0);
  }

  private makeImage(parent: SceneObject, name: string, b: Box, tex: Texture, within: Box = null): Image {
    const o = this.makeObject(parent, name);
    this.place(o, b, within);
    const img = o.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    return img;
  }

  private makeText(parent: SceneObject, name: string, b: Box, px: number, color: string, within: Box = null): Text {
    const o = this.makeObject(parent, name);
    this.place(o, b, within);
    const t = o.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.size = px * PX_TO_SIZE * (this.textScale > 0 ? this.textScale : 1);
    t.textFill.color = hex(color);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    return t;
  }

  /** lineChars: where to wrap in Arabic Fallback mode (0 = never). */
  private setText(t: Text, value: string, lineChars: number) {
    t.text = this.arabicFallback ? toVisual(value, lineChars) : value;
  }

  // ---------------- layout & frame loop ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    if (!this.cam) {
      let o = this.ui;
      while (o && !this.cam) {
        this.cam = o.getComponent("Component.Camera") as Camera;
        o = o.getParent();
      }
    }
    const aspect = this.cam ? this.cam.aspect : 9 / 16; // width / height
    const want = STAGE_W / STAGE_H;
    let hw = 1, hh = 1;
    if (aspect < want) hh = aspect / want; // taller screen: full width, bands top & bottom
    else hw = want / aspect; // wider screen: full height
    this.stageRect = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
  }

  private update() {
    if (!this.stageST) return;
    this.layoutStage();
    const now = getTime();

    const left: Anim[] = [];
    for (const a of this.anims) {
      const p = Math.min(1, Math.max(0, (now - a.t0) / a.dur));
      if (now >= a.t0) a.step(p);
      if (p < 1) left.push(a);
      else if (a.done) a.done();
    }
    this.anims = left;

    if (this.screen !== "question") return;
    if (this.revealing) {
      if (now >= this.revealEnds) this.next();
      return;
    }
    const remain = Math.max(0, SECONDS_PER_RIDDLE - (now - this.qStart));
    const f = remain / SECONDS_PER_RIDDLE;
    const tb = GAME.timerTrack;
    this.place(this.timerFill.getSceneObject(), { x: tb.x + tb.w * (1 - f), y: tb.y, w: tb.w * f, h: tb.h });
    this.timerFill.mainPass.baseColor = hex(remain <= WARN_SECONDS ? RED : YELLOW);
    const sec = Math.ceil(remain);
    if (remain <= 3 && remain > 0 && sec !== this.lastTick) {
      this.lastTick = sec;
      this.play("tick");
    }
    if (remain <= 0) this.reveal(-1);
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    // tap position: 0..1 from the top-left of the screen -> stage design pixels
    const p = e.getTapPosition();
    const lx = (p.x * 2 - 1) / this.stageRect.hw;
    const ly = (1 - p.y * 2) / this.stageRect.hh;
    const x = ((lx + 1) / 2) * STAGE_W;
    const y = ((1 - ly) / 2) * STAGE_H;

    if (this.screen === "start" && inside(START.button, x, y)) {
      this.play("tap");
      this.startRound();
    } else if (this.screen === "result" && inside(RESULT.button, x, y)) {
      this.play("tap");
      this.startRound();
    } else if (this.screen === "question" && !this.revealing) {
      for (let i = 0; i < GAME.answers.length; i++) {
        if (inside(GAME.answers[i], x, y)) {
          this.reveal(i);
          return;
        }
      }
    }
  }

  // ---------------- game ----------------

  private show(s: Screen) {
    this.screen = s;
    for (const k in this.groups) this.groups[k].enabled = k === s;
  }

  private startRound() {
    this.round = makeRound(Math.random, this.seen);
    this.index = 0;
    this.score = 0;
    this.show("question");
    this.showQuestion();
  }

  private showQuestion() {
    const q = this.round[this.index];
    this.revealing = false;
    this.lastTick = -1;
    this.qStart = getTime();
    this.feedback.getSceneObject().enabled = false;
    this.setText(this.progressText, progressLabel(this.index), 0);
    this.setText(this.scoreText, arNum(this.score), 0);
    this.setText(this.questionText, q.q, 20);
    for (let i = 0; i < 4; i++) {
      this.answerImgs[i].mainPass.baseTex = TEX.ans;
      this.answerTexts[i].textFill.color = hex(INK);
      this.setText(this.answerTexts[i], q.options[i], 12);
    }
    this.popIn(this.questionCard, 0);
    for (let i = 0; i < 4; i++) this.popIn(this.answerImgs[i].getSceneObject().getParent(), 0.08 + i * 0.06);
  }

  /** picked = button index, or -1 when time ran out. */
  private reveal(picked: number) {
    const q = this.round[this.index];
    this.revealing = true;
    this.revealEnds = getTime() + REVEAL_SECONDS;
    const right = picked === q.correct;
    if (right) this.score++;
    this.setText(this.scoreText, arNum(this.score), 0);

    for (let i = 0; i < 4; i++) {
      if (i === q.correct) {
        this.answerImgs[i].mainPass.baseTex = TEX.ansOk;
        this.answerTexts[i].textFill.color = hex(WHITE);
      } else if (i === picked) {
        this.answerImgs[i].mainPass.baseTex = TEX.ansBad;
        this.answerTexts[i].textFill.color = hex(WHITE);
      }
    }
    if (picked >= 0) this.popIn(this.answerImgs[picked].getSceneObject().getParent(), 0, 0.85);
    this.feedback.mainPass.baseTex = right ? TEX.fbOk : picked < 0 ? TEX.fbTime : TEX.fbBad;
    this.feedback.getSceneObject().enabled = true;
    this.popIn(this.feedback.getSceneObject(), 0);
    this.play(right ? "right" : "wrong");
  }

  private next() {
    this.index++;
    if (this.index < ROUND_SIZE && this.index < this.round.length) {
      this.showQuestion();
      return;
    }
    const rank = rankFor(this.score);
    this.setText(this.resultScore, scoreLabel(this.score), 0);
    const ri = RANKS.indexOf(rank);
    if (RANK_TEX[ri]) this.rankImg.mainPass.baseTex = RANK_TEX[ri];
    this.show("result");
    this.popIn(this.groups["result"], 0);
    this.play("end");
  }

  // ---------------- animation ----------------

  /** Grows an object from small to full size with a little bounce. */
  private popIn(o: SceneObject, delay: number, from = 0.55) {
    const st = o.getComponent("Component.ScreenTransform") as ScreenTransform;
    try { st.scale = new vec3(from, from, 1); } catch (e) { return; }
    this.anims.push({
      t0: getTime() + delay, dur: 0.4,
      step: (p) => {
        const s = from + (1 - from) * easeOutBack(p);
        try { st.scale = new vec3(s, s, 1); } catch (e) { /* no scale: just appear */ }
      },
    });
  }
}
