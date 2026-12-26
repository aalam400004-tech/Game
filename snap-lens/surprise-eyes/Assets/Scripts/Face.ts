// Face.ts — eyes, mouth and chin out of the 93 face landmarks, or out of the Head Binding when there are none. No Lens Studio API here.
// Units: stage pixels, y down.

/** unit: from the middle of the eyes to the mouth. lean: degrees, clockwise. */
export interface Face { eyes: number[]; mouth: number[]; chin: number[]; unit: number; lean: number; }

/** Which landmarks: around each eye, the corners and the middle of the lips, the bottom of the chin. */
export const POINTS = { eyeA: [36, 37, 38, 39, 40, 41], eyeB: [42, 43, 44, 45, 46, 47], mouth: [48, 54, 51, 57], chin: 8 };
/** Without landmarks: how much above the Head Binding the eyes, mouth and chin are, in face widths. Measured in Lens Studio on two faces. */
const HEAD = { eyes: 0.65, mouth: 0.11, chin: -0.25 };

const middle = (p: number[][]) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/** null when the points make no face (they may come with nobody there). */
export function fromPoints(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const a = middle(POINTS.eyeA.map((i) => p[i])), b = middle(POINTS.eyeB.map((i) => p[i])), [l, r] = a[0] < b[0] ? [a, b] : [b, a];
  const eyes = middle([a, b]), mouth = middle(POINTS.mouth.map((i) => p[i])), chin = p[POINTS.chin], unit = Math.hypot(mouth[0] - eyes[0], mouth[1] - eyes[1]);
  const lean = (Math.atan2(r[1] - l[1], r[0] - l[0]) * 180) / Math.PI;
  return isFinite(unit + lean + chin[0] + chin[1]) && unit > 15 ? { eyes, mouth, chin, unit, lean } : null;
}

/** left, right: the two ears on the screen at the height of the Head Binding. */
export function fromHead(left: number[], right: number[]): Face | null {
  const w = Math.hypot(right[0] - left[0], right[1] - left[1]), c = middle([left, right]);
  if (!isFinite(w) || w < 30) return null;
  const s = [(right[0] - left[0]) / w, (right[1] - left[1]) / w], at = (up: number) => [c[0] + s[1] * up * w, c[1] - s[0] * up * w];
  return { eyes: at(HEAD.eyes), mouth: at(HEAD.mouth), chin: at(HEAD.chin), unit: (HEAD.eyes - HEAD.mouth) * w, lean: (Math.atan2(s[1], s[0]) * 180) / Math.PI };
}

/** The two eyes, left on the screen first. */
export function eyesOf(p: number[][]): number[][] {
  const a = middle(POINTS.eyeA.map((i) => p[i])), b = middle(POINTS.eyeB.map((i) => p[i]));
  return a[0] < b[0] ? [a, b] : [b, a];
}

/** How high the brows are above the line of the eyes, in eye-to-eye distances. */
export function browHeight(p: number[][]): number {
  const [l, r] = eyesOf(p), d = Math.hypot(r[0] - l[0], r[1] - l[1]), brow = middle(p.slice(17, 27));
  return ((r[1] - l[1]) * (brow[0] - l[0]) - (r[0] - l[0]) * (brow[1] - l[1])) / (d * d);
}

/** A spot counted in eyes-to-mouth distances from the middle of the eyes, turned with the face. */
export function onFace(f: Face, x: number, y: number): number[] {
  const a = (f.lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [f.eyes[0] + (x * c - y * s) * f.unit, f.eyes[1] + (x * s + y * c) * f.unit];
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Face, b: Face, k: number): Face {
  const n = (p: number, q: number) => p + (q - p) * k, v = (p: number[], q: number[]) => [n(p[0], q[0]), n(p[1], q[1])];
  return { eyes: v(a.eyes, b.eyes), mouth: v(a.mouth, b.mouth), chin: v(a.chin, b.chin), unit: n(a.unit, b.unit), lean: n(a.lean, b.lean) };
}
