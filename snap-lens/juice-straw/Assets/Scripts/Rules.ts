// The numbers of the game: speed, hit or miss, and where the box goes. No Lens Studio API here, so it can be tested outside it.
// Everything is in screen pixels on 1080x1920, origin top left, y down. Times are in seconds.

/** The box while playing: x of the hole, and y of the hole when the face leaves enough room */
export const HOLE = { x: 560, y: 1096 };
/** The straw tip moves this far to each side of the hole, at this height above it */
export const SWEEP = 190, HOVER = 46;
/** How far from the hole's middle still counts as in */
export const HIT = 38;
/** Speed of the straw, how much each drink adds, and the limit that keeps it playable */
export const SPEED = { start: 270, step: 1.13, max: 610 };
export const TIME = {
    drop: .12, bend: .1, jet: .45, splat: .28, splatGap: .05, splatPop: .16, retry: 1.1, clean: .25,
    cheer: .45, lift: .4, drink: 1.7, gulp: .425, leave: .3, next: .35,
};
/** From the hole: up to the back edge of the lid, down to the bottom, and up to the mouth end of the straw. The mouth end is also `side` to the right. */
export const BOX_UP = 39, BOX_DOWN = 335;
const SHORTEST = .2; // of the straight part of the straw
export const STRAW = { side: 62, body: 166, top: 52 };
/** The box is never smaller than SMALLEST: with a very low chin it rather covers the tip of the chin. TINY only for a drink from a mouth that is so low that the straw would not fit. */
export const FLOOR = 1430, GAP = 26, SMALLEST = .8, TINY = .42;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

/** Speed after this many drinks */
export function speed(drinks: number): number { return Math.min(SPEED.max, SPEED.start * Math.pow(SPEED.step, drinks)); }

/** How far the tip is from the hole's middle, going left and right at a steady speed. `way` is the distance travelled so far: add speed * dt every frame. */
export function sweep(way: number): number {
    const w = ((way % (4 * SWEEP)) + 4 * SWEEP) % (4 * SWEEP);
    return w < 2 * SWEEP ? w - SWEEP : 3 * SWEEP - w;
}
export function isHit(offset: number): boolean { return Math.abs(offset) <= HIT; }

export interface Place { x: number; y: number; scale: number }
/** Where the box stands while playing. `chin` is the y of the chin, or null when there is no face. */
export function playPlace(chin: number | null): Place {
    const top = Math.max(HOLE.y - BOX_UP, chin === null ? 0 : chin + GAP);
    const scale = clamp((FLOOR - top) / (BOX_UP + BOX_DOWN), SMALLEST, 1);
    return { x: HOLE.x, y: Math.min(top, FLOOR - (BOX_UP + BOX_DOWN) * scale) + BOX_UP * scale, scale };
}
export interface Drink extends Place {
    /** How much longer the straight part of the straw is drawn (1 = as in the picture) */
    stretch: number;
}
/** Where the box goes to be drunk from: the straw ends at the mouth and the box stays under the chin. */
export function drinkPlace(mouthX: number, mouthY: number, chin: number): Drink {
    const natural = (s: number): number => mouthY + (STRAW.body + STRAW.top) * s;
    let scale = .86;
    let y = Math.max(natural(scale), chin + GAP + BOX_UP * scale);
    if (y + BOX_DOWN * scale > FLOOR) {
        scale = clamp((FLOOR - chin - GAP) / (BOX_UP + BOX_DOWN), SMALLEST, .86);
        scale = clamp((FLOOR - mouthY) / (BOX_DOWN + STRAW.top + SHORTEST * STRAW.body), TINY, scale);
        y = Math.min(Math.max(natural(scale), chin + GAP + BOX_UP * scale), FLOOR - BOX_DOWN * scale);
    }
    return { x: mouthX - STRAW.side * scale, y, scale, stretch: Math.max(SHORTEST, ((y - mouthY) / scale - STRAW.top) / STRAW.body) };
}
/** Between two places, u from 0 to 1. The box hops a little on the way. */
export function between(a: Place, b: Place, u: number): Place {
    const k = smooth(u);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, scale: a.scale + (b.scale - a.scale) * k };
}
/** While drinking, t seconds in: which box picture (0 full .. 4 empty) and how wide to draw it. It squeezes once per gulp. */
export function squeeze(t: number): { frame: number; wide: number } {
    const g = t / TIME.gulp;
    return { frame: clamp(Math.floor(g) + 1, 0, 4), wide: 1 - .07 * Math.sin(Math.PI * (g - Math.floor(g))) };
}
/** Size of a splash that landed t seconds ago: pops a little too big, then settles. 0 = not there yet. */
export function splatSize(t: number): number {
    if (t <= 0) return 0;
    const u = Math.min(1, t / TIME.splatPop) - 1;
    return 1 + 2.7 * u * u * u + 1.7 * u * u;
}
