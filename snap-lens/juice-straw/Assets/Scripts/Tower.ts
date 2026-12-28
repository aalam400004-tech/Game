// Tower.ts — the empty boxes that pile up on the head, the points and the golden box. No Lens Studio API here, so it can be tested outside it.
// Places on the head are counted in eyes-to-mouth distances from the middle of the eyes, x right, y down: give them to onFace() of Face.ts. Times are in seconds.
import { FLAVOURS } from "./Layout";

/** Every fifth box is golden and gives this many points */
export const GOLD = { every: 5, points: 3 };
/** After the first box everything but the swinging straw runs this much faster */
export const HURRY = 1.5;
/** Falling on the pile, settling there, and tumbling down after a miss */
export const PILE_TIME = { fall: .24, settle: .22, tumble: 1.1 };
/** seat: the bottom of the first box, above the eyes. step: from one box to the next. least: they get smaller up to here when the head is near the top of the screen. */
export const PILE = { seat: -1.78, step: .5, least: .55, most: 12 };

/** n: how many boxes were drunk before this one */
export function isGold(n: number): boolean { return n % GOLD.every === GOLD.every - 1; }
export function flavour(n: number): string { return isGold(n) ? "gold" : FLAVOURS[(n - Math.floor(n / GOLD.every)) % FLAVOURS.length]; }
/** Points after this many boxes */
export function points(boxes: number): number { return boxes + Math.floor(boxes / GOLD.every) * (GOLD.points - 1); }

export interface Piece {
    /** Which box it was (0 = the first one): flavour(box) tells the picture */
    box: number;
    /** The middle of its bottom edge */
    x: number; y: number;
    turn: number; scale: number;
}
/** The pile, bottom first. `room`: from the middle of the eyes to the top of the screen, in eyes-to-mouth distances. `now`: any clock. `lean`: the head, in degrees: the pile stays behind a little. */
export function pile(boxes: number, room: number, now: number, lean = 0): Piece[] {
    const free = Math.max(PILE.step, room + PILE.seat), scale = Math.max(PILE.least, Math.min(1, free / (Math.max(1, boxes) * PILE.step)));
    const shown = Math.min(boxes, PILE.most, Math.max(1, Math.floor(free / (PILE.step * scale) + .001))), out: Piece[] = [];
    const sway = Math.sin(now * 2.6) * 1.1 - Math.max(-20, Math.min(20, lean)) * .1;
    let x = 0, y = PILE.seat;
    for (let i = 0; i < shown; i++) {
        const box = boxes - shown + i, turn = sway * i * .8 + (box % 2 ? 2.5 : -2.5);
        out.push({ box, x: x + (box % 2 ? .05 : -.05), y, turn, scale });
        x += Math.sin(sway * i * .8 * Math.PI / 180) * PILE.step * scale;
        y -= PILE.step * scale;
    }
    return out;
}
/** The newest box, t seconds after it began to fall: [how far above its place, width, height]. The whole pile gives in when it lands. */
export function landing(t: number): number[] {
    if (t < PILE_TIME.fall) { const u = Math.max(0, t) / PILE_TIME.fall; return [2.2 * (1 - u * u), .94, 1.06]; }
    const u = Math.min(1, (t - PILE_TIME.fall) / PILE_TIME.settle), k = .3 * Math.sin(Math.PI * u) * (1 - u * .5);
    return [0, 1 + k * .5, 1 - k];
}
/** After a miss: how far box i of the pile has gone t seconds later, [x, y, turn]. They jump to the sides first, so none falls over the face. */
export function tumble(i: number, t: number): number[] {
    const side = i % 2 ? 1 : -1, late = Math.max(0, t - i * .02);
    return [side * (4.6 + .5 * (i % 3)) * late, -3.2 * late + 9 * late * late, side * (300 + 70 * (i % 3)) * late];
}
