// Contract.ts — the names, the result and the timing. No Lens Studio API here, so tools/test.cjs can run it in Node.
import { CLAUSES } from "./Texts";

export const MAX_NAME = 12;

// ---- result ----

export interface Contract { percent: number; stamp: number; clauses: string[]; }

/** Same name with a different spelling (أحمد / احمد) -> same key. */
export function nameKey(s: string): string {
  return s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
}

function hash(s: string): number { // FNV-1a
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

function seeded(seed: number): () => number { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const stampFor = (percent: number) => (percent >= 90 ? 2 : percent >= 60 ? 1 : 0);

/** Same two people -> same contract, whoever types first. */
export function makeContract(a: string, b: string): Contract {
  const two = [a.trim(), b.trim()].sort((x, y) => (nameKey(x) < nameKey(y) ? -1 : 1));
  const rand = seeded(hash(two.map(nameKey).join("|")));
  const percent = 41 + Math.floor(rand() * 60);
  const left = CLAUSES.slice(), clauses: string[] = [];
  const who = [0, 1, 2].map(() => (rand() < 0.5 ? 0 : 1));
  if (who[0] === who[1] && who[1] === who[2]) who[Math.floor(rand() * 3)] ^= 1; // both names appear
  for (let i = 0; i < 3; i++) {
    const c = left.splice(Math.floor(rand() * left.length), 1)[0];
    clauses.push(c.split("{ن}").join(two[who[i]]));
  }
  return { percent, stamp: stampFor(percent), clauses };
}

export const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(Number(d)));

/** Rough width of one line in parts of the text size, a bit on the wide side (measured from the font). */
export function textWidth(s: string): number {
  let w = 0.4;
  for (const ch of Array.from(s)) {
    if ("سشصض".includes(ch)) w += 1.07;
    else if (" :.،|\"اأإآدذرزوؤءة\u0651٠١٢٣٤٥٦٧٨٩".includes(ch)) w += 0.42;
    else w += 0.6;
  }
  return w;
}

// ---- typing ----

export class Names {
  value = ["", ""];
  active = 0;

  type(ch: string): boolean {
    const v = this.value[this.active];
    if (v.length >= MAX_NAME) return false;
    if (ch === " " && (v === "" || v.endsWith(" "))) return false;
    this.value[this.active] = v + ch;
    return true;
  }

  erase() {
    this.value[this.active] = this.value[this.active].slice(0, -1);
  }

  /** The green/red button. "empty" = a name is missing and its field is now active. */
  action(): "next" | "sign" | "empty" {
    if (!this.value[this.active].trim()) return "empty";
    if (this.active === 0) {
      this.active = 1;
      return "next";
    }
    if (!this.value[0].trim()) {
      this.active = 0;
      return "empty";
    }
    this.value = this.value.map((v) => v.trim());
    return "sign";
  }

  clear() {
    this.value = ["", ""];
    this.active = 0;
  }
}

// ---- timing of the contract screen (seconds after signing) ----

export const SLIDE = 0.3;
export const COUNT_UP = 0.8;
export const CLAUSE_GAP = 0.5;
export const STAMP_FALL = 0.15;
export const SHAKE = 0.3;
const CLAUSE_0 = SLIDE + COUNT_UP + 0.1;
const STAMP_AT = CLAUSE_0 + 3 * CLAUSE_GAP;
export const DONE_AT = STAMP_AT + STAMP_FALL + SHAKE;
/** [time, sound] */
export const SOUND_AT: [number, string][] = [
  [CLAUSE_0, "line"], [CLAUSE_0 + CLAUSE_GAP, "line"], [CLAUSE_0 + 2 * CLAUSE_GAP, "line"],
  [STAMP_AT + STAMP_FALL, "stamp"], [DONE_AT, "cheer"],
];

export interface Frame {
  below: number; // 1 = the paper is still under the screen, 0 = in place
  count: number; // 0..1 of the percent
  clauses: number; // how many are visible
  stamp: number; // 0 = hidden, else its size (2 -> 1)
  shake: number; // -1..1
  done: boolean; // show the "again" button
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function frameAt(t: number): Frame {
  const s = clamp01(t / SLIDE), fall = (t - STAMP_AT) / STAMP_FALL, sh = (t - STAMP_AT - STAMP_FALL) / SHAKE;
  return {
    below: Math.pow(1 - s, 3),
    count: clamp01((t - SLIDE) / COUNT_UP),
    clauses: t < CLAUSE_0 ? 0 : Math.min(3, 1 + Math.floor((t - CLAUSE_0) / CLAUSE_GAP + 1e-6)),
    stamp: fall < 0 ? 0 : 2 - clamp01(fall),
    shake: sh < 0 || sh > 1 ? 0 : Math.sin(sh * 25) * (1 - sh),
    done: t >= DONE_AT,
  };
}
