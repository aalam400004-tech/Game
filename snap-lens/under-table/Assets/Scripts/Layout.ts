// Layout.ts — design pixels on a 1080 x 1920 stage. Used by the game code and tools/make_assets.cjs.
// Safe zone: everything you tap or must read is between y=230 and y=1440.
export const STAGE_W = 1080;
export const STAGE_H = 1920;
export const SAFE_TOP = 230;
export const SAFE_BOTTOM = 1440;

export interface Box { x: number; y: number; w: number; h: number; }
export const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Draw order, back to front: room, boss, body, floor, legs, table, lanes/notes, interface. */
export const ART = {
  room: box(0, 0, 1080, 1100), // room.jpg (hide it if background removal is not available)
  floor: box(0, 1000, 1080, 920), // floor.jpg, party.png on top while dancing
  boss: box(540, 440, 470, 660), // boss_read / boss_sus / boss_angry
  body: box(90, 720, 640, 360), // body.png: suit under the player's face
  faceGuide: box(210, 340, 400, 460), // face_guide.png, start screen only
  table: box(-40, 880, 1160, 220), // table.png; flies up and tilts on a win
  legLeft: box(0, 860, 720, 1060), // legL_<pose>.png
  legRight: box(360, 860, 720, 1060), // legR_<pose>.png (mirror of left)
};
export const LEG_POSES = ["rest", "out", "up", "cross"];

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
