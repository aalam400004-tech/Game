// Face.ts — where the eyes, the lips and the chin are, out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

/** eyes: the middle of both. gap: between the eyes. lean: degrees, clockwise. lip: the top of the upper lip. */
export interface Spots { eyes: number[]; gap: number; lean: number; lip: number[]; chin: number[]; }

/** Which landmarks: around each eye, the top edge of the upper lip, the bottom of the chin. */
const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], LIP = [50, 51, 52], CHIN = 8;

const middle = (p: number[][]) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/** x, y turned clockwise. */
export function turned(x: number, y: number, deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

/** null when the points make no face (they may come with nobody there). */
export function spotsOf(p: number[][]): Spots | null {
  if (p.length < 68) return null;
  const a = middle(EYE_A.map((i) => p[i])), b = middle(EYE_B.map((i) => p[i])), [l, r] = a[0] < b[0] ? [a, b] : [b, a];
  const gap = Math.hypot(r[0] - l[0], r[1] - l[1]), lean = (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI, lip = middle(LIP.map((i) => p[i]));
  return isFinite(gap + lean + lip[0] + lip[1] + p[CHIN][0] + p[CHIN][1]) && gap > 15 ? { eyes: middle([l, r]), gap, lean, lip, chin: p[CHIN] } : null;
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Spots, b: Spots, k: number): Spots {
  const n = (p: number, q: number) => p + (q - p) * k, v = (p: number[], q: number[]) => [n(p[0], q[0]), n(p[1], q[1])];
  return { eyes: v(a.eyes, b.eyes), gap: n(a.gap, b.gap), lean: n(a.lean, b.lean), lip: v(a.lip, b.lip), chin: v(a.chin, b.chin) };
}
