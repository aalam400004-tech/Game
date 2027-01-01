// Doodle Dash without any Lens Studio API, so it can be tested outside it.
// Screen pixels on 1080x1920, y down. Times in seconds, turns in degrees (clockwise on the screen).

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const ease = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .28, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** x, y: the middle of the eyes. em: from there to the middle of the mouth */
export interface Face { x: number; y: number; em: number; }
export const NONE: Face = { x: 540, y: 740, em: 145 };

// ---------- the track: over one shoulder, over the head, down to the other shoulder ----------
/** In em from the eyes: how high it goes over the hair, where it lies on the shoulders, half the width of the hill. high: never above this line. */
export const HILL = { over: 1.78, under: 2.3, half: 3.2, high: 425, low: 1180 };
export interface Spot { x: number; y: number; turn: number; }
export class Track {
    private p: [number, number, number][] = [];
    length = 1;
    constructor(face: Face | null) { this.set(face); }
    /** Every frame, with a smoothed face */
    set(face: Face | null): void {
        const f = face === null ? NONE : face, top = Math.max(HILL.high, f.y - HILL.over * f.em), low = Math.min(HILL.low, f.y + HILL.under * f.em), half = Math.min(HILL.half * f.em, 520);
        let s = 0; this.p = [];
        for (let i = 0; i <= 90; i++) {
            const x = -120 + i * 1320 / 90, u = clamp(Math.abs(x - f.x) / half, 0, 1) ** 1.55, y = top + (low - top) * u * u * (3 - 2 * u);
            if (i) { const [a, b] = this.p[i - 1]; s += Math.hypot(x - a, y - b); }
            this.p.push([x, y, s]);
        }
        this.length = s;
    }
    /** u: 0 at the left end (outside the screen) .. 1 at the right one. off: pixels away from the track; on a slope this goes half outwards, half straight up, so nobody jumps out of the picture. */
    at(u: number, off = 0): Spot {
        const s = clamp(u, 0, 1) * this.length, p = this.p; let a = 0, b = p.length - 1;
        while (b - a > 1) { const m = (a + b) >> 1; if (p[m][2] <= s) a = m; else b = m; }
        const k = (s - p[a][2]) / Math.max(1e-6, p[b][2] - p[a][2]), g = (i: number): number => { const q = p[Math.min(p.length - 1, i + 1)], r = p[Math.max(0, i - 1)]; return Math.atan2(q[1] - r[1], q[0] - r[0]); }, t = g(a) * (1 - k) + g(b) * k;
        return { x: p[a][0] + (p[b][0] - p[a][0]) * k + Math.sin(t * .5) * off, y: p[a][1] + (p[b][1] - p[a][1]) * k - Math.cos(t * .5) * off, turn: t * 180 / Math.PI };
    }
    /** The points for the mesh of the track */
    get points(): [number, number, number][] { return this.p; }
}

// ---------- the race ----------
/** What stands in the way: picture, half of its width, its height (as it counts, a little smaller than the picture) */
export const THINGS = [{ pic: "pencil", half: 22, high: 84 }, { pic: "eraser", half: 50, high: 56 }, { pic: "pins", half: 44, high: 66 }];
/** Height of the runner with its legs, and the half width that counts */
export const RUNNER = { high: 200, half: 32 };
/** speed in pixels a second: in lap 0, more for every lap, at most. air: how long a jump takes at the slowest and at the fastest. rise: how high. early: a jump asked for so long before landing still counts. */
export const RUN = { speed: 520, more: 44, most: 1180, air: [.66, .47], rise: 165, early: .16 };
export const speedOf = (lap: number): number => Math.min(RUN.most, RUN.speed + RUN.more * lap);
export const airOf = (lap: number): number => RUN.air[0] + (RUN.air[1] - RUN.air[0]) * (speedOf(lap) - RUN.speed) / (RUN.most - RUN.speed);
/** The mouth: opens, closes (gap between the lips in em) */
export const MOUTH = { open: .25, shut: .16 };
/** draw: the pen's time from the first touch. idle: nobody draws: a ready-made one comes. alive: eyes and legs. hop: from the page to the track. fall: after the crash, then the result. again: earliest new race. */
export const TIME = { draw: 5, idle: 3.5, ready: .8, alive: 1, hop: .5, fall: 1, again: 1 };
export type Event = "ready" | "alive" | "go" | "jump" | "land" | "point" | "faster" | "crash" | "result" | "record";
export interface Thing { kind: number; u: number; done: boolean; }

export class Race {
    /** page: waiting for the finger. draw: the pen's time runs. ready: a ready-made figure draws itself. alive, hop, run, fall, over */
    state: "page" | "draw" | "ready" | "alive" | "hop" | "run" | "fall" | "over" = "page";
    time = 0;
    score = 0;
    best = 0;
    record = false;
    lap = 0;
    u = 0;
    /** pixels above the track, and the part of the jump, 0 on the ground .. 1 */
    high = 0;
    air = 0;
    /** this lap's things; they pop up with `since`, the seconds since the lap began */
    things: Thing[] = [];
    since = 0;
    private wide = false;
    private asked = 9;
    constructor(private rnd: () => number = Math.random) { }
    /** The finger touches the page */
    pen(): void { if (this.state === "page") this.to("draw"); }
    /** The drawing is too small (makeRig gives null): the page again */
    empty(): void { this.to("page"); }
    /** Races again with the same figure, or with a new one. Also by an open mouth. */
    again(out: Event[]): void { if (this.state === "over" && this.time >= TIME.again) { this.to("hop"); this.reset(); out.push("alive"); } }
    redraw(): void { if (this.state === "over") { this.reset(); this.to("page"); } }
    /** An open mouth or a touch anywhere but on a button */
    press(out: Event[]): void { if (this.state === "run") { this.asked = 0; this.leap(out); } else this.again(out); }
    step(dt: number, open: number | null, track: Track, out: Event[]): void {
        this.time += dt; this.asked += dt; this.since += dt;
        if (open !== null && !this.wide && open > MOUTH.open) { this.wide = true; this.press(out); }
        else if (open === null || open < MOUTH.shut) this.wide = false;
        const T = TIME, t = this.time;
        if (this.state === "page" && t >= T.idle) { this.to("ready"); out.push("ready"); }
        else if ((this.state === "draw" && t >= T.draw) || (this.state === "ready" && t >= T.ready)) { this.to("alive"); out.push("alive"); }
        else if (this.state === "alive" && t >= T.alive) { this.reset(); this.to("hop"); }
        else if (this.state === "hop" && t >= T.hop) { this.to("run"); this.u = START; this.lay(track); out.push("go"); }
        else if (this.state === "run") this.run(dt, track, out);
        else if (this.state === "fall" && t >= T.fall) { this.record = this.score > this.best; if (this.record) this.best = this.score; this.to("over"); out.push(this.record ? "record" : "result"); }
    }
    private run(dt: number, track: Track, out: Event[]): void {
        const v = speedOf(this.lap), before = this.u; this.u += v * dt / track.length;
        if (this.air > 0) { this.air += dt / airOf(this.lap); if (this.air >= 1) { this.air = 0; out.push("land"); if (this.asked < RUN.early) this.leap(out); } }
        this.high = RUN.rise * 4 * this.air * (1 - this.air);
        for (const o of this.things) {
            const k = THINGS[o.kind], d = (o.u - this.u) * track.length;
            if (!o.done && Math.abs(d) < k.half + RUNNER.half && this.high < k.high * .8) { this.to("fall"); out.push("crash"); return; }
            if (!o.done && d < -(k.half + RUNNER.half)) { o.done = true; this.score++; out.push("point"); if (this.score % 10 === 0) out.push("faster"); }
        }
        if (before < 1 && this.u >= 1) { this.u = 0; this.lap++; this.lay(track); }
    }
    /** New things for this lap: always room to see, land and jump again */
    private lay(track: Track): void {
        const L = track.length, v = speedOf(this.lap), gap = v * (airOf(this.lap) + Math.max(.24, .5 - .02 * this.lap)), from = Math.max(330, v * .62) + (this.lap === 0 ? 330 : 0), to = L - 190, want = this.lap === 0 ? 1 : this.lap < 3 ? 2 : 3, n = Math.max(1, Math.min(want, 1 + Math.floor((to - from) / gap)));
        const free = to - from - (n - 1) * gap, r = Array.from({ length: n }, () => this.rnd() * free).sort((a, b) => a - b);
        this.things = r.map((x, i) => ({ kind: this.lap === 0 ? 0 : Math.floor(this.rnd() * 3) % 3, u: (from + x + i * gap) / L, done: false })); this.since = 0;
    }
    private leap(out: Event[]): void { if (this.air === 0) { this.air = 1e-6; this.asked = 9; out.push("jump"); } }
    private reset(): void { this.score = 0; this.record = false; this.lap = 0; this.u = START; this.air = 0; this.high = 0; this.things = []; }
    private to(s: Race["state"]): void { this.state = s; this.time = 0; }
}
/** The race begins at this place on the track, on the left shoulder */
export const START = .12;
/** The fall, t seconds after the crash: off the track and round and round, from the place of the crash */
export function tumble(t: number): { x: number; y: number; turn: number } { return { x: -130 * t, y: -420 * t + 1500 * t * t, turn: -560 * t }; }

// ---------- the drawing gets a body ----------
/** Everything that is closed in by the lines becomes solid: gives the pixels to fill (1), row by row from the top. filled as in makeRig. */
export function inside(w: number, h: number, filled: (x: number, y: number) => boolean): Uint8Array {
    const o = new Uint8Array(w * h).fill(1), q = new Int32Array(w * h); let n = 0;
    const see = (x: number, y: number): void => { const i = y * w + x; if (o[i] === 1) { o[i] = 0; if (!filled(x, y)) q[n++] = i; } };
    for (let x = 0; x < w; x++) { see(x, 0); see(x, h - 1); }
    for (let y = 0; y < h; y++) { see(0, y); see(w - 1, y); }
    for (let k = 0; k < n; k++) { const x = q[k] % w, y = (q[k] - x) / w; if (x) see(x - 1, y); if (x < w - 1) see(x + 1, y); if (y) see(x, y - 1); if (y < h - 1) see(x, y + 1); }
    for (let i = 0; i < o.length; i++) if (o[i] && filled(i % w, (i - i % w) / w)) o[i] = 0;
    return o;
}
