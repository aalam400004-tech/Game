// The name, its creature, the hatching and the dance, without any Lens Studio API, so it can be tested outside it.
// Screen pixels on 1080x1920, y down. Times in seconds, turns in degrees.

export const MAX_LETTERS = 10;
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
    /** The egg button works from one letter on */
    get ready(): boolean { return this.letters > 0; }
}

/** Pictures: creature_<name>, blink_<name>. The last three are the rare ones. */
export const CREATURES = ["nuvo", "pip", "bun", "tango", "sunny", "bubu", "roro", "inki", "koko", "lumi", "aura", "blaze"];
export const COMMON = 9, RARE_ONE_IN = 10;
/** Ways to write the same name count as one: capital letters, spaces, and the forms of alef, yeh, teh marbuta and hamza */
export function same(name: string): string {
    return name.toLowerCase().replace(/[\s\u0640\u064B-\u065F]/g, "").replace(/[أإآ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ء/g, "");
}
function hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
}
/** The creature of a name: always the same one, on every phone. Changing this changes everybody's creature. */
export function creatureOf(name: string): { index: number; rare: boolean } {
    const h = hash("egg:" + same(name)), rare = h % RARE_ONE_IN === 0, k = Math.floor(h / RARE_ONE_IN);
    return { index: rare ? COMMON + k % (CREATURES.length - COMMON) : k % COMMON, rare };
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const ease = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** Size of something that pops in, t seconds after it began: a bit too big, then right */
export function pop(t: number): number { const u = clamp(t / .28, 0, 1) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; }

/** The egg cracks on a tap, or by itself after `wait`. Three cracks open it. */
export const HATCH = { arrive: .5, wait: 1.1, cracks: 3, open: .9, show: 2.1, jump: .6 };
/** Turn of the egg t seconds after a crack (or a typed letter), n = cracks so far: a wobble that dies out, stronger every time */
export function wobble(t: number, n: number): number { return t < 0 ? 0 : (7 + 3 * n) * Math.sin(t * 26) * Math.exp(-t * 4.2); }
/** The upper shell flying off, t seconds after opening: [x, y, turn, alpha] from its place */
export function lid(t: number): number[] { return [330 * t, -1150 * t + 1500 * t * t, 150 * t, 1 - clamp((t - .6) / .3, 0, 1)]; }
/** The creature rising out of the lower shell: 0 hidden .. 1 standing */
export function rise(t: number): number { const u = clamp((t - .1) / .55, 0, 1) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; }
/** From the middle to the shoulder, u 0..1: how far along, and pixels up */
export function jump(u: number): number[] { return [ease(u), 420 * 4 * u * (1 - u) * .5]; }

/** Beats a minute of dance.wav; one round of it is LOOP seconds */
export const BPM = 120, LOOP = 4;
export interface Pose { x: number; y: number; turn: number; sx: number; sy: number }
/** The dance: the feet are the pivot. t = seconds of dance.wav, so it stays on the beat. x, y in creature heights, y up. */
export function dance(t: number): Pose {
    const b = (t * BPM / 60) % 8, half = Math.floor(b / 4), s = b % 1, side = Math.floor(b) % 2 ? 1 : -1;
    const hop = Math.sin(Math.PI * clamp((s - .12) / .76, 0, 1)), land = Math.max(0, 1 - s / .22) + Math.max(0, (s - .86) / .14);
    if (half) { const sway = Math.sin(Math.PI * b); return { x: .05 * sway, y: .02 * Math.abs(sway), turn: 11 * sway, sx: 1.045 + .045 * Math.cos(2 * Math.PI * b), sy: .945 - .055 * Math.cos(2 * Math.PI * b) }; }
    return { x: .035 * side * hop, y: .13 * hop, turn: 7 * side * hop, sx: 1 + .09 * land - .035 * hop, sy: 1 - .11 * land + .05 * hop };
}
/** Eyes closed: a quick blink now and then, and a longer happy one at the end of every round */
export function shut(t: number): boolean { const u = t % LOOP; return (u > 1.2 && u < 1.33) || u > 3.5; }

/** Where the feet go when shoulder tracking is not there: beside the face. x, y: middle of the eyes, em: eyes to mouth. */
export function besideFace(x: number, y: number, em: number): { x: number; y: number; scale: number } {
    const side = x < 560 ? 1 : -1, k = clamp(em / 137, .55, 1.25);
    return { x: clamp(x + side * 2.2 * em, 190, 890), y: clamp(y + 1.92 * em, 620, 1080), scale: k };
}
