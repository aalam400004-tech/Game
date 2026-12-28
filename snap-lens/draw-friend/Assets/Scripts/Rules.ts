// Draw Your Friend without any Lens Studio API, so it can be tested outside it.
// Face places are in "em": [right, down] from the middle of the eyes with the head's roll taken out, 1 em = middle of the eyes to the mouth.
// L and R are always the sides OF THE SCREEN. The front camera is a mirror and the back one is not, so choose the eye by where it is on the screen.

export type P = [number, number];
export type Kind = "eyeL" | "eyeR" | "browL" | "browR" | "nose" | "mouth" | "head" | "hair" | "free";
/** Where this person's features are, in em, while the face rests. Read them from the face; these are usual ones. */
export interface Face { eye: number; mouth: number; wide: number; chin: number; cheek: number; }
export const USUAL: Face = { eye: .48, mouth: 1, wide: .38, chin: 1.6, cheek: 1.12 };
/** What the face does now. blinks 0 open .. 1 shut, brow 0 rest .. 1 raised, open = gap between the lips in em, smile 0 .. 1 */
export interface Live { blinkL: number; blinkR: number; brow: number; open: number; smile: number; }
export const REST: Live = { blinkL: 0, blinkR: 0, brow: 0, open: 0, smile: 0 };
export interface Stroke { kind: Kind; pts: P[]; loop: boolean; mid: P; half: P; }

/** Seconds and amounts. On the paper everything moves `boost` times more than on the real face, and the eyes are `eyes` times larger. */
export const PLAY = { draw: 12, lift: .6, count: 1.2, boost: 1.5, eyes: 1.45, gap: .06, most: 600, reach: 1.7 };
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
/** 0 .. 1 with a bounce over the end, for things that appear; done after about .45 s */
export const pop = (t: number): number => t <= 0 ? 0 : t > .6 ? 1 : 1 - Math.exp(-t * 9) * Math.cos(t * 15);
const dist = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The finger's path with one point every PLAY.gap */
export function even(path: P[]): P[] {
    if (path.length === 0) return [];
    const out: P[] = [path[0]];
    let left = PLAY.gap;
    for (let i = 1; i < path.length; i++) {
        let a = path[i - 1], d = dist(a, path[i]);
        while (d >= left) {
            const t = left / d;
            a = [a[0] + (path[i][0] - a[0]) * t, a[1] + (path[i][1] - a[1]) * t];
            out.push(a);
            d -= left;
            left = PLAY.gap;
        }
        left -= d;
    }
    const end = path[path.length - 1];
    if (dist(out[out.length - 1], end) > PLAY.gap * .4) out.push(end);
    return out;
}
function box(pts: P[]): [number, number, number, number] {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }
    return [a, b, c, d];
}
/** What the player meant by a line: decided by where it is and how large */
export function kindOf(pts: P[], f: Face): Kind {
    const [a, b, c, d] = box(pts), x = (a + c) / 2, y = (b + d) / 2, w = c - a, h = d - b;
    if (w > 1.3 && d > f.mouth + .15) return "head";
    if (w > .9 && y < -.5) return "hair";
    if (Math.abs(x) < .4 && Math.abs(y - f.mouth) < .27 && w < 1.3 && h < .8) return "mouth";
    const side = x < 0 ? "L" : "R", dx = Math.abs(Math.abs(x) - f.eye);
    if (dx < .32 && Math.abs(y) < .24 && w < .95 && h < .8) return side === "L" ? "eyeL" : "eyeR";
    if (dx < .36 && y > -.75 && y <= -.24 && w < .95 && h < .4) return side === "L" ? "browL" : "browR";
    if (Math.abs(x) < .32 && y > .1 && y < f.mouth - .2 && w < .8) return "nose";
    return d > f.mouth && Math.abs(x) > .5 && h > .5 ? "head" : "free";
}
/** The finished line, put back to how it would be on a resting face. now: the mean of the face while the line was drawn, not the moment the finger lifts, or a blink then would stretch the eye. */
export function finish(path: P[], f: Face, now: Live): Stroke {
    let pts = even(path);
    const kind = kindOf(pts, f), long = pts.length * PLAY.gap, size = box(pts);
    const loop = pts.length > 6 && dist(pts[0], pts[pts.length - 1]) < Math.min(.45, long * .22);
    const shut = kind === "eyeL" ? now.blinkL : kind === "eyeR" ? now.blinkR : 0;
    if (shut > .5) { const k = Math.max(.4, 1 - .9 * shut); pts = pts.map(([x, y]) => [x, y / k] as P); }
    if (kind === "browL" || kind === "browR") pts = pts.map(([x, y]) => [x, y + .2 * now.brow] as P);
    if (kind === "mouth" && size[3] - size[1] > now.open * .6 && now.open > .1) {
        const m = (size[1] + size[3]) / 2, k = Math.max(.35, 1 - now.open / (size[3] - size[1]));
        pts = pts.map(([x, y]) => [x, f.mouth + (y - m) * k] as P);
    }
    const [a, b, c, d] = box(pts);
    return { kind, pts, loop, mid: [(a + c) / 2, (b + d) / 2], half: [Math.max(.02, (c - a) / 2), Math.max(.02, (d - b) / 2)] };
}
/** The lines of a stroke as the face is now. A single line for the mouth becomes two lips, so it can talk; everything else gives one line.
 *  boost 1 for the lines on the real face, PLAY.boost for the ones on the paper. */
export function alive(s: Stroke, f: Face, now: Live, boost = 1): P[][] {
    const [mx, my] = s.mid, [hw, hh] = s.half;
    if (s.kind === "eyeL" || s.kind === "eyeR") {
        const shut = clamp((s.kind === "eyeL" ? now.blinkL : now.blinkR) * (boost > 1 ? 1.2 : 1), 0, 1), k = 1 - .9 * shut, big = boost > 1 ? PLAY.eyes : 1;
        return [s.pts.map(([x, y]) => [mx + (x - mx) * big, my + ((y - my) * k + hh * .35 * shut) * big] as P)];
    }
    if (s.kind === "browL" || s.kind === "browR") return [s.pts.map(([x, y]) => [x, y - .2 * now.brow * boost] as P)];
    if (s.kind === "mouth") {
        const open = now.open * boost, line = !s.loop && hh < .16;
        const lip = (x: number, y: number, low: boolean): P => {
            const u = clamp((x - mx) / hw, -1, 1), arch = 1 - u * u, grin = now.smile * boost;
            return [mx + (x - mx) * (1 + .18 * grin - .12 * Math.min(1, open)), y + (low ? .8 : -.2) * open * arch - .12 * grin * u * u];
        };
        return line ? [s.pts.map((p) => lip(p[0], p[1], false)), s.pts.map((p) => lip(p[0], p[1], true))] : [s.pts.map((p) => lip(p[0], p[1], p[1] > my))];
    }
    if (s.kind === "head") return [s.pts.map(([x, y]) => [x, y + .6 * now.open * boost * smooth((y - f.mouth + .7) / 1.3)] as P)];
    return [s.pts];
}
/** The inside of a stroke as `n` columns [x, top, bottom], ready for a strip of triangles: the white of an eye, the dark of a mouth, the skin of a head.
 *  Give it the lines from alive(). Empty when there is nothing to fill. */
export function inside(lines: P[][], n = 18): [number, number, number][] {
    const all = ([] as P[]).concat(...lines), [a, , c] = box(all), out: [number, number, number][] = [];
    if (all.length < 4 || c - a < .06) return out;
    for (let i = 0; i < n; i++) {
        const x = a + (c - a) * clamp(i / (n - 1), .004, .996);
        let top = Infinity, low = -Infinity;
        const cut = (p: P, q: P): void => {
            if ((p[0] - x) * (q[0] - x) > 0 || p[0] === q[0]) return;
            const y = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
            top = Math.min(top, y); low = Math.max(low, y);
        };
        for (const l of lines) for (let k = 1; k < l.length; k++) cut(l[k - 1], l[k]);
        if (lines.length === 1) cut(lines[0][lines[0].length - 1], lines[0][0]);
        if (top <= low) out.push([x, top, low]);
    }
    return out;
}
/** The dark of a mouth. For one line it is all between the two lips. Lips drawn as a loop are filled with FILL.lips by inside(), and this is only the gap
 *  between them, so they are shut while the person's mouth is shut. Empty when shut. */
export function gap(s: Stroke, f: Face, now: Live, boost = 1, n = 18): [number, number, number][] {
    if (!s.loop) return inside(alive(s, f, now, boost), n);
    const open = now.open * boost, w = s.half[0] * .8;
    if (open < .04) return [];
    return Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1, arch = 1 - u * u; return [s.mid[0] + w * u, s.mid[1] - .2 * open * arch, s.mid[1] + .8 * open * arch] as [number, number, number]; });
}
/** The skin of the head on the paper: a jaw line that is open at the top gets the rest of the skull */
export function skin(s: Stroke, lines: P[][]): [number, number, number][] {
    return inside(lines).map(([x, top, low]) => { const u = (x - s.mid[0]) / (s.half[0] * 1.02); return [x, s.loop ? top : Math.min(top, .15 - 1.25 * Math.sqrt(Math.max(0, 1 - u * u * u * u))), low] as [number, number, number]; });
}
/** The hair on the paper, from its line down to the forehead. Goes over the skin. */
export function hair(s: Stroke): [number, number, number][] {
    return inside([s.pts.concat()]).map(([x, top]) => { const u = (x - s.mid[0]) / s.half[0]; return [x, top, Math.max(top, -.5 - .22 * (1 - u * u) + .45 * Math.pow(Math.abs(u), 6))] as [number, number, number]; });
}
/** Which strokes are filled, and which eyes get a moving pupil from us: a closed eye without a pupil of its own */
export function filled(s: Stroke): boolean { return s.kind === "mouth" || s.kind === "hair" || (s.kind === "head" && (s.loop || s.half[0] > .45)) || (s.loop && (s.kind === "eyeL" || s.kind === "eyeR") && s.half[0] > .1); }
export function pupil(all: Stroke[], side: "eyeL" | "eyeR"): Stroke | null {
    const mine = all.filter((s) => s.kind === side), white = mine.find(filled);
    return white !== undefined && !mine.some((s) => s !== white && s.half[0] < white.half[0] * .7) ? white : null;
}

// ---------- how much it looks like them ----------
/** A place counts fully when a line is within `near` em of it, not at all from `far`. ink: a face needs about 10 em of line, more than this inside the face is scribbling. */
export const SCORE = { near: .04, far: .2, share: { eyes: 28, brows: 12, nose: 14, mouth: 22, head: 24 }, floor: 3, ink: 15 };
/** The lines of the real face that the drawing is compared with */
export function truth(f: Face): Record<"eyes" | "brows" | "nose" | "mouth" | "head", P[]> {
    const ring = (x: number, y: number, a: number, b: number, from = 0, to = 2, n = 16): P[] => Array.from({ length: n }, (_, i) => { const t = (from + (to - from) * i / (n - (to - from === 2 ? 0 : 1))) * Math.PI; return [x + a * Math.cos(t), y + b * Math.sin(t)] as P; });
    const both = (g: (s: number) => P[]): P[] => g(-1).concat(g(1));
    return {
        eyes: both((s) => ring(s * f.eye, 0, .22, .11)), brows: both((s) => ring(s * (f.eye + .02), -.27, .3, .1, 1.1, 1.9, 8)),
        nose: ring(0, f.mouth * .52, .2, .1, 0, 1, 8), mouth: ring(0, f.mouth, f.wide, .12), head: ring(0, .2, f.cheek, f.chin - .2, -.02, 1.02, 22),
    };
}
/** 0 .. 100. Every feature counts by how much of it was drawn in its place; scribbling over the face lowers all of it. */
export function likeness(strokes: Stroke[], f: Face): number {
    const pts = ([] as P[]).concat(...strokes.map((s) => s.pts));
    if (pts.length === 0) return 0;
    const t = truth(f), near = (p: P, set: P[]): number => { let m = Infinity; for (const q of set) m = Math.min(m, dist(p, q)); return m; };
    const keys = Object.keys(t) as (keyof typeof t)[];
    let got = 0;
    for (const k of keys) got += SCORE.share[k] * t[k].reduce((sum, p) => sum + 1 - clamp((near(p, pts) - SCORE.near) / (SCORE.far - SCORE.near), 0, 1), 0) / t[k].length;
    const all = ([] as P[]).concat(...keys.map((k) => t[k]));
    const over = pts.filter((p) => Math.hypot(p[0] / f.cheek, (p[1] - .3) / 1.1) < .95), stray = over.filter((p) => near(p, all) > .2).length / Math.max(20, over.length);
    return Math.round(clamp(got * (1 - .8 * stray) * Math.min(1, SCORE.ink / (over.length * PLAY.gap)), SCORE.floor, 100));
}

// ---------- the paper ----------
/** On the paper: width : height = 1 : 1.2, and PAPER.em of its width is one em. The middle of the eyes is PAPER.eyes of its height from its top. */
export const PAPER = { tall: 1.2, em: .285, eyes: .47, small: 300, big: 470, x: [40, 1040], y: [240, 1360] };
/** From face to paper, in parts of the paper's width from its middle; what is drawn past the edge stays at the edge */
export function onPaper(p: P): P { return [clamp(p[0] * PAPER.em, -.46, .46), clamp(p[1] * PAPER.em + (PAPER.eyes - .5) * PAPER.tall, -.56, .56)]; }
export interface Place { x: number; y: number; w: number; side: -1 | 1; }
/** Middle and width of the paper, in screen pixels, for a face with its eyes at (ex, ey): beside the head when there is room, else under the chin. Never over the face.
 *  Ask once when a phase starts and move there softly; do not ask every frame. `pair`: leave room for the other paper. */
export function paperAt(ex: number, ey: number, em: number, most: number, pair = false): Place {
    const [x0, x1] = PAPER.x, [y0, y1] = PAPER.y, edge = 1.3 * em, chin = ey + 1.72 * em, side: -1 | 1 = ex > 560 ? -1 : 1;
    const beside = side > 0 ? x1 - (ex + edge) : ex - edge - x0, under = Math.min((y1 - chin) / PAPER.tall, (x1 - x0) * (pair ? .48 : .9));
    if (beside > under && !pair) { const w = Math.min(most, beside); return { w, side, x: ex + side * (edge + w / 2), y: clamp(ey + .7 * em, y0 + w * PAPER.tall / 2, y1 - w * PAPER.tall / 2) }; }
    const w = clamp(under, 200, most);
    return { w, side, x: side > 0 ? x1 - w / 2 : x0 + w / 2, y: Math.min(y1 - w * PAPER.tall / 2, chin + w * PAPER.tall / 2) };
}

// ---------- the round ----------
export type Event = "start" | "wake" | "tick" | "time" | "lift" | "count" | "score" | "record" | "next";
export interface Sheet { strokes: Stroke[]; score: number; }
/** wait: a hint, no clock. draw: from the first touch. lift: lines fly from the face to the paper. count: the number runs up. show: the paper talks until the next tap. */
export class Round {
    state: "wait" | "draw" | "lift" | "count" | "show" = "wait";
    left = PLAY.draw;
    time = 0;
    now: Sheet = { strokes: [], score: 0 };
    /** The drawing before this one: his of you, when the phone went round. Shown next to the new one at the end. */
    last: Sheet | null = null;
    path: P[] = [];
    points = 0;
    private sum: Live = { ...REST };
    private seen = 0;
    constructor(public best = 0) { }
    /** The finger, in em. False when the lens does not take this touch as drawing. */
    down(p: P, out: Event[]): boolean {
        if (this.state === "show" && this.time > 1) { this.last = this.now; this.now = { strokes: [], score: 0 }; this.points = 0; this.left = PLAY.draw; this.go("wait"); out.push("next"); return false; }
        if (this.state !== "wait" && this.state !== "draw") return false;
        if (Math.abs(p[0]) > PLAY.reach || p[1] < -PLAY.reach || p[1] > 2) return false;
        if (this.state === "wait") { this.go("draw"); out.push("start"); }
        this.path = [p];
        this.sum = { ...REST };
        this.seen = 0;
        return true;
    }
    move(p: P): void { if (this.path.length > 0 && this.points + this.path.length < PLAY.most * 3 && dist(p, this.path[this.path.length - 1]) > .015) this.path.push(p); }
    up(f: Face, now: Live, out: Event[]): void {
        if (this.path.length === 0) return;
        const n = this.seen, m = this.sum, mean: Live = n === 0 ? now : { blinkL: m.blinkL / n, blinkR: m.blinkR / n, brow: m.brow / n, open: m.open / n, smile: m.smile / n };
        const s = finish(this.path, f, mean);
        this.path = [];
        if (this.points + s.pts.length > PLAY.most) return;
        this.points += s.pts.length;
        this.now.strokes.push(s);
        out.push("wake");
    }
    /** face: false while no face is seen; the clock waits for it */
    step(dt: number, face: boolean, f: Face, now: Live): Event[] {
        const out: Event[] = [];
        this.time += dt;
        if (this.path.length > 0 && face) { const m = this.sum; m.blinkL += now.blinkL; m.blinkR += now.blinkR; m.brow += now.brow; m.open += now.open; m.smile += now.smile; this.seen++; }
        if (this.state === "draw" && face) {
            const before = Math.ceil(this.left);
            this.left = Math.max(0, this.left - dt);
            if (this.left === 0) { out.push("time"); this.up(f, now, out); this.now.score = likeness(this.now.strokes, f); this.go("lift"); out.push("lift"); }
            else if (Math.ceil(this.left) < before && this.left <= 3) out.push("tick");
        } else if (this.state === "lift" && this.time >= PLAY.lift) { this.go("count"); out.push("count"); }
        else if (this.state === "count" && this.time >= PLAY.count) {
            this.go("show");
            out.push("score");
            if (this.now.score > this.best) { this.best = this.now.score; out.push("record"); }
        }
        return out;
    }
    /** The number on the badge while it runs up */
    shown(): number { return this.state === "show" ? this.now.score : this.state === "count" ? Math.round(this.now.score * smooth(this.time / PLAY.count)) : 0; }
    private go(s: Round["state"]): void { this.state = s; this.time = 0; }
}
