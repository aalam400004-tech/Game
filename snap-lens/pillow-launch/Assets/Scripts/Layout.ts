// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: swipes start and buttons sit between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Full-screen backgrounds are taller than the stage, for tall phones. */
export const BG = box(0, -300, 1080, 2520); // majlis.jpg (has the face hole), sky.jpg, land.jpg
export const MAJLIS_HOLE = { cx: 540, cy: 632, rx: 162, ry: 180 };
/** head.png: hair, ears and rim with a clear oval. Sizes are for scale 1; scale/rotate around the hole centre. */
export const HEAD = { w: 420, h: 500, holeX: 210, holeY: 268, holeRx: 142, holeRy: 158 };
/** body_sit.png / body_fly.png; (pivotX, pivotY) is the neck. */
export const BODY_SIT = { w: 760, h: 560, pivotX: 380, pivotY: 40 };
export const BODY_FLY = { w: 860, h: 720, pivotX: 430, pivotY: 180 };
export const START = { headScale: 1.15, neck: { x: 540, y: 760 }, bodyScale: 1.05, pillow: { x: 540, y: 1320 }, finger: { x: 640, y: 1350 } };
export const HIT = { squashX: 1.18, squashY: 0.84, tilt: -24 };
export const FLY = { head: { x: 560, y: 760 }, headScale: 1.35, city: box(0, 1000, 1080, 700), ground: box(0, 1360, 1080, 600), distanceY: 390 };
export const LAND = { head: { x: 540, y: 960 }, headScale: 1.3, sandFront: box(220, 1080, 640, 220), distanceY: 440, replay: box(440, 1240, 200, 200) };
/** digit_0..9.png and digit_m.png */
export const DIGIT = { w: 140, h: 200, mW: 170, spacing: 118 };
