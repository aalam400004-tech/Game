// Pop Into 2027 without any Lens Studio API, so it can be tested outside it.
// Screen pixels on 1080x1920, y down. Times in seconds, turns in degrees (clockwise on the screen).
import { Face } from "./Face";

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const ease = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / 0.28, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }

/** New Year on the clock of this phone. */
export const midnight = (): number => new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
/** 00:00:00, always eight characters */
export function clock(left: number): string {
  const s = Math.max(0, Math.ceil(left)), two = (v: number) => (v < 10 ? "0" : "") + v;
  return two(Math.min(99, Math.floor(s / 3600))) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60);
}
/** Radius of the balloon. It grows by itself: from `far` twelve hours before midnight by `more`, slowly first, faster in the last minutes. With the big numbers: from `first` to `bang`. */
export const AIR = { far: 130, more: 55, first: 140, bang: 180, long: 12 * 3600 };
/** live: the last seconds before midnight have big numbers. own: after midnight everybody gets this many. ready: before them, for a new face.
 *  year: from the bang to 2027. again: from here on a new start is possible */
export const TIME = { live: 10, own: 3, ready: 0.8, year: 0.15, again: 3 };
/** open, shut: gap between the lips in em. To start again the mouth stays open `hold` seconds, so that a laugh does not take 2027 away. */
export const MOUTH = { open: 0.28, shut: 0.18, hold: 0.45 };

/** hue: which of the COLOURS */
export interface Burst { x: number; y: number; size: number; hue: number; at: number; }
export const BURST = { life: 1.35, rays: 22 };
/** Ray i of a burst, t seconds after it opened: [x, y, turn, length, alpha] from its middle */
export function ray(b: Burst, i: number, t: number): [number, number, number, number, number] {
  const a = ((i + (i % 2) * 0.3) * 2 * Math.PI) / BURST.rays + b.x, r = b.size * (i % 2 ? 1 : 0.68), k = 1 - Math.exp(-3.6 * t), x = Math.cos(a) * r * k, y = Math.sin(a) * r * k + 95 * t * t;
  const vx = Math.cos(a) * r * 3.6 * Math.exp(-3.6 * t), vy = Math.sin(a) * r * 3.6 * Math.exp(-3.6 * t) + 190 * t;
  return [x, y, (Math.atan2(vy, vx) * 180) / Math.PI, clamp(Math.hypot(vx, vy) * 0.11, 8, 90), clamp((BURST.life - t) / 0.6, 0, 1)];
}
export const PIECES = 90, SHREDS = 6, FALL = 3.2;
const h = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Piece i of the confetti, t seconds after the bang at x, y: out to all sides, then slowly down */
export function paper(i: number, t: number, x: number, y: number): { x: number; y: number; turn: number; flat: number; alpha: number } {
  const a = 2 * Math.PI * h(i, 1), v = 500 + 1500 * h(i, 2), k = (1 - Math.exp(-3 * t)) / 3;
  return { x: x + Math.cos(a) * v * k + 26 * Math.sin(t * 5 + i), y: y + Math.sin(a) * v * k + (330 * t * t) / (1 + 0.55 * t), turn: 360 * h(i, 3) + (h(i, 4) - 0.5) * 700 * t, flat: Math.cos(t * (5 + 5 * h(i, 5)) + i), alpha: clamp((FALL - t) / 0.6, 0, 1) };
}
/** Torn piece i of the balloon */
export function shred(i: number, t: number, x: number, y: number): { x: number; y: number; turn: number; size: number; alpha: number } {
  const a = ((i + 0.6 * h(i, 6)) * 2 * Math.PI) / SHREDS, k = (1 - Math.exp(-4 * t)) / 4, v = 1300 + 700 * h(i, 7);
  return { x: x + Math.cos(a) * v * k, y: y + Math.sin(a) * v * k + 900 * t * t, turn: 360 * h(i, 8) + 500 * (h(i, 9) - 0.5) * t, size: 0.8 + 0.5 * h(i, 10), alpha: clamp((0.9 - t) / 0.3, 0, 1) };
}

/** The balloon with this radius: its middle and its real radius. Over the hair, never higher than the buttons of Snapchat; smaller when it would cover the eyes. */
export function balloonAt(f: Face | null, radius: number): { y: number; r: number } {
  const g = f === null ? { y: 760, em: 140 } : f, low = g.y - 0.7 * g.em, at = (r: number) => Math.max(236 + r, g.y - 1.5 * g.em - 1.25 * r);
  let r = radius;
  while (r > 70 && at(r) + 1.2 * r > low) r -= 2;
  return { y: at(r), r };
}
export const MINIS = 8, GLINTS = 10;
/** Small balloon i: up at the sides, seven seconds each */
export function mini(i: number, t: number): { x: number; y: number; size: number; turn: number; kind: number } {
  const u = t / 7 + i / MINIS + 5, n = Math.floor(u), a = u - n, side = 60 + 140 * h(i + 9 * n, 1);
  return { x: (i % 2 ? 1080 - side : side) + 10 * Math.sin(t * 1.6 + i), y: 2020 - 2300 * a, size: 0.5 + 0.4 * h(i + 9 * n, 2), turn: 6 * Math.sin(t * 1.3 + i * 2), kind: (i + n) % 3 };
}
/** Glint i at the sides: comes and goes, each time in another place */
export function glint(i: number, t: number): { x: number; y: number; size: number; alpha: number } {
  const u = t / 1.6 + i / GLINTS + 5, n = Math.floor(u), a = Math.sin(Math.PI * (u - n)), side = 30 + 210 * h(i + 11 * n, 3);
  return { x: i % 2 ? 1080 - side : side, y: 260 + 1300 * h(i + 11 * n, 4), size: (0.5 + 0.6 * h(i + 11 * n, 5)) * (0.4 + 0.6 * a), alpha: a };
}
/** The middle of the clock, and of 2027 after it: on the chest, under the mouth */
export function yearAt(f: Face | null): number { return f === null ? 1180 : clamp(f.y + 1.35 * f.em + 180, 1040, 1240); }
/** 2027 beats with the music, 120 beats a minute: its size t seconds after the bang */
export function beat(t: number): number { return 1 + 0.04 * Math.exp(-(t % 0.5) * 9); }

export type Event = "tick" | "pop" | "burst" | "again";
export class Show {
  /** wait: the clock runs to midnight on the balloon. count: big numbers. year: after the bang */
  state: "wait" | "count" | "year" = "wait";
  time = 0;
  /** Seconds to midnight in "wait", to the bang in "count" */
  left = 0;
  light = 0;
  hue = 0;
  bursts: Burst[] = [];
  private own = false; // counts by itself, not to midnight
  private told = 0; // the last number with a tick
  private wide = false;
  private held = 0;
  private next = 0;
  private n = 0;
  constructor(private rnd: () => number = Math.random) { }

  /** After midnight, before the count of this person begins: neither a clock nor a number */
  get early(): boolean { return this.state === "wait" && this.left <= 0; }
  /** The big number, 10 to 1 */
  get number(): number { return Math.max(1, Math.ceil(this.left)); }
  /** Radius of the balloon now. It beats once a second, more in the last minute. */
  get radius(): number {
    const beat = Math.exp(-(((-this.left % 1) + 1) % 1) * 8);
    if (this.state === "count" || this.early) return (AIR.first + (this.early ? 0 : (AIR.bang - AIR.first) * clamp(1 - this.left / (this.own ? TIME.own : TIME.live), 0, 1))) * (1 + 0.06 * beat);
    return (AIR.far + AIR.more * clamp(1 - Math.log(1 + this.left) / Math.log(AIR.long + 1), 0, 1)) * (1 + (this.left < 60 ? 0.06 : 0.03) * beat);
  }
  /** A firework where it touches; three seconds after the bang a new start */
  touch(x: number, y: number, out: Event[]): void {
    if (this.state !== "year" || this.time < 0.5) return;
    if (this.time > TIME.again) this.again(out); else this.add(x, clamp(y, 200, 1450), 230, out);
  }
  /** open: gap between the lips in em, null without a face. left: seconds to midnight, from the clock of the phone every time: so it is right after a pause too. */
  step(dt: number, open: number | null, left: number, out: Event[]): void {
    this.time += dt; this.light *= Math.exp(-dt * 2.6);
    if (open !== null && open > MOUTH.open) this.wide = true; else if (open === null || open < MOUTH.shut) this.wide = false;
    if (this.state === "wait") {
      this.left = left;
      if (left > 0 && left <= TIME.live) this.count(false, left);
      else if (left <= 0 && this.time >= TIME.ready) this.count(true, TIME.own);
    } else if (this.state === "count") this.left = this.own ? this.left - dt : left;
    if (this.state === "count") {
      if (this.left <= 0) { this.to("year"); this.next = 0.5; this.held = -1; this.flash(1, 2); out.push("pop"); }
      else if (this.number !== this.told) { this.told = this.number; out.push("tick"); }
    } else if (this.state === "year") {
      // a mouth that was open already does not count
      if (this.time < TIME.again || !this.wide) this.held = this.wide ? -1 : 0; else if (this.held >= 0) this.held += dt;
      if (this.held >= MOUTH.hold) { this.again(out); return; }
      if (this.time >= this.next) {
        this.next += this.next < 3 ? 0.5 : 1.5; // with the music: at the sides, and every third over the head
        const s = this.n % 2 ? 1 : -1;
        if (this.n % 3 === 2) this.add(540 + 260 * (this.rnd() - 0.5), 250 + 60 * this.rnd(), 250, out); else this.add(540 + s * (330 + 130 * this.rnd()), 280 + 380 * this.rnd(), 190 + 90 * this.rnd(), out);
      }
    }
    this.bursts = this.bursts.filter((b) => this.time - b.at < BURST.life);
  }
  private count(own: boolean, left: number): void { this.to("count"); this.own = own; this.left = left; this.told = 0; }
  private again(out: Event[]): void { this.bursts = []; this.light = 0; this.to("wait"); this.time = TIME.ready - 0.3; out.push("again"); }
  private add(x: number, y: number, size: number, out: Event[]): void {
    if (this.bursts.length >= 5) return;
    const hue = ++this.n % 5;
    this.bursts.push({ x, y, size, hue, at: this.time });
    this.flash(0.45, hue); out.push("burst");
  }
  private flash(k: number, hue: number): void { this.light = Math.max(this.light, k); this.hue = hue; }
  private to(s: Show["state"]): void { this.state = s; this.time = 0; }
}
