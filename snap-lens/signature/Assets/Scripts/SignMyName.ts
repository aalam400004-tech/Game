// SignMyName.ts — "توقيع باسمك": type a name, a pen signs it on paper, then pick one of three styles.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font : QamoosTajawal-ExtraBold.ttf
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.
// Places: Layout.ts. Typing rules: NameEntry.ts. The shape of a signature: Signature.ts. The pen: Ink.ts.

import { toVisual } from "./ArabicText";
import { Ink, Pen, fit } from "./Ink";
import { Lang, NameEntry, textWidth } from "./NameEntry";
import { signature } from "./Signature";
import {
  AGAIN, Box, COMMENT, FIELD, INK, KB, LAST_ROW, PAPER_IMAGE, PEN, STAGE_H, STAGE_W, TITLE, box, hitKey, inside, keyRects, styleBox,
} from "./Layout";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ SignMyName: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  field: load(() => requireAsset("../Textures/field.png"), "field.png") as Texture,
  paper: load(() => requireAsset("../Textures/paper.png"), "paper.png") as Texture,
  pen: load(() => requireAsset("../Textures/pen.png"), "pen.png") as Texture,
};
const WORDS = {
  ar: {
    title: load(() => requireAsset("../Textures/title_ar.png"), "title_ar.png") as Texture,
    kb: load(() => requireAsset("../Textures/kb_ar.png"), "kb_ar.png") as Texture,
    again: load(() => requireAsset("../Textures/again_ar.png"), "again_ar.png") as Texture,
    off: [
      load(() => requireAsset("../Textures/style_ar_0.png"), "style_ar_0.png"),
      load(() => requireAsset("../Textures/style_ar_1.png"), "style_ar_1.png"),
      load(() => requireAsset("../Textures/style_ar_2.png"), "style_ar_2.png"),
    ] as Texture[],
    on: [
      load(() => requireAsset("../Textures/style_ar_0_on.png"), "style_ar_0_on.png"),
      load(() => requireAsset("../Textures/style_ar_1_on.png"), "style_ar_1_on.png"),
      load(() => requireAsset("../Textures/style_ar_2_on.png"), "style_ar_2_on.png"),
    ] as Texture[],
    comments: [
      load(() => requireAsset("../Textures/comment_ar_0.png"), "comment_ar_0.png"),
      load(() => requireAsset("../Textures/comment_ar_1.png"), "comment_ar_1.png"),
      load(() => requireAsset("../Textures/comment_ar_2.png"), "comment_ar_2.png"),
    ] as Texture[],
  },
  en: {
    title: load(() => requireAsset("../Textures/title_en.png"), "title_en.png") as Texture,
    kb: load(() => requireAsset("../Textures/kb_en.png"), "kb_en.png") as Texture,
    again: load(() => requireAsset("../Textures/again_en.png"), "again_en.png") as Texture,
    off: [
      load(() => requireAsset("../Textures/style_en_0.png"), "style_en_0.png"),
      load(() => requireAsset("../Textures/style_en_1.png"), "style_en_1.png"),
      load(() => requireAsset("../Textures/style_en_2.png"), "style_en_2.png"),
    ] as Texture[],
    on: [
      load(() => requireAsset("../Textures/style_en_0_on.png"), "style_en_0_on.png"),
      load(() => requireAsset("../Textures/style_en_1_on.png"), "style_en_1_on.png"),
      load(() => requireAsset("../Textures/style_en_2_on.png"), "style_en_2_on.png"),
    ] as Texture[],
    comments: [
      load(() => requireAsset("../Textures/comment_en_0.png"), "comment_en_0.png"),
      load(() => requireAsset("../Textures/comment_en_1.png"), "comment_en_1.png"),
      load(() => requireAsset("../Textures/comment_en_2.png"), "comment_en_2.png"),
    ] as Texture[],
  },
};
const SND: { [k: string]: AudioTrackAsset } = {
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
  pen: load(() => requireAsset("../Audio/pen.wav"), "pen.wav"),
  done: load(() => requireAsset("../Audio/done.wav"), "done.wav"),
};

const PX_TO_SIZE = 0.8; // design pixels -> Lens text size, same as Bloom Name
const INK_SCALE = 1.25; // pixels of the ink picture per design pixel
const FIRST_WRITE = 2.8; // seconds
const NEXT_WRITE = 1.5; // another style
const SHAKE_SECONDS = 0.35;
const TAP_REST = 0.4; // a double tap must not reach the next screen
const KEYS = { ar: keyRects("ar"), en: keyRects("en") };
const DEMO = ["Samer", "سامر"];

/** type: the keyboard. sign: the pen writes, nothing else. result: comment and buttons. */
type Screen = "type" | "sign" | "result";

@component
export class SignMyName extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط: QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("لو الاسم العربي في الخانة طلع مقطع أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("للتصوير والتجربة بس: يكتب اسم ويكمل لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };

  private title: Image;
  private field: Image;
  private nameText: Text;
  private keyboard: Image;
  private paper: Image;
  private inkImage: Image;
  private penImage: Image;
  private comment: Image;
  private styles: Image[] = [];
  private again: Image;
  private sounds: { [k: string]: AudioComponent } = {};

  private entry = new NameEntry();
  private ink = new Ink(Math.round(INK.w * INK_SCALE), Math.round(INK.h * INK_SCALE));
  private pixels: ProceduralTextureProvider;
  private pen: Pen = null; // only while it writes
  private penStart = 0;
  private penSeconds = FIRST_WRITE;
  private style: 0 | 1 | 2 = 1;
  private screen: Screen = "type";
  private since = -9; // when this screen started
  private shakeStart = -9;
  private demoAt = 1;
  private demoName = 0;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.font) {
      print("❌ SignMyName: حط Screen Image في خانة Ui، والخط QamoosTajawal-ExtraBold في خانة Font");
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
      print("⚠️ SignMyName touch: " + e);
    }
  }

  // ---------------- building ----------------

  private build() {
    const stage = this.makeObject(this.ui.getParent(), "SignStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;

    // back to front
    this.title = this.makeImage(stage, "Title", TITLE, null);
    this.field = this.makeImage(stage, "Field", FIELD, TEX.field);
    this.nameText = this.makeName(stage);
    this.keyboard = this.makeImage(stage, "Keyboard", KB.image, null);
    this.paper = this.makeImage(stage, "Paper", PAPER_IMAGE, TEX.paper);
    this.inkImage = this.makeImage(stage, "Ink", INK, this.makeInkTexture());
    this.comment = this.makeImage(stage, "Comment", COMMENT, null);
    for (let i = 0; i < 3; i++) this.styles.push(this.makeImage(stage, "Style" + i, styleBox(i, "ar"), null));
    this.again = this.makeImage(stage, "Again", AGAIN, null);
    this.penImage = this.makeImage(stage, "Pen", box(0, 0, PEN.w, PEN.h), TEX.pen);
  }

  private makeInkTexture(): Texture {
    const t = ProceduralTextureProvider.createWithFormat(this.ink.w, this.ink.h, TextureFormat.RGBA8Unorm);
    this.pixels = t.control as ProceduralTextureProvider;
    this.sendInk();
    return t;
  }

  /** Sends only the part the pen touched. */
  private sendInk() {
    const d = this.ink.take();
    if (d) this.pixels.setPixels(d.x, d.y, d.w, d.h, d.px);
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
  private put(c: Image | Text, b: Box) {
    const st = c.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(
      (b.x / STAGE_W) * 2 - 1, ((b.x + b.w) / STAGE_W) * 2 - 1,
      1 - ((b.y + b.h) / STAGE_H) * 2, 1 - (b.y / STAGE_H) * 2);
  }

  private makeImage(parent: SceneObject, name: string, b: Box, tex: Texture): Image {
    const img = this.makeObject(parent, name).createComponent("Component.Image") as Image;
    this.put(img, b);
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    img.mainPass.baseColor = new vec4(1, 1, 1, 1);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    return img;
  }

  private makeName(parent: SceneObject): Text {
    const t = this.makeObject(parent, "Name").createComponent("Component.Text") as Text;
    this.put(t, FIELD);
    t.font = this.font;
    t.textFill.color = new vec4(30 / 255, 35 / 255, 64 / 255, 1);
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    return t;
  }

  /** One line, always: a long name gets a smaller size. */
  private showName() {
    const s = this.entry.text;
    this.nameText.size = Math.min(60, (FIELD.w - 60) / textWidth(s)) * PX_TO_SIZE;
    this.nameText.text = this.arabicFallback ? toVisual(s, 0) : s;
  }

  private show(c: Image | Text, on: boolean) {
    const o = c.getSceneObject();
    if (o.enabled !== on) o.enabled = on;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("SignAudio");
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

  private stop(k: string) {
    const c = this.sounds[k];
    try {
      if (c && c.isPlaying()) c.stop(false);
    } catch (e) {
      print("⚠️ SignMyName audio: " + e);
    }
  }

  private play(k: string, loops = 1) {
    this.stop(k);
    try {
      if (this.sounds[k]) this.sounds[k].play(loops);
    } catch (e) {
      print("⚠️ SignMyName audio: " + e);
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
    this.layoutStage();
    if (this.demo) this.demoTick(now);
    if (this.pen) this.write(now);

    const lang: Lang = this.entry.lang, words = WORDS[lang];
    const typing = this.screen === "type", result = this.screen === "result";
    for (const c of [this.title, this.field, this.nameText, this.keyboard]) this.show(c, typing);
    for (const c of [this.paper, this.inkImage]) this.show(c, !typing);
    for (const c of [this.comment, this.again, ...this.styles]) this.show(c, result);
    this.show(this.penImage, !!this.pen);
    if (typing) {
      this.title.mainPass.baseTex = words.title;
      this.keyboard.mainPass.baseTex = words.kb;
      const s = (now - this.shakeStart) / SHAKE_SECONDS, dx = s < 1 ? Math.sin(s * 25) * 18 * (1 - s) : 0;
      this.put(this.field, { ...FIELD, x: FIELD.x + dx });
    } else if (result) {
      this.comment.mainPass.baseTex = words.comments[this.style];
      this.again.mainPass.baseTex = words.again;
      this.styles.forEach((img, i) => {
        this.put(img, styleBox(i, lang));
        img.mainPass.baseTex = (i === this.style ? words.on : words.off)[i];
      });
    }
  }

  private write(now: number) {
    const P = this.pen, u = (now - this.penStart) / this.penSeconds;
    const finished = P.write(this.ink, u);
    this.sendInk();
    const x = INK.x + P.x / INK_SCALE, y = INK.y + INK.h - P.y / INK_SCALE, lift = P.down ? 0 : 10;
    this.put(this.penImage, box(x - PEN.nibX, y - PEN.nibY - lift, PEN.w, PEN.h));
    if (!finished) return;
    this.pen = null;
    this.stop("pen");
    this.play("done");
    if (this.screen === "sign") this.go("result");
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    if (getTime() - this.since < TAP_REST) return;
    const p = e.getTapPosition(); // 0..1 from the top-left -> stage design pixels
    const x = (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W;
    const y = (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H;
    if (this.screen === "type") this.tapKeyboard(x, y);
    else if (this.screen === "result") {
      const i = [0, 1, 2].findIndex((k) => inside(styleBox(k, this.entry.lang), x, y));
      if (i >= 0) this.chooseStyle(i as 0 | 1 | 2);
      else if (inside(AGAIN, x, y)) this.restart();
    }
  }

  private tapKeyboard(x: number, y: number) {
    const E = this.entry, row = LAST_ROW[E.lang];
    if (inside(row.sign, x, y)) { this.sign(); return; }
    if (inside(row.lang, x, y)) E.switchLang();
    else if (inside(row.del, x, y)) E.erase();
    else if (inside(row.space, x, y)) E.type(" ");
    else {
      const k = hitKey(KEYS[E.lang], x, y);
      if (!k) return;
      E.type(k.key);
    }
    this.play("tap");
    this.showName();
  }

  private go(s: Screen) {
    this.screen = s;
    this.since = getTime();
  }

  private sign() {
    this.play("tap");
    this.entry.trim();
    this.style = 1;
    if (this.entry.text && this.startPen(FIRST_WRITE)) this.go("sign");
    else this.shakeStart = getTime();
  }

  private chooseStyle(i: 0 | 1 | 2) {
    if (i === this.style) return;
    this.play("tap");
    this.style = i;
    this.startPen(NEXT_WRITE);
  }

  /** A clean paper and a new signature. false = there is nothing to write. */
  private startPen(seconds: number): boolean {
    const strokes = fit(signature(this.entry.text, this.style), this.ink.w, this.ink.h);
    if (!strokes.length) return false;
    this.ink.clear();
    this.sendInk();
    this.pen = new Pen(strokes);
    this.penStart = getTime();
    this.penSeconds = seconds;
    this.play("pen", -1);
    return true;
  }

  private restart() {
    this.pen = null;
    this.stop("pen");
    this.play("tap");
    this.entry.clear();
    this.showName();
    this.go("type");
  }

  /** Demo: types a name, signs it, shows the three styles, then the same in Arabic, and stops there. */
  private demoTick(now: number) {
    if (now < this.demoAt || this.pen) return;
    this.demoAt = now + 0.5;
    const name = DEMO[this.demoName], n = this.entry.text.length;
    if (this.screen === "type") {
      if (this.entry.lang !== (this.demoName ? "ar" : "en")) this.entry.switchLang();
      else if (n < name.length) this.entry.type(name.charAt(n));
      else this.sign();
      this.showName();
      return;
    }
    this.demoAt = now + 2.2;
    if (this.screen === "result") {
      if (this.style === 1) this.chooseStyle(0);
      else if (this.style === 0) this.chooseStyle(2);
      else if (this.demoName + 1 < DEMO.length) {
        this.demoName++;
        this.restart();
      }
    }
  }
}
