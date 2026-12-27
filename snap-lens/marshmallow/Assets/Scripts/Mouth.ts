// Mouth.ts — the eyes and the mouth out of the 93 face landmarks. No Lens Studio API here.
// Units: stage pixels, y down.

import { Face } from "./Rules";

/** Which landmarks: both eyes, the corners and the middle of the lips, the inner edges of the upper and the lower lip. */
const EYES = [36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47], MOUTH = [48, 54, 51, 57], UPPER = [61, 62, 63], LOWER = [65, 66, 67];
/** Open when the lips are this far apart, in eye-to-mouth distances. Measured in Lens Studio: closed 0 to .03, a smile with teeth .12 to .19, open .21 to .41. */
export const OPEN = 0.2;

/** x, y turned clockwise. */
export function turned(x: number, y: number, deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

function middle(p: number[][], which: number[]): number[] {
  return [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length);
}

/** Between the lips, in eye-to-mouth distances. */
export function gapOf(p: number[][]): number {
  const e = middle(p, EYES), m = middle(p, MOUTH), u = middle(p, UPPER), l = middle(p, LOWER);
  return Math.hypot(u[0] - l[0], u[1] - l[1]) / Math.hypot(m[0] - e[0], m[1] - e[1]);
}

/** null when the points make no face (they may come with nobody there). The head leans along the line from the eyes to the mouth. */
export function faceOf(p: number[][]): Face | null {
  if (p.length < 68) return null;
  const e = middle(p, EYES), m = middle(p, MOUTH), em = Math.hypot(m[0] - e[0], m[1] - e[1]), gap = gapOf(p);
  return isFinite(em + gap) && em > 15 ? { x: e[0], y: e[1], em, turn: (Math.atan2(e[0] - m[0], m[1] - e[1]) * 180) / Math.PI, open: gap > OPEN } : null;
}

/** Moves from a to b, k from 0 to 1. */
export function towards(a: Face, b: Face, k: number): Face {
  const n = (p: number, q: number) => p + (q - p) * k;
  return { x: n(a.x, b.x), y: n(a.y, b.y), em: n(a.em, b.em), turn: n(a.turn, b.turn), open: b.open };
}
