// BloomName.ts — "Bloom Name": type a name, every letter adds its own flower, pick a bow, get the bouquet.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font : QamoosTajawal-ExtraBold.ttf
// Pictures and sounds are loaded with requireAsset() from ../Textures and ../Audio,
// so keep the folder names: Scripts, Textures, Audio.
// Places, sizes, backgrounds, letters: Layout.ts. Typing rules: NameEntry.ts.

import { toVisual } from "./ArabicText";
import { NameEntry, textWidth } from "./NameEntry";
import {
  BACKGROUNDS, BOUQUET, BOW, BOWS, Box, FILLER, FINAL, FLOWER_LABEL, FLOWER_NAMES_AR, FLOWER_NAMES_EN, KB, KEYS_AR, KEYS_EN,
  LENGTHS, PICK, Place, STAGE_H, STAGE_W, TITLE, box, flowerBox, flowerIndex, hitKey, inside, keyRects, onPivot,
} from "./Layout";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ BloomName: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX = {
  white: load(() => requireAsset("../Textures/white.png"), "white.png") as Texture,
  filler: load(() => requireAsset("../Textures/filler.png"), "filler.png") as Texture,
  label: load(() => requireAsset("../Textures/label.png"), "label.png") as Texture,
  ribbon: load(() => requireAsset("../Textures/ribbon.png"), "ribbon.png") as Texture,
  again: load(() => requireAsset("../Textures/again.png"), "again.png") as Texture,
};
const WORDS = {
  ar: {
    title: load(() => requireAsset("../Textures/title_ar.png"), "title_ar.png") as Texture,
    kb: load(() => requireAsset("../Textures/kb_ar.png"), "kb_ar.png") as Texture,
    pick: load(() => requireAsset("../Textures/pick_ar.png"), "pick_ar.png") as Texture,
    ok: load(() => requireAsset("../Textures/ok_ar.png"), "ok_ar.png") as Texture,
    hint: load(() => requireAsset("../Textures/hint_ar.png"), "hint_ar.png") as Texture,
  },
  en: {
    title: load(() => requireAsset("../Textures/title_en.png"), "title_en.png") as Texture,
    kb: load(() => requireAsset("../Textures/kb_en.png"), "kb_en.png") as Texture,
    pick: load(() => requireAsset("../Textures/pick_en.png"), "pick_en.png") as Texture,
    ok: load(() => requireAsset("../Textures/ok_en.png"), "ok_en.png") as Texture,
    hint: load(() => requireAsset("../Textures/hint_en.png"), "hint_en.png") as Texture,
  },
};
const FLOWERS: Texture[] = [
  load(() => requireAsset("../Textures/flower_0.png"), "flower_0.png"),
  load(() => requireAsset("../Textures/flower_1.png"), "flower_1.png"),
  load(() => requireAsset("../Textures/flower_2.png"), "flower_2.png"),
  load(() => requireAsset("../Textures/flower_3.png"), "flower_3.png"),
  load(() => requireAsset("../Textures/flower_4.png"), "flower_4.png"),
  load(() => requireAsset("../Textures/flower_5.png"), "flower_5.png"),
  load(() => requireAsset("../Textures/flower_6.png"), "flower_6.png"),
  load(() => requireAsset("../Textures/flower_7.png"), "flower_7.png"),
  load(() => requireAsset("../Textures/flower_8.png"), "flower_8.png"),
  load(() => requireAsset("../Textures/flower_9.png"), "flower_9.png"),
  load(() => requireAsset("../Textures/flower_10.png"), "flower_10.png"),
  load(() => requireAsset("../Textures/flower_11.png"), "flower_11.png"),
  load(() => requireAsset("../Textures/flower_12.png"), "flower_12.png"),
  load(() => requireAsset("../Textures/flower_13.png"), "flower_13.png"),
  load(() => requireAsset("../Textures/flower_14.png"), "flower_14.png"),
  load(() => requireAsset("../Textures/flower_15.png"), "flower_15.png"),
  load(() => requireAsset("../Textures/flower_16.png"), "flower_16.png"),
  load(() => requireAsset("../Textures/flower_17.png"), "flower_17.png"),
  load(() => requireAsset("../Textures/flower_18.png"), "flower_18.png"),
  load(() => requireAsset("../Textures/flower_19.png"), "flower_19.png"),
  load(() => requireAsset("../Textures/flower_20.png"), "flower_20.png"),
  load(() => requireAsset("../Textures/flower_21.png"), "flower_21.png"),
  load(() => requireAsset("../Textures/flower_22.png"), "flower_22.png"),
  load(() => requireAsset("../Textures/flower_23.png"), "flower_23.png"),
  load(() => requireAsset("../Textures/flower_24.png"), "flower_24.png"),
  load(() => requireAsset("../Textures/flower_25.png"), "flower_25.png"),
  load(() => requireAsset("../Textures/flower_26.png"), "flower_26.png"),
  load(() => requireAsset("../Textures/flower_27.png"), "flower_27.png"),
  load(() => requireAsset("../Textures/flower_28.png"), "flower_28.png"),
];
const BOW_TEX: Texture[] = [
  load(() => requireAsset("../Textures/bow_0.png"), "bow_0.png"),
  load(() => requireAsset("../Textures/bow_1.png"), "bow_1.png"),
  load(() => requireAsset("../Textures/bow_2.png"), "bow_2.png"),
  load(() => requireAsset("../Textures/bow_3.png"), "bow_3.png"),
  load(() => requireAsset("../Textures/bow_4.png"), "bow_4.png"),
  load(() => requireAsset("../Textures/bow_5.png"), "bow_5.png"),
];
const SND: { [k: string]: AudioTrackAsset } = {
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav"),
  bloom: load(() => requireAsset("../Audio/bloom.wav"), "bloom.wav"),
  tie: load(() => requireAsset("../Audio/tie.wav"), "tie.wav"),
  done: load(() => requireAsset("../Audio/done.wav"), "done.wav"),
};

const DARK = "#2B2733";
const PX_TO_SIZE = 0.8; // design pixels -> Lens text size, same as the "اكتب اسمك" lens
const OUTLINE = 0.5; // 0..1, how thick the dark edge of the name is
const LABEL_SECONDS = 1;
const HINT_SECONDS = 2;
const GROW_SECONDS = 0.35;
const SHAKE_SECONDS = 0.35;
const TAP_REST = 0.4; // a double tap must not reach the next screen
const KEYS = { ar: keyRects(KEYS_AR), en: keyRects(KEYS_EN) };
const DEMO_NAME = "NORA"; // letters of the first keyboard

type Screen = "type" | "bow" | "done";
interface Label { text: Text; box: Box; px: number; }

function hex(c: string): vec4 {
  const n = parseInt(c.slice(1), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
}
/** 0 -> 1 with a small overshoot. */
function pop(t: number): number {
  if (t >= 1) return 1;
  const u = Math.max(0, t) - 1;
  return 1 + 2.7 * u * u * u + 1.7 * u * u;
}

@component
export class BloomName extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط: QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("تكبير/تصغير الاسم واسم الوردة")
  textScale: number = 1.0;

  @input
  @hint("للتصوير والتجربة بس: يكتب اسم ويكمل لحاله. طفّه قبل النشر")
  demo: boolean = false;

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };

  private background: Image;
  private filler: Image;
  private flowers: Image[] = []; // by slot in the bouquet
  private bow: Image;
  private ribbon: Image;
  private ribbonName: Label;
  private title: Image;
  private nameText: Label;
  private keyboard: Image;
  private label: Image;
  private labelText: Label;
  private pick: Image;
  private choices: Image[] = [];
  private ok: Image;
  private hintImg: Image;
  private again: Image;
  private sounds: { [k: string]: AudioComponent } = {};

  private entry = new NameEntry();
  private screen: Screen = "type";
  private since = -9; // when this screen started
  private place: Place = { ...BOUQUET.type }; // slides to the place of the current screen
  private bornAt: number[] = [];
  private bowIndex = 0;
  private bowAt = -9;
  private bg = 0;
  private labelUntil = -9;
  private shakeStart = -9;
  private last = 0;
  private demoAt = 1;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.font) {
      print("❌ BloomName: حط Screen Image في خانة Ui، والخط QamoosTajawal-ExtraBold في خانة Font");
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
      print("⚠️ BloomName touch: " + e);
    }
  }

  // ---------------- building ----------------

  private build() {
    // outside the stage: it covers the whole screen on every phone
    this.background = this.makeImage(this.ui.getParent(), "Background", box(0, 0, STAGE_W, STAGE_H), TEX.white);
    const stage = this.makeObject(this.ui.getParent(), "BloomStage");
    this.stageST = stage.getComponent("Component.ScreenTransform") as ScreenTransform;

    // back to front
    this.filler = this.makeImage(stage, "Filler", TITLE, TEX.filler);
    const slots = LENGTHS.map((_, i) => i).sort((a, b) => LENGTHS[b] - LENGTHS[a]); // the longest stem is the furthest back
    for (const i of slots) this.flowers[i] = this.makeImage(stage, "Flower" + i, TITLE, null);
    this.bow = this.makeImage(stage, "Bow", TITLE, BOW_TEX[0]);
    this.ribbon = this.makeImage(stage, "Ribbon", FINAL.ribbon, TEX.ribbon);
    const r = FINAL.ribbon;
    this.ribbonName = this.makeText(stage, "RibbonName", box(r.x + 80, r.y, r.w - 160, r.h), 66, "#4A3B33");
    this.title = this.makeImage(stage, "Title", TITLE, null);
    this.nameText = this.makeText(stage, "Name", TITLE, 92, "#FFFFFF");
    try {
      const o = this.nameText.text.outlineSettings;
      o.enabled = true;
      o.size = OUTLINE;
      o.fill.color = hex(DARK);
    } catch (e) {
      print("⚠️ BloomName outline: " + e);
    }
    this.keyboard = this.makeImage(stage, "Keyboard", KB.image, null);
    this.label = this.makeImage(stage, "Label", FLOWER_LABEL, TEX.label);
    this.labelText = this.makeText(stage, "FlowerName", box(FLOWER_LABEL.x + 20, FLOWER_LABEL.y, FLOWER_LABEL.w - 40, FLOWER_LABEL.h), 38, DARK);
    this.pick = this.makeImage(stage, "Pick", PICK, null);
    BOWS.choices.forEach((b, i) => this.choices.push(this.makeImage(stage, "Choice" + i, b, BOW_TEX[i])));
    this.ok = this.makeImage(stage, "Ok", BOWS.ok, null);
    this.hintImg = this.makeImage(stage, "Hint", FINAL.hint, null);
    this.again = this.makeImage(stage, "Again", FINAL.again, TEX.again);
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

  private makeText(parent: SceneObject, name: string, b: Box, px: number, color: string): Label {
    const t = this.makeObject(parent, name).createComponent("Component.Text") as Text;
    this.put(t, b);
    t.font = this.font;
    t.textFill.color = hex(color);
    t.horizontalAlignment = HorizontalAlignment.Center;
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

  private show(c: Image | Text, on: boolean) {
    const o = c.getSceneObject();
    if (o.enabled !== on) o.enabled = on;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("BloomAudio");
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
      print("⚠️ BloomName audio: " + e);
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
    const now = getTime(), dt = Math.min(0.1, now - this.last);
    this.last = now;
    this.layoutStage();
    if (this.demo) this.demoTick(now);
    this.drawBouquet(now, dt);

    const typing = this.screen === "type", choosing = this.screen === "bow", done = this.screen === "done";
    const E = this.entry, words = WORDS[E.lang];
    this.show(this.title, typing && !E.text);
    this.show(this.nameText.text, !done && !!E.text);
    this.show(this.keyboard, typing);
    const labelOn = typing && now < this.labelUntil;
    this.show(this.label, labelOn);
    this.show(this.labelText.text, labelOn);
    if (typing) {
      this.title.mainPass.baseTex = words.title;
      this.keyboard.mainPass.baseTex = words.kb;
      const s = (now - this.shakeStart) / SHAKE_SECONDS;
      this.put(this.title, { ...TITLE, x: TITLE.x + (s < 1 ? Math.sin(s * 25) * 18 * (1 - s) : 0) });
    }
    this.show(this.pick, choosing);
    this.show(this.ok, choosing);
    for (const c of this.choices) this.show(c, choosing);
    if (choosing) {
      this.pick.mainPass.baseTex = words.pick;
      this.ok.mainPass.baseTex = words.ok;
    }
    this.show(this.ribbon, done);
    this.show(this.ribbonName.text, done);
    this.show(this.again, done);
    this.show(this.background, done && !!BACKGROUNDS[this.bg]);
    const left = this.since + HINT_SECONDS + 0.4 - now;
    this.show(this.hintImg, done && left > 0);
    if (done) {
      this.hintImg.mainPass.baseTex = words.hint;
      this.hintImg.mainPass.baseColor = new vec4(1, 1, 1, Math.max(0, Math.min(1, left / 0.4)));
      if (BACKGROUNDS[this.bg]) this.background.mainPass.baseColor = hex(BACKGROUNDS[this.bg]);
    }
  }

  private drawBouquet(now: number, dt: number) {
    const to = BOUQUET[this.screen], k = 1 - Math.exp(-dt * 10), P = this.place;
    P.x += (to.x - P.x) * k;
    P.y += (to.y - P.y) * k;
    P.scale += (to.scale - P.scale) * k;

    const letters = this.entry.letters();
    const grow = (at: number) => Math.max(0.01, pop((now - at) / GROW_SECONDS));
    this.flowers.forEach((img, i) => {
      this.show(img, i < letters.length);
      if (i >= letters.length) return;
      img.mainPass.baseTex = FLOWERS[flowerIndex(letters[i])];
      const f = flowerBox(i, P, grow(this.bornAt[i]));
      this.put(img, f.box);
      // angles in Layout.ts are clockwise; a turn about +z is counterclockwise
      (img.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform).rotation =
        quat.angleAxis((-f.deg * Math.PI) / 180, new vec3(0, 0, 1));
    });
    const any = letters.length > 0;
    this.show(this.filler, any);
    this.show(this.bow, any);
    if (!any) return;
    const first = grow(this.bornAt[0]);
    this.put(this.filler, onPivot(FILLER, P, first));
    this.bow.mainPass.baseTex = BOW_TEX[this.bowIndex];
    this.put(this.bow, onPivot(BOW, P, first * (0.8 + 0.2 * pop((now - this.bowAt) / GROW_SECONDS))));
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    if (getTime() - this.since < TAP_REST) return;
    const p = e.getTapPosition(); // 0..1 from the top-left -> stage design pixels
    const x = (((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W;
    const y = (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H;
    if (this.screen === "type") this.tapKeyboard(x, y);
    else if (this.screen === "bow") {
      const i = BOWS.choices.findIndex((b) => inside(b, x, y));
      if (i >= 0) this.chooseBow(i);
      else if (inside(BOWS.ok, x, y)) this.finish();
    } else if (inside(FINAL.again, x, y)) this.restart();
    else this.nextBackground();
  }

  private tapKeyboard(x: number, y: number) {
    const E = this.entry;
    if (inside(KB.ok, x, y)) this.toBows();
    else if (inside(KB.space, x, y)) { E.type(" "); this.play("tap"); }
    else if (inside(KB.del, x, y)) { E.erase(); this.labelUntil = -9; this.play("tap"); this.setText(this.nameText, E.text); }
    else if (inside(KB.lang, x, y)) { E.lang = E.lang === "ar" ? "en" : "ar"; this.labelUntil = -9; this.play("tap"); }
    else {
      const k = hitKey(KEYS[E.lang], x, y);
      if (k) this.typeLetter(k.key);
    }
  }

  private typeLetter(ch: string) {
    const E = this.entry, now = getTime();
    if (!E.type(ch)) { // full
      this.play("tap");
      return;
    }
    this.bornAt[E.letters().length - 1] = now;
    this.play("bloom");
    this.setText(this.nameText, E.text);
    const names = E.lang === "ar" ? FLOWER_NAMES_AR : FLOWER_NAMES_EN;
    this.setText(this.labelText, names[flowerIndex(ch) % names.length]);
    this.labelUntil = now + LABEL_SECONDS;
  }

  private go(s: Screen) {
    this.screen = s;
    this.since = getTime();
  }

  private toBows() {
    this.play("tap");
    if (!this.entry.letters().length) {
      this.shakeStart = getTime();
      return;
    }
    this.entry.trim();
    this.setText(this.nameText, this.entry.text);
    this.go("bow");
  }

  private chooseBow(i: number) {
    this.bowIndex = i;
    this.bowAt = getTime();
    this.play("tie");
  }

  private finish() {
    this.setText(this.ribbonName, this.entry.text);
    this.bg = 0;
    this.go("done");
    this.play("done");
  }

  private nextBackground() {
    this.bg = (this.bg + 1) % BACKGROUNDS.length;
    this.play("tap");
  }

  private restart() {
    this.play("tap");
    this.entry.clear();
    this.bowIndex = 0;
    this.labelUntil = -9;
    this.place = { ...BOUQUET.type };
    this.go("type");
  }

  /** Demo: types DEMO_NAME, picks two bows, shows every background, and stops there. */
  private demoTick(now: number) {
    if (now < this.demoAt) return;
    this.demoAt = now + 0.7;
    const n = this.entry.text.length;
    if (this.screen === "type") {
      if (n < DEMO_NAME.length) this.typeLetter(DEMO_NAME.charAt(n));
      else this.toBows();
    } else if (this.screen === "bow") {
      if (this.bowIndex === 0) this.chooseBow(1);
      else if (this.bowIndex === 1) this.chooseBow(4);
      else {
        this.finish();
        this.demoAt = now + 2.5;
      }
    } else if (this.bg < BACKGROUNDS.length - 1) {
      this.nextBackground();
      this.demoAt = now + 1.2;
    }
  }
}
