// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything you tap or must read is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Uses Snap's Face in Picture: the art covers the camera, the player's face sits behind the worker's hole.
 * Draw order, back to front: bg, boss, worker_face (only with no face) or the live face, worker,
 * sweat, thighs, shins, shoes, table, paper, cup, lanes and notes, interface. */
export const ART = {
  bg: box(0, -300, 1080, 2520), // bg.jpg, extends past the stage for tall phones
  party: box(0, 1000, 1080, 920), // party.png, on while dancing
  boss: box(540, 440, 470, 620), // boss_read / boss_sus / boss_angry
  worker: box(90, 340, 640, 740), // worker.png
  table: box(-40, 970, 1160, 130), // table.png
  paper: box(140, 935, 210, 80),
  cup: box(740, 850, 140, 160),
};
/** The oval see-through hole in worker.png, stage pixels. */
export const FACE_HOLE = { cx: 410, cy: 617, rx: 142, ry: 156 };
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
  cross: { hip: [392, 1090], knee: [425, 1390], ankle: [606, 1590] },
};

export const PLAY = {
  timer: box(240, 238, 600, 30), // bar.png, tinted
  eyes: [box(412, 282, 76, 76), box(502, 282, 76, 76), box(592, 282, 76, 76)], // eye_off / eye_on
  laneLeft: box(50, 290, 170, 1145), // lane_l.png
  laneRight: box(860, 290, 170, 1145), // lane_r.png
  noteSize: 150, // note_l / note_r / note_pair
  noteStartY: 370,
  hitY: 1325,
  padLeft: box(30, 1220, 210, 210), // pad_l / pad_l_hit (tap area)
  padRight: box(840, 1220, 210, 210), // pad_r / pad_r_hit (tap area)
};

export const RESULT = {
  countdown: box(440, 1230, 200, 200), // circle.png + live digit
  replay: box(440, 1230, 200, 200), // replay.png (when caught, or 2 s after a win)
  alert: box(720, 300, 150, 260), // alert.png above the boss when caught
  crown: box(235, 170, 370, 170), // crown.png on a win (decoration)
  score: box(350, 1270, 380, 160), // pill.png + live "100%"
};
