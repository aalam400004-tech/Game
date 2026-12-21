// DictionaryLens.ts — السكربت الرئيسي لفلتر "اسمك في القاموس".
//
// الشاشات:
//   1) البداية: كتاب + عنوان + خانة الاسم + زر "ابحث" + كيبورد داخل الفلتر (عربي/إنجليزي)
//   2) البحث: كتاب ينط + "جاري البحث في القاموس..." (ثانيتين)
//   3) النتيجة: البطاقة تطلع بحركة نطّة + زر "جرّب اسم ثاني"
//
// يتركّب على أي SceneObject، وتعطيه في الـ Inspector:
//   Background : Screen Image فيها bg.png (نستخدمها قالب لباقي الصور)
//   Font       : QamoosTajawal-ExtraBold.ttf
//   والصور: start, kb_ar, kb_en, press, book, loading, result

import { Card, cleanDisplayName, makeCard } from "./CardGenerator";
import { UI } from "./DictionaryData";
import { toVisual } from "./ArabicText";
import {
  Box, KB, KEYS_AR, KEYS_EN, KeyRect, LOADING, RESULT, START, STAGE_H, STAGE_W, keyRects,
} from "./Layout";

const INK = "#2B1B4D";
const PURPLE = "#4B32C8";
const MUTED = "#8C84A0";
const PILL_INK = "#5A4300";
const MAX_NAME = 18;
const PX_TO_SIZE = 0.8; // design pixels -> Lens text size (fine-tune with Text Scale)

type Screen = "start" | "loading" | "result";

interface Anim { t0: number; dur: number; step: (p: number) => void; done?: () => void; }

function hex(c: string, alpha = 1): vec4 {
  const n = parseInt(c.replace("#", ""), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha);
}

const EMOJI = /(?:[\uD83C-\uD83E][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B50\u2B55]|\uFE0F|\u200D)/g;

function inside(b: Box, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function easeOutBack(p: number): number {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

@component
export class DictionaryLens extends BaseScriptComponent {
  @input
  @hint("Screen Image فيها bg.png")
  background: SceneObject;

  @input
  @hint("الخط العربي: QamoosTajawal-ExtraBold")
  font: Font;

  @input startTex: Texture;
  @input kbArTex: Texture;
  @input kbEnTex: Texture;
  @input pressTex: Texture;
  @input bookTex: Texture;
  @input loadingTex: Texture;
  @input resultTex: Texture;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("لو الإيموجي طلع مربعات، طفّه")
  showEmoji: boolean = true;

  @input
  @hint("تكبير/تصغير النصوص المتغيرة (الاسم، المعاني...)")
  textScale: number = 1.0;

  @input
  @hint("مدة شاشة البحث بالثواني")
  searchSeconds: number = 2.0;

  @input
  @hint("للتجربة في Preview بس: يبحث عن هالاسم على طول. امسحه قبل النشر")
  previewName: string = "";

  private template: Image;
  private order = 1;
  private cam: Camera = null;
  private stage: SceneObject;
  private stageST: ScreenTransform;
  private stageRect = { cx: 0, cy: 0, hw: 1, hh: 1 };

  private groups: { [k: string]: SceneObject } = {};
  private kbImage: Image;
  private press: SceneObject;
  private pressUntil = 0;
  private fieldText: Text;
  private book: ScreenTransform;
  private texts: { [k: string]: Text } = {};

  private screen: Screen = "start";
  private lang: "ar" | "en" = "ar";
  private typed = "";
  private lastName = "";
  private recent: { [k: string]: boolean } = {};
  private anims: Anim[] = [];
  private searchEnds = 0;

  onAwake() {
    if (!this.background || !this.font) {
      print("❌ DictionaryLens: لازم تحط Background و Font في الـ Inspector");
      return;
    }
    const missing = ["startTex", "kbArTex", "kbEnTex", "pressTex", "bookTex", "loadingTex", "resultTex"]
      .filter((k) => !(this as any)[k]);
    if (missing.length) print("⚠️ DictionaryLens: صور ناقصة في الـ Inspector: " + missing.join(", "));

    this.template = this.background.getComponent("Component.Image") as Image;
    if (!this.template) {
      print("❌ Background لازم يكون Screen Image");
      return;
    }
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    const bgST = this.background.getComponent("Component.ScreenTransform") as ScreenTransform;
    bgST.anchors = Rect.create(-1, 1, -1, 1);
    bgST.offsets = Rect.create(0, 0, 0, 0);

    this.build();
    this.layoutStage();
    this.show("start");

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));

    const preset = cleanDisplayName(this.previewName);
    if (preset) {
      this.typed = preset;
      this.search();
    }
  }

  // ---------------- building ----------------

  private build() {
    const parent = this.background.getParent();
    this.stage = this.makeObject(parent, "Stage");
    this.stageST = this.stage.getComponent("Component.ScreenTransform") as ScreenTransform;

    for (const g of ["start", "loading", "result"]) {
      const o = this.makeObject(this.stage, "Screen_" + g);
      const st = o.getComponent("Component.ScreenTransform") as ScreenTransform;
      st.anchors = Rect.create(-1, 1, -1, 1);
      this.groups[g] = o;
    }

    // start
    const s = this.groups["start"];
    this.makeImage(s, "StartImage", START.image, this.startTex);
    this.kbImage = this.makeImage(s, "Keyboard", KB.image, this.kbArTex);
    this.press = this.makeImage(s, "KeyPress", { x: 0, y: 0, w: 82, h: 110 }, this.pressTex).getSceneObject();
    this.press.enabled = false;
    this.fieldText = this.makeText(s, "NameField", START.fieldText, 60, INK, "center");

    // loading
    const l = this.groups["loading"];
    this.book = this.makeImage(l, "Book", LOADING.book, this.bookTex).getSceneObject()
      .getComponent("Component.ScreenTransform") as ScreenTransform;
    this.makeImage(l, "Searching", LOADING.text, this.loadingTex);

    // result
    const r = this.groups["result"];
    this.makeImage(r, "Card", RESULT.image, this.resultTex);
    const t = this.texts;
    t["name"] = this.makeText(r, "Name", RESULT.name, 130, INK, "right");
    t["m1"] = this.makeText(r, "Meaning1", RESULT.meaning1, 42, INK, "right");
    t["m2"] = this.makeText(r, "Meaning2", RESULT.meaning2, 42, INK, "right");
    t["example"] = this.makeText(r, "Example", RESULT.exampleText, 40, INK, "right");
    RESULT.synonyms.forEach((b, i) => (t["syn" + i] = this.makeText(r, "Synonym" + i, b, 38, PILL_INK, "center")));
    t["pop"] = this.makeText(r, "Popularity", RESULT.popularityValue, 92, PURPLE, "center");
    t["rarity"] = this.makeText(r, "Rarity", RESULT.rarityValue, 70, PURPLE, "center");
    t["note"] = this.makeText(r, "Note", RESULT.note, 36, MUTED, "center");
  }

  private makeObject(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(parent);
    o.layer = parent.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  /** Box in stage design pixels -> anchors inside a full-stage group. */
  private anchors(b: Box, dy = 0): Rect {
    const l = (b.x / STAGE_W) * 2 - 1;
    const r = ((b.x + b.w) / STAGE_W) * 2 - 1;
    const t = 1 - ((b.y + dy) / STAGE_H) * 2;
    const bot = 1 - ((b.y + dy + b.h) / STAGE_H) * 2;
    return Rect.create(l, r, bot, t);
  }

  private place(o: SceneObject, b: Box, dy = 0) {
    const st = o.getComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = this.anchors(b, dy);
    st.offsets = Rect.create(0, 0, 0, 0);
  }

  private makeImage(parent: SceneObject, name: string, b: Box, tex: Texture): Image {
    const o = this.makeObject(parent, name);
    this.place(o, b);
    const img = o.createComponent("Component.Image") as Image;
    img.mainMaterial = this.template.mainMaterial.clone();
    if (tex) img.mainPass.baseTex = tex;
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    return img;
  }

  private makeText(parent: SceneObject, name: string, b: Box, px: number, color: string, align: string): Text {
    const o = this.makeObject(parent, name);
    this.place(o, b);
    const t = o.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.size = px * PX_TO_SIZE * (this.textScale > 0 ? this.textScale : 1);
    t.textFill.color = hex(color);
    t.horizontalAlignment =
      align === "center" ? HorizontalAlignment.Center : align === "left" ? HorizontalAlignment.Left : HorizontalAlignment.Right;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Shrink;
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    return t;
  }

  // ---------------- layout & frame loop ----------------

  /** Fits the 1080x1920 stage inside the screen (full width on tall phones). */
  private layoutStage() {
    if (!this.cam) {
      let o = this.background;
      while (o && !this.cam) {
        this.cam = o.getComponent("Component.Camera") as Camera;
        o = o.getParent();
      }
    }
    const aspect = this.cam ? this.cam.aspect : 9 / 16; // width / height
    const want = STAGE_W / STAGE_H;
    let hw = 1, hh = 1;
    if (aspect < want) hh = aspect / want; // taller screen: full width, empty bands top & bottom
    else hw = want / aspect; // wider screen: full height
    this.stageRect = { cx: 0, cy: 0, hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
  }

  private update() {
    if (!this.stageST) return;
    this.layoutStage();
    const now = getTime();

    // animations
    const left: Anim[] = [];
    for (const a of this.anims) {
      const p = Math.min(1, (now - a.t0) / a.dur);
      a.step(p);
      if (p < 1) left.push(a);
      else if (a.done) a.done();
    }
    this.anims = left;

    if (this.press && this.press.enabled && now > this.pressUntil) this.press.enabled = false;

    if (this.screen === "start") this.drawField(now);
    if (this.screen === "loading") {
      const bounce = Math.abs(Math.sin(now * 6)) * -40; // up and down, in design px
      this.place(this.book.getSceneObject(), LOADING.book, bounce);
      if (now >= this.searchEnds) this.showResult();
    }
  }

  private drawField(now: number) {
    const cursor = Math.floor(now * 2) % 2 === 0 ? "|" : " ";
    if (this.typed.length === 0) {
      this.fieldText.textFill.color = hex(MUTED);
      this.setText(this.fieldText, UI.placeholder, 0);
    } else {
      this.fieldText.textFill.color = hex(INK);
      this.setText(this.fieldText, this.typed + cursor, 0);
    }
  }

  // ---------------- input ----------------

  private onTap(e: TapEvent) {
    // tap position: 0..1 from the top-left of the screen -> stage design pixels
    const p = e.getTapPosition();
    const sx = p.x * 2 - 1;
    const sy = 1 - p.y * 2;
    const r = this.stageRect;
    const lx = (sx - r.cx) / r.hw; // -1..1 inside the stage
    const ly = (sy - r.cy) / r.hh;
    const x = ((lx + 1) / 2) * STAGE_W;
    const y = ((1 - ly) / 2) * STAGE_H;

    if (this.screen === "start") this.tapStart(x, y);
    else if (this.screen === "result" && inside(RESULT.again, x, y)) {
      this.typed = "";
      this.show("start");
    }
  }

  private tapStart(x: number, y: number) {
    if (inside(START.button, x, y)) {
      this.search();
      return;
    }
    const keys: KeyRect[] = keyRects(this.lang === "ar" ? KEYS_AR : KEYS_EN);
    for (const k of keys) {
      if (inside(k, x, y)) {
        this.flash(k);
        this.type(this.lang === "en" && this.typed.length === 0 ? k.key.toUpperCase() : k.key);
        return;
      }
    }
    if (inside(KB.space, x, y)) {
      this.flash(KB.space);
      if (this.typed.length > 0 && this.typed[this.typed.length - 1] !== " ") this.type(" ");
    } else if (inside(KB.backspace, x, y)) {
      this.flash(KB.backspace);
      const chars = Array.from(this.typed);
      chars.pop();
      this.typed = chars.join("");
    } else if (inside(KB.toggle, x, y)) {
      this.flash(KB.toggle);
      this.lang = this.lang === "ar" ? "en" : "ar";
      const tex = this.lang === "ar" ? this.kbArTex : this.kbEnTex;
      if (tex) this.kbImage.mainPass.baseTex = tex;
    }
  }

  private type(ch: string) {
    if (Array.from(this.typed).length >= MAX_NAME) return;
    // capitalise English words after a space too
    if (this.lang === "en" && this.typed.length > 0 && this.typed[this.typed.length - 1] === " ") ch = ch.toUpperCase();
    this.typed += ch;
  }

  private flash(b: Box) {
    if (!this.press) return;
    this.place(this.press, b);
    this.press.enabled = true;
    this.pressUntil = getTime() + 0.12;
  }

  // ---------------- screens ----------------

  private show(s: Screen) {
    this.screen = s;
    for (const k in this.groups) this.groups[k].enabled = k === s;
  }

  private search() {
    const name = cleanDisplayName(this.typed);
    if (!name) {
      // nothing typed: give the field a little shake
      const t0 = getTime();
      this.anims.push({
        t0, dur: 0.35,
        step: (p) => this.place(this.fieldText.getSceneObject(), { ...START.fieldText, x: START.fieldText.x + Math.sin(p * 25) * 18 * (1 - p) }),
      });
      return;
    }
    this.typed = name;
    this.searchEnds = getTime() + Math.max(0.5, this.searchSeconds);
    this.show("loading");
  }

  private showResult() {
    const name = this.typed;
    let card: Card;
    if (name === this.lastName) {
      // same name again = search again: a fresh random card
      if (Object.keys(this.recent).length > 40) this.recent = {};
      card = makeCard(name, false, Math.random, this.recent);
    } else {
      this.recent = {};
      card = makeCard(name, true); // same name -> same first card
    }
    this.lastName = name;
    this.render(card);
    this.show("result");

    // pop in: small -> slightly too big -> settle
    const st = this.groups["result"].getComponent("Component.ScreenTransform") as ScreenTransform;
    this.anims.push({
      t0: getTime(), dur: 0.5,
      step: (p) => {
        const s = 0.55 + 0.45 * easeOutBack(p);
        try { st.scale = new vec3(s, s, 1); } catch (e) { /* no scale: just appear */ }
      },
    });
  }

  private render(c: Card) {
    const t = this.texts;
    this.setText(t["name"], c.name, 12);
    this.setText(t["m1"], c.meanings[0], 34);
    this.setText(t["m2"], c.meanings[1], 34);
    this.setText(t["example"], "«" + c.example + "»", 38);
    for (let i = 0; i < 3; i++) this.setText(t["syn" + i], c.synonyms[i], 10);
    this.setText(t["pop"], c.popularity, 0);
    this.setText(t["rarity"], c.rarity.label + " " + c.rarity.emoji, 12);
    t["rarity"].textFill.color = hex(c.rarity.color);
    this.setText(t["note"], c.note, 40);
  }

  /** lineChars: where to wrap in Arabic Fallback mode (0 = never). */
  private setText(t: Text, value: string, lineChars: number) {
    if (!t) return;
    let s = value;
    if (!this.showEmoji) s = s.replace(EMOJI, "").replace(/\s+/g, " ").trim();
    if (this.arabicFallback) s = toVisual(s, lineChars);
    t.text = s;
  }
}
