// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Screen 1: names. The face shows between the title and the fields. */
export const INPUT = {
  title: box(240, 240, 600, 140), // title.png
  field1: box(555, 660, 435, 130), // right: your name (field.png / field_on.png)
  field2: box(90, 660, 435, 130), // left: friend's name
};

export const KB = {
  image: box(20, 810, 1040, 630), // kb.png (letters baked in)
  rowY: [825, 948, 1071, 1194],
  rowH: 108,
  keyW: 82,
  gap: 12,
  space: box(410, 1320, 380, 108), // baked in kb.png
  backspace: box(810, 1320, 230, 108), // baked in kb.png
  action: box(40, 1320, 350, 108), // btn_next.png then btn_sign.png
};

// Left to right as on screen.
export const KEYS_AR: string[][] = [
  ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج"],
  ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط"],
  ["ذ", "ء", "ؤ", "ر", "ى", "ة", "و", "ز", "ظ", "د"],
  ["أ", "إ", "آ", "ئ"],
];

export interface KeyRect extends Box { key: string; }
export function keyRects(): KeyRect[] {
  const out: KeyRect[] = [];
  KEYS_AR.forEach((row, r) => {
    let x = KB.image.x + (KB.image.w - (row.length * (KB.keyW + KB.gap) - KB.gap)) / 2;
    for (const key of row) {
      out.push({ key, x, y: KB.rowY[r], w: KB.keyW, h: KB.rowH });
      x += KB.keyW + KB.gap;
    }
  });
  return out;
}

/** Screen 2: the contract sits in the lower half so the face stays visible above it. */
export const CONTRACT = {
  names: box(90, 240, 900, 130), // names.png + live "فهد  ×  سعد"
  paper: box(90, 700, 900, 590), // paper.png (header baked in)
  percent: box(150, 815, 780, 130), // live "نسبة الخوة ٨٧٪"
  percentSign: box(150, 815, 172, 130), // "٪" alone, against its right edge
  percentText: box(330, 815, 600, 130), // "نسبة الخوة ٨٧", against its left edge, so the number touches the sign
  clauses: [box(150, 955, 780, 85), box(150, 1045, 780, 85), box(150, 1135, 780, 85)], // live text
  stamp: box(80, 1210, 230, 230), // stamp_0..2.png, lands last, on the bottom-left corner, clear of the text
  again: box(430, 1310, 560, 120), // btn_again.png
};

export function inside(b: Box, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
export function tapBoxes(): Box[] {
  return [INPUT.field1, INPUT.field2, KB.space, KB.backspace, KB.action, CONTRACT.again, ...keyRects()];
}
