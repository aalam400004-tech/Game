// Face.ts — the eyes and the lips out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** x, y: the middle of the eyes. em: from there to the middle of the mouth. lip: how low the lower lip is. */
export interface Face { x: number; y: number; em: number; lip: number; }

const EYES = [36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47], MOUTH = [48, 54, 51, 57], LIP = 57;

/** null when the points make no face (they may come with nobody there). */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length), e = middle(EYES), m = middle(MOUTH);
  const f = { x: e[0], y: e[1], em: Math.hypot(m[0] - e[0], m[1] - e[1]), lip: p[LIP][1] };
  return isFinite(f.x + f.y + f.em + f.lip) && f.em > 15 ? f : null;
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Face, b: Face, k: number): Face {
  const n = (p: number, q: number) => p + (q - p) * k;
  return { x: n(a.x, b.x), y: n(a.y, b.y), em: n(a.em, b.em), lip: n(a.lip, b.lip) };
}
