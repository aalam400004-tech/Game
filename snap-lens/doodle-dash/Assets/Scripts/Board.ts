// The only file that talks to Snap's own list of scores (LeaderboardModule, inside Lens Studio: nothing to install).
// Its button is there only after Snapchat has taken a score. When anything fails the button goes away and the game goes on.

/** The part of the module that is used here (StudioLib.d.ts of Lens Studio 5.26, "since Lens Scripting Version 387") */
interface Scores {
  submitScore(score: number, onSuccess: () => void, onFailure: (message: string) => void): void;
  show(onShown: () => void, onFailure: (message: string) => void): void;
}

let scores: Scores = null;
try {
  scores = require("LensStudio:LeaderboardModule") as any;
} catch (e) {
  print("⚠️ Board: " + e);
}

export class Board {
  works = false;

  send(score: number): void {
    this.ask((no) => scores.submitScore(score, () => (this.works = true), no));
  }

  /** Snapchat opens its own page of the scores over the lens. */
  show(): void {
    this.ask((no) => scores.show(() => {}, no));
  }

  private ask(what: (no: (why: any) => void) => void): void {
    if (!scores) return;
    const no = (why: any) => { print("⚠️ Board: " + why); this.works = false; };
    try { what(no); } catch (e) { no(e); }
  }
}
