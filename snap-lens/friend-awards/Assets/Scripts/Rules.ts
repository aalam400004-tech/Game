// Friend Awards without any Lens Studio API, so it can be tested outside it.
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
    /** The envelope button works from one letter on */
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


/** The awards; pictures award_<name>. A tap on one starts the show at once. */
export const AWARDS = ["late", "sleepy", "food", "phone", "voice", "selfie", "broke", "funny"];
/** Middle x, middle y and radius of award i on the choosing screen */
export function award(i: number): [number, number, number] { return [165 + 250 * (i % 4), 1090 + 236 * Math.floor(i / 4), 104]; }

/** wait: the drums roll at least `least` seconds, then an open mouth or a touch opens the envelope; it opens by itself at `most`.
 *  card: the award comes out. drop: when the cup starts to fall, after the opening. fall: how long. */
export const TIME = { least: .7, most: 1.8, card: .1, drop: .75, fall: .42, plate: .35 };
export const MOUTH = { open: .28, shut: .18, gap: .9 };
export type Event = "pick" | "open" | "drop" | "land" | "cheer";
export interface Face { x: number; y: number; em: number; roll: number; }
/** The cup: the middle of its foot on the head, its height, its turn, and how much it is pressed together (1 = not) */
export interface Cup { x: number; y: number; tall: number; turn: number; squash: number; }
/** One piece of confetti: t seconds after the throw */
export function paper(i: number, t: number, x: number, y: number, force: number): { x: number; y: number; turn: number; flat: number; alpha: number } {
    const h = (k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const a = -Math.PI / 2 + (h(1) - .5) * 2.3, v = force * (.45 + .75 * h(2)), k = (1 - Math.exp(-2.1 * t)) / 2.1;
    return { x: x + Math.cos(a) * v * k + 26 * Math.sin(t * 5 + i), y: y + Math.sin(a) * v * k + 250 * t * t / (1 + .55 * t), turn: 360 * h(3) + (h(4) - .5) * 700 * t, flat: Math.cos(t * (5 + 5 * h(5)) + i), alpha: clamp((2.6 - t) / .5, 0, 1) };
}
export class Show {
    state: "type" | "pick" | "roll" | "open" | "show" = "type";
    time = 0;
    award = 0;
    /** Throws of confetti: when (in seconds of `clock`), where from, how strong */
    throws: { at: number; x: number; y: number; force: number }[] = [];
    clock = 0;
    private wide = false;
    private since = 9;
    private turn = 0;
    private speed = 0;
    private landed = -1;
    /** The button of the keyboard, with a name */
    named(): void { if (this.state === "type") this.to("pick"); }
    choose(i: number, out: Event[]): void { if (this.state === "pick" && this.time > .15) { this.award = i; this.to("roll"); out.push("pick"); } }
    again(): void { if (this.state === "show") { this.throws = []; this.landed = -1; this.turn = this.speed = 0; this.to("type"); } }
    /** A touch anywhere but on a button */
    touch(x: number, y: number, out: Event[]): void {
        if (this.state === "roll" && this.time >= TIME.least) this.open(out);
        else if (this.state === "show" && this.since > .3) { this.since = 0; this.toss(x, y, 900); out.push("cheer"); }
    }
    /** open: gap between the lips in em (0 without a face); face: null while there is none */
    step(dt: number, open: number, face: Face | null, out: Event[]): void {
        const before = this.time, roll = face === null ? 0 : face.roll;
        this.time += dt; this.clock += dt; this.since += dt;
        const now = !this.wide && open > MOUTH.open;
        if (open > MOUTH.open) this.wide = true; else if (open < MOUTH.shut) this.wide = false;
        if (this.state === "roll" && ((this.wide && this.time >= TIME.least) || this.time >= TIME.most)) this.open(out);
        else if (this.state === "open") {
            if (before < TIME.drop && this.time >= TIME.drop) out.push("drop");
            if (this.time >= TIME.drop + TIME.fall) { this.landed = this.clock; this.speed = 130; this.since = 0; this.toss(120, 1200, 1900); this.toss(960, 1200, 1900); this.to("show"); out.push("land"); }
        } else if (this.state === "show" && now && this.since > MOUTH.gap && face !== null) { this.since = 0; this.toss(face.x, face.y + face.em, 1300); out.push("cheer"); }
        // the cup rocks on the head and follows it a little late
        for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); this.speed += ((roll - this.turn) * 170 - this.speed * 7) * h; this.turn = clamp(this.turn + this.speed * h, -40, 40); }
        this.throws = this.throws.filter((v) => this.clock - v.at < 2.6);
    }
    /** Where the cup is, or null when there is none yet. Without a face it stands in the middle. */
    cup(face: Face | null): Cup | null {
        const falling = this.state === "open" && this.time >= TIME.drop;
        if (!falling && this.state !== "show") return null;
        const f = face === null ? { x: 540, y: 800, em: 140, roll: 0 } : face, a = f.roll * Math.PI / 180, up = 1.52 * f.em, x = f.x + Math.sin(a) * up, y = f.y - Math.cos(a) * up;
        const tall = clamp(y - 236, 1.05 * f.em, 1.85 * f.em);
        if (falling) { const u = (this.time - TIME.drop) / TIME.fall; return { x, y: y - (y + 60) * (1 - u * u), tall, turn: 25 * (1 - u), squash: 1.06 }; }
        const t = this.clock - this.landed;
        return { x, y, tall, turn: this.turn, squash: 1 - .24 * Math.exp(-t * 7) * Math.cos(t * 24) };
    }
    private toss(x: number, y: number, force: number): void { this.throws.push({ at: this.clock, x, y, force }); if (this.throws.length > 4) this.throws.shift(); }
    private open(out: Event[]): void { this.to("open"); out.push("open"); }
    private to(s: Show["state"]): void { this.state = s; this.time = 0; }
}
/** The gold plate with the name and the award, under the chin and over the button */
export function plateY(face: Face | null): number { return face === null ? 1230 : clamp(face.y + 2.55 * face.em, 1000, 1235); }
