// The whole game without any Lens Studio API, so it can be tested outside it. Times in seconds, places in screen pixels (1080x1920, y down).

/** Eyes: closed when both readings pass `shut` of the way from this person's open eyes to 1. Asleep after `asleep` seconds of that.
 *  Measured in Lens Studio on one face: open .24, a big smile or a wink .46, closed .58 to .75 (the more open eye). */
export const EYES = { shut: .36, asleep: .5, forgive: .07, learn: .7, settle: 5, widest: .55 };
/** Brows: ignore `dead` above the resting brow, `span` more is fully raised. A raise counts above `on`, and again only after going below `off`. */
export const BROW = { dead: .1, span: .18, settle: 6, on: .7, off: .45, gap: .3 };
/** A round: sleepiness grows from `slow` to `fast` per second, each raise takes `raise` off */
export const ROUND = { length: 13, slow: .14, fast: .36, raise: .3, start: .15 };
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const ease = (u: number): number => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

/** After the first moment a resting reading changes slowly, in seconds: down in `drop` (one low reading, such as a frown, must not stay),
 *  up in `heal` when the reading stayed high longer than `stuck`: then it is no blink and no raise, the rest was learned wrong. */
const REST = { drop: 2, stuck: 2, heal: 2 };
/** Learns a person's resting reading: the lowest of the first moment, then slowly follows. */
class Rest {
    value = -1;
    private seen = 0;
    private high = 0;
    constructor(private learn: number, private near: number, private settle: number, private most: number) { }
    /** False while still learning */
    read(raw: number, dt: number): boolean {
        if (this.seen < this.learn) {
            if (this.value < 0 || raw < this.value) this.value = Math.min(raw, this.most);
            this.seen += dt;
            return false;
        }
        this.high = raw < this.value + this.near ? 0 : this.high + dt;
        const time = raw < this.value ? REST.drop : this.high === 0 ? this.settle : this.high > REST.stuck ? REST.heal : Infinity;
        this.value = Math.min(this.most, this.value + (raw - this.value) * Math.min(1, dt / time));
        return true;
    }
}
/** Give it the readings of every frame: EyeBlinkLeft, EyeBlinkRight, and the middle of BrowsUpLeft and BrowsUpRight. Make a new one when the face is lost. */
export class Face {
    /** 0 open .. 1 closed, from the eye that is more open, so a wink does not count */
    shut = 0;
    closed = false;
    /** 0 at rest .. 1 raised */
    brow = 0;
    ready = false;
    private eye = new Rest(EYES.learn, .12, EYES.settle, EYES.widest);
    private rest = new Rest(EYES.learn, BROW.dead, BROW.settle, .6);
    step(left: number, right: number, brows: number, dt: number): void {
        const raw = Math.min(left, right), a = this.eye.read(raw, dt), b = this.rest.read(brows, dt);
        this.ready = a && b;
        this.shut = clamp((raw - this.eye.value) / (1 - this.eye.value), 0, 1);
        this.closed = this.ready && this.shut > EYES.shut;
        this.brow = this.ready ? clamp((brows - this.rest.value - BROW.dead) / Math.min(BROW.span, Math.max(.15, .95 - this.rest.value - BROW.dead)), 0, 1) : 0;
    }
}
/** "keep": save a copy of the camera now (a blink), for the photo if the player loses with open eyes. */
export type Event = "start" | "wake" | "keep" | "asleep" | "full" | "win";
export class Round {
    state: "wait" | "play" | "lost" | "won" = "wait";
    sleep = ROUND.start;
    time = 0;
    private shutFor = 0;
    private openFor = 0;
    private armed = true;
    private since = 9;
    private kept = 9;
    /** Call every frame with a face. Without a face, do not call it: the round waits. */
    step(face: Face, dt: number): Event[] {
        const out: Event[] = [];
        if (!face.ready || this.state === "lost" || this.state === "won") return out;
        this.since += dt; this.kept += dt;
        let raised = false;
        if (face.brow < BROW.off) this.armed = true;
        else if (face.brow > BROW.on && this.armed && this.since > BROW.gap && !face.closed) { this.armed = false; this.since = 0; raised = true; }
        if (this.state === "wait") { if (raised) { this.state = "play"; out.push("start"); } return out; }
        this.time += dt;
        this.sleep = Math.max(0, this.sleep + (ROUND.slow + (ROUND.fast - ROUND.slow) * this.time / ROUND.length) * dt);
        if (raised) { this.sleep = Math.max(0, this.sleep - ROUND.raise); out.push("wake"); }
        if (face.closed) {
            if (this.shutFor === 0 && this.kept > 1) { this.kept = 0; out.push("keep"); }
            this.shutFor += dt; this.openFor = 0;
        } else { this.openFor += dt; if (this.openFor > EYES.forgive) this.shutFor = 0; } // one wrong frame does not wake the player
        if (this.shutFor > EYES.asleep) { this.state = "lost"; out.push("asleep"); }
        else if (this.sleep >= 1) { this.sleep = 1; this.state = "lost"; out.push("full"); }
        else if (this.time >= ROUND.length) { this.state = "won"; out.push("win"); }
        return out;
    }
    /** Again: starts at once, without waiting for a raise */
    again(): void { this.state = "play"; this.sleep = ROUND.start; this.time = 0; this.shutFor = 0; this.since = 9; this.armed = false; }
}
/** After losing, seconds since then. Taps count only from `again`. */
export const LOST = { flash: .25, glasses: [.6, 1.35], moustache: [1.5, 2.15], shrink: [2.4, 2.85], star: 3, heart: 3.2, again: 3.4 };
/** Which picture (0 = none yet, then 1..count) of a drawing to show */
export function drawn(t: number, span: number[], count: number): number { return clamp(Math.ceil((t - span[0]) / (span[1] - span[0]) * count), 0, count); }
export function shrink(t: number): number { return ease((t - LOST.shrink[0]) / (LOST.shrink[1] - LOST.shrink[0])); }
/** Size of something that pops in at a time: a bit too big, then right */
export function pop(t: number, at: number): number { const u = clamp((t - at) / .22, 0, 1) - 1; return t <= at ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }

/** The night at the top and bottom edge: y of each edge and how dark. It never reaches the face. */
export function night(sleep: number, faceTop: number | null, chin: number | null): { top: number; bottom: number; dark: number } {
    return {
        top: Math.min(190 + 200 * sleep, faceTop === null ? 9999 : faceTop - 40),
        bottom: Math.max(1760 - 330 * sleep, chin === null ? 0 : chin + 40),
        dark: .3 + .5 * sleep,
    };
}
/** The part of the screen that goes in the photo: [left, top, width, height], around the middle of the eyes. gap = distance between the eyes. */
export function photoCrop(x: number, y: number, gap: number): number[] {
    const w = clamp(gap / .257, 380, 1080), h = w * WINDOW[1] / WINDOW[0];
    return [clamp(x - w / 2, 0, 1080 - w), clamp(y - h * .54, 0, 1920 - h), w, h];
}
/** Size of the photo inside its frame */
export const WINDOW = [680, 740];
/** Which of the 5 pictures of the yellow face to show: it raises its brows again and again */
export function hintFrame(t: number): number {
    const u = t % 1.6;
    return u < .5 ? 1 : u < .7 ? Math.min(5, Math.floor((u - .5) / .05) + 2) : u < 1.25 ? 5 : Math.max(1, 4 - Math.floor((u - 1.25) / .05));
}
