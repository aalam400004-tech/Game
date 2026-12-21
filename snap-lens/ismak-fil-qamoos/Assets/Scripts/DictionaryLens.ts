// DictionaryLens.ts — السكربت الرئيسي لفلتر "اسمك في القاموس".
// المرحلة 1: البطاقة + الاسم + المحتوى + إعادة البحث بفتح الفم.
// (الحركات والأصوات والكونفيتي تجي في المرحلة 2 و 3)
//
// يتركّب على أي SceneObject، وتعطيه في الـ Inspector:
//   Card  : الـ Screen Image اللي فيها صورة البطاقة card.png
//   Font  : QamoosTajawal-ExtraBold.ttf
// والباقي اختياري.

import { Card, cleanDisplayName, makeCard } from "./CardGenerator";
import { UI } from "./DictionaryData";
import { toVisual } from "./ArabicText";

// One text slot on the card. Anchors are in the card's own space: -1..1 both ways.
interface Slot {
  key: string;
  l: number; r: number; b: number; t: number;
  size: number;
  color: string;
  align?: "right" | "center" | "left";
  lineChars: number; // only for Arabic Fallback wrapping
}

const INK = "#2B1B4D"; // dark purple-black
const BODY = "#3C3450";
const MUTED = "#8C84A0";
const STRIPE = "#4A2A86";
const PILL = "#FFE993";

// Content runs from x = -0.84 (left) to x = 0.80 (right; the stripe sits after it).
const L = -0.84;
const R = 0.80;

const SLOTS: Slot[] = [
  { key: "title", l: -0.62, r: R, b: 0.82, t: 0.93, size: 30, color: STRIPE, lineChars: 30 },
  { key: "name", l: L, r: R, b: 0.58, t: 0.82, size: 96, color: INK, lineChars: 14 },
  { key: "pos", l: L, r: R, b: 0.49, t: 0.58, size: 30, color: MUTED, lineChars: 30 },
  { key: "m1", l: L, r: R, b: 0.25, t: 0.45, size: 34, color: BODY, lineChars: 30 },
  { key: "m2", l: L, r: R, b: 0.04, t: 0.24, size: 34, color: BODY, lineChars: 30 },
  { key: "example", l: L, r: R, b: -0.20, t: 0.00, size: 30, color: BODY, lineChars: 34 },
  { key: "synLabel", l: L, r: R, b: -0.30, t: -0.22, size: 28, color: STRIPE, lineChars: 30 },
  { key: "syn0", l: 0.27, r: R, b: -0.43, t: -0.31, size: 26, color: INK, align: "center", lineChars: 9 },
  { key: "syn1", l: -0.29, r: 0.25, b: -0.43, t: -0.31, size: 26, color: INK, align: "center", lineChars: 9 },
  { key: "syn2", l: L, r: -0.31, b: -0.43, t: -0.31, size: 26, color: INK, align: "center", lineChars: 9 },
  { key: "popularity", l: L, r: R, b: -0.535, t: -0.445, size: 30, color: INK, lineChars: 34 },
  { key: "rarity", l: L, r: R, b: -0.70, t: -0.545, size: 30, color: INK, lineChars: 34 },
  { key: "footer", l: L, r: R, b: -0.92, t: -0.75, size: 28, color: STRIPE, align: "center", lineChars: 32 },
];

function hex(c: string, alpha = 1): vec4 {
  const n = parseInt(c.replace("#", ""), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha);
}

const EMOJI = /(?:[\uD83C-\uD83E][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B50\u2B55]|\uFE0F|\u200D)/g;

@component
export class DictionaryLens extends BaseScriptComponent {
  @input
  @hint("الـ Screen Image حق البطاقة (فيها card.png)")
  card: SceneObject;

  @input
  @hint("خط عربي عريض: QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("لو الحروف العربية طلعت مقطعة أو بالمقلوب، فعّل هذا")
  arabicFallback: boolean = false;

  @input
  @hint("لو الإيموجي طلع مربعات، طفّه")
  showEmoji: boolean = true;

  @input
  @hint("تكبير/تصغير كل النصوص")
  textScale: number = 1.0;

  @input
  @hint("عرض البطاقة: نسبة من عرض الشاشة (0.3 إلى 0.95)")
  cardWidth: number = 0.62;

  @input
  @hint("للتجربة في Preview: اكتب اسم هنا عشان يتجاهل اسم سناب")
  previewName: string = "";

  private texts: { [key: string]: Text } = {};
  private hint: Text;
  private cardST: ScreenTransform;
  private aspect = 9 / 16;
  private displayName = "";
  private typedName = "";
  private keyboardOpen = false;
  private recent: { [k: string]: boolean } = {};
  private lastReroll = -10;
  private current: Card;

  onAwake() {
    if (!this.card || !this.font) {
      print("❌ DictionaryLens: لازم تحط Card و Font في الـ Inspector");
      return;
    }
    this.cardST = this.card.getComponent("Component.ScreenTransform");
    this.buildTexts();
    this.layoutCard();

    this.createEvent("UpdateEvent").bind(() => this.layoutCard());
    this.createEvent("TapEvent").bind((e) => this.onTap(e));

    const mouth = this.createEvent("MouthOpenedEvent");
    (mouth as any).faceIndex = 0;
    mouth.bind(() => this.reroll());
    const brows = this.createEvent("BrowsRaisedEvent");
    (brows as any).faceIndex = 0;
    brows.bind(() => this.reroll());

    this.loadName();
  }

  // ---------- name ----------

  private loadName() {
    const override = cleanDisplayName(this.previewName);
    if (override) {
      this.useName(override);
      return;
    }
    try {
      global.userContextSystem.requestDisplayName((name: string) => {
        const clean = cleanDisplayName(name);
        if (clean) this.useName(clean);
        else this.askForName();
      });
    } catch (e) {
      print("requestDisplayName failed: " + e);
      this.askForName();
    }
  }

  private useName(name: string) {
    this.displayName = name;
    this.recent = {};
    this.current = makeCard(name, true); // seeded: same name -> same first card
    this.render(this.current);
    this.setHint(UI.hintReroll);
  }

  private askForName() {
    this.setText(this.texts["name"], "؟", "name");
    this.setText(this.texts["m1"], UI.askName, "m1");
    this.setHint(UI.hintTypeName);
  }

  private onTap(e: TapEvent) {
    if (this.keyboardOpen) return;
    const p = e.getTapPosition();
    if (!this.displayName || (this.cardST && this.cardST.containsScreenPoint(p))) {
      this.openKeyboard();
    }
  }

  private openKeyboard() {
    const tis: any = (global as any).textInputSystem;
    if (!tis) return;
    const opts: any = new (TextInputSystem as any).KeyboardOptions();
    opts.enablePreview = true;
    opts.keyboardType = (TextInputSystem as any).KeyboardType.Text;
    opts.returnKeyType = (TextInputSystem as any).ReturnKeyType.Done;
    this.typedName = "";
    opts.onTextChanged = (text: string) => {
      this.typedName = text;
      this.setText(this.texts["name"], cleanDisplayName(text) || "؟", "name");
    };
    opts.onReturnKeyPressed = () => tis.dismissKeyboard();
    opts.onKeyboardStateChanged = (isOpen: boolean) => {
      this.keyboardOpen = isOpen;
      if (!isOpen) {
        const n = cleanDisplayName(this.typedName);
        if (n) this.useName(n);
        else if (this.displayName) this.render(this.current);
      }
    };
    this.keyboardOpen = true;
    tis.requestKeyboard(opts);
  }

  // ---------- results ----------

  private reroll() {
    const now = getTime();
    if (!this.displayName || this.keyboardOpen || now - this.lastReroll < 1.5) return;
    this.lastReroll = now;
    if (Object.keys(this.recent).length > 40) this.recent = {};
    this.current = makeCard(this.displayName, false, Math.random, this.recent);
    this.render(this.current);
  }

  private render(c: Card) {
    const t = this.texts;
    this.setText(t["title"], UI.title, "title");
    this.setText(t["name"], c.name, "name");
    this.setText(t["pos"], UI.partOfSpeech, "pos");
    this.setText(t["m1"], "1. " + c.meanings[0], "m1");
    this.setText(t["m2"], "2. " + c.meanings[1], "m2");
    this.setText(t["example"], UI.exampleLabel + " «" + c.example + "»", "example");
    this.setText(t["synLabel"], UI.synonymsLabel, "synLabel");
    for (let i = 0; i < 3; i++) this.setText(t["syn" + i], c.synonyms[i], "syn" + i);
    this.setText(t["popularity"], UI.popularityLabel + " " + c.popularity, "popularity");
    this.setText(
      t["rarity"],
      UI.rarityLabel + " " + c.rarity.label + " " + c.rarity.emoji + " – " + c.rarityText,
      "rarity",
    );
    t["rarity"].textFill.color = hex(c.rarity.color);
    this.setBackground(t["rarity"], hex(c.rarity.color, 0.14));
    this.setText(t["footer"], UI.footer, "footer");
  }

  // ---------- building the UI ----------

  private buildTexts() {
    const scale = this.textScale > 0 ? this.textScale : 1;
    for (const s of SLOTS) {
      const t = this.makeText(this.card, "txt_" + s.key, Rect.create(s.l, s.r, s.b, s.t), s.size * scale, s.color, s.align);
      if (s.key.indexOf("syn") === 0 && s.key !== "synLabel") this.setBackground(t, hex(PILL));
      this.texts[s.key] = t;
    }
    // hint at the bottom of the screen, outside the card
    const parent = this.card.getParent();
    if (parent && parent.getComponent("Component.ScreenTransform")) {
      this.hint = this.makeText(parent, "txt_hint", Rect.create(-0.9, 0.9, -0.9, -0.78), 34 * scale, "#FFFFFF", "center");
      this.setBackground(this.hint, hex("#4A2A86", 0.85));
    }
  }

  private makeText(parent: SceneObject, name: string, anchors: Rect, size: number, color: string, align?: string): Text {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    obj.layer = parent.layer;
    const st = obj.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = anchors;
    st.offsets = Rect.create(0, 0, 0, 0);
    const t = obj.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.size = size;
    t.textFill.color = hex(color);
    t.horizontalAlignment =
      align === "center" ? HorizontalAlignment.Center : align === "left" ? HorizontalAlignment.Left : HorizontalAlignment.Right;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Shrink;
    try {
      const img = this.card.getComponent("Component.Image") as Image;
      if (img) t.setRenderOrder(img.getRenderOrder() + 1);
    } catch (e) { /* render order not supported: hierarchy order is used */ }
    t.text = "";
    return t;
  }

  private setBackground(t: Text, color: vec4) {
    try {
      const bg: any = t.backgroundSettings;
      bg.enabled = true;
      bg.fill.color = color;
      bg.margins = Rect.create(1.2, 1.2, 0.5, 0.5);
      if ("cornerRadius" in bg) bg.cornerRadius = 1.5;
    } catch (e) {
      print("text background not available: " + e);
    }
  }

  private setText(t: Text, value: string, key: string) {
    if (!t) return;
    let s = value;
    if (!this.showEmoji) s = s.replace(EMOJI, "").replace(/\s+/g, " ").trim();
    if (this.arabicFallback) {
      const slot = SLOTS.filter((x) => x.key === key)[0];
      s = toVisual(s, slot ? slot.lineChars : 0);
    }
    t.text = s;
  }

  private setHint(s: string) {
    if (this.hint) this.setText(this.hint, s, "hint");
  }

  /** Keeps the card at a 2:3 shape near the top of the screen, whatever the screen size. */
  private layoutCard() {
    if (!this.cardST) return;
    const cam = this.findCamera();
    if (cam) this.aspect = cam.aspect; // width / height
    // screen space is -1..1, so a half-width of 0.62 is 62% of the screen width
    const halfW = Math.min(0.95, Math.max(0.3, this.cardWidth));
    const halfH = halfW * 1.5 * this.aspect; // keep 2:3 in pixels
    const cy = 1 - halfH - 0.12; // just under the top edge
    this.cardST.anchors = Rect.create(-halfW, halfW, cy - halfH, cy + halfH);
    this.cardST.offsets = Rect.create(0, 0, 0, 0);
  }

  private camCache: Camera = null;
  private findCamera(): Camera {
    if (this.camCache) return this.camCache;
    let o = this.card;
    while (o) {
      const c = o.getComponent("Component.Camera") as Camera;
      if (c) return (this.camCache = c);
      o = o.getParent();
    }
    return null;
  }
}
