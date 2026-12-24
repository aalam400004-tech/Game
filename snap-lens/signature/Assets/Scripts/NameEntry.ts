// NameEntry.ts — the name being typed. No Lens Studio API here, so tools/test.cjs can run it in Node.
import { MAX_LETTERS } from "./Layout";

export type Lang = "ar" | "en";

export class NameEntry {
  text = "";
  /** The keyboard the lens opens with. */
  lang: Lang = "en";

  /** The letters without spaces. */
  letters(): string[] {
    return Array.from(this.text).filter((c) => c !== " ");
  }

  /** false = refused: 12 letters already, or a space at the start or after another space. */
  type(ch: string): boolean {
    if (ch === " ") {
      if (!this.text || this.text.endsWith(" ") || this.letters().length >= MAX_LETTERS) return false;
    } else if (this.letters().length >= MAX_LETTERS) return false;
    this.text = this.tidy(this.text + ch);
    return true;
  }

  /** Samer, not SAMER: a signature needs small letters after the first one. */
  private tidy(s: string): string {
    return s.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  }

  /** The other keyboard starts a new name: one signature is in one language. */
  switchLang() {
    this.lang = this.lang === "ar" ? "en" : "ar";
    this.text = "";
  }

  erase() {
    this.text = this.text.slice(0, -1);
  }

  trim() {
    this.text = this.text.trim();
  }

  clear() {
    this.text = "";
  }
}

/** Rough width of one line in parts of the text size, a bit on the wide side (measured from the font). */
export function textWidth(s: string): number {
  let w = 0.4;
  for (const ch of Array.from(s)) {
    if ("سشصضMW".includes(ch)) w += 1.12;
    else if (" اأإآدذرزوؤءةI".includes(ch)) w += 0.42;
    else if (ch >= "A" && ch <= "Z") w += 0.8;
    else w += 0.6;
  }
  return w;
}
