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

/** Size of the keyboard with the name plate above it, so that it stays under the mouth when the face is near.
 *  It shrinks towards the middle of its lower edge (540, 1438). mouthY: lower lip on the screen, or null without a face. */
export function keyboardScale(mouthY: number | null): number { return mouthY === null ? 1 : Math.max(.62, Math.min(1, (1438 - mouthY - 24) / 660)); }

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

/** The egg in the middle cracks on a tap, or by itself after `wait`. The third crack opens it.
 *  arrive: shoulder to middle. peek: how long it looks out of the shell. show: how long it stands there with the name. jump: to the shoulder. */
export const HATCH = { arrive: .5, wait: 1.1, cracks: 3, open: .3, peek: 1.1, show: 1.7, jump: .6 };
/** The middle of the bottom of the egg on the hatching screen; pixels for one unit of the pictures there and on the shoulder */
export const NEST = { x: 540, y: 1390, unit: 270 }, SHOULDER_UNIT = 150, EGG_UNIT = 118;
/** Turn of the egg t seconds after a crack (or a typed letter), n = cracks so far: a wobble that dies out, stronger every time */
export function wobble(t: number, n: number): number { return t < 0 ? 0 : (7 + 3 * n) * Math.sin(t * 26) * Math.exp(-t * 4.2); }
/** The upper shell flying off, t seconds after opening: [x, y, turn, alpha] from its place */
export function lid(t: number): number[] { return [330 * t, -1150 * t + 1500 * t * t, 150 * t, 1 - clamp((t - .5) / .3, 0, 1)]; }
/** The creature inside, t seconds after opening: first it looks over the shell, then grows to its full size in front of it.
 *  y: its feet, scale: times NEST.unit, shell: alpha of the lower shell, front: draw it over the near side of the shell */
export function hatchling(t: number): { y: number; scale: number; shell: number; front: boolean } {
    const u = clamp((t - .05) / .45, 0, 1) - 1, a = 1 + 2.4 * u * u * u + 1.4 * u * u, g = t - HATCH.peek, b = pop(g);
    return { y: 1375 - 105 * a + 35 * b, scale: .25 + .37 * a + .2 * b, shell: 1 - clamp(g / .25, 0, 1), front: g > .08 };
}
/** From the middle to the shoulder, u 0..1: how far along, and pixels up */
export function jump(u: number): number[] { return [ease(u), 840 * u * (1 - u)]; }
/** Rough width of a name in parts of the text size, a bit on the wide side */
export function textWidth(s: string): number {
    let w = 0;
    for (const c of Array.from(s)) w += "سشصضMW".includes(c) ? 1 : " اأإآدذرزوؤءةI".includes(c) ? .42 : c >= "A" && c <= "Z" ? .76 : .58;
    return w;
}
/** Which name plate fits (0 small, 1 middle, 2 wide) and the text size on it. widths: from Layout. */
export function plateFor(name: string, widths: number[], size: number): { plate: number; size: number } {
    const w = textWidth(name) * size + 76, k = widths.findIndex((v) => v >= w);
    return k >= 0 ? { plate: k, size } : { plate: widths.length - 1, size: size * (widths[widths.length - 1] - 76) / (w - 76) };
}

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

/** Where the feet go when shoulder tracking is not there: beside the face. x, y: middle of the eyes, em: eyes to mouth. side: 1 right of it, -1 left. */
export function besideFace(x: number, y: number, em: number, side = x < 560 ? 1 : -1): { x: number; y: number; scale: number } {
    const k = clamp(em / 137, .55, 1.25);
    return { x: clamp(x + side * 2.2 * em, 190, 890), y: clamp(y + 1.92 * em, 620, 1080), scale: k };
}
