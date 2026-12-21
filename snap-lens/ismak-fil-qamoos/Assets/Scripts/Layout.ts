// Layout.ts — where everything sits, in "design pixels" on a 1080 x 1920 stage.
// The stage is fitted to the phone screen by DictionaryLens.ts.
// tools/make_assets.cjs draws the PNGs from these same numbers, so the
// baked pictures and the live text/tap areas always line up.

export const STAGE_W = 1080;
export const STAGE_H = 1920;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

// ---------- start screen ----------
export const START = {
  image: box(0, 60, 1080, 840), // start.png: book, title, subtitle, field, button
  field: box(150, 560, 780, 130),
  fieldText: box(190, 570, 700, 110),
  button: box(150, 730, 780, 120),
};

// ---------- built-in keyboard ----------
export const KB = {
  image: box(20, 900, 1040, 660), // kb_ar.png / kb_en.png
  rowY: [920, 1046, 1172, 1298],
  rowH: 110,
  keyW: 82,
  gap: 12,
  bottomY: 1424,
  toggle: box(120, 1424, 190, 110), // ABC / عربي
  space: box(330, 1424, 420, 110),
  backspace: box(770, 1424, 190, 110),
};

// Rows are listed left to right as they appear on screen.
export const KEYS_AR: string[][] = [
  ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج"],
  ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط"],
  ["ذ", "ء", "ؤ", "ر", "ى", "ة", "و", "ز", "ظ", "د"],
  ["أ", "إ", "آ", "ئ"],
];
export const KEYS_EN: string[][] = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
  [],
];

export interface KeyRect extends Box { key: string; }

/** Rectangles of the letter keys (not the bottom row), centred per row. */
export function keyRects(rows: string[][]): KeyRect[] {
  const out: KeyRect[] = [];
  const span = KB.image.w;
  rows.forEach((row, r) => {
    const n = row.length;
    // English rows have fewer keys, so they get wider keys like a phone keyboard
    const w = rows === KEYS_EN ? 92 : KB.keyW;
    const total = n * w + (n - 1) * KB.gap;
    let x = KB.image.x + (span - total) / 2;
    for (const k of row) {
      out.push({ key: k, x, y: KB.rowY[r], w, h: KB.rowH });
      x += w + KB.gap;
    }
  });
  return out;
}

// ---------- searching screen ----------
export const LOADING = {
  book: box(390, 620, 300, 300), // book.png, bounces while "searching"
  text: box(90, 960, 900, 220), // loading.png: "جاري البحث في القاموس..."
};

// ---------- result card ----------
// result.png covers card + hint + "try another name" button.
export const RESULT = {
  image: box(60, 110, 960, 1700),
  card: box(90, 130, 900, 1420),
  name: box(130, 260, 820, 160),
  meaning1: box(130, 515, 740, 110),
  meaning2: box(130, 640, 740, 110),
  circle1: box(890, 542, 56, 56),
  circle2: box(890, 667, 56, 56),
  exampleBox: box(130, 780, 820, 180),
  exampleText: box(160, 835, 760, 115),
  synonyms: [box(710, 1040, 240, 80), box(455, 1040, 240, 80), box(200, 1040, 240, 80)], // right to left
  popularityBox: box(545, 1150, 405, 190),
  rarityBox: box(130, 1150, 405, 190),
  popularityValue: box(560, 1165, 375, 110),
  rarityValue: box(145, 1165, 375, 110),
  note: box(130, 1352, 820, 60),
  again: box(330, 1680, 420, 110), // "جرّب اسم ثاني"
};
