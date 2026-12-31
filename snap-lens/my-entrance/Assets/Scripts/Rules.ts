// My 2027 Entrance without any Lens Studio API, so it can be tested outside it.
// Screen pixels on 1080x1920, y down. Times in seconds, turns in degrees (clockwise on the screen).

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
    /** The go button works from one letter on */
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


/** Raised eyebrows. Give it the middle of BrowsUpLeft and BrowsUpRight of every frame; it learns this person's resting value first. */
export class Brow {
    private rest = -1;
    private seen = 0;
    private up = false;
    /** true once for every raise */
    step(raw: number, dt: number): boolean {
        if (this.seen < .5) { this.rest = this.rest < 0 ? raw : Math.min(this.rest, raw); this.seen += dt; return false; }
        this.rest += (raw - this.rest) * Math.min(1, dt / (raw < this.rest ? 1 : this.up ? 9 : 5));
        const k = (raw - this.rest) / Math.min(.28, Math.max(.15, .95 - this.rest));
        if (!this.up && k > .8) { this.up = true; return true; }
        if (this.up && k < .45) this.up = false;
        return false;
    }
}
/** The three entrances: music_1..3 (loops of LOOP seconds, one beat is BEAT), banner_1..3, back_1..3 */
export const THEMES = ["fire", "gold", "ducks"], LOOP = [4.8, 4.8, 4], BEAT = [.6, .6, .5], INK = ["#FFFFFF", "#5A2A00", "#E0317F"];
/** dark: after the raise everything goes dark and silent this long, then the entrance hits. again: earliest next one. */
export const TIME = { dark: .45, auto: 5, again: 1.5 };
export type Event = "wait" | "dark" | "hit";
export class Show {
    state: "type" | "wait" | "dark" | "in" = "type";
    time = 0;
    theme = 0;
    private last = -1;
    constructor(private rnd: () => number = Math.random) { }
    go(out: Event[]): void { if (this.state === "type") { this.to("wait"); out.push("wait"); } }
    /** The button: another name */
    again(): void { if (this.state === "in") this.to("type"); }
    /** Raised eyebrows, or a touch anywhere but on a button. In an entrance it brings another one. */
    cue(out: Event[]): void {
        if ((this.state === "wait" && this.time > .3) || (this.state === "in" && this.time > TIME.again)) { this.to("dark"); out.push("dark"); }
    }
    /** Never the same entrance twice in a row */
    step(dt: number, out: Event[]): void {
        this.time += dt;
        if (this.state === "wait" && this.time > TIME.auto) this.cue(out);
        else if (this.state === "dark" && this.time >= TIME.dark) {
            this.theme = this.last < 0 ? Math.min(2, Math.floor(this.rnd() * 3)) : (this.last + 1 + Math.min(1, Math.floor(this.rnd() * 2))) % 3;
            this.last = this.theme; this.to("in"); out.push("hit");
        }
    }
    private to(s: Show["state"]): void { this.state = s; this.time = 0; }
}
export interface Face { x: number; y: number; em: number; }
/** One picture: its place, size to the sides and up, turn, alpha */
export interface Sprite { pic: string; x: number; y: number; w: number; h: number; turn: number; alpha: number; }
export const BANNER = { text: 800, size: 190 };
/** The banner with the name, under the chin: it slams in and then breathes with the beat */
export function banner(theme: number, t: number, face: Face | null): { x: number; y: number; scale: number; turn: number } {
    const y = face === null ? 1130 : clamp(face.y + 2.75 * face.em, 1010, 1170), u = clamp(t / .16, 0, 1), beat = t % BEAT[theme];
    return { x: 540, y, scale: 1 + 1.5 * (1 - u) * (1 - u) + .035 * Math.exp(-beat * 9), turn: (theme === 2 ? 2.5 * Math.sin(t * Math.PI / BEAT[2]) : 0) + 5 * Math.exp(-t * 8) * Math.sin(t * 50) };
}
/** Everything around the person, from the back to the front, all in front of the camera and none of it on the face. The banner and the name come over these, then smoke(). At most 28 pictures. */
export function scene(theme: number, t: number, face: Face | null): Sprite[] {
    const o: Sprite[] = [], add = (pic: string, x: number, y: number, w = 1, h = w, turn = 0, alpha = 1): void => { o.push({ pic, x, y, w, h, turn, alpha: clamp(alpha, 0, 1) }); };
    const f = face === null ? { x: 540, y: 720, em: 145 } : face, beat = BEAT[theme], hit = Math.exp(-(t % beat) * 5), n = Math.floor(t / beat), into = ease(t / .4);
    if (theme === 0) {
        add("beam", 60, -20, 1, 1, -13 + 9 * Math.sin(t * 2), .85); add("beam", 1020, -20, 1, 1, 13 + 9 * Math.sin(t * 2 + 2), .85);
        // pillars of fire on both sides jump with the drums
        for (const [i, x, k] of [[0, 70, 1], [1, 1010, 1], [2, 205, .62], [3, 875, .62]]) add("flame_" + (1 + (Math.floor(t * 11) + i) % 2), x, 1930, k * (i % 2 ? -1 : 1), k * into * (1 + .6 * (n % 2 === (i < 2 ? 0 : 1) ? hit : hit * .35)), 2 * Math.sin(t * 9 + i));
        for (let i = 0; i < 14; i++) { const u = (t * (.35 + .04 * (i % 5)) + i * .371) % 1, side = i % 2 ? 1 : -1; add("ember", 540 + side * (300 + 210 * ((i * .618) % 1)) + 30 * Math.sin(t * 3 + i), 1800 - 1500 * u, 1 + ((i * .37) % 1), undefined, 0, Math.min(1, (1 - u) * 2)); }
    } else if (theme === 1) {
        add("halo", f.x, f.y + .06 * f.em, f.em / 138 * (1 + .04 * hit) * pop(t), undefined, t * 12, .95);
        add("curtain", -190 + 190 * into, 0); add("curtain", 1270 - 190 * into, 0, -1, 1);
        for (let i = 0; i < 24; i++) { const u = (t * (.2 + .03 * (i % 4)) + i * .283) % 1, x = (i * 173.3) % 1000 + 40, y = 150 + 1500 * u, on = Math.hypot(x - f.x, y - f.y - .4 * f.em) < 1.5 * f.em; if (!on) add(i % 3 ? "glint" : "coin", x + 24 * Math.sin(t * 2 + i), y, (i % 3 ? .55 + .3 * ((i * .37) % 1) : .8) * (i % 3 ? 1 : Math.cos(t * 6 + i)), i % 3 ? undefined : .8, i % 3 ? t * 60 + i * 40 : 0, Math.min(1, (1 - u) * 5, u * 8)); }
    } else {
        for (let i = 0; i < 12; i++) { const u = (t * (.13 + .02 * (i % 4)) + i * .283) % 1, side = i % 2 ? 1 : -1; add("bubble", 540 + side * (330 + 150 * ((i * .618) % 1)) + 26 * Math.sin(t * 1.6 + i), 1750 - 1500 * u, .45 + .55 * ((i * .37) % 1), undefined, 0, Math.min(1, (1 - u) * 5)); }
        // a parade: every duck hops on the beat
        const b = banner(2, 9, face).y + 335;
        for (let i = 0; i < 6; i++) { const x = ((t * 150 + i * 215) % 1290) - 105, hop = Math.abs(Math.sin(t * Math.PI / beat + i)); add("duck", x, b - 46 * hop, 1, 1 - .12 * (1 - hop), 9 * Math.sin(t * Math.PI / beat + i)); }
        for (const [i, x] of [[0, 120], [1, 960]]) add("cloud", x + 18 * Math.sin(t + i * 2), 300 + 160 * i, (i ? -.9 : 1) * pop(t - .1 * i), pop(t - .1 * i));
    }
    return o;
}
/** Bursts out from behind the banner when the entrance hits; empty after 1.3 seconds */
export function smoke(t: number, y: number): Sprite[] {
    return t > 1.3 ? [] : Array.from({ length: 10 }, (_, i) => { const s = i % 2 ? 1 : -1, u = 1 - Math.exp(-3 * t); return { pic: "smoke", x: 540 + s * (120 + (330 + 45 * (i % 5)) * u), y: y + 60 + ((i * 53) % 130) - 130 * u, w: .5 + 1.3 * u, h: .5 + 1.3 * u, turn: s * 60 * t + i * 40, alpha: .85 * clamp((1.3 - t) / 1, 0, 1) }; });
}
