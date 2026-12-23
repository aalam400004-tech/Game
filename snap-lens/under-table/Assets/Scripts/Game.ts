// Game.ts — rules and timing of the dance. No Lens Studio API here, so tools/test.cjs can run it in Node.
import { CHART, LOOPS, LOOP_SECONDS, Note } from "./Chart";

// ======== numbers to tune after trying it on the phone ========
/** A press counts this many seconds before or after the note. */
export const HIT_WINDOW = 0.18;
/** The boss catches you on this many misses. */
export const MAX_MISSES = 3;
/** Every this many presses without a note are one miss, so hammering both pads does not win. */
export const EMPTY_PRESSES = 3;
export const ROUND_SECONDS = LOOP_SECONDS * LOOPS;
// ==============================================================

export type Phase = "wait" | "count" | "play" | "caught" | "win";
export type SoundName = "tick" | "hit" | "miss" | "caught" | "win";
export interface LiveNote extends Note { need: boolean[]; state: "open" | "hit" | "miss"; }

export class Game {
  phase: Phase = "wait";
  time = 0; // seconds in this phase, except in "play": the time of the song
  notes: LiveNote[] = [];
  misses = 0;
  hits = 0;
  empty = 0;
  private ticked = 0; // how many of 3-2-1 were heard

  /** Starts the 3-2-1. */
  start() {
    this.phase = "count";
    this.time = this.ticked = 0;
    this.misses = this.hits = this.empty = 0;
    // need[side]: this side still has to be pressed
    this.notes = CHART.map((n) => ({ ...n, need: [n.lane !== 1, n.lane !== 0], state: "open" as const }));
  }

  countDigit(): number {
    return Math.max(1, 3 - Math.floor(this.time));
  }

  /** Percent of the notes that were hit. 100 only when all were. */
  score(): number {
    return Math.floor((this.hits / this.notes.length) * 100);
  }

  /** One frame. In "play", song = seconds since the music started. */
  update(dt: number, song: number): SoundName[] {
    if (this.phase !== "play") {
      this.time += dt;
      if (this.phase !== "count") return [];
      if (this.time >= 3) {
        this.phase = "play"; // the caller starts the music now
        this.time = 0;
        return [];
      }
      if (this.ticked > Math.floor(this.time)) return [];
      this.ticked++;
      return ["tick"];
    }
    this.time = Math.max(this.time, song);
    const out: SoundName[] = [];
    for (const n of this.notes) {
      if (n.state !== "open" || this.time <= n.t + HIT_WINDOW) continue;
      n.state = "miss";
      out.push(...this.miss());
      if ((this.phase as Phase) === "caught") return out;
    }
    if (this.time >= ROUND_SECONDS) {
      this.end("win");
      out.push("win");
    }
    return out;
  }

  /** A finger went down. side: 0 left, 1 right. good = it was for a note. */
  press(side: number, song: number): { good: boolean; sounds: SoundName[] } {
    if (this.phase !== "play") return { good: false, sounds: [] };
    const n = this.notes.find((q) => q.state === "open" && q.need[side] && Math.abs(q.t - song) <= HIT_WINDOW);
    if (n) {
      n.need[side] = false;
      if (n.need[0] || n.need[1]) return { good: true, sounds: [] }; // a double note waits for the other finger
      n.state = "hit";
      this.hits++;
      return { good: true, sounds: ["hit"] };
    }
    if (song < this.notes[0].t - HIT_WINDOW) return { good: false, sounds: [] }; // warming up before the first note
    this.empty++;
    return { good: false, sounds: this.empty % EMPTY_PRESSES === 0 ? this.miss() : [] };
  }

  private miss(): SoundName[] {
    this.misses++;
    if (this.misses < MAX_MISSES) return ["miss"];
    this.end("caught");
    return ["caught"];
  }

  private end(p: Phase) {
    this.phase = p;
    this.time = 0;
  }
}

/**
 * The time of the song: our own clock, pulled gently towards what the player reports.
 * reported = AudioComponent.position; it may start over in every loop, so only its place inside the loop is used.
 */
export class SongClock {
  private t = 0;
  private lastReported = -1;

  start() {
    this.t = 0;
    this.lastReported = -1;
  }

  tick(dt: number, reported: number): number {
    this.t += dt;
    const moving = reported > 0 && reported !== this.lastReported;
    this.lastReported = reported;
    if (moving) {
      let off = (reported - this.t) % LOOP_SECONDS;
      if (off > LOOP_SECONDS / 2) off -= LOOP_SECONDS;
      if (off < -LOOP_SECONDS / 2) off += LOOP_SECONDS;
      if (Math.abs(off) < 1) this.t += Math.max(-dt * 0.5, Math.min(dt * 0.5, off * 0.2)); // never jumps, never runs back
    }
    return this.t;
  }
}
