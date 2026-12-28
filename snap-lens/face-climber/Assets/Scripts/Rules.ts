// Rules.ts — a little climber goes up the player's face and turning the face to the side moves him. No Lens Studio API here, so it can be tested outside it.
// Places are on the face: from the middle of the eyes, x right and y down, counted in eyes-to-mouth distances, turned with the head. Times are in seconds, heights in metres.

/** One face is 100 m: from the chin to the snow cap. 1000 m is the big goal. */
export const FACE_M = 100, GOAL = 1000;
export const START = { x: 0, y: 1.5 }, TOP = -1.2;
/** Where he stands with the flag, on the snow cap */
export const PEAK = { x: -.3, y: -2.88 };
/** Seconds for the first face; every next one is this much quicker, down to the limit */
export const PACE = { first: 13, step: .87, least: 6 };
/** The turn of the face (it was the lean of the head before the try on the phone, the name stayed): degrees that do nothing, pull, how fast he comes to rest, and the fastest slide */
export const LEAN = { dead: 3, pull: 18, drag: 4.5, max: 1.4 };
/** How near a drop or a fly has to come to throw him off, from middle to middle */
export const TOUCH = { drop: .23, fly: .25 };
export const TIME = { hop: .4, top: 1.5, topAgain: .9, goal: 3.2, swap: .3, eaten: .85, spit: .45, fall: .75, hang: 1.9 };
/** The mouth: where it is, how wide it counts, and how far it must be open (lip to lip) */
export const MOUTH = { y: 1, x: .34, tall: .24, open: .28, out: .52 };
/** Rope from the chin that saves him: where he hangs */
export const HANG = { x: 0, y: 2.45, chin: 1.5 };

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const smooth = (u: number): number => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

/** Metres a second on this face (0 = the first) */
export function speed(face: number): number { return FACE_M / Math.max(PACE.least, PACE.first * Math.pow(PACE.step, face)); }
/** Metres on this face for a place */
export function metres(y: number): number { return clamp((START.y - y) / (START.y - TOP), 0, 1) * FACE_M; }
/** Half the width of the way at this height. Beside the eyes it is a safe path between them; `open` tells if he can fall over the edge there. */
export function way(y: number): { half: number; open: boolean } {
    if (y > .75) return { half: y > 1 ? 1 - (y - 1) * .8 : 1.05 - (y - .75) * .2, open: true };
    if (y > .4) return { half: .05 + (y - .4) / .35 * 1, open: false };
    if (y > -.4) return { half: .05, open: false };
    if (y > -.65) return { half: .05 + (-.4 - y) / .25 * .95, open: false };
    return { half: 1, open: true };
}
export type Phase = "climb" | "eaten" | "spit" | "hop" | "top" | "swap" | "fall" | "hang";
/** gust: seen beside him. */
export interface Danger { kind: "drop" | "fly"; x: number; y: number; vx: number; vy: number; t: number }
export type Event = "step" | "tear" | "buzz" | "eaten" | "spit" | "top" | "goal" | "fall" | "rope" | "record" | "again";

export class Climb {
    phase: Phase = "climb";
    /** Seconds in this phase */
    t = 0;
    x = START.x; y = START.y;
    /** Sideways speed: negative is left. Lean the picture with it. */
    vx = 0;
    /** Faces done in this round: that many flags stand on the snow */
    faces = 0;
    dangers: Danger[] = [];
    /** Where he let go */
    from = { x: 0, y: 0 };
    /** He reached 1000 in this round: the cap is golden */
    golden = false;
    newBest = false;
    private wait = 1.8;
    private stride = 0;
    private rnd: () => number;
    constructor(rnd: () => number, public best = 0) { this.rnd = rnd; }

    get height(): number { return Math.floor(this.faces * FACE_M + (this.phase === "hop" || this.phase === "top" || this.phase === "swap" ? 0 : metres(this.phase === "fall" || this.phase === "hang" ? this.from.y : this.y)) + 1e-6); }

    /** lean: how far the face is turned, in degrees, positive to the right on the screen. open: lip to lip, in eyes-to-mouth distances. Keep dt at 1/30 or less. */
    step(dt: number, lean: number, open = 0): Event[] {
        const out: Event[] = [], p = this.phase; this.t += dt;
        for (const d of this.dangers) { d.t += dt; if (d.kind === "drop") d.vy = Math.min(d.vy + .7 * dt, .85); d.x += d.vx * dt; d.y += d.vy * dt; }
        this.dangers = this.dangers.filter((d) => d.kind === "fly" ? Math.abs(d.x) < 1.7 : d.y < (d.y > 0 ? 1.75 : -.42));
        if (p === "climb") this.climb(dt, lean, open, out);
        else if (p === "eaten" && this.t >= TIME.eaten) { this.go("spit"); out.push("spit"); this.x = 0; }
        else if (p === "spit") { const u = Math.min(1, this.t / TIME.spit); this.y = MOUTH.y + (MOUTH.out - MOUTH.y) * smooth(u); if (u >= 1) { this.vx = 0; this.go("climb"); } }
        else if (p === "hop" && this.t >= TIME.hop) { this.go("top"); const g = this.faces * FACE_M === GOAL; if (g) this.golden = true; out.push(g ? "goal" : "top"); }
        else if (p === "top" && this.t >= (this.faces * FACE_M === GOAL ? TIME.goal : this.faces === 1 ? TIME.top : TIME.topAgain)) this.go("swap");
        else if (p === "swap" && this.t >= TIME.swap) { this.x = START.x; this.y = START.y; this.vx = 0; this.wait = .5; this.go("climb"); }
        else if (p === "fall" && this.t >= TIME.fall) { this.go("hang"); out.push("rope"); this.newBest = this.height > this.best; if (this.newBest) { this.best = this.height; out.push("record"); } }
        else if (p === "hang" && this.t >= TIME.hang) { this.faces = 0; this.golden = this.newBest = false; this.x = START.x; this.y = START.y; this.vx = 0; this.wait = 1.6; this.dangers = []; this.go("climb"); out.push("again"); }
        return out;
    }
    private go(p: Phase) { this.phase = p; this.t = 0; }
    private climb(dt: number, lean: number, open: number, out: Event[]) {
        const a = Math.sign(lean) * Math.max(0, Math.abs(lean) - LEAN.dead), up = speed(this.faces) * (START.y - TOP) / FACE_M;
        this.vx = clamp(this.vx + (LEAN.pull * Math.sin(a * Math.PI / 180) - LEAN.drag * this.vx) * dt, -LEAN.max, LEAN.max);
        this.x += this.vx * dt; this.y -= up * dt; this.stride += up * dt;
        if (this.stride > .16) { this.stride -= .16; out.push("step"); }
        const w = way(this.y);
        if (Math.abs(this.x) > w.half) { if (w.open) return this.drop(out); this.x = clamp(this.x, -w.half, w.half); this.vx = 0; }
        if (open > MOUTH.open && Math.abs(this.x) < MOUTH.x && Math.abs(this.y - MOUTH.y) < MOUTH.tall) { this.go("eaten"); out.push("eaten"); return; }
        for (const d of this.dangers) if (w.open && Math.hypot(d.x - this.x, (d.y - this.y) * .85) < TOUCH[d.kind]) return this.drop(out);
        if (this.y <= TOP) { this.faces++; this.dangers = []; this.from = { x: this.x, y: this.y }; this.go("hop"); return; }
        this.spawn(dt, out);
    }
    private drop(out: Event[]) { this.from = { x: this.x, y: this.y }; this.go("fall"); out.push("fall"); }
    /** Tears run down the cheeks while he is below the eyes, sweat runs down the forehead while he is above them, and from the second face on a fly crosses there. */
    private spawn(dt: number, out: Event[]) {
        this.wait -= dt; if (this.wait > 0) return;
        const r = this.rnd, wide = Math.max(.35, 1 - this.faces * .09), low = this.y > .85, high = this.y < -.35 && this.y > -.95; if (!low && !high) return;
        this.wait = Math.max(1, 2 - this.faces * .13) * (.8 + .4 * r());
        if (low) { const side = this.x + (r() - .5) * wide; this.dangers.push({ kind: "drop", x: clamp(side, -.8, .8), y: .3, vx: 0, vy: .15, t: 0 }); out.push("tear"); }
        else if (this.faces > 0 && r() < .4) { const s = r() < .5 ? -1 : 1; this.dangers.push({ kind: "fly", x: s * 1.6, y: Math.max(-1.1, this.y - .3 - .15 * r()), vx: -s * (.6 + .04 * Math.min(8, this.faces)), vy: 0, t: 0 }); out.push("buzz"); }
        else { this.dangers.push({ kind: "drop", x: clamp(this.x + (r() - .5) * wide, -.75, .75), y: -1.45, vx: 0, vy: .15, t: 0 }); out.push("tear"); }
    }
}
/** Where to draw him while he is in the air: hopping on the peak, or falling down to the rope. [x, y, turn in degrees] */
export function flight(c: Climb): number[] {
    if (c.phase === "hop") { const u = clamp(c.t / TIME.hop, 0, 1); return [c.from.x + (PEAK.x - c.from.x) * smooth(u), c.from.y + (PEAK.y - c.from.y) * u - .5 * Math.sin(Math.PI * u), 0]; }
    if (c.phase === "fall") { // out to the side and round the cheek, then under the chin
        const u = clamp(c.t / TIME.fall, 0, 1), s = c.from.x < 0 ? -1 : 1, out = Math.sin(Math.PI * Math.min(1, u * 1.05)) * Math.max(.3, 1.55 - Math.abs(c.from.x));
        return [c.from.x + s * out + (HANG.x - c.from.x) * smooth((u - .45) / .55), c.from.y - .25 * Math.sin(Math.PI * Math.min(1, u * 3)) + (HANG.y + .15 - c.from.y) * u * u, s * 540 * u];
    }
    if (c.phase === "hang") { const k = Math.exp(-c.t * 2.2); return [HANG.x + .42 * k * Math.sin(c.t * 7), HANG.y + .16 * k * Math.cos(c.t * 11), -22 * k * Math.sin(c.t * 7)]; }
    if (c.phase === "top" || c.phase === "swap") return [PEAK.x, PEAK.y, 0];
    return [c.x, c.y, clamp(c.vx * 14, -22, 22)];
}
/** The snow stands on the head, not on the face: when the face turns, the eyes go to the side and the top of the head stays. Add this to x of the cap, the flags, the rays and of him while he hops and stands on the peak (y above the forehead). */
export const BACK = 1.1;
export function back(y: number, yaw: number): number { return -BACK * Math.sin(yaw * Math.PI / 180) * smooth((TOP - y) / .5); }
/** Size of something that pops in, t seconds after it came: a little too big, then right */
export function pop(t: number): number { if (t <= 0) return 0; const u = Math.min(1, t / .2) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** The foot of each flag on the snow, in the order they come: [x, y, lean in degrees] from the middle of the eyes. The first stands on the peak. */
export const FLAGS: number[][] = [[.1, -2.55, 4], [-.42, -2.2, -8], [.46, -2.18, 10], [-.7, -2.08, -14], [.74, -2.02, 16], [-.95, -1.95, -20], [1, -1.9, 22], [-1.2, -1.82, -27], [1.24, -1.76, 29], [-.12, -2.45, -5]];
/** How big he is: eyes-to-mouth distances for one unit of his picture (he is 2.6 units tall). Small between the eyes, so that he never covers them, and big when he stands on the peak. */
export function size(c: Climb): number {
    const y = Math.abs(c.y), going = y < .4 ? .23 : y < .75 ? .23 + (y - .4) / .35 * .16 : .39;
    if (c.phase === "hop") return .39 + .08 * smooth(c.t / TIME.hop);
    if (c.phase === "top") return .47;
    if (c.phase === "swap") return .47 * (1 - clamp(c.t / TIME.swap, 0, 1));
    if (c.phase === "fall") return going + (.42 - going) * smooth(c.t / TIME.fall);
    if (c.phase === "hang") return .42;
    if (c.phase === "eaten") return .39 * (1 - smooth(c.t / .18));
    if (c.phase === "spit") return going * smooth(c.t / .15);
    return going * (c.t < .2 && c.y > 1.3 ? pop(c.t) : 1);
}
/** Everything above the forehead comes lower when the head is near the top of the screen. room: from the middle of the eyes to the highest place allowed, in eyes-to-mouth distances. */
export function under(y: number, room: number): number { const k = clamp((room + TOP) / 2.35, .4, 1); return y >= TOP ? y : TOP + (y - TOP) * k; }
