// Face.ts — the eyes and the lips out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** x, y: the middle of the eyes. em: from there to the middle of the mouth. lip: how low the lower lip is. roll: how the head leans on the screen, degrees, clockwise. */
export interface Face { x: number; y: number; em: number; lip: number; roll: number; }

const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], MOUTH = [48, 54, 51, 57], LIP = 57;

/** null when the points make no face (they may come with nobody there). */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length), a = middle(EYE_A), b = middle(EYE_B), [l, r] = a[0] < b[0] ? [a, b] : [b, a], m = middle(MOUTH), e = middle(EYE_A.concat(EYE_B)); // the front camera is a mirror: left is what is left on the screen
  const f = { x: e[0], y: e[1], em: Math.hypot(m[0] - e[0], m[1] - e[1]), lip: p[LIP][1], roll: (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI };
  return isFinite(f.x + f.y + f.em + f.lip + f.roll) && f.em > 15 ? f : null;
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Face, b: Face, k: number): Face {
  const n = (p: number, q: number) => p + (q - p) * k;
  return { x: n(a.x, b.x), y: n(a.y, b.y), em: n(a.em, b.em), lip: n(a.lip, b.lip), roll: n(a.roll, b.roll) };
}
