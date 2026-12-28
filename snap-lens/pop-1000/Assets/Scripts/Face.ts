// Face.ts — where the head is, out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** x, y: the middle of the eyes. em: from there to the middle of the mouth. lip: how low the lower lip is. turn: how far the head leans, degrees, clockwise. */
export interface Face { x: number; y: number; em: number; lip: number; turn: number; }

const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], MOUTH = [48, 54, 51, 57], LIP = 57;

/** x, y turned clockwise. */
export function turned(x: number, y: number, deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

/** null when the points make no face (they may come with nobody there). */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length);
  const a = middle(EYE_A), b = middle(EYE_B), [l, r] = a[0] < b[0] ? [a, b] : [b, a], e = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2], m = middle(MOUTH);
  const f = { x: e[0], y: e[1], em: Math.hypot(m[0] - e[0], m[1] - e[1]), lip: p[LIP][1], turn: (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI };
  return Number.isFinite(f.x + f.y + f.em + f.lip + f.turn) && f.em > 15 ? f : null;
}

/** Follows the head: a fast move at once, a tremble softly. The size goes slower, so that the popcorn does not breathe while somebody talks. */
export function follow(a: Face, b: Face, dt: number): Face {
  const far = Math.max(Math.hypot(b.x - a.x, b.y - a.y) / b.em, Math.abs(b.turn - a.turn) / 60), k = 1 - Math.exp(-dt * (12 + 400 * far)), slow = 1 - Math.exp(-dt * 7);
  const n = (p: number, q: number, u: number) => p + (q - p) * u;
  return { x: n(a.x, b.x, k), y: n(a.y, b.y, k), em: n(a.em, b.em, slow), lip: n(a.lip, b.lip, k), turn: n(a.turn, b.turn, k) };
}
