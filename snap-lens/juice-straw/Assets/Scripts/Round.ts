// Round.ts — the order of the game: play, tap, drink or splash, and again. No Lens Studio API here.
// Units: stage pixels, y down; seconds.
import { Face, towards } from "./Face";
import { FLAVOURS, STRAW_IN } from "./Layout";
import { between, BOX_DOWN, Drink, drinkPlace, HOVER, isHit, Place, playPlace, speed, sweep, TIME } from "./Rules";

export type Phase = "next" | "play" | "drop" | "cheer" | "lift" | "drink" | "leave" | "bend" | "splash" | "clean";
export type SoundName = "drop" | "hit" | "miss" | "drink" | "crush" | "new_box";

const STEADY = 0.4; // the face must ask for another place this long: a face seen for a moment, or a tremble, changes nothing
const REAL = 24; // and by this many pixels

const smooth = (u: number) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };

export class Round {
  phase: Phase = "play";
  /** Seconds in this phase. */
  t = 0;
  drinks = 0;
  /** True after the very first tap: no more need for the hand. */
  tapped = false;
  hit = false;
  /** Where the box is now. */
  box: Place;
  stretch = 1;
  /** How far the straw is from the hole when it was tapped, on a box of full size. */
  offset = 0;
  private way = 0;
  private base: Place; // the place for playing
  private wanted: Place;
  private off = 0; // seconds that another place has been better than the wanted one
  private follow: Face = null; // the face while drinking
  private rise = 0; // seconds since the box began to go up to it
  private queue: SoundName[] = [];

  constructor() {
    this.settle(null);
  }

  get flavour(): string { return FLAVOURS[this.drinks % FLAVOURS.length]; }

  /** The straw moves left and right: -1 or 1. */
  get heading(): number { return sweep(this.way + 0.01) > sweep(this.way) ? 1 : -1; }

  /** Splashes: seconds since the juice came out, or -1. */
  get wet(): number { return this.phase === "splash" ? this.t : this.phase === "clean" ? 9 : -1; }

  /** The mark and the hand are there and a tap starts again. */
  get canRetry(): boolean { return this.phase === "splash" && this.t >= TIME.retry; }

  /** The tip of the straw. */
  get tip(): number[] {
    const b = this.box, over = b.y - HOVER * b.scale, low = b.y - STRAW_IN * b.scale;
    if (this.phase === "play" || this.phase === "next" || this.phase === "clean") return [b.x + sweep(this.way) * b.scale, over];
    if (this.phase === "drop") { // falls faster and faster
      const u = Math.min(1, this.t / TIME.drop);
      return [b.x + this.offset * (this.hit ? 1 - u : 1) * b.scale, over + (low - over) * u * u];
    }
    return [b.x + (this.hit ? 0 : this.offset * b.scale), low];
  }

  /** Any tap on the screen. */
  tap() {
    if (this.phase === "play") {
      this.tapped = true;
      this.offset = sweep(this.way);
      this.hit = isHit(this.offset);
      this.go("drop");
      this.queue.push("drop");
    } else if (this.canRetry) this.go("clean");
  }

  /** Moves the time on; returns the sounds to play. */
  update(dt: number, face: Face | null): SoundName[] {
    this.t += dt;
    const p = this.phase;
    if (p === "play") this.way += speed(this.drinks) * dt;
    else if (p === "drop" && this.t >= TIME.drop) {
      if (this.hit) this.go("cheer", "hit");
      else this.go("bend", "miss");
    } else if (p === "bend" && this.t >= TIME.bend) this.go("splash");
    else if (p === "clean" && this.t >= TIME.clean) {
      this.way = 0;
      this.go("play");
    } else if (p === "cheer" && this.t >= TIME.cheer) {
      this.follow = null;
      this.rise = 0;
      this.go("lift");
    } else if (p === "lift" && this.t >= TIME.lift) this.go("drink", "drink");
    else if (p === "drink" && this.t >= TIME.drink) this.go("leave", "crush");
    else if (p === "leave" && this.t >= TIME.leave) {
      this.drinks++;
      this.way = 0;
      this.settle(face);
      this.go("next", "new_box");
    } else if (p === "next" && this.t >= TIME.next) this.go("play");
    this.place(dt, face);
    return this.queue.splice(0);
  }

  private go(p: Phase, sound?: SoundName) {
    this.phase = p;
    this.t = 0;
    if (sound) this.queue.push(sound);
  }

  /** The camera changed: the face is not there any more, and the box is as big as at the start. */
  forget() {
    this.follow = null;
    this.off = 0;
    this.wanted = playPlace(null);
  }

  private settle(face: Face | null) {
    this.box = this.base = this.wanted = playPlace(face ? face.chin[1] : null);
    this.stretch = 1;
  }

  private place(dt: number, face: Face | null) {
    const p = this.phase;
    if (p === "lift" || p === "drink" || p === "leave") {
      if (face) this.follow = this.follow ? towards(this.follow, face, 1 - Math.exp(-dt * 25)) : face;
      const f = this.follow;
      if (!f) return; // nobody: it is squeezed where it stands, and goes up when a face comes
      this.rise += dt;
      const to: Drink = drinkPlace(f.mouth[0], f.mouth[1], f.chin[1]), u = this.rise / TIME.lift;
      this.box = between(this.base, to, u);
      this.stretch = 1 + (to.stretch - 1) * smooth(u);
      return;
    }
    // It stands still while playing. When the face comes nearer it goes down and gets a bit smaller, and when the face goes away it comes back to its full size.
    const best = playPlace(face ? face.chin[1] : null);
    this.off = Math.abs(best.y - this.wanted.y) > REAL * 0.5 || Math.abs(best.scale - this.wanted.scale) * BOX_DOWN > REAL ? this.off + dt : 0;
    if (p !== "drop" && p !== "bend" && this.off >= STEADY) { this.wanted = best; this.off = 0; }
    const k = 1 - Math.exp(-dt * 10), a = this.box, b = this.wanted;
    this.box = this.base = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, scale: a.scale + (b.scale - a.scale) * k };
  }
}
