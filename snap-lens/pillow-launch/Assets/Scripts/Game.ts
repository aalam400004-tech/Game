// Game.ts — the throw, the flight and the distance. No Lens Studio API here, so tools/test.cjs can run it in Node.

// ======== numbers to tune after trying it on the phone ========
/** Finger speed (stage pixels per second) of the weakest and the strongest throw. */
export const SLOW = 900;
export const FAST = 7000;
/** The finger has to go up at least this far. */
export const MIN_UP = 130;
export const MIN_METRES = 10;
export const MAX_METRES = 150;
/** Luck: up to this much more or less. */
export const LUCK = 0.1;
export const TIMES = { throw: 0.32, hit: 0.45, flyShort: 3, flyLong: 4, fall: 0.25, result: 0.7, replay: 1.2 };
// ==============================================================

export type Phase = "wait" | "throw" | "hit" | "fly" | "land";
export type SoundName = "whoosh" | "hit" | "wind" | "land" | "result";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Follows one finger. Any pull upwards throws; only the speed near the end counts, so holding the pillow first is fine. */
export class Swipe {
  id = -1;
  dx = 0; // how far the finger is from where it went down
  dy = 0;
  private trail: { t: number; x: number; y: number }[] = []; // the last 0.1 s
  private speeds: { t: number; v: number }[] = []; // upwards, the last 0.3 s: fingers slow down before they leave
  private x0 = 0;
  private y0 = 0;

  begin(id: number, t: number, x: number, y: number) {
    this.id = id;
    this.x0 = x;
    this.y0 = y;
    this.dx = this.dy = 0;
    this.trail = [{ t, x, y }];
    this.speeds = [];
  }

  move(id: number, t: number, x: number, y: number) {
    if (id !== this.id) return;
    this.dx = x - this.x0;
    this.dy = y - this.y0;
    this.trail.push({ t, x, y });
    while (this.trail.length > 2 && t - this.trail[1].t >= 0.1) this.trail.shift();
    const a = this.trail[0];
    this.speeds.push({ t, v: a.y > y ? Math.hypot(x - a.x, a.y - y) / Math.max(1 / 30, t - a.t) : 0 });
    while (t - this.speeds[0].t > 0.3) this.speeds.shift();
  }

  /** The finger left. Power 0..1, or -1 when it was not a throw. */
  end(id: number, t: number, x: number, y: number): number {
    if (id !== this.id) return -1;
    this.move(id, t, x, y);
    this.id = -1;
    const thrown = -this.dy >= MIN_UP && -this.dy >= Math.abs(this.dx) * 0.5;
    const speed = Math.max(...this.speeds.map((s) => s.v));
    this.dx = this.dy = 0;
    return thrown ? clamp01((speed - SLOW) / (FAST - SLOW)) : -1;
  }
}

export class Toss {
  phase: Phase = "wait";
  t = 0; // seconds in this phase
  power = 0;
  metres = 0; // the final distance
  private told = 0; // sounds of the landing that were already asked for

  /** luck: 0..1, a random number. */
  launch(power: number, luck: number): SoundName[] {
    if (this.phase !== "wait") return [];
    this.power = clamp01(power);
    const m = (MIN_METRES + (MAX_METRES - MIN_METRES) * this.power) * (1 + LUCK * (luck * 2 - 1));
    this.metres = Math.round(Math.max(MIN_METRES, Math.min(MAX_METRES, m)));
    this.go("throw", 0);
    return ["whoosh"];
  }

  flySeconds(): number {
    return TIMES.flyShort + (TIMES.flyLong - TIMES.flyShort) * this.power;
  }

  /** 0..1 along the flight. */
  along(): number {
    return this.phase === "land" ? 1 : this.phase === "fly" ? clamp01(this.t / this.flySeconds()) : 0;
  }

  /** Metres so far: fast at first, slower at the end. */
  sofar(): number {
    const u = this.along();
    return this.metres * u * (1.5 - 0.5 * u);
  }

  canReplay(): boolean {
    return this.phase === "land" && this.t >= TIMES.replay;
  }

  replay() {
    this.go("wait", 0);
  }

  update(dt: number): SoundName[] {
    this.t += dt;
    if (this.phase === "throw" && this.t >= TIMES.throw) {
      this.go("hit", this.t - TIMES.throw);
      return ["hit"];
    }
    if (this.phase === "hit" && this.t >= TIMES.hit) {
      this.go("fly", this.t - TIMES.hit);
      return ["wind"];
    }
    if (this.phase === "fly" && this.t >= this.flySeconds()) this.go("land", this.t - this.flySeconds());
    const out: SoundName[] = [];
    if (this.phase === "land") {
      if (this.told === 0 && this.t >= TIMES.fall) { this.told = 1; out.push("land"); }
      if (this.told === 1 && this.t >= TIMES.result) { this.told = 2; out.push("result"); }
    }
    return out;
  }

  private go(p: Phase, t: number) {
    this.phase = p;
    this.t = t;
    this.told = 0;
  }
}
