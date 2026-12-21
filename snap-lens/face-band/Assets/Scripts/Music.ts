// Music.ts — the "brain" of Face Band: notes, combo, loop recorder, head-turn detector.
// Pure logic, no Lens API, so it is tested in Node (tools/test.cjs).

export enum Inst { Kick = 0, Crash = 1, Bell = 2, Snare = 3, Clap = 4, Hat = 5 }
export const INST_COUNT = 6;

/** Neon colour per instrument (r,g,b 0..1). Same order as Inst. */
export const INST_COLOR: number[][] = [
  [0.13, 0.9, 1.0], // kick  - cyan
  [1.0, 0.9, 0.23], // crash - yellow
  [1.0, 0.31, 0.85], // bell  - pink
  [0.49, 1.0, 0.31], // snare - lime
  [1.0, 0.62, 0.11], // clap  - orange
  [0.66, 0.44, 1.0], // hat   - violet
];

/** Bell notes: C major pentatonic, two octaves-ish. Any order sounds good. File = bell<i>.wav */
export const BELL_NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];
export const BELL_FREQ = [523.25, 587.33, 659.26, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** Next bell note: a small melodic step (never the same note twice), stays in range. */
export function nextNote(prev: number, rnd: () => number): number {
  const steps = [-2, -1, 1, 1, 2]; // slight upward lean: melodies climb, then fall back
  let n = prev;
  for (let tries = 0; tries < 8; tries++) {
    n = prev + steps[Math.floor(rnd() * steps.length) % steps.length];
    if (n >= 0 && n < BELL_NOTES.length && n !== prev) return n;
  }
  return prev <= 0 ? 1 : prev - 1;
}

/** Combo: hits that come close together keep the number growing. */
export class Combo {
  static WINDOW = 1.3; // seconds allowed between two hits
  value = 0;
  last = -100;
  hit(t: number): number {
    this.value = t - this.last <= Combo.WINDOW ? this.value + 1 : 1;
    this.last = t;
    return this.value;
  }
  /** Current number to show (0 = hidden). */
  shown(t: number): number {
    if (t - this.last > Combo.WINDOW) this.value = 0;
    return this.value >= 2 ? this.value : 0;
  }
}

/** Where a hit came from. Only a real face move grows the combo (not Demo, not the loop playing back). */
export type HitSource = "face" | "demo" | "loop";
export function countsForCombo(src: HitSource): boolean {
  return src === "face";
}

/** Head turn -> "L" / "R" once per turn (hysteresis so one turn = one hit). */
export class TurnDetector {
  static ON = 0.3; // |yaw ratio| to fire
  static OFF = 0.14; // must come back under this to fire again
  armed = true;
  update(ratio: number): "L" | "R" | null {
    const a = Math.abs(ratio);
    if (this.armed && a >= TurnDetector.ON) {
      this.armed = false;
      return ratio < 0 ? "L" : "R";
    }
    if (!this.armed && a <= TurnDetector.OFF) this.armed = true;
    return null;
  }
}

export interface Note { inst: Inst; note: number; }
interface LoopEvent extends Note { step: number; born: number; }

export type LoopState = "idle" | "recording" | "looping";

/**
 * 4-second loop, 16 steps (quarter-second grid = 4 beats of 1 s, each split in 4).
 *   start(t)  -> recording for 4 s (metronome ticks on each beat)
 *   then      -> loops forever; new hits are added on top (overdub)
 *   clear()   -> back to idle
 */
export class Looper {
  static LENGTH = 4;
  static STEPS = 16;
  static MAX_EVENTS = 64;

  state: LoopState = "idle";
  t0 = 0;
  events: LoopEvent[] = [];
  private lastPos = 0; // absolute step index already handled

  start(t: number) {
    this.clear();
    this.state = "recording";
    this.t0 = t;
    this.lastPos = -1;
  }

  clear() {
    this.state = "idle";
    this.events = [];
  }

  private stepTime(): number { return Looper.LENGTH / Looper.STEPS; }

  /** Progress 0..1 inside the current 4 s cycle (0 when idle). */
  progress(t: number): number {
    if (this.state === "idle") return 0;
    const p = ((t - this.t0) % Looper.LENGTH) / Looper.LENGTH;
    return p < 0 ? 0 : p;
  }

  /** Beat 0..3 inside the cycle (-1 when idle). */
  beat(t: number): number {
    if (this.state === "idle") return -1;
    return Math.floor(this.progress(t) * 4) % 4;
  }

  /** A live hit happened: remember it (snapped to the nearest step). */
  add(n: Note, t: number) {
    if (this.state === "idle" || this.events.length >= Looper.MAX_EVENTS) return;
    const rel = t - this.t0;
    let abs = Math.round(rel / this.stepTime());
    if (abs < 0) abs = 0;
    const cycle = Math.floor(abs / Looper.STEPS);
    const step = abs % Looper.STEPS;
    // `born` = the cycle in which this hit already sounded live. It only replays in later cycles,
    // so a hit snapped a little forward is never heard twice.
    const born = Math.max(cycle, Math.floor(rel / Looper.LENGTH));
    for (const e of this.events) if (e.step === step && e.inst === n.inst && e.note === n.note) return;
    this.events.push({ inst: n.inst, note: n.note, step, born });
  }

  /**
   * Call every frame. Returns the notes to play now, plus `tick` = metronome beat (0..3) during recording, or -1.
   */
  update(t: number): { play: Note[]; tick: number } {
    const out: Note[] = [];
    let tick = -1;
    if (this.state === "idle") return { play: out, tick };
    const pos = Math.floor((t - this.t0) / this.stepTime());
    if (this.state === "recording" && pos >= Looper.STEPS) this.state = "looping";
    // handle every step crossed since last frame (cap so a long pause doesn't flood)
    const from = Math.max(this.lastPos + 1, pos - 3);
    for (let p = from; p <= pos; p++) {
      const cycle = Math.floor(p / Looper.STEPS);
      const step = p % Looper.STEPS;
      if (cycle === 0) {
        if (step % 4 === 0) tick = step / 4;
        continue;
      }
      for (const e of this.events) if (e.step === step && e.born < cycle) out.push({ inst: e.inst, note: e.note });
    }
    this.lastPos = Math.max(this.lastPos, pos);
    return { play: out, tick };
  }
}

/** Small seeded random (same idea as the last lens) so tests are repeatable. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
