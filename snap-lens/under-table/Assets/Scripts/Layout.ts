// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything you tap or must read is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Uses Snap's Face in Picture: the art covers the camera, the player's face sits behind a hole in the art.
 * Draw order, back to front: live face, worker_face (only with no face), bg (same hole), party, boss, worker,
 * sweat, thighs, shins, shoes, table, paper, cup, lanes and notes, interface. */
export const ART = {
  bg: box(-260, -300, 1600, 2520), // bg.png, extends past the stage for tall phones and tablets
  party: box(0, 1000, 1080, 920), // party.png, on while dancing
  boss: box(540, 440, 470, 620), // boss_read / boss_sus / boss_angry
  worker: box(90, 340, 640, 740), // worker.png
  table: box(-40, 970, 1160, 130), // table.png
  paper: box(140, 935, 210, 80),
  cup: box(740, 850, 140, 160),
};
/** The oval see-through hole in worker.png, stage pixels. */
export const FACE_HOLE = { cx: 410, cy: 617, rx: 142, ry: 156 };
/** Side of the square camera crop behind the hole. Bigger = the player's face looks bigger. */
export const FACE_SIZE = 420;
/** sweat.png positions, shown while dancing. */
export const SWEAT = [box(522, 470, 60, 90), box(236, 500, 60, 90)];

/** Leg parts. Each picture hangs straight down from its pivot; rotate and stretch it to join the points. */
export const LEG = {
  thigh: { w: 220, h: 540, pivotX: 110, pivotY: 100, length: 320 }, // hip -> knee
  shin: { w: 220, h: 470, pivotX: 110, pivotY: 100, length: 270 }, // knee -> ankle
  shoeL: { w: 340, h: 210, pivotX: 250, pivotY: 80 }, // ankle; toe points left
  shoeR: { w: 340, h: 210, pivotX: 90, pivotY: 80 }, // ankle; toe points right
};
export interface LegPose { hip: number[]; knee: number[]; ankle: number[]; }
/** LEFT leg, stage pixels. The right leg mirrors it: x -> 1080 - x. */
export const LEG_POSES: { [name: string]: LegPose } = {
  rest: { hip: [368, 1090], knee: [327, 1400], ankle: [343, 1650] },
  out: { hip: [401, 1090], knee: [253, 1340], ankle: [269, 1610] },
  up: { hip: [409, 1090], knee: [278, 1310], ankle: [253, 1080] },
  win: { hip: [370, 1060], knee: [212, 1285], ankle: [150, 1545] },
  cross: { hip: [392, 1090], knee: [425, 1390], ankle: [606, 1590] },
};

export const PLAY = {
  timer: box(240, 238, 600, 30), // bar_back.png, then bar.png tinted
  eyes: [box(412, 282, 76, 76), box(502, 282, 76, 76), box(592, 282, 76, 76)], // eye_off / eye_on
  laneLeft: box(50, 290, 170, 1145), // lane_l.png
  laneRight: box(860, 290, 170, 1145), // lane_r.png
  noteSize: 150, // note_l / note_r / note_pair_l / note_pair_r
  noteStartY: 370,
  hitY: 1325,
  padLeft: box(30, 1220, 210, 210), // pad_l / pad_l_hit
  padRight: box(840, 1220, 210, 210), // pad_r / pad_r_hit
};

/** Shown for a moment on a good press. The right swoosh is the left one mirrored by a half turn. */
export const SPARKS = {
  stars: [box(250, 1110, 100, 100), box(498, 1458, 124, 124), box(722, 1662, 76, 76)],
  swoosh: [box(294, 1550, 50, 140), box(742, 1410, 50, 140)],
  laneGlow: [box(50, 700, 170, 735), box(860, 700, 170, 735)],
};

export const RESULT = {
  countdown: box(440, 1230, 200, 200), // circle.png + digit
  replay: box(440, 1230, 200, 200), // replay.png (when caught, or 2 s after a win)
  alert: box(720, 300, 150, 260), // alert.png above the boss when caught
  crown: box(235, 170, 370, 170), // crown.png on a win (decoration)
  score: box(350, 1270, 380, 160), // pill.png + "100%"
};
/** Where the table comes to rest on a win, from its place, with the paper and the cup on it. */
export const FLOWN_TABLE = { dx: 150, dy: -10, deg: 17 };

// ---------- helpers ----------
export interface Turned { box: Box; deg: number; } // deg = clockwise, about the middle of the box

export const inside = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** Which leg a finger moves: thumbs land around the pads, so the whole lower part counts. -1 = none. */
export const TAP_TOP = 1000;
export const sideAt = (x: number, y: number) => (y < TAP_TOP ? -1 : x < STAGE_W / 2 ? 0 : 1);

/** Turns a box about a point, and moves it. */
export function turn(b: Box, cx: number, cy: number, deg: number, dx: number, dy: number): Turned {
  const a = (deg * Math.PI) / 180, x = b.x + b.w / 2 - cx, y = b.y + b.h / 2 - cy;
  const nx = cx + x * Math.cos(a) - y * Math.sin(a) + dx, ny = cy + x * Math.sin(a) + y * Math.cos(a) + dy;
  return { box: box(nx - b.w / 2, ny - b.h / 2, b.w, b.h), deg };
}

/** The three pictures of a leg for its joints. side: 0 left, 1 right (joints are already mirrored). */
export function legParts(p: LegPose, side: number): { thigh: Turned; shin: Turned; shoe: Turned } {
  const limb = (g: { w: number; h: number; pivotX: number; pivotY: number; length: number }, from: number[], to: number[]): Turned => {
    const dx = to[0] - from[0], dy = to[1] - from[1], k = Math.hypot(dx, dy) / g.length;
    const deg = (Math.atan2(-dx, dy) * 180) / Math.PI; // the picture hangs straight down
    return turn(box(from[0] - g.pivotX, from[1] - g.pivotY * k, g.w, g.h * k), from[0], from[1], deg, 0, 0);
  };
  const shin = limb(LEG.shin, p.knee, p.ankle), s = side ? LEG.shoeR : LEG.shoeL;
  const shoe = turn(box(p.ankle[0] - s.pivotX, p.ankle[1] - s.pivotY, s.w, s.h), p.ankle[0], p.ankle[1], shin.deg, 0, 0);
  return { thigh: limb(LEG.thigh, p.hip, p.knee), shin, shoe };
}

/** Digit pictures: d0..d9 are 120 x 160, dp (%) is 170 x 160. The text is centred in the box. */
export function digitBoxes(b: Box, text: string, h: number): Box[] {
  const w = (ch: string) => ((ch === "%" ? 170 : 120) * h) / 160, step = 0.8; // empty sides overlap a little
  const all = text.split("");
  let x = b.x + (b.w - all.reduce((s, ch) => s + w(ch) * step, 0)) / 2;
  return all.map((ch) => {
    const o = box(x - (w(ch) * (1 - step)) / 2, b.y + (b.h - h) / 2, w(ch), h);
    x += w(ch) * step;
    return o;
  });
}
