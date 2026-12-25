// Show.ts — what the living drawing does and when: comes alive, walks, leaps on the head, dances. No Lens Studio API here.
// Units: stage pixels, y down.
import { ALIVE, ALIVE_TOP, GROUND } from "./Layout";
import { dance, leap, LEAP, pop, POP, Pose, Rig, standing, STEP_TIME, STRIDE, walk } from "./Rig";

export type Phase = "alive" | "walk" | "leap" | "dance";
export type SoundName = "alive" | "step" | "leap" | "dance";
/** Where the figure is: x, the soles, its size. */
export interface Place { x: number; sole: number; k: number; }
/** The face: the middle of the top of the head, and the width from ear to ear. */
export interface HeadSpot { x: number; y: number; w: number; }

export const SHRINK = 0.25; // seconds from the drawing's place to where it comes alive
const FACE = 365; // on a face this wide the figure has its full size
/** The figure on the head does not go above this on a 9:16 screen. It is nothing to tap, so it may pass SAFE.top: most selfies have the head high. */
export const TOP = 110;
const LEAST = 0.45; // smaller than this: no room on the head
const LEFT = 220; // it walks to here and turns

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const soft = (u: number) => { const v = clamp(u); return v * v * (3 - 2 * v); };

export class Show {
  phase: Phase = "alive";
  /** Seconds in this phase. */
  t = 0;
  at: Place;
  pose: Pose;
  onGround = false;
  /** The highest place for the figure; a tall phone has more room above the stage. */
  top = TOP;
  /** Footprints: [x, age]. */
  dust: number[][] = [];
  /** Seconds of music. -1: it has not begun. */
  music = -1;
  /** The size on the ground. */
  readonly k: number;
  private from: Place;
  private way = -1;
  private walked = 0;
  private toHead = false;
  private wish = 0; // how long the figure has wanted to be somewhere else

  /** x, y, k: the middle of the drawing on the screen, and its size next to the figure's. */
  constructor(readonly rig: Rig, private drawn: { x: number; y: number; k: number }) {
    // under the mouth and above the button
    this.k = Math.min(1, (GROUND - ALIVE_TOP) / (rig.halfH + standing(rig)));
    this.at = this.birth();
    this.pose = pop(rig, 0);
    this.frame(0, null);
  }

  private birth(): Place {
    const s = standing(this.rig) * this.k;
    return { x: ALIVE[0], sole: Math.min(ALIVE[1] + s, GROUND), k: this.k };
  }

  /** The place on the head, or null when there is no head or no room above it. */
  private perch(h: HeadSpot | null): Place | null {
    if (!h) return null;
    const k = Math.min(h.w / FACE, 1.3, (h.y - this.top) / (standing(this.rig) + this.rig.halfH));
    return k >= (this.toHead ? LEAST * 0.85 : LEAST) ? { x: h.x, sole: h.y, k } : null;
  }

  private go(p: Phase) {
    this.phase = p;
    this.t = 0;
    this.wish = 0;
  }

  /** Moves the time on; returns the sounds to play. */
  update(dt: number, head: HeadSpot | null): SoundName[] {
    const out: SoundName[] = [], before = this.t;
    this.t += dt;
    if (this.music >= 0) this.music += dt;
    for (const d of this.dust) d[1] += dt;
    this.dust = this.dust.filter((d) => d[1] < 0.9);
    if (this.phase === "alive") {
      if (before < SHRINK && this.t >= SHRINK) out.push("alive");
      if (this.t >= SHRINK + POP) {
        this.from = this.at;
        this.go("walk");
      }
    } else if (this.phase === "walk") {
      const half = Math.floor((this.t / STEP_TIME) * 2);
      if (half > Math.floor((before / STEP_TIME) * 2)) {
        out.push("step");
        this.dust.push([this.at.x - this.way * STRIDE * 0.3 * this.k, 0]);
      }
      this.walked = this.at.x + (this.way * STRIDE * this.k * dt) / STEP_TIME;
      const end = Math.max(LEFT + 60, Math.min(860, head ? head.x : 540));
      if (this.way < 0 && this.walked <= LEFT) this.way = 1;
      else if (this.way > 0 && this.walked >= end) this.jump(head, out);
    } else if (this.phase === "leap") {
      if (this.t >= LEAP) {
        this.go("dance");
        if (this.music < 0) {
          this.music = 0;
          out.push("dance");
        }
      }
    } else {
      this.wish = !!this.perch(head) === this.toHead ? 0 : this.wish + dt;
      if (this.wish > 0.4) this.jump(head, out);
    }
    this.frame(dt, head);
    return out;
  }

  private jump(head: HeadSpot | null, out: SoundName[]) {
    const to = !!this.perch(head);
    this.from = this.at;
    if (!to && this.phase === "walk") { // nobody there: it dances where it is
      this.toHead = false;
      this.go("dance");
      if (this.music < 0) this.music = 0;
      out.push("dance");
      return;
    }
    this.toHead = to;
    this.go("leap");
    out.push("leap");
  }

  private frame(dt: number, head: HeadSpot | null) {
    const r = this.rig, t = this.t, floor: Place = { x: 540, sole: GROUND, k: this.k };
    const home = (this.toHead && this.perch(head)) || (this.toHead ? this.at : floor);
    if (this.phase === "alive") {
      const b = this.birth(), u = soft(t / SHRINK), k = lerp(this.drawn.k, b.k, u), y = lerp(this.drawn.y, b.sole - standing(r) * b.k, u);
      this.at = { x: lerp(this.drawn.x, b.x, u), sole: y + standing(r) * k, k };
      this.pose = pop(r, Math.max(0, t - SHRINK));
      if (t < SHRINK) this.pose = { ...this.pose, eyeScale: 0, grown: 0, sx: 1, sy: 1 };
      this.onGround = false;
    } else if (this.phase === "walk") {
      const x = t > 0 && dt > 0 ? this.walked || this.at.x : this.at.x;
      this.at = { x, sole: lerp(this.from.sole, GROUND, clamp(t / 0.12)), k: this.k };
      this.pose = walk(r, t, this.way);
      this.onGround = true;
    } else if (this.phase === "leap") {
      const u = clamp(t / LEAP), v = clamp((u - 0.2) / 0.8), e = soft(v);
      this.at = { x: lerp(this.from.x, home.x, e), sole: lerp(this.from.sole, home.sole, e) - 170 * Math.sin(v * Math.PI), k: lerp(this.from.k, home.k, e) };
      this.pose = leap(r, u);
      this.onGround = false;
    } else {
      if (this.toHead) this.at = home;
      else { // it may have stopped a little beside its place
        const q = Math.min(1, dt * 4);
        this.at = { x: lerp(this.at.x, Math.max(LEFT, Math.min(860, this.at.x)), q), sole: GROUND, k: lerp(this.at.k, this.k, q) };
      }
      this.pose = dance(r, this.music);
      this.onGround = !this.toHead;
    }
  }
}
