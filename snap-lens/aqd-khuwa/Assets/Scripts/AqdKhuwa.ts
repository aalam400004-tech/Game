// AqdKhuwa.ts — "عقد الخوّة": type your name and a friend's name, get a funny friendship contract.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font : QamoosTajawal-ExtraBold.ttf
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.
// Words: Texts.ts. Result and timing: Contract.ts. Places: Layout.ts.

import { toVisual } from "./ArabicText";
import { Contract, Names, SOUND_AT, arNum, frameAt, makeContract, textWidth } from "./Contract";
import { Box, CONTRACT, INPUT, KB, STAGE_H, STAGE_W, inside, keyRects } from "./Layout";
import { DEMO_NAMES, FRIEND_NAME, PERCENT_LABEL, YOUR_NAME } from "./Texts";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ AqdKhuwa: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  title: load(() => requireAsset("../Textures/title.png"), "title.png") as Texture,
  field: load(() => requireAsset("../Textures/field.png"), "field.png") as Texture,
  field_on: load(() => requireAsset("../Textures/field_on.png"), "field_on.png") as Texture,
  kb: load(() => requireAsset("../Textures/kb.png"), "kb.png") as Texture,
  press: load(() => requireAsset("../Textures/press.png"), "press.png") as Texture,
  btn_next: load(() => requireAsset("../Textures/btn_next.png"), "btn_next.png") as Texture,
  btn_sign: load(() => requireAsset("../Textures/btn_sign.png"), "btn_sign.png") as Texture,
  btn_again: load(() => requireAsset("../Textures/btn_again.png"), "btn_again.png") as Texture,
  names: load(() => requireAsset("../Textures/names.png"), "names.png") as Texture,
  paper: load(() => requireAsset("../Textures/paper.png"), "paper.png") as Texture,
};
const STAMP: Texture[] = [
  load(() => requireAsset("../Textures/stamp_0.png"), "stamp_0.png"),
  load(() => requireAsset("../Textures/stamp_1.png"), "stamp_1.png"),
  load(() => requireAsset("../Textures/stamp_2.png"), "stamp_2.png"),
];
const SND: { [k: string]: AudioTrackAsset } = {
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
  line: load(() => requireAsset("../Audio/line.wav"), "line.wav"),
  stamp: load(() => requireAsset("../Audio/stamp.wav"), "stamp.wav"),
  cheer: load(() => requireAsset("../Audio/cheer.wav"), "cheer.wav"),
};

const INK = "#1E2340";
const PAPER = "#FFF6DF";
const RED = "#D7263D";
const MUTED = "#9A9178";
const PX_TO_SIZE = 0.8; // design pixels -> Lens text size, same as the "اكتب اسمك" lens
const KEYS = keyRects();

interface Label { text: Text; box: Box; px: number; }

function hex(c: string): vec4 {
  const n = parseInt(c.slice(1), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
}

@component
export class AqdKhuwa extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط العربي: QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("تكبير/تصغير الأسماء والبنود")
  textScale: number = 1.0;

  @input
  @hint("للتصوير والتجربة بس: يكتب اسمين ويوقّع لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };

  private inputGroup: SceneObject;
  private fields: Image[] = [];
  private fieldText: Label[] = [];
  private press: Image;
  private action: Image;

  private contractGroup: SceneObject;
  private sheet: SceneObject; // paper + texts + stamp, moves as one
  private names2: Label;
  private percent: Label;
  private clauses: Label[] = [];
  private stamp: Image;
  private again: Image;

  private sounds: { [k: string]: AudioComponent } = {};
  private names = new Names();
  private contract: Contract = null; // null = typing screen
  private signedAt = 0;
  private soundsDone = 0;
  private pressUntil = 0;
  private shakeStart = -9;
  private demoAt = 1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.font) {
      print("❌ AqdKhuwa: حط Screen Image في خانة Ui، والخط QamoosTajawal-ExtraBold في خانة Font");
      return;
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
    this.blockCameraFlip();
    this.update();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));
  }

  /** Fast typing looks like a double tap, and Snapchat flips the camera on a double tap. Swipes stay with Snapchat. */
  private blockCameraFlip() {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", true);
    } catch (e) {
      print("⚠️ AqdKhuwa touch: " + e);
    }
  }

  // ---------------- building ----------------

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "AqdStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;

    const g = (this.inputGroup = this.makeObject(stage, "Input"));
    this.makeImage(g, "Title", INPUT.title, TEX.title);
    [INPUT.field1, INPUT.field2].forEach((b, i) => {
      this.fields.push(this.makeImage(g, "Field" + i, b, TEX.field));
      this.fieldText.push(this.makeText(g, "FieldText" + i, this.pad(b, 24), 56, INK));
    });
    this.makeImage(g, "Keyboard", KB.image, TEX.kb);
    this.action = this.makeImage(g, "Action", KB.action, TEX.btn_next);
    this.press = this.makeImage(g, "Press", KEYS[0], TEX.press);
    this.press.getSceneObject().enabled = false;

    const c = (this.contractGroup = this.makeObject(stage, "Contract"));
    this.makeImage(c, "NamesBar", CONTRACT.names, TEX.names);
    this.names2 = this.makeText(c, "Names", this.pad(CONTRACT.names, 50), 60, PAPER);
    this.again = this.makeImage(c, "Again", CONTRACT.again, TEX.btn_again);
    this.sheet = this.makeObject(c, "Sheet");
    this.makeImage(this.sheet, "Paper", CONTRACT.paper, TEX.paper);
    this.percent = this.makeText(this.sheet, "Percent", CONTRACT.percentText, 76, RED, HorizontalAlignment.Left);
    // The sign is its own Text: inside the line, Lens Studio puts it on the right of the number whatever the order.
    this.setText(this.makeText(this.sheet, "PercentSign", CONTRACT.percentSign, 76, RED, HorizontalAlignment.Right), "٪");
    CONTRACT.clauses.forEach((b, i) => this.clauses.push(this.makeText(this.sheet, "Clause" + i, b, 46, INK)));
    this.stamp = this.makeImage(this.sheet, "Stamp", CONTRACT.stamp, STAMP[0]);
    c.enabled = false;
  }

  private pad(b: Box, x: number): Box {
    return { x: b.x + x, y: b.y, w: b.w - 2 * x, h: b.h };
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

  /** Box in stage design pixels -> anchors inside a full-stage parent. */
  private place(o: SceneObject, b: Box) {
    const st = o.getComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(
      (b.x / STAGE_W) * 2 - 1, ((b.x + b.w) / STAGE_W) * 2 - 1,
      1 - ((b.y + b.h) / STAGE_H) * 2, 1 - (b.y / STAGE_H) * 2);
  }

  private makeImage(parent: SceneObject, name: string, b: Box, tex: Texture): Image {
    const o = this.makeObject(parent, name);
    this.place(o, b);
    const img = o.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    return img;
  }

  private makeText(parent: SceneObject, name: string, b: Box, px: number, color: string, align: HorizontalAlignment = HorizontalAlignment.Center): Label {
    const o = this.makeObject(parent, name);
    this.place(o, b);
    const t = o.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.textFill.color = hex(color);
    t.horizontalAlignment = align;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    return { text: t, box: b, px };
  }

  /** One line, always: long text gets a smaller size so it fits the width of its box. */
  private setText(l: Label, s: string) {
    const px = Math.min(l.px, l.box.w / textWidth(s));
    l.text.size = px * PX_TO_SIZE * (this.textScale > 0 ? this.textScale : 1);
    l.text.text = this.arabicFallback ? toVisual(s, 0) : s;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("AqdAudio");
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
      print("⚠️ AqdKhuwa audio: " + e);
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
    this.layoutStage();
    const now = getTime();
    if (this.demo) this.demoTick(now);
    if (this.contract) this.drawContract(now - this.signedAt);
    else this.drawInput(now);
  }

  private drawInput(now: number) {
    const N = this.names;
    const cursor = Math.floor(now * 2) % 2 === 0 ? "|" : " ";
    const shake = (now - this.shakeStart) / 0.35;
    [INPUT.field1, INPUT.field2].forEach((b, i) => {
      const on = i === N.active, v = N.value[i], l = this.fieldText[i];
      this.fields[i].mainPass.baseTex = on ? TEX.field_on : TEX.field;
      l.text.textFill.color = hex(v ? INK : MUTED);
      this.setText(l, v ? v + (on ? cursor : "") : i === 0 ? YOUR_NAME : FRIEND_NAME);
      const dx = on && shake < 1 ? Math.sin(shake * 25) * 18 * (1 - shake) : 0;
      this.place(this.fields[i].getSceneObject(), { ...b, x: b.x + dx });
      this.place(l.text.getSceneObject(), { ...l.box, x: l.box.x + dx });
    });
    this.action.mainPass.baseTex = N.active === 0 ? TEX.btn_next : TEX.btn_sign;
    if (now > this.pressUntil) this.press.getSceneObject().enabled = false;
  }

  private drawContract(t: number) {
    const f = frameAt(t), C = this.contract;
    while (this.soundsDone < SOUND_AT.length && t >= SOUND_AT[this.soundsDone][0]) this.play(SOUND_AT[this.soundsDone++][1]);
    this.place(this.sheet, { x: f.shake * 16, y: f.below * (STAGE_H - CONTRACT.paper.y), w: STAGE_W, h: STAGE_H });
    this.setText(this.percent, PERCENT_LABEL + " " + arNum(Math.round(C.percent * f.count)));
    this.clauses.forEach((l, i) => (l.text.getSceneObject().enabled = i < f.clauses));
    this.stamp.getSceneObject().enabled = f.stamp > 0;
    const b = CONTRACT.stamp, w = b.w * f.stamp, h = b.h * f.stamp;
    this.place(this.stamp.getSceneObject(), { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h });
    this.again.getSceneObject().enabled = f.done;
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    const p = e.getTapPosition(); // 0..1 from the top-left -> stage design pixels
    const x = (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W;
    const y = (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H;

    if (this.contract) {
      if (frameAt(getTime() - this.signedAt).done && inside(CONTRACT.again, x, y)) this.restart();
      return;
    }
    if (inside(INPUT.field1, x, y)) this.names.active = 0;
    else if (inside(INPUT.field2, x, y)) this.names.active = 1;
    else if (inside(KB.action, x, y)) this.pressAction();
    else if (inside(KB.space, x, y)) this.key(KB.space, () => this.names.type(" "));
    else if (inside(KB.backspace, x, y)) this.key(KB.backspace, () => this.names.erase());
    else for (const k of KEYS) if (inside(k, x, y)) this.key(k, () => this.names.type(k.key));
  }

  private key(b: Box, act: () => void) {
    act();
    this.play("tap");
    this.place(this.press.getSceneObject(), b);
    this.press.getSceneObject().enabled = true;
    this.pressUntil = getTime() + 0.12;
  }

  private pressAction() {
    this.play("tap");
    const r = this.names.action();
    if (r === "empty") this.shakeStart = getTime();
    if (r !== "sign") return;
    const [a, b] = this.names.value;
    this.contract = makeContract(a, b);
    this.signedAt = getTime();
    this.soundsDone = 0;
    this.setText(this.names2, a + "  ×  " + b);
    this.clauses.forEach((l, i) => this.setText(l, this.contract.clauses[i]));
    this.stamp.mainPass.baseTex = STAMP[this.contract.stamp];
    this.inputGroup.enabled = false;
    this.contractGroup.enabled = true;
    this.drawContract(0);
  }

  private restart() {
    this.play("tap");
    this.names.clear();
    this.contract = null;
    this.contractGroup.enabled = false;
    this.inputGroup.enabled = true;
  }

  /** Demo: types DEMO_NAMES key by key and signs, once. */
  private demoTick(now: number) {
    if (this.contract || now < this.demoAt) return;
    this.demoAt = now + 0.3;
    const N = this.names, want = DEMO_NAMES[N.active], v = N.value[N.active];
    const k = KEYS.find((q) => q.key === want.charAt(v.length));
    if (v.length < want.length && k) this.key(k, () => N.type(k.key));
    else this.pressAction();
  }
}
