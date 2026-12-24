// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the lens code and tools/make_ui.cjs.
// Safe zone: everything you tap or read is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;
export const MAX_LETTERS = 12;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
export const inside = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

// ---------- typing ----------
export const TITLE = box(40, 232, 1000, 96); // title_ar / title_en
export const FIELD = box(186, 686, 708, 112); // field.png, the typed name is live text on it
export const KB = {
  image: box(20, 810, 1040, 630), // kb_ar / kb_en
  lastY: 1311,
  lastH: 108,
};
export interface KeyRect extends Box { key: string; }
// Left to right as on screen.
export const KEYS_AR = ["ضصثقفغعهخحج", "شسيبلاتنمكط", "ذءؤرىةوزظد", "أإآئ"].map((r) => r.split(""));
export const KEYS_EN = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((r) => r.split(""));
/** The last row. Its order follows the approved screens: "sign" is on the left in Arabic, on the right in English. */
export const LAST_ROW: { [lang: string]: { [key: string]: Box } } = {
  ar: { sign: box(40, 1311, 350, 108), lang: box(410, 1311, 130, 108), space: box(554, 1311, 242, 108), del: box(810, 1311, 230, 108) },
  en: { del: box(40, 1311, 200, 108), space: box(254, 1311, 268, 108), lang: box(536, 1311, 130, 108), sign: box(680, 1311, 350, 108) },
};
export function keyRects(lang: string): KeyRect[] {
  const ar = lang === "ar", w = ar ? 82 : 90, h = ar ? 106 : 136, gap = 11, y0 = ar ? 830 : 836, dy = ar ? 118 : 152;
  const out: KeyRect[] = [];
  (ar ? KEYS_AR : KEYS_EN).forEach((row, r) => {
    let x = 540 - (row.length * (w + gap) - gap) / 2;
    for (const key of row) {
      out.push({ key, x, y: y0 + r * dy, w, h });
      x += w + gap;
    }
  });
  return out;
}
/** The key under the finger. The small gaps between keys belong to the nearest key. */
export const hitKey = (keys: KeyRect[], x: number, y: number): KeyRect | undefined =>
  keys.find((k) => inside(box(k.x - 5.5, k.y - 6, k.w + 11, k.h + 12), x, y));

// ---------- the signature ----------
export const PAPER = box(80, 790, 920, 430);
/** paper.png: the paper with its shadow. */
export const PAPER_IMAGE = box(35, 760, 1010, 525);
/** pen.png and the nib inside it. */
export const PEN = { w: 320, h: 360, nibX: 55, nibY: 295 };
/** The ink picture. The signature is fitted inside it. */
export const INK = box(110, 795, 860, 420);
export const FIT = { w: 0.94, h: 0.92 };
export const COMMENT = box(90, 1236, 900, 78); // comment_ar_0.. / comment_en_0..
/** style button i; the Arabic row starts on the right */
export const styleBox = (i: number, lang: string): Box => box((lang === "ar" ? 840 - i * 300 : 240 + i * 300) - 135, 1326, 270, 104);
export const AGAIN = box(700, 672, 292, 100); // again_ar / again_en: the label and the round button
