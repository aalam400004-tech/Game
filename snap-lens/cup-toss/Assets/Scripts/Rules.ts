// The whole game without any Lens Studio API, so it can be tested outside it. Screen pixels on 1080x1920, y down. Times in seconds.

/** Where the ball waits, and how close a touch must start */
export const HAND = { x: 540, y: 1330, reach: 170 };
/** Dragging the finger 1 pixel moves the target `gain` pixels. Less than `least` upwards cancels. */
export const DRAG = { gain: 2, least: 45 };
export const TIME = { flight: .6, bounce: .45, afterHit: .8, afterMiss: .75, replay: .7 };
export const THROWS = 3, LIVES = 3, POTS = 6, ALL = 63;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** The six pots: middle of the bottom and size. Drawn in this order, back row first. */
export const SPOTS = [[404, 1040, .92], [540, 1040, .92], [676, 1040, .92], [468, 1104, 1], [612, 1104, 1], [540, 1172, 1.08]];
export interface Point { x: number; y: number }
/** The middle of the opening of pot i. dx: how far the whole group has moved sideways. */
export function opening(i: number, dx = 0): Point { const [x, y, s] = SPOTS[i]; return { x: x + dx, y: y - 120 * s }; }

/** The target of a drag that began at `from` and is now at `now`, or null when it is too short or downwards */
export function aim(from: Point, now: Point): Point | null {
    const dx = now.x - from.x, dy = now.y - from.y;
    if (dy > -DRAG.least) return null;
    return { x: clamp(HAND.x + dx * DRAG.gain, 60, 1020), y: clamp(HAND.y + dy * DRAG.gain, 760, 1200) };
}
/** The ball on its way, u from 0 to 1. It comes down on the target from above. */
export function flight(target: Point, u: number): { x: number; y: number; scale: number; turn: number } {
    return { x: HAND.x + (target.x - HAND.x) * u, y: HAND.y + (target.y - HAND.y) * u - 1150 * u * (1 - u), scale: 1 - .4 * u, turn: 420 * u };
}
/** Dots shown while dragging: the whole path for the player's first two throws, then only its beginning. u of each dot. */
export function dots(thrown: number): number[] { return Array.from({ length: thrown < 2 ? 9 : 3 }, (_, i) => (i + 1) / 10); }

/** How far from the middle of an opening still goes in, sideways and up-down, for a pot of size 1 */
export const CATCH = [46, 27];
/** Alone the pots move, so a throw may be this much further out */
export const SOLO_EASE = 1.35;
export type Landing = { kind: "hit" | "rim"; pot: number } | { kind: "miss" };
/** What the ball meets. `standing`: one bit for each pot still there. */
export function land(target: Point, standing: number, dx = 0, ease = 1): Landing {
    let pot = -1, near = 1e9;
    for (let i = 0; i < POTS; i++) if (standing >> i & 1) {
        const o = opening(i, dx), s = SPOTS[i][2], d = Math.hypot((target.x - o.x) / (CATCH[0] * s), (target.y - o.y) / (CATCH[1] * s));
        if (d < near) { near = d; pot = i; }
    }
    near /= ease;
    return near <= 1 ? { kind: "hit", pot } : near <= 1.7 ? { kind: "rim", pot } : { kind: "miss" };
}
/** After a rim or a miss: the ball hops away to the side, t seconds after landing. gone: 0..1 */
export function bounce(target: Point, t: number): { x: number; y: number; scale: number; turn: number; gone: number } {
    const u = clamp(t / TIME.bounce, 0, 1), side = target.x < 540 ? -1 : 1;
    return { x: target.x + side * 190 * u, y: target.y - 420 * u * (1 - u) + 150 * u, scale: .6, turn: 420 + side * 300 * u, gone: clamp((u - .6) / .4, 0, 1) };
}
export function count(bits: number): number { let n = 0; for (let i = 0; i < POTS; i++) n += bits >> i & 1; return n; }

/** Everything that travels between the two players: plain numbers only */
export interface MatchData { left: number[]; turn: number; throws: number[][]; before: number; result: number }
export const PLAYING = -1, DRAW = 2;
/** Two players, 0 begins. left[p]: the pots player p still has to clear. result: PLAYING, the winner, or DRAW. */
export class Match {
    left = [ALL, ALL];
    /** whose turn it is */
    turn = 0;
    /** throws of the turn being played, or of the one that has just ended: [x, y] of each target */
    throws: number[][] = [];
    /** the pots that stood when that turn began, for the replay */
    before = ALL;
    result = PLAYING;
    static from(d: MatchData): Match { const m = new Match(); m.left = [...d.left]; m.turn = d.turn; m.throws = d.throws.map((t) => [...t]); m.before = d.before; m.result = d.result; return m; }
    get data(): MatchData { return { left: [...this.left], turn: this.turn, throws: this.throws.map((t) => [...t]), before: this.before, result: this.result }; }
    /** Call when the player begins to throw, after the replay */
    begin(): void { this.throws = []; this.before = this.left[this.turn]; }
    toss(target: Point): Landing {
        const p = { x: Math.round(target.x), y: Math.round(target.y) }, r = land(p, this.left[this.turn]);
        this.throws.push([p.x, p.y]);
        if (r.kind === "hit") this.left[this.turn] &= ~(1 << r.pot);
        return r;
    }
    get turnDone(): boolean { return this.throws.length >= THROWS || !this.left[this.turn]; }
    /** The other player has finished, and this is the answer to it */
    get last(): boolean { return this.turn === 1 && !this.left[0]; }
    /** Ends the turn: decides the match or hands it to the other player */
    end(): void {
        const [a, b] = this.left;
        if (this.turn === 1) { if (!a) this.result = b ? 0 : DRAW; else if (!b) this.result = 1; }
        else if (!a && count(b) > THROWS) this.result = 0; // the answer cannot be enough any more
        if (this.result === PLAYING) this.turn = 1 - this.turn;
    }
    /** What happened in the turn that has just ended, throw by throw */
    replay(): { target: Point; landing: Landing; standing: number }[] {
        let standing = this.before;
        return this.throws.map(([x, y]) => { const landing = land({ x, y }, standing), was = standing; if (landing.kind === "hit") standing &= ~(1 << landing.pot); return { target: { x, y }, landing, standing: was }; });
    }
}

/** Alone: the pots move from side to side, faster with the score. A throw that does not go in costs a ball. */
export class Solo {
    score = 0; lives = LIVES; left = ALL; private phase = 0;
    step(dt: number): void { this.phase += dt * this.speed; }
    /** radians a second */
    get speed(): number { return this.score < 2 ? 0 : Math.min(2, .7 + .05 * this.score); }
    get dx(): number { return 140 * Math.sin(this.phase); }
    toss(target: Point): Landing {
        const r = land(target, this.left, this.dx, SOLO_EASE);
        if (r.kind === "hit") { this.score++; this.left &= ~(1 << r.pot); } else this.lives--;
        return r;
    }
    /** Call after a hit has been shown: a new set when all are gone. True when it refilled. */
    refill(): boolean { if (this.left) return false; this.left = ALL; return true; }
    get done(): boolean { return this.lives <= 0; }
}
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .22, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** A pot that caught the ball: hops up, then shrinks away. [pixels up, size] */
export function caught(t: number): number[] { const u = clamp(t / .5, 0, 1); return [70 * Math.sin(Math.PI * Math.min(1, u * 1.25)), u < .55 ? 1 : 1 - ((u - .55) / .45) ** 2]; }
