// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything is between y=230 and y=1440. The face stays clear above the rope.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const HUD = {
  time: box(240, 250, 600, 30), // bar.png (tinted), shrinks over 10 s
  countdown: box(390, 280, 300, 260), // live digit
  findFace: box(340, 460, 400, 400), // hint_0 / hint_1 alternate: open and close your mouth
  hint: box(860, 860, 180, 180), // same pictures, small, while playing
};

export const TUG = {
  ropeY: 1150, // centre line of the rope
  rope: box(-160, 1125, 1400, 50), // rope.png; slides left/right together with the knot
  knot: box(490, 1110, 100, 150), // knot.png; its centre x = 540 + pull * HALF_RANGE
  halfRange: 190, // pull is -1 (sheep wins) .. +1 (player wins)
  lineLeft: box(342, 1180, 16, 120), // goal.png at x = 540 - 190
  lineRight: box(722, 1180, 16, 120), // goal.png at x = 540 + 190
  sheep: box(20, 1000, 300, 300), // sheep_pull / sheep_win / sheep_lose
  grip: box(790, 1070, 250, 170), // grip_me.png (player side)
  gripFriend: box(40, 1070, 250, 170), // grip_friend.png, replaces the sheep with two faces
};

export const RESULT = {
  crown: box(410, 260, 260, 180), // over the winner's head; this is the fallback place
  crownSheep: box(60, 850, 220, 150), // crown on the sheep when it wins
  pill: box(290, 1270, 500, 150), // pill.png: live chomp count, left part has the mouth icon
  replay: box(850, 1280, 150, 150), // replay.png (only tap target)
};

export function inside(b: Box, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
