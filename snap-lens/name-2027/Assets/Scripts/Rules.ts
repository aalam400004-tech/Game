// My Name 2027 without any Lens Studio API, so it can be tested outside it.
// Screen pixels on 1080x1920, y down. Times in seconds, turns in degrees.
import { LETTERS } from "./Letters";
import { toVisual } from "./ArabicText";

export const MAX_LETTERS = 12;
export type Lang = "en" | "ar";
/** The name being typed. The lens opens in English; the language button changes `lang` and keeps the text. */
export class NameEntry {
    text = "";
    lang: Lang = "en";
    get letters(): number { return Array.from(this.text).filter((c) => c !== " ").length; }
    /** false = refused: full, or a space at the start or after another space */
    type(ch: string): boolean {
        if (this.letters >= MAX_LETTERS || (ch === " " && (!this.text || this.text.endsWith(" ")))) return false;
        this.text += ch; return true;
    }
    erase(): void { this.text = Array.from(this.text).slice(0, -1).join(""); }
    /** The rocket button works from one letter on */
    get ready(): boolean { return this.letters > 0; }
}
/** Size of the keyboard with the name plate above it, so that it stays under the mouth when the face is near.
 *  It shrinks towards the middle of its lower edge (540, 1438). mouthY: lower lip on the screen, or null without a face. */
export function keyboardScale(mouthY: number | null): number { return mouthY === null ? 1 : Math.max(.62, Math.min(1, (1438 - mouthY - 24) / 660)); }

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const ease = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .28, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }
/** Rough width of a name in parts of the text size, for the plate over the keyboard */
export function textWidth(s: string): number {
    let w = 0;
    for (const c of Array.from(s)) w += "سشصضMW".includes(c) ? 1 : " اأإآدذرزوؤءةI".includes(c) ? .42 : c >= "A" && c <= "Z" ? .76 : .58;
    return w;
}
/** Which of the plates (widths) the name needs, and the text size on it */
export function plateFor(name: string, widths: number[], size: number): { plate: number; size: number } {
    const w = textWidth(name) * size, i = widths.findIndex((p) => w + 70 <= p);
    return i >= 0 ? { plate: i, size } : { plate: widths.length - 1, size: size * Math.min(1, (widths[widths.length - 1] - 70) / w) };
}

// ---------- names made of lights ----------
/** One light: its place, and how far along the word it is, 0 left .. 1 right (for the colour) */
export interface Light { x: number; y: number; u: number; }
export interface Word { lights: Light[]; size: number; w: number; h: number; }
/** The lights of a word in parts of the text size, middle of the word at 0 0. Arabic letters are joined and go from the right. */
function raw(text: string): { p: [number, number][]; w: number; h: number } {
    const p: [number, number][] = [];
    let x = 0, a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const ch of Array.from(toVisual(text.trim(), 0))) {
        const l = LETTERS[ch];
        if (l === undefined) { x += .3; continue; }
        for (let i = 1; i < l.length; i += 2) {
            const q: [number, number] = [x + l[i] / 100, l[i + 1] / 100];
            // joined letters meet in the same place: one light is enough there
            if (p.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < .05)) continue;
            p.push(q); a = Math.min(a, q[0]); c = Math.max(c, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[1]);
        }
        x += l[0] / 100;
    }
    if (p.length === 0) return { p, w: 0, h: 0 };
    return { p: p.map(([u, v]) => [u - (a + c) / 2, v - (b + d) / 2] as [number, number]), w: c - a, h: d - b };
}
/** The largest size at which the word fits into wide x high pixels around (x, y) */
export function word(text: string, x: number, y: number, wide: number, high: number, most = 400): Word {
    const r = raw(text), size = Math.min(most, wide / Math.max(.2, r.w), high / Math.max(.2, r.h));
    return { size, w: r.w * size, h: r.h * size, lights: r.p.map(([u, v]) => ({ x: x + u * size, y: y + v * size, u: r.w > 0 ? u / r.w + .5 : .5 })) };
}
export const SKY = { top: 262, wide: 930, high: 270, year: 118, gap: 46, chest: 210 };
/** Where the name and the year stand, for this face; ask once when the rocket starts and keep it, so a photo is sharp.
 *  The name is always above the eyes. The year stands under it when the hair leaves room, else on the chest. */
export function places(text: string, year: string, face: { x: number; y: number; em: number } | null): { name: Word; year: Word } {
    const hair = face === null ? 760 : face.y - 1.6 * face.em, room = hair - SKY.top, both = room >= 150 + SKY.gap + SKY.year;
    const high = clamp(both ? room - SKY.gap - SKY.year : room + (face === null ? 0 : .35 * face.em), 150, SKY.high), name = word(text, 540, 0, SKY.wide, high);
    const y = SKY.top + name.h / 2, down = (w: Word, by: number): Word => ({ ...w, lights: w.lights.map((l) => ({ ...l, y: l.y + by })) });
    const at = both || face === null ? SKY.top + name.h + SKY.gap + SKY.year / 2 : Math.min(1240, face.y + 1.75 * face.em + SKY.chest / 2 + 20);
    return { name: down(name, y), year: word(year, 540, at, 700, both || face === null ? SKY.year : SKY.chest) };
}
/** A light flying out of the burst, t seconds after it: how far from the middle to its place (0 .. 1.06, then 1), and how bright. i: any number of its own. */
export function fly(t: number, i: number): { far: number; bright: number } {
    const d = .1 * ((i * 37) % 11) / 11, u = clamp((t - d) / .5, 0, 1), v = 1 - (1 - u) ** 3;
    return { far: v + .06 * Math.sin(Math.PI * u) * u, bright: t < d ? 0 : 1 + 1.2 * Math.exp(-(t - d) * 4) + (t > .7 ? .22 * Math.sin(t * 5 + i * 2.4) : 0) };
}

// ---------- fireworks ----------
/** from: where a ball starts from the mouth, or null for one that just bursts. hue: which of the COLOURS */
export interface Burst { x: number; y: number; size: number; hue: number; at: number; from: [number, number] | null; }
export const BURST = { climb: .42, life: 1.35, rays: 22 };
/** Ray i of a burst, t seconds after it opened: [x, y, turn, length, alpha] from its middle */
export function ray(b: Burst, i: number, t: number): [number, number, number, number, number] {
    const a = (i + (i % 2) * .3) * 2 * Math.PI / BURST.rays + b.x, r = b.size * (i % 2 ? 1 : .68), k = 1 - Math.exp(-3.6 * t), x = Math.cos(a) * r * k, y = Math.sin(a) * r * k + 95 * t * t;
    const vx = Math.cos(a) * r * 3.6 * Math.exp(-3.6 * t), vy = Math.sin(a) * r * 3.6 * Math.exp(-3.6 * t) + 190 * t;
    return [x, y, Math.atan2(vy, vx) * 180 / Math.PI, clamp(Math.hypot(vx, vy) * .11, 8, 90), clamp((BURST.life - t) / .6, 0, 1)];
}
/** hold: between the button and the start the rocket waits this long for an open mouth or a touch, then it starts by itself: the name is there within two seconds in any case */
export const TIME = { arrive: .25, hold: 1.2, fly: .5, year: .4, own: 1.5 };
export const MOUTH = { open: .28, shut: .18, gap: .45 };
export type Event = "aim" | "launch" | "boom" | "year" | "shot" | "burst";
export class Show {
    state: "type" | "aim" | "fly" | "sky" = "type";
    time = 0;
    /** how much light falls on the person now, 0 .. 1, and its colour */
    light = 0;
    hue = 0;
    bursts: Burst[] = [];
    private wide = false;
    private since = 9;
    private next = 0;
    private n = 0;
    constructor(private rnd: () => number = Math.random) { }
    /** The rocket button */
    go(out: Event[]): void { if (this.state === "type") { this.to("aim"); out.push("aim"); } }
    /** The button in the sky: type another name */
    again(): void { if (this.state === "sky") { this.bursts = []; this.light = 0; this.to("type"); } }
    /** A touch on the screen anywhere but on a button: starts the rocket, or a firework at that place */
    touch(x: number, y: number, out: Event[]): void {
        if (this.state === "aim") this.start(out);
        else if (this.state === "sky" && this.time > .8) this.add(x, clamp(y, 260, 1400), 190, null, out);
    }
    /** open: gap between the lips in em, or null without a face. mouth: its middle on the screen. */
    step(dt: number, open: number | null, mouth: [number, number] | null, out: Event[]): void {
        const before = this.time;
        this.time += dt; this.since += dt; this.light *= Math.exp(-dt * 2.6);
        let now = false;
        if (open !== null && !this.wide && open > MOUTH.open) { this.wide = true; now = this.since > MOUTH.gap; if (now) this.since = 0; }
        else if (open === null || open < MOUTH.shut) this.wide = false;
        if (this.state === "aim" && this.time >= TIME.arrive && (now || this.wide || this.time >= TIME.hold)) this.start(out);
        else if (this.state === "fly" && this.time >= TIME.fly) { this.to("sky"); this.next = TIME.own; this.flash(1, 0); out.push("boom"); }
        else if (this.state === "sky") {
            if (before < TIME.year && this.time >= TIME.year) { this.flash(.9, 1); out.push("year"); }
            if (now && mouth !== null && this.time > .8) { const s = this.n % 2 ? 1 : -1; this.add(540 + s * (250 + 190 * this.rnd()), 420 + 420 * this.rnd(), 210, mouth, out); }
            else if (this.time >= this.next) { this.next = this.time + 1.1 + .7 * this.rnd(); const s = this.n % 2 ? 1 : -1; this.add(540 + s * (360 + 110 * this.rnd()), 560 + 420 * this.rnd(), 130 + 50 * this.rnd(), null, out); }
        }
        for (const b of this.bursts) if (b.from !== null && before - b.at < BURST.climb && this.time - b.at >= BURST.climb) { this.flash(.7, b.hue); out.push("burst"); }
        this.bursts = this.bursts.filter((b) => this.time - b.at < BURST.life + (b.from === null ? 0 : BURST.climb));
    }
    private add(x: number, y: number, size: number, from: [number, number] | null, out: Event[]): void {
        if (this.bursts.length >= 5) return;
        this.n++;
        const hue = this.n % 5;
        this.bursts.push({ x, y, size, hue, from, at: this.time });
        if (from === null) { this.flash(size > 180 ? .6 : .35, hue); out.push("burst"); } else out.push("shot");
    }
    private flash(k: number, hue: number): void { this.light = Math.max(this.light, k); this.hue = hue; }
    private start(out: Event[]): void { this.to("fly"); out.push("launch"); }
    private to(s: Show["state"]): void { this.state = s; this.time = 0; }
}
