// The whole game without any Lens Studio API, so it can be tested outside it. Screen pixels on 1080x1920, y down. Times in seconds.

/** Where the marshmallow waits, and how close a touch must start */
export const HAND = { x: 540, y: 1300, reach: 170 };
/** Dragging the finger 1 pixel moves the target `gain` pixels. Less than `least` upwards cancels. */
export const DRAG = { gain: 1.7, least: 45 };
export const TIME = { flight: .55, slide: .45, afterHit: .85, afterMiss: .75, pop: .2, result: .5 };
export const THROWS = 5;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** A face on the screen. x, y: middle of the eyes. em: eyes to mouth. turn: degrees, clockwise. */
export interface Face { x: number; y: number; em: number; turn: number; open: boolean }
export interface Point { x: number; y: number }

/** The target of a drag that began at `from` and is now at `now`, or null when it is too short or downwards */
export function aim(from: Point, now: Point): Point | null {
    const dx = now.x - from.x, dy = now.y - from.y;
    if (dy > -DRAG.least) return null;
    return { x: clamp(HAND.x + dx * DRAG.gain, -100, 1180), y: Math.max(60, HAND.y + dy * DRAG.gain) };
}
/** The marshmallow on its way, u from 0 to 1. It comes down on the target from above. `end` = its size there. */
export function flight(target: Point, u: number, end: number): { x: number; y: number; scale: number; turn: number } {
    return { x: HAND.x + (target.x - HAND.x) * u, y: HAND.y + (target.y - HAND.y) * u - 520 * u * (1 - u), scale: 1.15 + (end - 1.15) * u, turn: 400 * u };
}
/** Size at the end of the flight, so it fits the face it goes to */
export function endSize(em: number): number { return clamp(em / 147 * .62, .3, 1.1); }
/** Dots shown while dragging: the whole path for the first two throws, then only its beginning. u of each dot. */
export function dots(thrown: number): number[] { return Array.from({ length: thrown < 2 ? 9 : 3 }, (_, i) => (i + 1) / 10); }

/** From the screen to the face's own measures: 0,0 = middle of the eyes, 1 = eyes to mouth */
export function toFace(f: Face, p: Point): number[] {
    const a = -f.turn * Math.PI / 180, x = (p.x - f.x) / f.em, y = (p.y - f.y) / f.em;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}
export function toScreen(f: Face, u: number, v: number): Point {
    const a = f.turn * Math.PI / 180;
    return { x: f.x + (u * Math.cos(a) - v * Math.sin(a)) * f.em, y: f.y + (u * Math.sin(a) + v * Math.cos(a)) * f.em };
}
/** Half the size of a stuck marshmallow, the eyes and the mouth, in the face's own measures */
export const BLOB = [.46, .4];
const EYES = [0, 0, .8, .2], LIPS = [0, 1.02, .42, .3];
const touches = (u: number, v: number, r: number[]): boolean => Math.abs(u - r[0]) < BLOB[0] + r[2] && Math.abs(v - r[1]) < BLOB[1] + r[3];
export function clear(u: number, v: number): boolean { return !touches(u, v, EYES) && !touches(u, v, LIPS); }
/** Good places when the landing point is on the eyes or mouth */
const SPOTS = [[-.95, .62], [.95, .62], [-.45, -.95], [.4, -.95], [0, 1.76], [-.8, -1.1], [.8, -1.05]];
/** How far from the mouth still goes in */
export const CATCH = .5;

export type Landing = { kind: "hit"; face: number } | { kind: "stick"; face: number; from: number[]; to: number[] } | { kind: "miss" };
/** What happens when the marshmallow arrives. `taken`: places already used on each face. */
export function land(target: Point, faces: Face[], taken: number[][][] = []): Landing {
    let best = -1, near = 1e9;
    faces.forEach((f, i) => { // the face it falls on; the nearest mouth wins between two
        const [u, v] = toFace(f, target), d = Math.hypot(u, v - 1);
        if (((u / 1.45) ** 2 + ((v + .1) / 1.8) ** 2 < 1) && d < near) { best = i; near = d; }
    });
    if (best < 0) return { kind: "miss" };
    const f = faces[best], [u, v] = toFace(f, target), reach = clamp(CATCH * f.em, 38, 95) / f.em;
    if (f.open && Math.hypot(u, v - 1) <= reach) return { kind: "hit", face: best };
    const used = taken[best] || [], free = (p: number[]): boolean => used.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > .5);
    let to = [clamp(u, -1.1, 1.1), clamp(v, -1.5, 1.76)];
    if (!clear(to[0], to[1]) || !free(to)) {
        const dist = (p: number[]): number => Math.hypot(p[0] - u, p[1] - v) + (free(p) ? 0 : 9);
        to = SPOTS.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    }
    return { kind: "stick", face: best, from: [u, v], to };
}
export function stars(hits: number): number { return hits >= 5 ? 3 : hits >= 3 ? 2 : hits >= 2 ? 1 : 0; }

/** Counts the throws of a round */
export class Score {
    marks: boolean[] = [];
    streak = 0;
    add(hit: boolean): void { this.marks.push(hit); this.streak = hit ? this.streak + 1 : 0; }
    get hits(): number { return this.marks.filter((m) => m).length; }
    get done(): boolean { return this.marks.length >= THROWS; }
    /** The big number is shown from two in a row */
    get badge(): number { return this.streak >= 2 ? this.streak : 0; }
}
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .22, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** From landing point to resting place: sticks for a moment, then slides. 0..1 */
export function slide(t: number): number { const u = clamp((t - .12) / (TIME.slide - .12), 0, 1); return u * u * (3 - 2 * u); }
