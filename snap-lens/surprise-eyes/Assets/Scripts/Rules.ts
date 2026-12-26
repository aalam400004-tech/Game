// How raised brows turn into big eyes and a tiny mouth. No Lens Studio API here, so it can be tested outside it.

/** Measured in Lens Studio: a face at rest reads .18, raised brows read .41 to .54.
 *  Brow reading: ignore this much above the resting brow, and count this much more as fully raised.
 *  The resting brow is learned all the time (seconds): settle = small changes, drop = going lower, heal = half raised for long, or raised for more than `longest`:
 *  then it is no surprise, the rest was learned wrong (after a frown, or another face) */
export const BROW = { dead: .12, span: .16, settle: 6, first: .7, drop: 1, heal: 3, longest: 8 };
/** Spring that moves the face: a bit too far, then back */
export const SPRING = { pull: 260, brake: 15, most: 1.18 };
/** Liquify intensity of each part at full surprise. 1 changes nothing, more is bigger, less is smaller; keep it above .35. top = the whole upper half of the face.
 *  Measured in Lens Studio: a point at distance r (0 middle, 1 edge) shows the picture at r ^ intensity, so what lies in the very middle grows most. */
export const LOOK = { eye: 1.75, mouth: .55, top: 1.25 };
/** Circles that are changed, as parts of the distance between the two eyes */
export const REACH = { eye: .66, mouth: .7, top: 1.62, eyeUp: 0, topUp: .16 };
/** After this long at full surprise the eyes shake and the rays come out */
export const HOLD = .6, FULL = .85, REST = .15;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Learns the person's resting brow, so naturally high brows do not set it off. Call once per frame with the brow reading (0..1). */
export class Brow {
    private rest = -1;
    private seen = 0;
    private lowest = 1;
    private up = 0;
    /** 0 = at rest, 1 = fully raised */
    read(raw: number, dt: number): number {
        if (this.seen < BROW.first) { // the first moment: take the lowest brow seen
            this.seen += dt; this.lowest = Math.min(this.lowest, raw); this.rest = this.lowest;
            return 0;
        }
        // the limit keeps a very high rest from making full surprise impossible
        const span = Math.min(BROW.span, Math.max(.15, 1 - this.rest - BROW.dead));
        const x = clamp((raw - this.rest - BROW.dead) / span, 0, 1);
        this.up = x > 0 ? this.up + dt : 0;
        const learn = raw < this.rest ? BROW.drop : x === 0 ? BROW.settle : x < .6 || this.up > BROW.longest ? BROW.heal : Infinity;
        this.rest += (raw - this.rest) * Math.min(1, dt / learn);
        return x;
    }
    /** Call when the face is lost, so the next person is learned from the start */
    reset(): void { this.rest = -1; this.seen = 0; this.lowest = 1; this.up = 0; }
}
/** Follows the brow with a springy overshoot */
export class Springy {
    at = 0;
    speed = 0;
    step(target: number, dt: number): number {
        const n = Math.max(1, Math.ceil(dt / .008)), h = Math.min(dt, .1) / n;
        for (let i = 0; i < n; i++) { this.speed += (SPRING.pull * (target - this.at) - SPRING.brake * this.speed) * h; this.at += this.speed * h; }
        if (this.at > SPRING.most) { this.at = SPRING.most; this.speed = Math.min(0, this.speed); }
        if (this.at < -.2) { this.at = -.2; this.speed = Math.max(0, this.speed); }
        return this.at;
    }
}
/** Liquify intensity of the eyes, the mouth and the top for a surprise level; held = seconds at full surprise. left and right shake against each other. */
export function look(level: number, held = 0): { left: number; right: number; mouth: number; top: number; rays: number } {
    const shaking = held > HOLD ? Math.min(1, (held - HOLD) / .25) : 0;
    const shake = .09 * shaking * Math.sin(held * 2 * Math.PI * 7);
    const eye = 1 + (LOOK.eye - 1) * level;
    return { left: eye * (1 + shake), right: eye * (1 - shake), mouth: Math.max(.35, 1 + (LOOK.mouth - 1) * level), top: 1 + (LOOK.top - 1) * level, rays: shaking };
}
export type Sound = "rise" | "wobble" | "back";
/** Decides when sounds play and how long full surprise has lasted. Call once per frame with the level from Springy. */
export class Moments {
    held = 0;
    /** True after the first full surprise: hide the hint for good */
    learned = false;
    private up = false;
    private wobbled = false;
    private quiet = 0;
    step(level: number, dt: number): Sound[] {
        const out: Sound[] = [];
        this.quiet = Math.max(0, this.quiet - dt);
        if (!this.up && level > .35) {
            this.up = true; this.wobbled = false;
            if (this.quiet === 0) { out.push("rise"); this.quiet = QUIET; } // quick repeats stay silent
        }
        if (level >= FULL) { this.held += dt; this.learned = true; } else if (level < FULL - .15) this.held = 0;
        if (this.held > HOLD && !this.wobbled) { this.wobbled = true; out.push("wobble"); }
        if (this.up && level < REST) { this.up = false; this.held = 0; out.push("back"); }
        return out;
    }
    reset(): void { this.held = 0; this.up = false; this.wobbled = false; }
}
/** Seconds before the whistle may play again */
export const QUIET = .9;
/** The yellow teaching face, on 1080x1920 with y down. chin = y of the chin, or null when there is no face. It stays under the chin and above y 1440. */
export function hintPlace(chin: number | null): { x: number; y: number; scale: number } {
    const top = Math.max(1330 - HINT_HALF, chin === null ? 0 : chin + 24);
    const scale = Math.max(.4, Math.min(1, (1440 - top) / (2 * HINT_HALF)));
    return { x: 540, y: Math.min(top, 1440 - 2 * HINT_HALF * scale) + HINT_HALF * scale, scale };
}
export const HINT_HALF = 110;
