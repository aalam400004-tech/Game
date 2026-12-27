// The only file that talks to Snap's Turn Based component. The rest of the lens asks this one, and plays on the same phone when it says no.
import { ALL, DRAW, MatchData, PLAYING, THROWS } from "./Rules";

/** The part of the component that is used here (https://developers.snap.com/lens-studio/features/games/turn-based) */
interface TurnBased {
  onTurnStart: { add(cb: (e: { currentUserIndex: number; turnCount: number; promptDataVariables?: any }) => void): any };
  onTurnEnd: { add(cb: () => void): any };
  onError: { add(cb: (e: { code: any; description: string }) => void): any };
  getGlobalVariable(key: string): Promise<any>;
  setGlobalVariable(key: string, value: any): Promise<void>;
  setCurrentTurnVariable(key: string, value: any): any;
  getPreviousTurnVariable(key: string): any;
  setIsFinalTurn(final: boolean): void;
  endTurn(): void;
}
const KEY = "match";

/** The match as it arrived, or null when there is none or it is not whole. It travels as one text. */
export function read(value: any): MatchData | null {
  try {
    const d = typeof value === "string" ? JSON.parse(value) : value, whole = (n: any, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
    const good = d && d.left.length === 2 && d.left.every((n: any) => whole(n, 0, ALL)) && whole(d.turn, 0, 1) && whole(d.before, 0, ALL) && whole(d.result, PLAYING, DRAW)
      && d.throws.length <= THROWS && d.throws.every((t: any) => t.length === 2 && t.every((n: any) => Number.isFinite(n)));
    return good ? d : null;
  } catch (e) {
    return null;
  }
}

export class Turns {
  /** The component is there and has not failed */
  works = false;
  /** Turns played before this one. -1 until the component has said it. */
  count = -1;
  /** onStart: the lens opened, with the friend's match or null. onSent: the Snap went out. onFail: it cannot be done this time. */
  constructor(private script: any, private onStart: (match: MatchData | null) => void, private onSent: () => void, private onFail: (why: string) => void) {}
  private tb: TurnBased = null;

  /** Call in OnStartEvent: the component makes its events before that. */
  listen(): void {
    const s = this.script;
    this.tb = s && s.onTurnStart ? s : s && s.api && s.api.onTurnStart ? s.api : null;
    if (!this.tb) return this.fail("no component");
    this.works = true;
    try {
      this.tb.onError.add((e) => this.fail(e ? e.code + " " + e.description : "error"));
      this.tb.onTurnEnd.add(() => this.onSent());
      this.tb.onTurnStart.add((e) => this.start(e.turnCount, e.promptDataVariables));
    } catch (e) {
      this.fail("listen " + e);
    }
  }

  /** The match travels twice: with the whole game and with the turn itself. The turn's own is asked first: it is never an old one. */
  private start(count: number, vars: any): void {
    this.count = count;
    if (!count) return this.onStart(null);
    const ways: [string, () => any][] = [["event", () => vars && vars[KEY]], ["previous", () => this.tb.getPreviousTurnVariable(KEY)], ["global", () => this.tb.getGlobalVariable(KEY)]];
    const next = (i: number): Promise<void> => i >= ways.length
      ? Promise.resolve().then(() => { print("⚠️ Turns: وصل دور بدون مباراة"); this.onStart(null); })
      : Promise.resolve().then(ways[i][1]).catch((e): any => print("⚠️ Turns: " + ways[i][0] + " " + e)).then((v) => {
        const d = read(v);
        if (!d) return next(i + 1);
        print("Turns: وصلت المباراة من " + ways[i][0]);
        this.onStart(d);
      });
    next(0);
  }

  /** Stores the match, then ends the turn: Snapchat takes the picture at that moment. Again after the player came back without sending. */
  send(match: MatchData, final: boolean): void {
    if (!this.tb) return this.fail("no component");
    try {
      const text = JSON.stringify(match);
      this.tb.setGlobalVariable(KEY, text).then(() => {
        try { this.tb.setCurrentTurnVariable(KEY, text); } catch (e) { print("⚠️ Turns: turn variable " + e); } // the spare one
        if (final) this.tb.setIsFinalTurn(true);
        this.tb.endTurn();
      }).catch((e) => this.fail("send " + e));
    } catch (e) {
      this.fail("send " + e);
    }
  }

  private fail(why: string): void {
    print("⚠️ Turns: " + why);
    this.works = false;
    this.onFail(why);
  }
}
