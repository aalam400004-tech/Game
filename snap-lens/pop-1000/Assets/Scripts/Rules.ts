// The whole game without any Lens Studio API, so it can be tested outside it. Screen pixels on 1080x1920, y down. Times in seconds.

export const GOAL = 1000, SHOTS = 10;
/** Four rows of corn that run sideways, each its own way. A row has COLS places, PITCH apart, and starts again at the other side. */
export const ROWS = [955, 1050, 1145, 1240], COLS = 14, PITCH = 88, SPEED = [105, -140, 90, -120], SPAN = COLS * PITCH;
/** The chili waits here, flies straight up, and heats the first corn it meets */
export const CHILI = { x: 540, y: 1372, speed: 2100, reach: 50, top: 890 };
/** A popping corn heats every corn this near after `delay`; the golden one reaches further and is worth more */
export const HEAT = { near: 100, gold: 260, delay: .06, goldPoints: 15 };
/** A chain of this many is a big one */
export const BIG = 22;
export const TIME = { settle: .35, grow: .3, fly: .55, last: .9 };
export enum Kind { None, Corn, Gold }

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** Points of the n-th corn (from 1) of one chain: 1 for the first ten, then 2, 3 ... up to 6 */
export function worth(n: number): number { return Math.min(6, 1 + Math.floor((n - 1) / 10)); }

export interface Corn { kind: Kind; row: number; col: number; /** seconds until it pops, or -1 */ fuse: number; /** seconds since it grew */ age: number }
export interface Popped { x: number; y: number; kind: Kind; n: number; points: number }
export type Phase = "ready" | "flying" | "chain" | "settle" | "over";

/** One round. Call `tap` on a touch and `step` every frame; `step` returns the corn that popped in this frame. */
export class Round {
    corn: Corn[] = [];
    score = 0; shots = SHOTS; chain = 0; /** 1, 2 or 3: every big chain in a row raises it, a small one takes it back to 1 */ times = 1; best = 0; phase: Phase = "ready"; chiliY = CHILI.y; missed = false;
    private shift = [0, 0, 0, 0]; private wait = 0;
    /** `rnd` returns 0..1 like Math.random */
    constructor(private rnd: () => number) {
        for (let row = 0; row < ROWS.length; row++) for (let col = 0; col < COLS; col++) this.corn.push({ kind: Kind.Corn, row, col, fuse: -1, age: 9 });
        this.corn[2 * COLS + 7].kind = Kind.Gold; // the first chili always meets a full field: everything pops
    }
    x(c: Corn): number { const v = c.col * PITCH + this.shift[c.row]; return v - Math.floor(v / SPAN) * SPAN - (SPAN - 1080) / 2; }
    tap(): boolean {
        if (this.phase !== "ready" || this.shots <= 0) return false;
        this.shots--; this.phase = "flying"; this.chiliY = CHILI.y; this.chain = 0; this.missed = false; return true;
    }
    step(dt: number): Popped[] {
        for (let r = 0; r < ROWS.length; r++) this.shift[r] = (this.shift[r] + SPEED[r] * dt) % SPAN;
        for (const c of this.corn) c.age += dt;
        const out: Popped[] = [];
        if (this.phase === "flying") {
            const from = this.chiliY; this.chiliY -= CHILI.speed * dt;
            for (let r = ROWS.length - 1; r >= 0 && this.phase === "flying"; r--) if (ROWS[r] <= from && ROWS[r] > this.chiliY) {
                const hit = this.corn.filter((c) => c.row === r && c.kind !== Kind.None && Math.abs(this.x(c) - CHILI.x) < CHILI.reach).sort((a, b) => Math.abs(this.x(a) - CHILI.x) - Math.abs(this.x(b) - CHILI.x))[0];
                if (hit) { hit.fuse = 0; this.phase = "chain"; this.chiliY = ROWS[r]; }
            }
            if (this.phase === "flying" && this.chiliY < CHILI.top) { this.missed = true; this.finish(); }
        }
        if (this.phase === "chain") {
            let busy = false;
            for (const c of this.corn) if (c.fuse >= 0) { c.fuse -= dt; if (c.fuse <= 0) this.pop(c, out); else busy = true; }
            if (!busy && !this.corn.some((c) => c.fuse >= 0)) this.finish();
        } else if (this.phase === "settle") { this.wait -= dt; if (this.wait <= 0) { if (this.shots > 0) { this.refill(); this.phase = "ready"; this.chiliY = CHILI.y; } else this.phase = "over"; } }
        return out;
    }
    private pop(c: Corn, out: Popped[]): void {
        const x = this.x(c), y = ROWS[c.row], gold = c.kind === Kind.Gold, reach = gold ? HEAT.gold : HEAT.near, points = (worth(++this.chain) + (gold ? HEAT.goldPoints : 0)) * this.times;
        this.score += points; this.best = Math.max(this.best, this.chain); out.push({ x, y, kind: c.kind, n: this.chain, points }); c.kind = Kind.None; c.fuse = -1;
        for (const d of this.corn) if (d.kind !== Kind.None && d.fuse < 0 && Math.hypot(this.x(d) - x, ROWS[d.row] - y) <= reach) d.fuse = HEAT.delay;
    }
    private finish(): void { this.times = this.chain >= BIG ? Math.min(3, this.times + 1) : 1; this.phase = "settle"; this.wait = this.shots > 0 ? TIME.settle : TIME.last; }
    /** New corn in the empty places, in bunches with gaps between them, and one or two golden ones */
    private refill(): void {
        for (let r = 0; r < ROWS.length; r++) { let on = this.rnd() < .6; for (let k = 0; k < COLS; k++) { const c = this.corn[r * COLS + k]; if (this.rnd() < (on ? .45 : .35)) on = !on; if (c.kind === Kind.None && on) { c.kind = Kind.Corn; c.age = -.02 * k; } } }
        for (let want = 2 - this.corn.filter((c) => c.kind === Kind.Gold).length; want > 0; want--) { const c = this.corn[Math.floor(this.rnd() * this.corn.length)]; c.kind = Kind.Gold; c.age = 0; }
    }
}

/** Popcorn on the head: 48 places around the face, in the order they fill. [across, down, size, turn] from the middle of the eyes, in em (eyes to mouth). */
export const HEAD: number[][] = (() => {
    const all: number[][] = [];
    for (const [n, a, b, size, off] of [[20, 1.5, 1.95, .95, 0], [28, 2.05, 2.5, 1.05, .5]]) for (let i = 0; i < n; i++) { const t = (i + off) / n * 2 * Math.PI; all.push([a * Math.sin(t), .3 - b * Math.cos(t), size * (.9 + .2 * ((i * 7) % 5) / 4), (i * 83) % 360]); }
    // from the top of the head downwards, left and right in turn, the near ring first
    const key = (p: number[], i: number): number => (i < 20 ? 0 : 1.6) + p[1] * .6 + ((i * 13) % 7) * .06;
    return all.map((p, i) => ({ p, k: key(p, i) })).sort((x, y) => x.k - y.k).map((q) => q.p);
})();
/** How many of them the score has filled */
export function onHead(score: number): number { return Math.min(HEAD.length, Math.ceil(score / GOAL * HEAD.length)); }
/** A popped corn on its way to its place on the head, u 0..1: [part of the way across, part of the way up, size].
 *  It goes sideways first and climbs afterwards, so it passes beside the face and not over it. */
export function toHead(u: number): number[] { return [1 - (1 - u) ** 3, u * u, .7 + .3 * u + .5 * u * (1 - u)]; }
/** The places over the forehead would be reached across the face: there the popcorn just grows, without a flight */
export function flies(place: number): boolean { return Math.abs(HEAD[place][0]) > 1.25 || HEAD[place][1] > 1.6; }
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .22, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** The bang of one corn, t seconds after it popped: [size, alpha] of the popcorn that jumps out */
export function burst(t: number): number[] { return [pop(t) * (1 + .25 * Math.exp(-t * 9)), 1 - clamp((t - .28) / .22, 0, 1)]; }
/** The picture shakes with long chains: pixels, dies out */
export function shake(chain: number, t: number): number { return Math.min(16, chain * .45) * Math.exp(-t * 7) * Math.sin(t * 75); }
