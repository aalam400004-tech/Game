// Layout.ts — where everything sits, in "design pixels" on a 1080 x 1920 stage.
// HazzirFazzir.ts fits the stage to the phone screen; tools/make_assets.cjs draws
// the PNGs from these same numbers, so pictures, live text and tap areas line up.
//
// Safe zone (Snapchat buttons): nothing you tap is above y=230 or below y=1440.
// On a tall phone (19.5:9) the stage sits in the middle with empty bands, so
// stage y 230..1440 lands at about 19%..70% of the real screen.

export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

// ---------- start ----------
export const START = {
  card: box(90, 300, 900, 640), // start.png: bulb, title, subtitle
  button: box(240, 1180, 600, 160), // start_btn.png "ابدأ التحدي"
};

// ---------- question ----------
export const GAME = {
  hud: box(90, 250, 900, 100), // hud.png: two pills (score with star / progress)
  progress: box(560, 255, 400, 90), // live: "سؤال ٣ من ١٠" (right pill)
  score: box(200, 255, 240, 90), // live: "٥" (left pill, star is in the picture)
  timerTrack: box(110, 372, 860, 22),
  card: box(90, 420, 900, 430), // card.png
  question: box(150, 455, 780, 360), // live text
  // 2 x 2 answers, read right to left: 0 = top right, 1 = top left, 2 = bottom right, 3 = bottom left
  answers: [box(555, 1070, 435, 165), box(90, 1070, 435, 165), box(555, 1260, 435, 165), box(90, 1260, 435, 165)],
  answerText: (b: Box): Box => box(b.x + 20, b.y + 12, b.w - 40, b.h - 24),
  feedback: box(290, 890, 500, 150), // fb_ok / fb_bad / fb_time.png, floats over the face
};

// ---------- result ----------
export const RESULT = {
  card: box(90, 250, 900, 640), // result.png: frame + share hint at the bottom
  score: box(140, 280, 800, 190), // live: "٧ من ١٠"
  rank: box(140, 470, 800, 330), // rank_r0..r4.png: icon + title + line
  button: box(240, 1180, 600, 160), // again_btn.png "العب مرة ثانية"
};

export function inside(b: Box, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

/** Every box someone can tap (used by the safe-zone test). */
export function tapBoxes(): Box[] {
  return [START.button, RESULT.button, ...GAME.answers];
}
