// Face.ts — where the head is, how it leans and turns, and how far the mouth is open, out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** x, y: the middle of the eyes. unit: from there to the middle of the mouth. lean: the head to the shoulder, degrees, clockwise on the screen. yaw: the head turned to the side, about degrees, positive to the right on the screen. open: lip to lip, in units. */
export interface Face { x: number; y: number; unit: number; lean: number; yaw: number; open: number; }

const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], MOUTH = [48, 54], NOSE = 30, LIPS = [62, 66];
/** The tip of the nose stands this much further out than the eyes are apart from the middle. A guess, good enough to try the control */
const NOSE_OUT = 1.25;

/** null when the points make no face (they may come with nobody there). */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length);
  const a = middle(EYE_A), b = middle(EYE_B), [l, r] = a[0] < b[0] ? [a, b] : [b, a], x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2, m = middle(MOUTH);
  const unit = Math.hypot(m[0] - x, m[1] - y), half = Math.hypot(r[0] - l[0], r[1] - l[1]) / 2, c = (r[0] - l[0]) / 2 / half, s = (r[1] - l[1]) / 2 / half;
  const aside = ((p[NOSE][0] - x) * c + (p[NOSE][1] - y) * s) / half, deg = 180 / Math.PI;
  const f = { x, y, unit, lean: Math.atan2(s, c) * deg, yaw: Math.atan(aside / NOSE_OUT) * deg, open: Math.hypot(p[LIPS[1]][0] - p[LIPS[0]][0], p[LIPS[1]][1] - p[LIPS[0]][1]) / unit };
  return Number.isFinite(f.x + f.y + f.unit + f.lean + f.yaw + f.open) && unit > 15 ? f : null;
}

/** Follows the head: a fast move at once, a tremble softly. */
export function follow(a: Face, b: Face, dt: number): Face {
  const far = Math.max(Math.hypot(b.x - a.x, b.y - a.y) / b.unit, Math.abs(b.lean - a.lean) / 60), k = 1 - Math.exp(-dt * (12 + 400 * far)), slow = 1 - Math.exp(-dt * 7), n = (p: number, q: number, u: number) => p + (q - p) * u;
  return { x: n(a.x, b.x, k), y: n(a.y, b.y, k), unit: n(a.unit, b.unit, slow), lean: n(a.lean, b.lean, k), yaw: n(a.yaw, b.yaw, 1 - Math.exp(-dt * 20)), open: b.open };
}

/** A spot counted in units from the middle of the eyes, turned with the face. */
export function onFace(f: Face, x: number, y: number): number[] {
  const a = (f.lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [f.x + (x * c - y * s) * f.unit, f.y + (x * s + y * c) * f.unit];
}
