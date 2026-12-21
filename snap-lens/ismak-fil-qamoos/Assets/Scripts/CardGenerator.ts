// CardGenerator.ts — يختار محتوى البطاقة. ما يعتمد على Lens Studio (نقدر نختبره برا).
import {
  EXAMPLES, FEMALE_NAMES, MALE_ENDING_TA, MEANINGS, POPULARITY, RARITIES, Rarity,
  SPECIAL_NAMES, SYNONYMS, SpecialName, UI,
} from "./DictionaryData";

export interface Card {
  name: string;
  meanings: string[]; // 2
  example: string;
  synonyms: string[]; // 3
  popularity: string; // "93%" or "999%" — goes in the big box
  rarity: Rarity;
  note: string; // small line under the boxes: special-name joke or rarity flavor
  special: boolean;
}

export type Rand = () => number; // 0 <= x < 1

/** FNV-1a over UTF-16 code units: same name -> same number, always. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Small seeded generator (mulberry32). */
export function seededRandom(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Arabic/Latin name -> comparable key: no diacritics, unified alef/ta/ya, lowercase. */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // tashkeel + tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\u0621-\u064Aa-z0-9 ]/g, "") // emoji, punctuation
    .replace(/\s+/g, " ")
    .trim();
}

/** Candidate keys for a full name: first word, first two words joined, whole name. */
function nameKeys(raw: string): string[] {
  const n = normalizeName(raw);
  const words = n.split(" ").filter((w) => w.length > 0);
  const keys: string[] = [];
  if (words.length >= 2) keys.push(words[0] + words[1]); // "عبد الله" -> "عبدالله"
  if (words.length >= 1) keys.push(words[0]);
  keys.push(n.replace(/ /g, ""));
  return keys.filter((k) => k.length > 0);
}

export function findSpecial(raw: string): SpecialName | null {
  const keys = nameKeys(raw);
  for (const sp of SPECIAL_NAMES) {
    const spKeys = sp.keys.map(normalizeName).map((k) => k.replace(/ /g, ""));
    if (keys.some((k) => spKeys.indexOf(k) >= 0)) return sp;
  }
  return null;
}

export function guessGender(raw: string): "m" | "f" {
  const sp = findSpecial(raw);
  if (sp) return sp.gender;
  const female = FEMALE_NAMES.map(normalizeName);
  const male = MALE_ENDING_TA.map(normalizeName);
  for (const k of nameKeys(raw)) {
    const bare = k.replace(/^ال/, "");
    if (female.indexOf(k) >= 0 || female.indexOf(bare) >= 0) return "f";
    if (male.indexOf(k) >= 0) return "m";
  }
  const first = normalizeName(raw).split(" ")[0] || "";
  if (/ه$/.test(first) && first.length > 2 && male.indexOf(first) < 0) return "f"; // ...ة
  return "m";
}

/** Fills {name} and {boy|girl} tokens. */
export function fill(template: string, name: string, gender: "m" | "f"): string {
  return template
    .replace(/\{name\}/g, name)
    .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_m, a: string, b: string) => (gender === "f" ? b : a));
}

function pick<T>(list: T[], rand: Rand, avoid?: { [k: string]: boolean }): T {
  let pool = list;
  if (avoid) {
    const fresh = list.filter((x) => !avoid[String(x)]);
    if (fresh.length > 0) pool = fresh;
  }
  return pool[Math.floor(rand() * pool.length) % pool.length];
}

function pickDistinct<T>(list: T[], n: number, rand: Rand, avoid?: { [k: string]: boolean }): T[] {
  const out: T[] = [];
  const used: { [k: string]: boolean } = {};
  for (const k in avoid || {}) used[k] = true;
  while (out.length < n && out.length < list.length) {
    let fresh = list.filter((x) => !used[String(x)] && out.indexOf(x) < 0);
    if (fresh.length === 0) fresh = list.filter((x) => out.indexOf(x) < 0); // ran out: allow repeats of history
    const x = fresh[Math.floor(rand() * fresh.length) % fresh.length];
    out.push(x);
    used[String(x)] = true;
  }
  return out;
}

function pickRarity(rand: Rand): Rarity {
  let total = 0;
  for (const r of RARITIES) total += r.weight;
  let x = rand() * total;
  for (const r of RARITIES) {
    x -= r.weight;
    if (x < 0) return r;
  }
  return RARITIES[0];
}

export function cleanDisplayName(raw: string | null | undefined): string {
  const s = (raw || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  const chars = Array.from(s);
  return chars.length > 22 ? chars.slice(0, 22).join("") + "…" : s;
}

/**
 * Builds one card.
 *  first = true  -> seeded by the name: the same name always gets the same first card.
 *  first = false -> uses `rand` (pass Math.random) and avoids what was shown recently.
 */
export function makeCard(
  rawName: string,
  first: boolean,
  rand: Rand = Math.random,
  recent: { [k: string]: boolean } = {},
): Card {
  const name = cleanDisplayName(rawName) || UI.defaultName;
  const r = first ? seededRandom(hashString(normalizeName(name) || name)) : rand;
  const avoid = first ? undefined : recent;
  const gender = guessGender(name);
  const sp = findSpecial(name);
  const f = (t: string) => fill(t, name, gender);

  let meanings: string[];
  let example: string;
  let synonyms: string[];
  let popularity: string;
  let rarity: Rarity;
  let rarityText: string;

  if (sp) {
    // Special names: first card is fully special, rerolls mix one special meaning in.
    const spMeanings = pickDistinct(sp.meanings, first ? 2 : 1, r, avoid);
    meanings = spMeanings.concat(pickDistinct(MEANINGS, 2 - spMeanings.length, r, avoid));
    example = first || r() < 0.5 ? pick(sp.examples, r) : pick(EXAMPLES, r, avoid);
    const spSyn = pickDistinct(sp.synonyms, first ? 3 : 1, r, avoid);
    synonyms = spSyn.concat(pickDistinct(SYNONYMS, 3 - spSyn.length, r, avoid));
    popularity = sp.popularity;
    rarity = first ? RARITIES.filter((x) => x.id === sp.rarity)[0] || RARITIES[0] : pickRarity(r);
    rarityText = first && sp.rarityText ? sp.rarityText : pick(rarity.flavors, r);
    // "999% – نص الفصل اسمه محمد": the number goes in the box, the joke under it
    const dash = popularity.indexOf("–");
    if (dash > 0) {
      rarityText = popularity.slice(dash + 1).trim();
      popularity = popularity.slice(0, dash).trim();
    }
  } else {
    meanings = pickDistinct(MEANINGS, 2, r, avoid);
    example = pick(EXAMPLES, r, avoid);
    synonyms = pickDistinct(SYNONYMS, 3, r, avoid);
    const span = POPULARITY.max - POPULARITY.min + 1;
    popularity = POPULARITY.min + Math.floor(r() * span) + "%";
    rarity = pickRarity(r);
    rarityText = pick(rarity.flavors, r);
  }

  for (const x of meanings.concat([example], synonyms)) recent[x] = true;

  return {
    name,
    meanings: meanings.map(f),
    example: f(example),
    synonyms: synonyms.map(f),
    popularity,
    rarity,
    note: rarityText,
    special: !!sp,
  };
}
