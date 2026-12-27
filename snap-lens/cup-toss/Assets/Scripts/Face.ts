// Face.ts — where the crown goes, out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** x, y: the middle of the eyes. wide: from one side of the jaw to the other. turn: degrees, clockwise. */
export interface Face { x: number; y: number; wide: number; turn: number; }

const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], JAW = [0, 16];

/** x, y turned clockwise. */
export function turned(x: number, y: number, deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

/** null when the points make no face (they may come with nobody there). */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length);
  const a = middle(EYE_A), b = middle(EYE_B), [l, r] = a[0] < b[0] ? [a, b] : [b, a], [j, k] = JAW.map((i) => p[i]);
  const f = { x: (l[0] + r[0]) / 2, y: (l[1] + r[1]) / 2, wide: Math.hypot(k[0] - j[0], k[1] - j[1]), turn: (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI };
  return isFinite(f.x + f.y + f.wide + f.turn) && f.wide > 30 ? f : null;
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Face, b: Face, k: number): Face {
  const n = (p: number, q: number) => p + (q - p) * k;
  return { x: n(a.x, b.x), y: n(a.y, b.y), wide: n(a.wide, b.wide), turn: n(a.turn, b.turn) };
}
