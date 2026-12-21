// Layout.ts — where everything sits on screen. Pure math, no Lens API (tested in tools/test.cjs).
//
// Units:
//   x, y  = fraction of the screen, from the TOP-LEFT (0..1), like TapEvent.getTapPosition()
//   size  = fraction of the screen WIDTH (so circles stay round on any phone)
//
// Snapchat safe zone (lesson from the last lens):
//   top 12%    -> Snapchat icons
//   bottom 25% -> capture button + lens carousel
// Nothing you tap, and nothing important, goes there.

export const SAFE_TOP = 0.12;
export const SAFE_BOTTOM = 0.75;

export interface Spot { x: number; y: number; size: number; }

/** Loop button (⏺) — right side, middle of the screen. */
export const BUTTON: Spot = { x: 0.85, y: 0.5, size: 0.17 };
/** Bigger invisible area around the button that still counts as a tap. */
export const BUTTON_HIT = 0.28;

/** Progress ring: small dots in a circle around the button. */
export const RING_DOTS = 24;
export const RING_RADIUS = 0.118; // width units
export const RING_DOT = 0.03;

/** 4 beat dots under the button. */
export const BEAT_Y_GAP = 0.16; // width units below the button centre
export const BEAT_SPACING = 0.05;
export const BEAT_DOT = 0.04;

/** Combo number: top centre, just under the safe top line. */
export const COMBO: Spot = { x: 0.5, y: 0.175, size: 0.11 }; // size = digit height
export const COMBO_DIGIT_W = 0.72; // digit width / height

/** Left column of gesture icons (legend). Not tappable, just shows what each face move does. */
export const LEGEND_X = 0.09;
export const LEGEND_Y0 = 0.33;
export const LEGEND_STEP = 0.085;
export const LEGEND_SIZE = 0.13;

/** Centre hints (flip camera / show your face). */
export const HINT: Spot = { x: 0.5, y: 0.44, size: 0.42 };

/** Where the face is assumed to be when no Head Binding is connected. */
export const FACE_DEFAULT = { x: 0.5, y: 0.42, width: 0.42 };

export interface Anchors { l: number; r: number; b: number; t: number; }

/**
 * Spot centre (x,y from top-left, 0..1) + width/height in width units -> ScreenTransform anchors (-1..1, y up).
 * aspect = screen width / screen height (Camera.aspect).
 */
export function anchorsFor(x: number, y: number, w: number, h: number, aspect: number): Anchors {
  const cx = x * 2 - 1;
  const cy = 1 - y * 2;
  const hw = w; // half width in anchor units = w/2 * 2
  const hh = h * aspect;
  return { l: cx - hw, r: cx + hw, b: cy - hh, t: cy + hh };
}

/** Top and bottom of a spot as screen fractions (0 = top). */
export function verticalExtent(x: number, y: number, w: number, h: number, aspect: number): { top: number; bottom: number } {
  const a = anchorsFor(x, y, w, h, aspect);
  return { top: (1 - a.t) / 2, bottom: (1 - a.b) / 2 };
}

export function ringDot(i: number): { x: number; y: number } {
  // i = 0 at 12 o'clock, clockwise. Returned in width units relative to the button centre.
  const a = (i / RING_DOTS) * Math.PI * 2;
  return { x: Math.sin(a) * RING_RADIUS, y: -Math.cos(a) * RING_RADIUS };
}

/** Width-unit offset -> screen-fraction offset (y needs the aspect). */
export function offsetToScreen(dx: number, dy: number, aspect: number): { x: number; y: number } {
  return { x: dx, y: dy * aspect };
}

/** Is a tap (screen fractions) on the loop button? */
export function hitButton(px: number, py: number, aspect: number): boolean {
  const dx = px - BUTTON.x;
  const dy = (py - BUTTON.y) / aspect; // back to width units
  return Math.sqrt(dx * dx + dy * dy) <= BUTTON_HIT / 2;
}

/** Everything that matters on screen, for the safe-zone test and the preview. */
export function importantSpots(): { name: string; x: number; y: number; w: number; h: number; tappable: boolean }[] {
  const out = [
    { name: "button-hit", x: BUTTON.x, y: BUTTON.y, w: BUTTON_HIT, h: BUTTON_HIT, tappable: true },
    { name: "ring", x: BUTTON.x, y: BUTTON.y, w: (RING_RADIUS + RING_DOT) * 2, h: (RING_RADIUS + RING_DOT) * 2, tappable: false },
    { name: "beats", x: BUTTON.x, y: 0, w: BEAT_SPACING * 3 + BEAT_DOT, h: BEAT_DOT, tappable: false },
    { name: "combo", x: COMBO.x, y: COMBO.y, w: COMBO.size * COMBO_DIGIT_W * 3, h: COMBO.size, tappable: false },
    { name: "hint", x: HINT.x, y: HINT.y, w: HINT.size, h: HINT.size, tappable: false },
  ];
  for (let i = 0; i < 5; i++) out.push({ name: "legend" + i, x: LEGEND_X, y: LEGEND_Y0 + i * LEGEND_STEP, w: LEGEND_SIZE, h: LEGEND_SIZE, tappable: false });
  return out;
}

/** Beat dots y depends on the aspect (it hangs below the button in width units). */
export function beatsY(aspect: number): number {
  return BUTTON.y + BEAT_Y_GAP * aspect;
}

export interface Pt { x: number; y: number; }
/** forehead = above the brows (kick bursts start here and fly UP, so they never sit on the eyes). */
export interface FacePoints { forehead: Pt; mouth: Pt; lips: Pt; cheekL: Pt; cheekR: Pt; faceW: number; }

/** Burst positions when there is no Head Binding (or no face yet): a face assumed at FACE_DEFAULT. */
export function defaultFacePoints(aspect: number, spread: number): FacePoints {
  const f = FACE_DEFAULT;
  const h = aspect; // width units -> screen-y fraction
  return {
    faceW: f.width,
    forehead: { x: f.x, y: f.y - f.width * 0.62 * h * spread },
    mouth: { x: f.x, y: f.y + f.width * 0.42 * h * spread },
    lips: { x: f.x, y: f.y + f.width * 0.36 * h },
    cheekL: { x: f.x - f.width * 0.62 * spread, y: f.y + f.width * 0.1 * h },
    cheekR: { x: f.x + f.width * 0.62 * spread, y: f.y + f.width * 0.1 * h },
  };
}
