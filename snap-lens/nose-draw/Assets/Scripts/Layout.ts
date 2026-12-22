// Layout.ts — positions and shapes, in design pixels on a 1080 x 1920 stage.
// The game code and tools/make_assets.cjs both use these numbers.
// Safe zone: nothing important above y=230 or below y=1440.

export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export interface Pt { x: number; y: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Centre of every shape, and half of its size. */
export const SHAPE_CX = 540;
export const SHAPE_CY = 780;
export const SHAPE_R = 320;

export const HUD = {
  progress: [box(300, 260, 100, 100), box(427, 260, 100, 100), box(553, 260, 100, 100), box(680, 260, 100, 100)],
  findFace: box(290, 530, 500, 500), // face.png, only while no face
  guide: box(170, 410, 740, 740), // guide_<shape>.png
  countdown: box(390, 630, 300, 300), // live digit
  timeTrack: box(240, 1190, 600, 26), // bar.png (tinted), shrinks over 5 s
  scorePill: box(290, 1200, 500, 200), // pill.png + live "73%"
  cursor: { w: 90, h: 90 },
  trailDot: { w: 34, h: 34 },
};

// Result keeps the middle of the screen clear so the face stays visible.
export const RESULT = {
  top: box(190, 232, 700, 360), // result_top.png
  medal: box(340, 245, 400, 153), // medal_0..2.png
  total: box(240, 395, 600, 185), // live "73%"
  bottom: box(110, 1070, 860, 200), // result_bottom.png
  rows: [box(160, 1085, 160, 170), box(360, 1085, 160, 170), box(560, 1085, 160, 170), box(760, 1085, 160, 170)], // small shape + live %
  replay: box(465, 1288, 150, 150), // replay.png (only tap target)
};

export type ShapeId = "circle" | "heart" | "star" | "moon";
export const SHAPES: ShapeId[] = ["circle", "heart", "star", "moon"];

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return out;
}

/** Closed outline of a shape, evenly spaced points, stage pixels. Used for drawing AND scoring. */
export function shapePoints(id: ShapeId, count: number = 96): Pt[] {
  const R = SHAPE_R, cx = SHAPE_CX, cy = SHAPE_CY;
  let p: Pt[] = [];
  if (id === "circle") p = arc(cx, cy, R, -Math.PI / 2, (3 * Math.PI) / 2, 200);
  else if (id === "heart") {
    for (let i = 0; i <= 200; i++) {
      const t = (i / 200) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      p.push({ x: cx + (x * R) / 16, y: cy - ((y + 2.5) * R) / 16 });
    }
  } else if (id === "star") {
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.46 : R * 1.05;
      p.push({ x: cx + r * Math.cos(a), y: cy + 20 + r * Math.sin(a) });
    }
  } else {
    // crescent: big arc on the left, smaller arc back, tips shared
    const tip = 1.05; // radians from the +x axis
    const outer = arc(cx, cy, R, tip, 2 * Math.PI - tip, 120);
    const top = outer[outer.length - 1], bot = outer[0];
    const icx = cx + R * 0.95, ir = Math.hypot(top.x - icx, top.y - cy);
    const at = Math.atan2(top.y - cy, top.x - icx) + 2 * Math.PI; // ~ upper left
    const ab = Math.atan2(bot.y - cy, bot.x - icx);
    p = outer.concat(arc(icx, cy, ir, at, ab, 90).slice(1));
  }
  // resample to equal spacing
  const len: number[] = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
  const total = len[len.length - 1], out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const s = (total * k) / count;
    while (j < p.length - 1 && len[j] < s) j++;
    const f = (s - len[j - 1]) / (len[j] - len[j - 1] || 1);
    out.push({ x: p[j - 1].x + (p[j].x - p[j - 1].x) * f, y: p[j - 1].y + (p[j].y - p[j - 1].y) * f });
  }
  return out;
}

export function inside(b: Box, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

/** Everything the player can tap (a bit bigger than the picture, still above SAFE_BOTTOM). */
export function tapBoxes(): Box[] {
  const r = RESULT.replay;
  return [box(r.x - 40, r.y - 15, r.w + 80, r.h + 15)];
}

/** Boxes for "73%" or "3" made of digit pictures, centred in b. Glyph pictures are 120x160, "%" is 170x160. */
export function digitBoxes(b: Box, text: string, h: number): Box[] {
  const k = h / 160, gap = 16 * k; // the pictures have empty sides, so they overlap a little
  const w = text.split("").map((c) => (c === "%" ? 170 : 120) * k);
  let x = b.x + b.w / 2 - (w.reduce((a, v) => a + v, 0) - gap * (w.length - 1)) / 2;
  return w.map((v) => {
    const o = box(x, b.y + (b.h - h) / 2, v, h);
    x += v - gap;
    return o;
  });
}
