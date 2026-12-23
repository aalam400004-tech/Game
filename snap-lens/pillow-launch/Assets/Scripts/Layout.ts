// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the lens code; tools/make_assets.cjs mirrors the numbers.
// Safe zone: throws start, and buttons and numbers sit, between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;
export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
export interface Spot { x: number; y: number; s: number; deg: number; } // s = scale, deg = clockwise

/** Backgrounds (majlis.png with the face hole, sky.jpg, land.jpg) go past the stage for tall phones and tablets. */
export const BG = box(-260, -300, 1600, 2520);
/** The part of the majlis behind the hole, shown when the live face is not. */
export const PATCH = box(300, 310, 480, 590);

/** The whole head is a photo in an oval. Half sizes at scale 1, around the oval centre. */
export const OVAL = { rx: 187, ry: 233 };
export const HEAD = { w: 420, h: 512, px: 210, py: 256 }; // ring.png, head_default.png
/** Side of the square camera crop at scale 1. */
export const CROP = 486;
/** (px, py) is the neck. */
export const BODY_SIT = { w: 760, h: 560, px: 380, py: 40 };
export const BODY_FLY = { w: 860, h: 720, px: 430, py: 180 };
/** From the oval centre to the neck, at head scale 1. */
export const NECK = 175;

export const SIT = {
  head: { x: 540, y: 603, s: 1.17, deg: 0 },
  body: { x: 540, y: 760, s: 1.05, deg: 0 },
  pillow: { x: 530, y: 1300, s: 0.8, deg: -8 },
  finger: { x: 650, y: 1330 },
  arrow: box(490, 940, 100, 270),
};
export const HIT = {
  head: { x: 470, y: 605, s: 1.22, deg: -20 },
  body: { x: 540, y: 850, s: 1, deg: -8 },
  pillow: { x: 740, y: 640, s: 1, deg: 70 },
  burst: box(-60, 0, 1200, 1200),
  squash: 0.18, // 0.18 = 18% wider and as much lower
};
export const FLY = {
  head: { x: 620, y: 760, s: 1.25, deg: 20 },
  bodyTurn: 16, // the body hangs behind the head
  city: box(0, 1200, 1080, 1040),
  ground: box(0, 1180, 1080, 1060),
  number: { x: 540, y: 350, s: 0.8 },
};
export const LAND = {
  head: { x: 540, y: 930, s: 1.3, deg: 6 },
  body: { x: 540, y: 880, s: 1, deg: 180 },
  sand: box(220, 1080, 640, 220),
  pillow: { x: 900, y: 1500, s: 0.5, deg: 24 },
  confetti: box(0, 200, 1080, 800),
  number: { x: 540, y: 380, s: 1.3 },
  replay: box(440, 1240, 200, 200),
};
/** digit_0..9.png and digit_m.png */
export const DIGIT = { w: 140, h: 200, mW: 170, step: 118 };

// ---------- helpers ----------
export interface Placed { x: number; y: number; w: number; h: number; deg: number; } // x, y = the middle
export const at = (b: Box, deg = 0): Placed => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h, deg });
export const inside = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixSpot = (a: Spot, b: Spot, k: number): Spot => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), s: mix(a.s, b.s, k), deg: mix(a.deg, b.deg, k) });

/** A picture hung by its pivot on a spot. kx, ky squash it along its own sides. */
export function hang(g: { w: number; h: number; px: number; py: number }, p: Spot, kx = 1, ky = 1): Placed {
  const a = (p.deg * Math.PI) / 180, ox = (g.w / 2 - g.px) * p.s * kx, oy = (g.h / 2 - g.py) * p.s * ky;
  return { x: p.x + ox * Math.cos(a) - oy * Math.sin(a), y: p.y + ox * Math.sin(a) + oy * Math.cos(a), w: g.w * p.s * kx, h: g.h * p.s * ky, deg: p.deg };
}
/** Where the neck is under a head. */
export function neckOf(p: Spot, ky = 1): { x: number; y: number } {
  const a = (p.deg * Math.PI) / 180, d = NECK * p.s * ky;
  return { x: p.x - d * Math.sin(a), y: p.y + d * Math.cos(a) };
}
/** "87" + m, centred: [picture, place] */
export function metres(n: number, c: { x: number; y: number; s: number }): [string, Placed][] {
  const t = String(n), mw = DIGIT.mW * 0.62, gap = 6, step = DIGIT.step;
  const all = t.length * step + gap + mw * 0.85;
  let x = c.x - (all * c.s) / 2 + (step * c.s) / 2;
  const out: [string, Placed][] = [];
  for (const ch of t.split("")) {
    out.push([ch, { x, y: c.y, w: DIGIT.w * c.s, h: DIGIT.h * c.s, deg: 0 }]);
    x += step * c.s;
  }
  x += (gap - step / 2 + (mw * 0.85) / 2) * c.s;
  out.push(["m", { x, y: c.y + 25 * c.s, w: mw * c.s, h: DIGIT.h * 0.62 * c.s, deg: 0 }]);
  return out;
}
