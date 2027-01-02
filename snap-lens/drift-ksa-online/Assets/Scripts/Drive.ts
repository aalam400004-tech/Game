// Drive.ts — the car, the drift, the crashes, the points and the round. No Lens Studio API here, so it can be tested outside it.
// Metres and seconds, x east, y north, angles in radians, counterclockwise from east.

const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
/** Turns an angle into -PI..PI */
export const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const DEG = 180 / Math.PI;

/** What the player holds. turn: 1 left, -1 right. */
export interface Hands { turn: number; gas: boolean; brake: boolean; hand: boolean; }

/** top: metres a second (120 km/h). grip: how fast the car goes where its nose points, in one second. spin: how fast the nose turns. */
export const CAR = {
    top: 33.4, pull: 9.5, brake: 15, back: 6, roll: .9,
    steer: 7, turn: 1.75, grip: 9,
    slide: { gas: 1.55, free: 2.6, hand: .95, steer: 2.1, keep: .93, widest: 1.15, drag: .22 },
    half: [2.25, .92],
};
/** Free roam: a round without an end, its points are not shown. They only tell a good drift: a drift begins at 15 degrees and 25 km/h. Points a second = angle * speed / 40, twice as much from 40 degrees on. */
export const RULES = { round: Infinity, angle: 15, speed: 25, over: 40, strong: 40, combo: 2, most: 5, rest: 1.2, full: 100, lap: 110 };
export type Event = "start" | "combo" | "clean" | "strong" | "full" | "crash" | "bump" | "end";
export interface Said { what: Event; n: number; }

export class Car {
    vx = 0;
    vy = 0;
    /** how fast the nose turns */
    w = 0;
    /** the front wheels, -1..1 */
    wheel = 0;
    sliding = false;
    /** how far the wheels have rolled, in metres */
    rolled = 0;
    constructor(public x: number, public y: number, public head: number) { }
    get speed(): number { return Math.hypot(this.vx, this.vy); }
    get kmh(): number { return this.speed * 3.6; }
    /** Speed along the nose: below zero it goes back */
    get forward(): number { return this.vx * Math.cos(this.head) + this.vy * Math.sin(this.head); }
    /** From the way it goes to where its nose points, -PI..PI. 0 when it hardly moves. */
    get slip(): number { return this.speed < 2 ? 0 : wrap(this.head - Math.atan2(this.vy, this.vx)); }

    step(dt: number, h: Hands): void {
        const C = CAR, S = C.slide;
        this.wheel += clamp(h.turn - this.wheel, -C.steer * dt, C.steer * dt);
        let v = this.speed, f = this.forward, slip = this.slip;
        const reverse = f < -.5 && Math.abs(slip) > 2.4;
        // the rear wheels let go with the handbrake, or with a hard turn on the gas at speed
        if (!this.sliding && v > 6 && f > 0 && (h.hand || (h.gas && Math.abs(this.wheel) > .9 && v > 15))) this.sliding = true;
        if (this.sliding && !h.hand && (v < 4 || (Math.abs(slip) < .1 && (Math.abs(h.turn) < .5 || !h.gas)))) this.sliding = false;
        if (reverse || (this.sliding && v < 2)) this.sliding = false;
        let want: number;
        if (this.sliding) {
            const grip = h.hand ? S.hand : h.gas ? S.gas : S.free, a = clamp(slip, -1.3, 1.3);
            // the way it goes bends towards the nose; the nose keeps the angle, the player opens or closes it
            want = grip * a * S.keep + this.wheel * S.steer * clamp(v / 9, .4, 1) * (h.hand ? 1.25 : 1);
            const past = Math.abs(slip) - S.widest;
            if (past > 0 && !(h.hand && Math.abs(h.turn) > .5)) want -= Math.sign(slip) * past * 9;
            this.bend(grip * a * dt, 1 - S.drag * Math.abs(Math.sin(slip)) * dt);
            if (h.gas) this.push(C.pull * .9 * clamp(1.15 - v / C.top, 0, 1) * (.85 + .15 * Math.cos(slip)), dt);
        } else {
            want = this.wheel * C.turn * clamp(v / 7) * (1 - .45 * clamp(v / C.top)) * (f < 0 ? -1 : 1);
            if (reverse) { const back = wrap(slip - Math.sign(slip) * Math.PI); this.bend(C.grip * back * dt, 1); }
            else this.bend(clamp(C.grip * slip * dt, -Math.abs(slip), Math.abs(slip)), 1);
            if (h.gas) this.push(C.pull * clamp(1.08 - v / C.top, 0, 1) * (f < 0 ? 1.6 : 1), dt);
        }
        this.w += (want - this.w) * (1 - Math.exp(-dt * (this.sliding ? 7 : 12)));
        this.head += this.w * dt;
        v = this.speed; f = this.forward;
        if (h.brake) {
            if (f > .6) this.slow((C.brake * dt) / Math.max(v, .01));
            else if (v < C.back || f > 0) this.push(-C.pull * .6, dt);
        } else this.slow(((C.roll + (h.hand ? 4.5 : 0)) * dt) / Math.max(v, .01));
        v = this.speed;
        if (v > C.top) this.slow(1 - C.top / v);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rolled += this.forward * dt;
    }
    private slow(part: number): void { const k = 1 - clamp(part); this.vx *= k; this.vy *= k; }
    private push(a: number, dt: number): void { this.vx += Math.cos(this.head) * a * dt; this.vy += Math.sin(this.head) * a * dt; }
    private bend(a: number, k: number): void { const c = Math.cos(a) * k, s = Math.sin(a) * k, x = this.vx * c - this.vy * s; this.vy = this.vx * s + this.vy * c; this.vx = x; }
}

/** A house, a tower or another car: a box that can not be driven through */
export interface Wall { x: number; y: number; turn: number; w: number; d: number; }
/** Pushes the car out of the box. Gives how hard it hit, in metres a second, or -1 when it does not touch. */
export function hit(car: Car, b: Wall): number {
    const r = Math.hypot(b.w, b.d) / 2 + CAR.half[0];
    if (Math.abs(car.x - b.x) > r || Math.abs(car.y - b.y) > r) return -1;
    const axes = [b.turn, b.turn + Math.PI / 2, car.head, car.head + Math.PI / 2], dx = car.x - b.x, dy = car.y - b.y;
    let best = Infinity, nx = 0, ny = 0;
    for (const a of axes) {
        const c = Math.cos(a), s = Math.sin(a), far = (t: number, w: number, d: number) => Math.abs(Math.cos(t - a)) * w + Math.abs(Math.sin(t - a)) * d;
        const gap = far(b.turn, b.w / 2, b.d / 2) + far(car.head, CAR.half[0], CAR.half[1]), d = dx * c + dy * s, deep = gap - Math.abs(d);
        if (deep <= 0) return -1;
        if (deep < best) { best = deep; nx = d < 0 ? -c : c; ny = d < 0 ? -s : s; }
    }
    car.x += nx * best; car.y += ny * best;
    const into = -(car.vx * nx + car.vy * ny);
    if (into > 0) { car.vx += nx * into * 1.25; car.vy += ny * into * 1.25; car.vx *= .8; car.vy *= .8; car.w *= .4; }
    return Math.max(0, into);
}

/** A car caught between a palm and another car: when it tries for a second and does not get away, palms and posts let it through for a moment */
export class Free {
    private x = 0;
    private y = 0;
    private caught = 0;
    private open = 0;
    step(dt: number, car: Car, h: Hands): void {
        this.open -= dt;
        if (Math.hypot(car.x - this.x, car.y - this.y) > 1.5 || !(h.gas || h.brake)) { this.x = car.x; this.y = car.y; this.caught = 0; }
        else if ((this.caught += dt) > 1) { this.caught = 0; this.open = 2; }
    }
    /** true: this thing is not solid now */
    passes(b: Wall): boolean { return this.open > 0 && b.w < 1; }
}

export class Round {
    left = RULES.round;
    points = 0;
    /** x1 .. x5, and the largest of this round */
    combo = 1;
    best = 1;
    /** the largest angle of this round */
    widest = 0;
    /** the angle of the drift in degrees, 0 when it does not drift */
    angle = 0;
    /** points of this drift, and how long it lasts */
    chain = 0;
    private time = 0;
    private rest = 9;
    private turned = 0;
    over = false;
    step(dt: number, car: Car, out: Said[]): void {
        if (this.over) return;
        this.left -= dt;
        const R = RULES, a = Math.abs(car.slip) * DEG, on = car.forward > -car.speed * .5 && a >= R.angle && car.kmh >= R.speed;
        this.angle = on ? Math.round(a) : 0; this.widest = Math.max(this.widest, this.angle);
        if (on) {
            if (this.chain === 0) out.push({ what: "start", n: 0 });
            this.rest = 0; this.time += dt; this.turned += Math.abs(car.w) * dt * DEG;
            const get = a * car.kmh / R.over * (a >= R.strong ? 2 : 1) * this.combo * dt; this.points += get; this.chain += get;
            const c = Math.min(R.most, 1 + Math.floor(this.time / R.combo));
            if (c > this.combo) { this.combo = c; this.best = Math.max(this.best, c); out.push({ what: "combo", n: c }); }
            if (this.turned >= 360) { this.turned -= 360; this.points += R.full; this.chain += R.full; out.push({ what: "full", n: R.full }); }
        } else {
            this.rest += dt;
            if (this.chain > 0 && this.rest >= R.rest) { if (this.chain >= 20) out.push({ what: this.chain >= 120 ? "strong" : "clean", n: Math.round(this.chain) }); this.cut(); }
        }
        if (this.left <= 0) { this.left = 0; this.over = true; this.points = Math.round(this.points); this.cut(); out.push({ what: "end", n: this.points }); }
    }
    /** A crash costs the combo only */
    crash(out: Said[]): void { if (this.over) return; out.push({ what: this.combo > 1 ? "crash" : "bump", n: 0 }); this.cut(); }
    private cut(): void { this.combo = 1; this.chain = this.time = this.turned = 0; this.angle = 0; }
}
