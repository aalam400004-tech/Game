// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;
export const MAX_LETTERS = 10;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const TITLE = box(140, 240, 800, 130); // prompt, then the live name

/** A flower picture is FLOWER.w x FLOWER.h; the bottom of its stem is the pivot. */
export const FLOWER = { w: 190, h: 470 };
/** Where all stems meet (under the bow): while typing, on the bow screen, and on the final screen. */
export const PIVOT = { typing: { x: 540, y: 775 }, bow: { x: 540, y: 930 }, final: { x: 540, y: 1210 } };
/** Stem angle in degrees for flower i (0 = straight up); fills centre then left and right. */
export const ANGLES = [0, -13, 13, -22, 22, -7, 7, -17, 17, 3];
/** Stem length of flower i (scale about the pivot). Draw longest first, so shorter ones overlap in front. */
export const LENGTHS = [1, 0.86, 0.9, 0.72, 0.76, 0.66, 0.7, 0.58, 0.6, 0.5];
/** filler.png (greenery behind all flowers): 600 x 500, its point (300, 480) sits on the pivot. */
export const FILLER = { w: 600, h: 500, px: 300, py: 480 };

/** While typing, flowers and bow are drawn smaller so the bow stays above the keyboard. */
export const TYPING_SCALE = 0.75;
/** Name of the flower of the last typed letter, shown for 1 s. */
export const FLOWER_LABEL = box(340, 375, 400, 70);
export const FLOWER_NAMES_AR = ["أقحوان", "ورد", "توليب", "خزامى", "ياسمين", "قرنفل", "نرجس", "جُريس", "شقائق النعمان", "قطيفة"];
export const FLOWER_NAMES_EN = ["Daisy", "Rose", "Tulip", "Lavender", "Jasmine", "Carnation", "Narcissus", "Bluebell", "Poppy", "Marigold"];
// flower i has name FLOWER_NAMES_*[i % 10]

export const BOW = { w: 250, h: 210 }; // centred on the pivot

export const KB = {
  image: box(15, 885, 1050, 555), // kb_ar.png / kb_en.png
  rowY: [895, 1002, 1109, 1216],
  rowH: 100,
  keyW: 84,
  gap: 11,
  ok: box(30, 1324, 230, 108),
  space: box(275, 1324, 390, 108),
  del: box(680, 1324, 180, 108),
  lang: box(875, 1324, 175, 108),
};
// Left to right as on screen.
export const KEYS_AR = ["ضصثقفغعهخحج", "شسيبلاتنمكط", "ذءؤرىةوزظد", "أإآئ"].map((r) => r.split(""));
export const KEYS_EN = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((r) => r.split(""));

/** Every letter has its own flower (0..28). Hamza and end forms share their base letter's flower. */
export const ABC_AR = "ابتثجحخدذرزسشصضطظعغفقكلمنهويء";
export const SAME_AS: { [k: string]: string } = { "أ": "ا", "إ": "ا", "آ": "ا", "ؤ": "و", "ئ": "ي", "ى": "ي", "ة": "ه" };
export const ABC_EN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function flowerIndex(ch: string): number {
  const en = ABC_EN.indexOf(ch.toUpperCase());
  return en >= 0 ? en : ABC_AR.indexOf(SAME_AS[ch] || ch);
}

export interface KeyRect extends Box { key: string; }
export function keyRects(rows: string[][]): KeyRect[] {
  const out: KeyRect[] = [];
  const top = rows.length === 3 ? 1 : 0; // English uses the lower three rows
  rows.forEach((row, r) => {
    const w = rows.length === 3 ? 93 : KB.keyW;
    let x = KB.image.x + (KB.image.w - (row.length * (w + KB.gap) - KB.gap)) / 2;
    for (const key of row) {
      out.push({ key, x, y: KB.rowY[r + top], w, h: KB.rowH });
      x += w + KB.gap;
    }
  });
  return out;
}

export const BOWS = {
  // six choices around the bouquet, then OK
  choices: [box(60, 560, 220, 185), box(60, 800, 220, 185), box(60, 1040, 220, 185), box(800, 560, 220, 185), box(800, 800, 220, 185), box(800, 1040, 220, 185)],
  ok: box(390, 1300, 300, 120),
};

export const FINAL = {
  ribbon: box(190, 1290, 700, 140), // ribbon.png + live name
  hint: box(190, 240, 700, 90), // hint_bg_ar/en.png, fades after 2 s
  again: box(910, 1300, 130, 130), // again.png
};
