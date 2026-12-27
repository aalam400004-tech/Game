// CupToss.ts — Cup Toss Duel: drag, let go, and the ball flies into pots with faces. In turns with a friend, by sending the Snap back and forth, or alone for a record. No words.
//
// Inspector (3 slots, and a checkbox that stays off):
//   Ui     : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Head   : a Head Binding under the Camera Object. Only for the winner's crown.
//   Turns  : Snap's Turn Based component (Asset Library). Without it, or when it fails, two players share this phone.
//   Numbers: for testing only, writes what is going on on the screen.
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio. Their list stays in this file (in a file of its own they were missing on the phone).
// The drag, the path, the landing and the match: Rules.ts. Snap's turns: Turns.ts. Places: Layout.ts. The head: Face.ts.

import { Face, faceOf, towards, turned } from "./Face";
import { ALONE, ARROWS, BOX, BUTTON, CALL, CROWN, DIGIT, FRIENDS, HINT_DRAG, HUD, LIFE_BALL, LIVES_X, MARK_BALL, MARKS, MARKS_Y, MARKS_Y_END, PARTY, PERSON_X, RECORD, RECORD_CROWN, SMALL_X, SOLO_BAR, SOLO_SCORE, TABLE, TOUCH } from "./Layout";
import { aim, ALL, bounce, caught, count, dots, DRAW, flight, HAND, Landing, LIVES, Match, MatchData, opening, PLAYING, Point, pop, POTS, Solo, SPOTS, THROWS, TIME } from "./Rules";
import { Turns } from "./Turns";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ CupToss: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
  alone: load(() => requireAsset("../Textures/alone.png"), "alone.png") as Texture,
  arrow: load(() => requireAsset("../Textures/arrow.png"), "arrow.png") as Texture,
  ball: load(() => requireAsset("../Textures/ball.png"), "ball.png") as Texture,
  crown: load(() => requireAsset("../Textures/crown.png"), "crown.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  finger: load(() => requireAsset("../Textures/finger.png"), "finger.png") as Texture,
  friends: load(() => requireAsset("../Textures/friends.png"), "friends.png") as Texture,
  life_gone: load(() => requireAsset("../Textures/life_gone.png"), "life_gone.png") as Texture,
  mark_hit: load(() => requireAsset("../Textures/mark_hit.png"), "mark_hit.png") as Texture,
  mark_miss: load(() => requireAsset("../Textures/mark_miss.png"), "mark_miss.png") as Texture,
  num_0: load(() => requireAsset("../Textures/num_0.png"), "num_0.png") as Texture,
  num_1: load(() => requireAsset("../Textures/num_1.png"), "num_1.png") as Texture,
  num_2: load(() => requireAsset("../Textures/num_2.png"), "num_2.png") as Texture,
  num_3: load(() => requireAsset("../Textures/num_3.png"), "num_3.png") as Texture,
  num_4: load(() => requireAsset("../Textures/num_4.png"), "num_4.png") as Texture,
  num_5: load(() => requireAsset("../Textures/num_5.png"), "num_5.png") as Texture,
  num_6: load(() => requireAsset("../Textures/num_6.png"), "num_6.png") as Texture,
  num_7: load(() => requireAsset("../Textures/num_7.png"), "num_7.png") as Texture,
  num_8: load(() => requireAsset("../Textures/num_8.png"), "num_8.png") as Texture,
  num_9: load(() => requireAsset("../Textures/num_9.png"), "num_9.png") as Texture,
  paper_1: load(() => requireAsset("../Textures/paper_1.png"), "paper_1.png") as Texture,
  paper_2: load(() => requireAsset("../Textures/paper_2.png"), "paper_2.png") as Texture,
  paper_3: load(() => requireAsset("../Textures/paper_3.png"), "paper_3.png") as Texture,
  paper_4: load(() => requireAsset("../Textures/paper_4.png"), "paper_4.png") as Texture,
  pass: load(() => requireAsset("../Textures/pass.png"), "pass.png") as Texture,
  person: load(() => requireAsset("../Textures/person.png"), "person.png") as Texture,
  pot_a_happy: load(() => requireAsset("../Textures/pot_a_happy.png"), "pot_a_happy.png") as Texture,
  pot_a_ok: load(() => requireAsset("../Textures/pot_a_ok.png"), "pot_a_ok.png") as Texture,
  pot_a_scared: load(() => requireAsset("../Textures/pot_a_scared.png"), "pot_a_scared.png") as Texture,
  pot_b_happy: load(() => requireAsset("../Textures/pot_b_happy.png"), "pot_b_happy.png") as Texture,
  pot_b_ok: load(() => requireAsset("../Textures/pot_b_ok.png"), "pot_b_ok.png") as Texture,
  pot_b_scared: load(() => requireAsset("../Textures/pot_b_scared.png"), "pot_b_scared.png") as Texture,
  rays: load(() => requireAsset("../Textures/rays.png"), "rays.png") as Texture,
  send: load(() => requireAsset("../Textures/send.png"), "send.png") as Texture,
  side_a: load(() => requireAsset("../Textures/side_a.png"), "side_a.png") as Texture,
  side_b: load(() => requireAsset("../Textures/side_b.png"), "side_b.png") as Texture,
  side_off: load(() => requireAsset("../Textures/side_off.png"), "side_off.png") as Texture,
  skip: load(() => requireAsset("../Textures/skip.png"), "skip.png") as Texture,
  small_a: load(() => requireAsset("../Textures/small_a.png"), "small_a.png") as Texture,
  small_b: load(() => requireAsset("../Textures/small_b.png"), "small_b.png") as Texture,
  small_gone: load(() => requireAsset("../Textures/small_gone.png"), "small_gone.png") as Texture,
  solo_bar: load(() => requireAsset("../Textures/solo_bar.png"), "solo_bar.png") as Texture,
  spark: load(() => requireAsset("../Textures/spark.png"), "spark.png") as Texture,
  table: load(() => requireAsset("../Textures/table.png"), "table.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  draw: load(() => requireAsset("../Audio/draw.wav"), "draw.wav"),
  hit_1: load(() => requireAsset("../Audio/hit_1.wav"), "hit_1.wav"),
  hit_2: load(() => requireAsset("../Audio/hit_2.wav"), "hit_2.wav"),
  hit_3: load(() => requireAsset("../Audio/hit_3.wav"), "hit_3.wav"),
  lose: load(() => requireAsset("../Audio/lose.wav"), "lose.wav"),
  miss: load(() => requireAsset("../Audio/miss.wav"), "miss.wav"),
  record: load(() => requireAsset("../Audio/record.wav"), "record.wav"),
  refill: load(() => requireAsset("../Audio/refill.wav"), "refill.wav"),
  rim: load(() => requireAsset("../Audio/rim.wav"), "rim.wav"),
  send: load(() => requireAsset("../Audio/send.wav"), "send.wav"),
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
  throw: load(() => requireAsset("../Audio/throw.wav"), "throw.wav"),
  win: load(() => requireAsset("../Audio/win.wav"), "win.wav"),
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; }
/**
 * wait: Snap has not said yet whether a friend sent a turn. choose: the two buttons. replay: what the friend did.
 * hold, fly, after: a throw. turnEnd: the button that ends the turn. sent: the picture that is sent. end: the match is decided. result: the score alone.
 */
type State = "wait" | "choose" | "replay" | "hold" | "fly" | "after" | "turnEnd" | "sent" | "end" | "result";

const STAGE_W = 1080;
const STAGE_H = 1920;
const TEAM = ["a", "b"];
const WAIT = 2.5; // seconds for Snap to say whether a friend sent a turn
const FAST = 1.35, LEAD = 0.7; // the replay: its speed, and seconds before its first throw
const REFILL = 0.4; // seconds until the next ball is in the hand
const DRAWN = 0.2; // seconds the picture that is sent stands before Snapchat takes it
const RETURN = 5; // seconds after which a player who is still here gets the button again: the Snap was not sent
const TRIES = 3; // sends of the first turn without a word from Turn Based, then the two go on with this phone
const GRACE = 0.3; // a face lost for a moment stays where it was
const LATE = 1; // seconds into the end until its button
const CROWN_WIDE = 168; // the crown itself inside its picture
const PAPERS = 34;
const SPARKS = [[-82, -44, 0.72], [88, -40, 0.85], [0, -96, 0.6]];
const BEST = "cup-toss-best";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => { u = clamp(u); return u * u * (3 - 2 * u); };
const inside = (p: Point, at: number[]) => Math.hypot(p.x - at[0], p.y - at[1]) <= TOUCH;

@component
export class CupToss extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input("Component.ScriptComponent")
  @allowUndefined
  @hint("مكوّن Turn Based من Asset Library")
  turns: ScriptComponent;

  @input
  @hint("للتجربة بس: يكتب حالة اللعبة على الشاشة")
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

  private seen = false;
  private marks: number[][] = [];
  private marksAt = -9;
  private face: Face = null;
  private faceAt = -9;

  private link: Turns;
  private samePhone = false; // two players hand this phone to each other
  private sends = 0; // how often this turn was given to Snapchat
  private given = false; // Snapchat was asked to take the picture that stands now
  private ended = false; // Turn Based said that this turn is over
  private playedAt = -1; // the turn count this player has already answered
  private decided = false; // match.end() was called for this turn

  private match = new Match();
  private solo: Solo = null; // playing alone when it is there
  private me = 0; // whose side is on the left
  private thrown = [0, 0]; // throws of each player so far, for the dots
  private thrownAlone = 0;
  private hits: boolean[] = []; // of the turn on the screen
  private streak = 0;
  private replay: { target: Point; landing: Landing; standing: number }[] = [];
  private step = 0; // throw of the replay
  private best = false; // a new record

  private state: State = "wait";
  private since = 0; // seconds in this state
  private time = 0;
  private finger: { id: number; from: Point; now: Point } = null;
  private target: Point = null;
  private landing: Landing = null;
  private landed = 9; // seconds since the last landing
  private setAt = 0; // when these pots came
  private taught = false;
  private last = -1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.head) {
      print("❌ CupToss: حط Screen Image في خانة Ui، و Head Binding (تحت Camera Object) في خانة Head");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    this.build();
    this.buildAudio();
    if (this.numbers) this.buildLabel();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.blockTouches(false);

    this.link = new Turns(this.turns, (d) => this.opened(d), () => (this.ended = true), () => this.failed());
    this.createEvent("OnStartEvent").bind(() => this.link.listen());
    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.touch(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.drag(e));
    this.createEvent("TouchEndEvent").bind((e) => this.release(e));
    this.createEvent("FaceFoundEvent").bind(() => (this.seen = true));
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((points: vec2[]) => { // 93 points, 0..1 from the top left. They may also come with nobody there
      this.marks = points.map((p) => this.toStage(p));
      this.marksAt = getTime();
    });
  }

  /** A drag belongs to the game. Between games swipes go to Snapchat. A double tap never flips the camera. */
  private blockTouches(ours: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", !ours);
    } catch (e) {
      print("⚠️ CupToss touch: " + e);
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

  private sprite(name: string) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name);
    const img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (TEX.dot) img.mainPass.baseTex = TEX.dot;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false };
  }

  /** Everything on the screen, back to front. */
  private build() {
    this.stageST = this.makeObject(this.ui.getParent(), "CupStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    const many = (name: string, n: number) => Array.from({ length: n }, (_, i) => name + i);
    for (const n of ["Table", ...many("Pot", POTS), ...many("Arrow", 2), ...many("Dot", dots(0).length), "Rays", "Ball", ...many("Spark", SPARKS.length), ...many("Side", 2), ...many("Person", 2), ...many("Small", 2 * POTS), "SoloBar", ...many("Life", LIVES), ...many("Mark", THROWS), ...many("Digit", 4), "Alone", "Friends", "Button", "Finger", ...many("Paper", PAPERS), "Crown"]) this.sprite(n);
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("CupAudio");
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
      const c = this.sounds[k];
      if (!c) return;
      if (c.isPlaying()) c.stop(false);
      c.play(1);
    } catch (e) {
      print("⚠️ CupToss audio: " + e);
    }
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

  // ---------------- turns ----------------

  private enter(state: State) {
    this.state = state;
    this.since = 0;
    this.finger = null;
    this.blockTouches(state === "hold" || state === "fly" || state === "after");
  }

  /** Snap says a turn begins: with the friend's match, or with nothing for a new game. Never in the middle of a game, but on a slow phone also after a button, until the first ball. */
  private opened(d: MatchData | null) {
    const untouched = this.state === "hold" && !this.thrown[0] && !this.thrown[1] && !this.thrownAlone;
    const idle = this.state === "wait" || this.state === "choose" || (d && untouched) || (this.sends > 0 && this.link.count > this.playedAt);
    if (!idle) {
      if (!d && this.link.works && !this.sends && !this.thrown[1]) this.samePhone = false; // late, but it works: the first turn can still be sent
      return;
    }
    if (!d) return this.enter("choose");
    this.solo = null;
    this.samePhone = false;
    this.match = Match.from(d);
    const thrower = this.match.result === PLAYING ? 1 - this.match.turn : this.match.turn;
    this.me = 1 - thrower;
    this.thrown = this.link.count >= 2 ? [2, 2] : [2, 0]; // the way is shown whole for a player's first two throws
    this.sends = 0;
    this.replay = this.match.replay();
    this.step = 0;
    this.streak = 0;
    this.setAt = this.time;
    this.landed = 9;
    this.enter("replay");
  }

  /** Turn Based said no. In the first turn the two go on with this phone from the same place. Later the friend is far away: first the button again. */
  private failed() {
    if (this.link.count <= 0 || this.sends > 1) this.samePhone = true;
    if (this.state === "wait") this.enter("choose");
    else if (this.state === "sent") this.back();
  }

  /** From the picture that is sent to the button again. */
  private back() {
    if (this.sends >= TRIES && !this.ended && this.link.count <= 0) this.samePhone = true;
    this.enter(this.match.result === PLAYING ? "turnEnd" : "end");
    this.since = LATE; // no second party
  }

  private newMatch() {
    this.solo = null;
    this.match = new Match();
    this.begin();
  }

  /** The player whose turn it is begins to throw. */
  private begin() {
    this.match.begin();
    this.me = this.match.turn;
    this.fresh();
    this.sends = 0;
    this.ended = false;
    this.decided = false;
    this.hits = [];
    this.enter("hold");
  }

  /** New pots, and nothing left of the throws before. */
  private fresh() {
    this.setAt = this.time;
    this.landing = null;
    this.landed = 9;
    this.streak = 0;
  }

  private newSolo() {
    this.solo = new Solo();
    this.fresh();
    this.enter("hold");
  }

  /** The last throw of a turn is over. */
  private turnOver() {
    const after = Match.from(this.match.data);
    after.end();
    if (after.result === PLAYING) return this.enter("turnEnd");
    this.match.end();
    this.decided = true;
    this.showEnd();
  }

  private showEnd() {
    this.setAt = this.time;
    this.enter("end");
    this.play(this.match.result === DRAW ? "draw" : this.match.result === this.me ? "win" : "lose");
  }

  /** Whether this player threw last: that one sends the end to the friend, the friend plays again. */
  private get mustSend(): boolean { return !this.samePhone && this.decided; }

  /** The button in the middle, by what is on the screen. */
  private press() {
    if (this.state === "replay") return this.replayOver();
    if (this.state === "result") { this.play("tap"); return this.newSolo(); }
    if (this.state === "turnEnd" && this.samePhone) {
      this.play("tap");
      if (!this.decided) this.match.end();
      return this.begin();
    }
    if (this.state === "end" && !this.mustSend) {
      this.play("tap");
      if (this.samePhone) return this.newMatch();
      return this.enter("choose");
    }
    this.play("send");
    this.given = false;
    this.enter("sent");
  }

  /** The clean picture has been drawn: now Snapchat may take it. */
  private give() {
    this.given = true;
    if (!this.decided) { this.match.end(); this.decided = true; }
    this.playedAt = this.link.count;
    this.sends++;
    this.link.send(this.match.data, this.match.result !== PLAYING);
  }

  private replayOver() {
    if (this.match.result !== PLAYING) { this.decided = false; return this.showEnd(); }
    this.begin();
  }

  // ---------------- the throw ----------------

  private touch(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition()), p = { x, y };
    switch (this.state) {
      case "choose":
        if (inside(p, ALONE)) { this.play("tap"); this.newSolo(); }
        else if (inside(p, FRIENDS)) {
          this.play("tap");
          this.samePhone = !this.link.works || this.link.count < 0;
          this.newMatch();
        }
        return;
      case "replay": case "turnEnd": case "end": case "result":
        if (this.since > this.buttonAt() + 0.15 && inside(p, BUTTON)) this.press();
        return;
      case "after":
        if (this.since > REFILL && this.more) this.next(); // the next ball is in the hand: no need to wait
    }
    if (this.state !== "hold" || Math.hypot(x - HAND.x, y - HAND.y) > HAND.reach) return;
    this.finger = { id: e.getTouchId(), from: p, now: p }; // also when the end of the touch before never came
  }

  private drag(e: TouchMoveEvent) {
    if (!this.finger || e.getTouchId() !== this.finger.id) return;
    const [x, y] = this.toStage(e.getTouchPosition());
    this.finger.now = { x, y };
  }

  private release(e: TouchEndEvent) {
    if (!this.finger || e.getTouchId() !== this.finger.id) return;
    const target = aim(this.finger.from, this.finger.now);
    this.finger = null;
    if (!target) return;
    this.target = target;
    this.taught = true;
    if (this.solo) this.thrownAlone++; else this.thrown[this.me]++;
    this.enter("fly");
    this.play("throw");
  }

  /** The player still has a ball. */
  private get more(): boolean { return this.solo ? !this.solo.done : !this.match.turnDone; }

  private arrive() {
    this.show(this.solo ? this.solo.toss(this.target) : this.match.toss(this.target));
    this.hits.push(this.landing.kind === "hit");
    this.enter("after");
  }

  /** A ball has landed, thrown now or by the friend before. */
  private show(l: Landing) {
    this.landing = l;
    this.landed = 0;
    this.streak = l.kind === "hit" ? this.streak + 1 : 0;
    this.play(l.kind === "hit" ? "hit_" + Math.min(3, this.streak) : l.kind);
  }

  /** The throw is over. */
  private next() {
    if (this.solo) {
      if (this.solo.done) return this.soloOver();
      if (this.solo.refill()) { this.setAt = this.time; this.play("refill"); }
    } else if (this.match.turnDone) return this.turnOver();
    this.enter("hold");
  }

  private soloOver() {
    let best = 0;
    try {
      const store = global.persistentStorageSystem.store;
      best = store.getInt(BEST);
      if (this.solo.score > best) store.putInt(BEST, this.solo.score);
    } catch (e) {
      print("⚠️ CupToss store: " + e);
    }
    this.best = this.solo.score > best;
    this.enter("result");
    this.play(this.best ? "record" : "lose");
  }

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.time += dt;
    this.since += dt;
    this.landed += dt;
    this.layoutStage();
    this.watchFace(now, dt);
    if (this.solo && this.state !== "result") this.solo.step(dt);
    if (this.state === "wait" && this.since > WAIT) this.enter("choose");
    else if (this.state === "replay") this.runReplay();
    else if (this.state === "fly" && this.since >= TIME.flight) this.arrive();
    else if (this.state === "after" && this.since >= (this.landing.kind === "hit" ? TIME.afterHit : TIME.afterMiss)) this.next();
    else if (this.state === "sent" && this.since > DRAWN && !this.given) this.give();
    else if (this.state === "sent" && this.since > RETURN) this.back();

    for (const k in this.sprites) this.sprites[k].on = false;
    this.draw();
    if (this.label) this.writeNumbers(dt);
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

  /** since counts from the moment the friend's throw leaves the hand; the first one waits a little. */
  private runReplay() {
    const r = this.replay[this.step], t = (this.since - (this.step ? 0 : LEAD)) * FAST;
    if (!r) return this.replayOver();
    if (t < 0) return;
    if (this.target !== r.target) { this.target = r.target; this.landing = null; this.play("throw"); }
    if (t >= TIME.flight && !this.landing) this.show(r.landing);
    if (t < TIME.flight + (r.landing.kind === "hit" ? TIME.afterHit : TIME.afterMiss)) return;
    this.step++;
    this.since = 0;
    this.landing = null;
    if (this.step >= this.replay.length) this.replayOver();
  }

  // ---------------- numbers, for testing ----------------

  private buildLabel() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.95, -0.6);
    this.label = o.createComponent("Component.Text") as Text;
    this.label.size = 28;
    this.label.setRenderOrder(this.order++);
  }

  private writeNumbers(dt: number) {
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    const m = this.match, f = this.face;
    this.label.text = this.state.toUpperCase() + "   TURNS " + (this.link.works ? "ok" : "no") + " " + this.link.count + (this.samePhone ? "  SAME PHONE" : "")
      + (this.solo ? "\nALONE " + this.solo.score + "  BALLS " + this.solo.lives : "\nPLAYER " + (this.me + 1) + "  LEFT " + m.left.map(count).join("-") + "  RESULT " + m.result)
      + "\nLAST " + (this.landing ? this.landing.kind : "-") + (this.target ? "  " + Math.round(this.target.x) + "," + Math.round(this.target.y) : "")
      + "\nFACE " + (f ? Math.round(f.x) + "," + Math.round(f.y) + "  WIDE " + Math.round(f.wide) : "-") + "   FPS " + Math.round(this.fps);
  }

  // ---------------- drawing ----------------

  /** A picture whose own point (see BOX) lies at x, y, turned around that point, clockwise. */
  private pin(name: string, tex: string, x: number, y: number, k = 1, deg = 0, alpha = 1) {
    if (alpha <= 0 || k <= 0 || !TEX[tex]) return;
    const [l, t, bw, bh] = BOX[tex], w = bw * k, h = bh * k, c = turned((l + bw / 2) * k, (t + bh / 2) * k, deg), cx = x + c[0], cy = y + c[1], s = this.sprites[name];
    s.on = true;
    s.img.mainPass.baseTex = TEX[tex];
    s.img.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    s.st.anchors = Rect.create(((cx - w / 2) / STAGE_W) * 2 - 1, ((cx + w / 2) / STAGE_W) * 2 - 1, 1 - ((cy + h / 2) / STAGE_H) * 2, 1 - ((cy - h / 2) / STAGE_H) * 2);
    s.st.rotation = quat.angleAxis((-deg * Math.PI) / 180, new vec3(0, 0, 1)); // a turn about +z is counterclockwise
  }

  private draw() {
    this.pin("Table", "table", TABLE[0], TABLE[1]);
    switch (this.state) {
      case "wait": return this.drawPots("b", ALL, "ok");
      case "choose":
        this.drawPots("b", ALL, "ok");
        this.pin("Alone", "alone", ALONE[0], ALONE[1], pop(this.since));
        this.pin("Friends", "friends", FRIENDS[0], FRIENDS[1], pop(this.since - 0.1));
        return;
      case "replay": return this.drawReplay();
      case "end": return this.drawEnd();
      case "result": return this.drawResult();
      case "sent": if (this.match.result !== PLAYING) return this.drawEnd();
    }
    const thrower = this.me, playing = this.state !== "turnEnd" && this.state !== "sent", bits = this.solo ? this.solo.left : this.match.left[thrower];
    this.drawPots(TEAM[this.solo ? 1 : 1 - thrower], bits, this.state === "sent" ? "scared" : playing ? "some" : "ok", this.solo ? this.solo.dx : 0);
    if (this.solo) this.drawSoloBar();
    else this.drawHud(this.match.left[this.me], this.match.left[1 - this.me], playing);
    if (this.state === "sent") {
      this.pin("Rays", "rays", CALL[0], CALL[1], 1 + 0.06 * Math.sin(this.since * 9));
      this.pin("Ball", "ball", CALL[0], CALL[1], CALL[2], CALL[3]);
      return;
    }
    const lesson = this.state === "hold" && !this.finger && !this.taught;
    if (!this.solo && !lesson) this.drawMarks(playing ? MARKS_Y : MARKS_Y_END);
    if (!playing) return this.drawButton(this.samePhone ? "pass" : "send");
    this.drawThrow();
    if (lesson) this.drawHint();
  }

  /** Six pots, without the ones that are gone; the one that has just caught the ball hops and shrinks away. mood some: only those near the player are scared. */
  private drawPots(team: string, bits: number, mood: "ok" | "some" | "scared", dx = 0) {
    const l = this.landing;
    SPOTS.forEach(([x, y, s], i) => {
      if ((bits >> i) & 1) return this.pin("Pot" + i, "pot_" + team + (mood === "scared" || (mood === "some" && i > 2) ? "_scared" : "_ok"), x + dx, y, s * pop(0.05 + this.time - this.setAt - 0.03 * i));
      if (!l || l.kind !== "hit" || l.pot !== i || this.landed >= 0.5) return;
      const [up, k] = caught(this.landed);
      this.pin("Pot" + i, "pot_" + team + "_happy", x + dx, y - up, s * k);
    });
  }

  /** mine, theirs: the pots each one still has to clear. The bright side is the one throwing. */
  private drawHud(mine: number, theirs: number, myTurn: boolean) {
    [mine, theirs].forEach((left, n) => {
      const who = n ? 1 - this.me : this.me, x = HUD[n], y = HUD[2];
      this.pin("Side" + n, (n === 0) === myTurn ? "side_" + TEAM[who] : "side_off", x, y);
      this.pin("Person" + n, "person", x + PERSON_X, y);
      SMALL_X.forEach((d, i) => this.pin("Small" + (n * POTS + i), i < count(left) ? "small_" + TEAM[1 - who] : "small_gone", x + d, y));
    });
  }

  private drawSoloBar() {
    this.pin("SoloBar", "solo_bar", SOLO_BAR[0], SOLO_BAR[1]);
    this.drawNumber(this.solo.score, SOLO_SCORE[0], SOLO_SCORE[1], SOLO_SCORE[2]);
    LIVES_X.forEach((x, i) => (i < this.solo.lives ? this.pin("Life" + i, "ball", x, SOLO_BAR[1], LIFE_BALL) : this.pin("Life" + i, "life_gone", x, SOLO_BAR[1])));
    if (this.solo.speed) ARROWS.forEach(([x, y], i) => this.pin("Arrow" + i, "arrow", x, y, 1, i ? 0 : 180));
  }

  private drawNumber(n: number, x: number, y: number, k: number) {
    const d = String(n).slice(-4);
    for (let i = 0; i < d.length; i++) this.pin("Digit" + i, "num_" + d[i], x + (i - (d.length - 1) / 2) * DIGIT * k, y, k);
  }

  private drawMarks(y: number) {
    MARKS.forEach((x, i) => {
      const hit = this.hits[i], newest = i === this.hits.length - 1;
      if (hit !== undefined) this.pin("Mark" + i, hit ? "mark_hit" : "mark_miss", x, y, newest && this.state === "after" ? pop(this.landed) : 1);
      else if (this.state !== "turnEnd") this.pin("Mark" + i, "ball", x, y, MARK_BALL);
    });
  }

  private drawThrow() {
    if (this.state === "fly") return this.drawFlight(this.since / TIME.flight);
    if (this.landing) this.drawLanding();
    if (!this.more || (this.state === "after" && this.since < REFILL)) return;
    this.pin("Ball", "ball", HAND.x, HAND.y, this.state === "after" ? pop(this.since - REFILL) : 1);
    if (this.finger) this.drawDots(aim(this.finger.from, this.finger.now), this.solo ? this.thrownAlone : this.thrown[this.me]);
  }

  private drawFlight(u: number) {
    const p = flight(this.target, clamp(u));
    this.pin("Ball", "ball", p.x, p.y, p.scale, p.turn);
  }

  /** Sparks over the pot, or the ball hopping away. */
  private drawLanding() {
    const l = this.landing, t = this.landed;
    if (l.kind === "hit") {
      const o = opening(l.pot, this.solo ? this.solo.dx : 0);
      return SPARKS.forEach(([x, y, k], i) => this.pin("Spark" + i, "spark", o.x + x, o.y + y, k, 0, 1 - t / 0.7));
    }
    const b = bounce(this.target, t);
    this.pin("Ball", "ball", b.x, b.y, b.scale, b.turn, 1 - b.gone);
  }

  private drawDots(target: Point, thrown: number) {
    if (!target) return;
    dots(thrown).forEach((u, i) => {
      const p = flight(target, u);
      this.pin("Dot" + i, "dot", p.x, p.y, 0.65 + 0.35 * u, 0, 0.9);
    });
  }

  /** The finger drags up again and again, until the first throw. */
  private drawHint() {
    const k = ease((this.time % 1.3) / 0.8), now = { x: HAND.x + HINT_DRAG[0] * k, y: HAND.y + HINT_DRAG[1] * k };
    this.drawDots(aim(HAND, now), 0);
    this.pin("Finger", "finger", now.x + 30, now.y - 40);
  }

  private drawReplay() {
    const r = this.replay[this.step];
    if (!r) return;
    const l = this.landing, bits = l && l.kind === "hit" ? r.standing & ~(1 << l.pot) : r.standing;
    this.drawPots(TEAM[this.me], bits, "some");
    this.drawHud(this.match.left[this.me], bits, false);
    if (l) this.drawLanding();
    else if (this.target === r.target) this.drawFlight(((this.since - (this.step ? 0 : LEAD)) * FAST) / TIME.flight);
    else this.pin("Ball", "ball", HAND.x, HAND.y);
    this.drawButton("skip");
  }

  /** When the button of this screen comes, in seconds. */
  private buttonAt(): number {
    return this.state === "end" ? LATE : this.state === "result" ? 0.8 : 0;
  }

  private drawButton(tex: string) {
    this.pin("Button", tex, BUTTON[0], BUTTON[1], pop(this.since - this.buttonAt()));
  }

  /** Three pots of the winner dance, or one of each after a draw. Only the winner gets the crown and the paper. */
  private drawEnd() {
    const won = this.match.result, t = this.time - this.setAt, hop = (i: number) => (t < 8 ? 40 * Math.abs(Math.sin(t * 6 + i)) : 0);
    if (won === DRAW) TEAM.forEach((c, i) => this.pin("Pot" + i, "pot_" + c + "_happy", 450 + 180 * i, 1165 - hop(i), 1.15 * pop(t - 0.1 * i), i ? 6 : -6));
    else PARTY.forEach(([x, y, k, deg], i) => this.pin("Pot" + i, "pot_" + TEAM[won] + "_happy", x, y - hop(i), k * pop(t - 0.1 * i), deg));
    if (won === this.me) {
      this.drawPaper(t);
      this.drawCrown(t);
    }
    if (this.state === "end") this.drawButton(this.mustSend ? "send" : "again");
  }

  private drawPaper(t: number) {
    for (let i = 0; i < PAPERS; i++) {
      const y = 180 + ((i * 331) % 700) + t * (110 + ((i * 37) % 90));
      this.pin("Paper" + i, "paper_" + ((i % 4) + 1), 60 + ((i * 197) % 960) + 24 * Math.sin(t * 3 + i), y, 1, ((i * 47) % 360) + t * 160, clamp((1150 - y) / 200));
    }
  }

  /** It drops on the head and stays there. */
  private drawCrown(t: number) {
    const f = this.face;
    if (!f) return;
    const at = turned(0, -CROWN.up * f.wide, f.turn);
    this.pin("Crown", "crown", f.x + at[0], f.y + at[1] - 260 * (1 - ease(t / 0.4)), (CROWN.width * f.wide) / CROWN_WIDE, f.turn);
  }

  private drawResult() {
    const t = this.since;
    this.drawNumber(this.solo.score, RECORD[0], RECORD[1], RECORD[2] * pop(t));
    if (this.best) this.pin("Crown", "crown", RECORD_CROWN[0], RECORD_CROWN[1], RECORD_CROWN[2] * pop(t - 0.35));
    this.drawButton("again");
  }
}
