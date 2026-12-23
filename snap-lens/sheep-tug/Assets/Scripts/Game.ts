// Game.ts — rules and timing of the tug of war. No Lens Studio API here, so tools/test.cjs can run it in Node.

// ======== numbers to tune after trying it on the phone ========
/** One mouth opening moves the knot by this much (0 = middle, 1 = won). */
export const CHOMP_PULL = 0.07;
/** The sheep pulls all the time, per second: at the start of the round and at the end of it. */
export const SHEEP_START = 0.1;
export const SHEEP_END = 0.2;
export const ROUND_SECONDS = 10;
/** false = the sheep only, a second face is ignored. */
export const TWO_PLAYERS = true;
/** A shorter tracking drop changes nothing. */
export const LOST_GRACE = 0.4;
// ==============================================================
const EPS = 1e-6;

export type Phase = "wait" | "count" | "play" | "end";
export type Winner = "right" | "left" | "sheep"; // one player always pulls to the right
export type SoundName = "tick" | "go" | "pull" | "baa" | "win" | "lose";
/** Screen x of a face, or null when it is not tracked. List index = Lens Studio face index. */
export type Faces = (number | null)[];

export class Game {
  phase: Phase = "wait";
  time = 0; // seconds in this phase
  pull = 0; // -1 .. +1
  two = false;
  right = 0; // face index of the player on the right (or the only one)
  left = -1; // face index of the player on the left, -1 = the sheep
  chomps = { right: 0, left: 0 };
  winner: Winner = "sheep";
  paused = false; // one player, and the face is gone
  private lost = 0;
  private recounted = false; // the count goes back to 3 for a friend only once per round

  restart() {
    this.recounted = false;
    this.enter("wait");
  }

  countDigit(): number {
    return Math.max(1, 3 - Math.floor(this.time));
  }

  /** 1 -> 0 over the round. Stays at 0 in the extra time of a two-player tie. */
  timeLeft(): number {
    return Math.max(0, 1 - this.time / ROUND_SECONDS);
  }

  /** What the pill shows: the winner's count, or the player's when the sheep wins. */
  score(): number {
    return this.winner === "left" ? this.chomps.left : this.chomps.right;
  }

  /** One frame. opened = how many times each face opened its mouth since the last frame. */
  update(dt: number, faces: Faces, opened: number[]): SoundName[] {
    if (this.phase === "end") return [];
    const seen: number[] = [];
    faces.forEach((x, i) => { if (x !== null) seen.push(i); });

    if (this.phase === "wait") {
      if (!seen.length) return [];
      this.seat(seen, faces);
      this.enter("count");
      return ["tick"];
    }

    // did a player leave?
    const here = (i: number) => seen.indexOf(i) >= 0;
    if (!here(this.right) && !this.two && seen.length) this.right = seen[0]; // same person, new index
    const gone = !here(this.right) || (this.two && !here(this.left));
    this.lost = gone ? this.lost + dt : 0;
    this.paused = false;
    if (this.lost >= LOST_GRACE) {
      if (this.phase === "count" && seen.length) { // the friend left: keep counting, against the sheep
        this.seat(seen, faces);
        this.lost = 0;
      } else if (this.two || this.phase === "count") {
        this.enter("wait");
        return [];
      } else {
        this.paused = true;
        return [];
      }
    }

    if (this.phase === "count") {
      if (TWO_PLAYERS && !this.two && seen.length > 1) { // the friend came in before "go": count again for both, once
        this.seat(seen, faces);
        if (!this.recounted) {
          this.recounted = true;
          this.enter("count");
          return ["tick"];
        }
      }
      const before = this.countDigit();
      this.time += dt;
      if (this.time >= 3) {
        if (!gone) this.seat(this.two ? [this.right, this.left] : [this.right], faces); // they may have swapped places
        this.recounted = false;
        this.enter("play");
        return ["go"];
      }
      return this.countDigit() !== before ? ["tick"] : [];
    }

    // play
    const overtime = this.time >= ROUND_SECONDS - EPS; // two players, tied: the next chomp wins
    const r = opened[this.right] || 0, l = this.two ? opened[this.left] || 0 : 0;
    this.chomps.right += r;
    this.chomps.left += l;
    this.pull += CHOMP_PULL * (r - l);
    if (!this.two) this.pull -= (SHEEP_START + (SHEEP_END - SHEEP_START) * (this.time / ROUND_SECONDS)) * dt;
    this.pull = Math.max(-1, Math.min(1, this.pull));
    if (!overtime) this.time = Math.min(ROUND_SECONDS, this.time + dt);

    const out: SoundName[] = r + l > 0 ? ["pull"] : [];
    const tied = Math.abs(this.pull) < EPS;
    if (Math.abs(this.pull) < 1 - EPS && (this.time < ROUND_SECONDS - EPS || (this.two && tied))) return out;
    this.winner = this.two ? (this.pull > 0 ? "right" : "left") : this.pull > EPS ? "right" : "sheep";
    this.enter("end");
    return out.concat(this.winner === "sheep" ? ["baa", "lose"] : ["win"]);
  }

  /** Who holds which end: decided by where the faces are on the screen. */
  private seat(seen: number[], faces: Faces) {
    this.two = TWO_PLAYERS && seen.length > 1;
    this.right = seen[0];
    this.left = -1;
    if (!this.two) return;
    const swap = (faces[seen[1]] as number) > (faces[seen[0]] as number);
    this.right = seen[swap ? 1 : 0];
    this.left = seen[swap ? 0 : 1];
  }

  private enter(p: Phase) {
    this.phase = p;
    this.time = 0;
    this.lost = 0;
    this.paused = false;
    if (p === "end") return; // keep the knot and the counts on the result screen
    this.pull = 0;
    this.chomps = { right: 0, left: 0 };
  }
}
