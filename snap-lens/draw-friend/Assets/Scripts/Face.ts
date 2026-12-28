// Face.ts — where the head is, what the eyes, the brows and the mouth do, out of the 93 face landmarks and the expression weights. No Lens Studio API here.
// Units: stage pixels, y down. em: the middle of the eyes to the middle of the mouth.

import { Face, Live, P, USUAL } from "./Rules";

/** x, y: the middle of the eyes. lean: degrees, clockwise on the screen. first: the eye of points 36..41 is on the left of the screen. */
export interface Head { x: number; y: number; em: number; lean: number; open: number; shape: Face; first: boolean; }

const EYE_A = [36, 37, 38, 39, 40, 41], EYE_B = [42, 43, 44, 45, 46, 47], JAW = 17, CHIN = 8, CORNERS = [48, 54], LIPS = [62, 66];
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));

/** null when the points make no face (they may come with nobody there). */
export function headOf(p: number[][]): Head | null {
  if (p.length < 68) return null;
  const middle = (which: number[]) => [0, 1].map((k) => which.reduce((s, i) => s + p[i][k], 0) / which.length);
  const a = middle(EYE_A), b = middle(EYE_B), first = a[0] < b[0], [l, r] = first ? [a, b] : [b, a], x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2, m = middle(CORNERS);
  const em = Math.hypot(m[0] - x, m[1] - y), angle = Math.atan2(r[1] - l[1], r[0] - l[0]), h: Head = { x, y, em, lean: (angle * 180) / Math.PI, open: 0, shape: USUAL, first };
  if (!Number.isFinite(x + y + em + angle) || em < 15) return null;
  const lips = LIPS.map((i) => p[i]), jaw = p.slice(0, JAW).map((q) => onHead(h, q[0], q[1])[0]), corners = CORNERS.map((i) => onHead(h, p[i][0], p[i][1])[0]);
  h.open = Math.hypot(lips[1][0] - lips[0][0], lips[1][1] - lips[0][1]) / em;
  const near = (v: number, usual: number) => clamp(v, usual * 0.75, usual * 1.3); // a turned or badly seen head is not measured wildly
  h.shape = {
    eye: near(Math.hypot(r[0] - l[0], r[1] - l[1]) / 2 / em, USUAL.eye), mouth: 1, wide: near(Math.abs(corners[1] - corners[0]) / 2, USUAL.wide),
    chin: near(onHead(h, p[CHIN][0], p[CHIN][1])[1] - 0.5 * h.open, USUAL.chin), cheek: near((Math.max(...jaw) - Math.min(...jaw)) / 2, USUAL.cheek),
  };
  return h;
}

/** Follows the head: a fast move at once, a tremble softly. The size changes slowly, so talking does not make the drawing breathe. */
export function follow(a: Head, b: Head, dt: number): Head {
  const far = Math.max(Math.hypot(b.x - a.x, b.y - a.y) / b.em, Math.abs(b.lean - a.lean) / 60), k = 1 - Math.exp(-dt * (12 + 400 * far)), slow = 1 - Math.exp(-dt * 7), n = (p: number, q: number, u: number) => p + (q - p) * u;
  return { ...b, x: n(a.x, b.x, k), y: n(a.y, b.y, k), em: n(a.em, b.em, slow), lean: n(a.lean, b.lean, k) };
}

/** Screen -> places on the head, in em. */
export function onHead(h: Head, x: number, y: number): P {
  const a = (h.lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = (x - h.x) / h.em, dy = (y - h.y) / h.em;
  return [dx * c + dy * s, dy * c - dx * s];
}
/** Places on the head -> screen. */
export function onScreen(h: Head, p: P): P {
  const a = (h.lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [h.x + (p[0] * c - p[1] * s) * h.em, h.y + (p[0] * s + p[1] * c) * h.em];
}

/** Learns the resting reading of one person: the lowest of the first moment, then it follows slowly. Up only when the reading stayed high for long: then it was learned wrong. */
class Rest {
  value = -1;
  private seen = 0;
  private high = 0;
  read(raw: number, dt: number): number {
    if (this.seen < 0.7) {
      if (this.value < 0 || raw < this.value) this.value = raw;
      this.seen += dt;
      return 0;
    }
    this.high = raw < this.value + 0.12 ? 0 : this.high + dt;
    const time = raw < this.value ? 2 : this.high === 0 ? 5 : this.high > 4 ? 2 : Infinity;
    this.value += (raw - this.value) * Math.min(1, dt / time);
    return clamp((raw - this.value) / Math.max(0.1, 1 - this.value));
  }
}

/** Part of the way from resting to 1 where a movement begins, and where it is complete. Eyes as measured in Stay Awake: a big smile .29, closed .45 and more. */
export const FEEL = { blink: [0.15, 0.42], brow: [0.12, 0.35], smile: [0.1, 0.6], lips: 0.03 };

/** The names of the expressions are read in this order. */
export const NAMES = ["EyeBlinkLeft", "EyeBlinkRight", "BrowsUpLeft", "BrowsUpRight", "MouthSmileLeft", "MouthSmileRight"];

/** Turns the readings into what the drawing does. Make a new one for every new face. */
export class Mimic {
  live: Live = { blinkL: 0, blinkR: 0, brow: 0, open: 0, smile: 0 };
  private rests = [new Rest(), new Rest(), new Rest(), new Rest()];
  /** w: the weights in the order of NAMES. The left eye of the person is the one of points 42..47, wherever it is on the screen. */
  step(w: number[], h: Head, dt: number): void {
    const part = (v: number, [from, to]: number[]) => clamp((v - from) / (to - from)), k = 1 - Math.exp(-dt * 40), to = (a: number, b: number) => a + (b - a) * k;
    const left = part(this.rests[0].read(w[0], dt), FEEL.blink), right = part(this.rests[1].read(w[1], dt), FEEL.blink), v = this.live;
    v.blinkL = to(v.blinkL, h.first ? right : left);
    v.blinkR = to(v.blinkR, h.first ? left : right);
    v.brow = to(v.brow, part(this.rests[2].read((w[2] + w[3]) / 2, dt), FEEL.brow));
    v.smile = to(v.smile, part(this.rests[3].read((w[4] + w[5]) / 2, dt), FEEL.smile));
    v.open = to(v.open, Math.max(0, h.open - FEEL.lips));
  }
}
