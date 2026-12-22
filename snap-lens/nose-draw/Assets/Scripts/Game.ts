// Game.ts — rules, timing and scoring. No Lens Studio API here, so tools/test.cjs can run it in Node.
import { HUD, Pt, SHAPES, SHAPE_CX, SHAPE_CY, shapePoints } from "./Layout";

// ======== numbers to tune after trying it on the phone ========
/** GAIN: the nose moves 1 cm -> the cursor moves this many stage pixels, at any distance from the phone. */
export const GAIN = 75;
/** Forgiveness: how far (stage pixels) the trail may be from the shape and still count. */
export const TOLERANCE = 45;
/** Seconds per countdown digit: before the first shape, and before the other three. */
export const COUNT_FIRST = 1;
export const COUNT_NEXT = 0.6;
export const DRAW_SECONDS = 5;
export const SCORE_SECONDS = 1.5;
/** The 5 s start when the cursor touches the outline, or after this long. */
export const START_WAIT = 3;
/** ...and it must first leave the middle by this much (the moon's line passes 10 px from the middle). */
export const START_MOVE = 40;
/** A shorter tracking drop only freezes the game; a longer one restarts the shape. */
export const LOST_GRACE = 0.4;
// ==============================================================
const STEP = 14; // stage pixels between two scored trail points
const MIN_TRAIL = 10;

/** Nose tip on the stage (design pixels) + how many stage pixels one cm of the head covers. */
export interface Nose { x: number; y: number; pxPerCm: number; }
export type Phase = "wait" | "count" | "draw" | "score" | "end";
export type SoundName = "tick" | "go" | "good" | "meh" | "end";


const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (p: Pt, list: Pt[]) => list.some((q) => dist(p, q) < TOLERANCE);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 0..100: how much of the shape was covered x how much of the trail is on the shape. */
export function scoreTrail(shape: Pt[], trail: Pt[]): number {
  if (trail.length < MIN_TRAIL) return 0;
  const cover = shape.filter((p) => near(p, trail)).length / shape.length;
  const exact = trail.filter((p) => near(p, shape)).length / trail.length;
  return Math.round(100 * cover * exact);
}

export const average = (s: number[]) => (s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : 0);
export const medalFor = (score: number) => (score >= 70 ? 2 : score >= 45 ? 1 : 0);

export class Game {
  phase: Phase = "wait";
  stage = 0;
  time = 0; // seconds in this phase
  drawTime = 0; // seconds used of DRAW_SECONDS
  started = false; // the outline was touched, the trail is on
  scores: number[] = [];
  trail: Pt[] = [];
  cursor: Pt = { x: SHAPE_CX, y: SHAPE_CY };
  outline: Pt[] = shapePoints(SHAPES[0]);
  private zero: Nose = null; // relaxed head position, learned during the countdown
  private lost = 0;

  constructor(public sensitivity: number = 1) {}

  restart() {
    this.stage = 0;
    this.scores = [];
    this.enter("wait");
  }

  digitSeconds(): number {
    return this.stage === 0 ? COUNT_FIRST : COUNT_NEXT;
  }

  countDigit(): number {
    return Math.max(1, 3 - Math.floor(this.time / this.digitSeconds()));
  }

  /** One frame. nose = null when there is no face. Returns the sounds to play. */
  update(dt: number, nose: Nose): SoundName[] {
    const playing = this.phase === "count" || this.phase === "draw";
    if (playing && !nose) {
      this.lost += dt;
      if (this.lost >= LOST_GRACE) this.enter("wait"); // same stage, starts again from 3
      return [];
    }
    this.lost = 0;

    if (this.phase === "wait") {
      if (!nose) return [];
      this.enter("count");
      this.zero = { ...nose };
      return ["tick"];
    }

    const before = this.phase === "count" ? this.countDigit() : 0;
    this.time += dt;

    if (this.phase === "count") {
      const k = 1 - Math.exp(-dt * 6);
      this.zero.x += (nose.x - this.zero.x) * k;
      this.zero.y += (nose.y - this.zero.y) * k;
      this.zero.pxPerCm += (nose.pxPerCm - this.zero.pxPerCm) * k;
      if (this.time >= 3 * this.digitSeconds()) {
        this.enter("draw");
        return ["go"];
      }
      return this.countDigit() !== before ? ["tick"] : [];
    }

    if (this.phase === "draw") {
      this.moveCursor(dt, nose);
      if (this.started) this.drawTime += dt;
      if (this.drawTime < DRAW_SECONDS) return [];
      const s = scoreTrail(this.outline, this.trail);
      this.scores.push(s);
      this.enter("score");
      return [s >= 70 ? "good" : "meh"];
    }

    if (this.phase === "score" && this.time >= SCORE_SECONDS) {
      if (this.stage === SHAPES.length - 1) {
        this.enter("end");
        return ["end"];
      }
      this.stage++;
      this.enter("wait"); // goes on to the countdown as soon as there is a face
    }
    return [];
  }

  private enter(p: Phase) {
    this.phase = p;
    this.time = 0;
    this.lost = 0;
    if (p === "wait" || p === "draw") {
      this.outline = shapePoints(SHAPES[this.stage]);
      this.trail = [];
      this.started = false;
      this.drawTime = 0;
      this.cursor = { x: SHAPE_CX, y: SHAPE_CY };
    }
  }

  /** Relaxed head = middle of the shape, so all sides are equally easy to reach. */
  private moveCursor(dt: number, nose: Nose) {
    const gain = (GAIN * this.sensitivity) / Math.max(1, this.zero.pxPerCm);
    const g = HUD.guide;
    const x = clamp(SHAPE_CX + (nose.x - this.zero.x) * gain, g.x, g.x + g.w);
    const y = clamp(SHAPE_CY + (nose.y - this.zero.y) * gain, g.y, g.y + g.h);
    const k = 1 - Math.exp(-dt * 18); // takes the shake out of the tracking
    this.cursor = { x: this.cursor.x + (x - this.cursor.x) * k, y: this.cursor.y + (y - this.cursor.y) * k };

    if (!this.started) {
      const moved = dist(this.cursor, { x: SHAPE_CX, y: SHAPE_CY }) >= START_MOVE;
      if (!(moved && near(this.cursor, this.outline)) && this.time < START_WAIT) return;
      this.started = true;
      this.trail.push({ ...this.cursor });
      return;
    }
    // evenly spaced points, also when the head moves fast
    let last = this.trail[this.trail.length - 1];
    let d = dist(last, this.cursor);
    while (d >= STEP) {
      last = { x: last.x + ((this.cursor.x - last.x) * STEP) / d, y: last.y + ((this.cursor.y - last.y) * STEP) / d };
      this.trail.push(last);
      d = dist(last, this.cursor);
    }
  }

  /** Demo only: a made-up nose that follows the outline with a small wobble. */
  demoNose(): Nose {
    const n: Nose = { x: 540, y: 960, pxPerCm: 32 };
    if (this.phase !== "draw") return n;
    const N = this.outline.length;
    const p = this.outline[Math.min(N - 1, Math.floor((this.drawTime / DRAW_SECONDS) * N * 1.04))];
    const f = 32 / (GAIN * this.sensitivity), t = this.time;
    n.x += (p.x + 36 * Math.sin(t * 5) - SHAPE_CX) * f;
    n.y += (p.y + 36 * Math.cos(t * 4) - SHAPE_CY) * f;
    return n;
  }
}
