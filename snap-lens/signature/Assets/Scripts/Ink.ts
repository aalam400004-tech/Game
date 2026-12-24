// Ink.ts — the pen. Paints strokes of changing width into plain pixels, with smooth edges. No Lens Studio API here.
import { FIT } from "./Layout";

/** Points of one stroke in pen order: [x, y, half of the width]. y goes up. */
export type Stroke = number[][];
interface Step { a: number[]; b: number[]; from: number; to: number; }

const STEP = 4; // pixels painted at once

export const INK_COLOR = [21, 34, 74];

/** Scales the strokes to the picture and centres them. */
export function fit(strokes: Stroke[], w: number, h: number): Stroke[] {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const k = Math.min((w * FIT.w) / Math.max(1e-6, x1 - x0), (h * FIT.h) / Math.max(1e-6, y1 - y0));
  const least = w / 1720; // hair lines stay visible
  return strokes.filter((s) => s.length).map((s) => s.map(([x, y, r]) => [w / 2 + (x - (x0 + x1) / 2) * k, h / 2 + (y - (y0 + y1) / 2) * k, Math.max(least, r * k)]));
}

export class Ink {
  readonly px: Uint8Array; // RGBA, row 0 at the bottom, like Texture pixels
  /** Part changed since the last take(): [x0, y0, x1, y1), empty when x1 <= x0. */
  private dirty = [0, 0, 0, 0];

  constructor(readonly w: number, readonly h: number) {
    this.px = new Uint8Array(w * h * 4);
    this.clear();
  }

  clear() {
    for (let i = 0; i < this.px.length; i += 4) {
      this.px[i] = INK_COLOR[0]; // the colour is everywhere, so the edges never look grey
      this.px[i + 1] = INK_COLOR[1];
      this.px[i + 2] = INK_COLOR[2];
      this.px[i + 3] = 0;
    }
    this.dirty = [0, 0, this.w, this.h];
  }

  /** A piece of a stroke from a to b. */
  line(a: number[], b: number[]) {
    const R = Math.max(a[2], b[2]) + 1;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - R)), x1 = Math.min(this.w, Math.ceil(Math.max(a[0], b[0]) + R));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - R)), y1 = Math.min(this.h, Math.ceil(Math.max(a[1], b[1]) + R));
    if (x1 <= x0 || y1 <= y0) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, dr = b[2] - a[2];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const px = x + 0.5 - a[0], py = y + 0.5 - a[1];
      const t = l2 > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
      const cover = a[2] + dr * t + 0.5 - Math.hypot(px - dx * t, py - dy * t);
      if (cover <= 0) continue;
      const i = (y * this.w + x) * 4 + 3, v = cover >= 1 ? 255 : Math.round(cover * 255);
      if (v > this.px[i]) this.px[i] = v;
    }
    const d = this.dirty;
    this.dirty = d[2] <= d[0] ? [x0, y0, x1, y1] : [Math.min(d[0], x0), Math.min(d[1], y0), Math.max(d[2], x1), Math.max(d[3], y1)];
  }

  /** The changed part as its own pixels, or null. */
  take(): { x: number; y: number; w: number; h: number; px: Uint8Array } | null {
    const [x0, y0, x1, y1] = this.dirty, w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return null;
    this.dirty = [0, 0, 0, 0];
    const px = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const from = ((y0 + y) * this.w + x0) * 4;
      px.set(this.px.subarray(from, from + w * 4), y * w * 4);
    }
    return { x: x0, y: y0, w, h, px };
  }
}

/** Moves a pen along strokes: slower in turns, with short hops between strokes. Time goes from 0 to 1. */
export class Pen {
  x = 0;
  y = 0;
  down = false;
  private steps: Step[] = [];
  private i = 0;
  private total = 1;

  constructor(readonly strokes: Stroke[], private hop = 90) {
    let t = 0, end: number[] = null;
    for (const s of strokes) {
      if (end) t += Math.min(this.hop, Math.hypot(s[0][0] - end[0], s[0][1] - end[1]) * 0.35);
      if (s.length === 1) {
        this.steps.push({ a: s[0], b: s[0], from: t, to: t + s[0][2] * 2 });
        t += s[0][2] * 2;
      }
      let last = 0;
      for (let k = 1; k < s.length; k++) {
        const dx = s[k][0] - s[k - 1][0], dy = s[k][1] - s[k - 1][1], a = Math.atan2(dy, dx);
        const turn = k > 1 ? Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))) : 0;
        last = a;
        const long = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(long / STEP)), cost = (long + Math.min(20, turn * 14)) / n;
        const at = (q: number) => [0, 1, 2].map((c) => s[k - 1][c] + (s[k][c] - s[k - 1][c]) * q);
        for (let q = 0; q < n; q++) {
          this.steps.push({ a: at(q / n), b: at((q + 1) / n), from: t, to: t + cost });
          t += cost;
        }
      }
      end = s[s.length - 1];
    }
    this.total = t || 1;
    if (this.steps.length) [this.x, this.y] = this.steps[0].a;
  }

  /** Paints everything up to time u (0..1). true when all is written. */
  write(ink: Ink, u: number): boolean {
    const t = u >= 1 ? Infinity : Math.max(0, u) * this.total;
    this.down = false;
    while (this.i < this.steps.length) {
      const s = this.steps[this.i];
      if (t < s.from) { // in the air, on the way to the next stroke
        const p = this.i ? this.steps[this.i - 1].b : s.a, gap = s.from - (this.i ? this.steps[this.i - 1].to : 0);
        const k = gap > 0 ? 1 - (s.from - t) / gap : 1;
        this.x = p[0] + (s.a[0] - p[0]) * k;
        this.y = p[1] + (s.a[1] - p[1]) * k;
        return false;
      }
      this.down = true;
      if (t < s.to) {
        const k = (t - s.from) / (s.to - s.from);
        this.x = s.a[0] + (s.b[0] - s.a[0]) * k;
        this.y = s.a[1] + (s.b[1] - s.a[1]) * k;
        return false;
      }
      ink.line(s.a, s.b); // whole steps only, so the picture is the same on every frame rate
      [this.x, this.y] = s.b;
      this.i++;
    }
    this.down = false;
    return true;
  }
}
