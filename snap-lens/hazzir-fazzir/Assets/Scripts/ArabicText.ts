// ArabicText.ts
// Fallback for text engines that do not join Arabic letters or lay them out
// right-to-left. It turns logical text into "visual" text: each letter is
// replaced by its joined form (Unicode Presentation Forms-B), lines are wrapped
// by hand and then reversed, so a plain left-to-right engine draws it right.
//
// Only used when "Arabic Fallback" is ticked on the DictionaryLens script.
// Needs a font with presentation forms: QamoosTajawal-ExtraBold.ttf has them.

// base letter -> [isolated, final, initial, medial]; 0 = no such form
const FORMS: { [cp: number]: number[] } = {
  0x0621: [0xFE80, 0, 0, 0], 0x0622: [0xFE81, 0xFE82, 0, 0],
  0x0623: [0xFE83, 0xFE84, 0, 0], 0x0624: [0xFE85, 0xFE86, 0, 0],
  0x0625: [0xFE87, 0xFE88, 0, 0], 0x0626: [0xFE89, 0xFE8A, 0xFE8B, 0xFE8C],
  0x0627: [0xFE8D, 0xFE8E, 0, 0], 0x0628: [0xFE8F, 0xFE90, 0xFE91, 0xFE92],
  0x0629: [0xFE93, 0xFE94, 0, 0], 0x062A: [0xFE95, 0xFE96, 0xFE97, 0xFE98],
  0x062B: [0xFE99, 0xFE9A, 0xFE9B, 0xFE9C], 0x062C: [0xFE9D, 0xFE9E, 0xFE9F, 0xFEA0],
  0x062D: [0xFEA1, 0xFEA2, 0xFEA3, 0xFEA4], 0x062E: [0xFEA5, 0xFEA6, 0xFEA7, 0xFEA8],
  0x062F: [0xFEA9, 0xFEAA, 0, 0], 0x0630: [0xFEAB, 0xFEAC, 0, 0],
  0x0631: [0xFEAD, 0xFEAE, 0, 0], 0x0632: [0xFEAF, 0xFEB0, 0, 0],
  0x0633: [0xFEB1, 0xFEB2, 0xFEB3, 0xFEB4], 0x0634: [0xFEB5, 0xFEB6, 0xFEB7, 0xFEB8],
  0x0635: [0xFEB9, 0xFEBA, 0xFEBB, 0xFEBC], 0x0636: [0xFEBD, 0xFEBE, 0xFEBF, 0xFEC0],
  0x0637: [0xFEC1, 0xFEC2, 0xFEC3, 0xFEC4], 0x0638: [0xFEC5, 0xFEC6, 0xFEC7, 0xFEC8],
  0x0639: [0xFEC9, 0xFECA, 0xFECB, 0xFECC], 0x063A: [0xFECD, 0xFECE, 0xFECF, 0xFED0],
  0x0641: [0xFED1, 0xFED2, 0xFED3, 0xFED4], 0x0642: [0xFED5, 0xFED6, 0xFED7, 0xFED8],
  0x0643: [0xFED9, 0xFEDA, 0xFEDB, 0xFEDC], 0x0644: [0xFEDD, 0xFEDE, 0xFEDF, 0xFEE0],
  0x0645: [0xFEE1, 0xFEE2, 0xFEE3, 0xFEE4], 0x0646: [0xFEE5, 0xFEE6, 0xFEE7, 0xFEE8],
  0x0647: [0xFEE9, 0xFEEA, 0xFEEB, 0xFEEC], 0x0648: [0xFEED, 0xFEEE, 0, 0],
  0x0649: [0xFEEF, 0xFEF0, 0, 0], 0x064A: [0xFEF1, 0xFEF2, 0xFEF3, 0xFEF4],
};
// alef variant -> [isolated, final] lam-alef ligature
const LAM_ALEF: { [cp: number]: number[] } = {
  0x0622: [0xFEF5, 0xFEF6], 0x0623: [0xFEF7, 0xFEF8],
  0x0625: [0xFEF9, 0xFEFA], 0x0627: [0xFEFB, 0xFEFC],
};
// letters that also exist in Persian/Urdu keyboards -> Arabic equivalents
const NORMALIZE: { [cp: number]: number } = { 0x06CC: 0x064A, 0x06A9: 0x0643, 0x06C1: 0x0647 };
const TATWEEL = 0x0640;
const MIRROR: { [ch: string]: string } = {
  "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{",
  "<": ">", ">": "<", "«": "»", "»": "«",
};

function isHaraka(cp: number): boolean {
  return (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670;
}
function joinsBefore(cp: number): boolean { // can connect to the next letter
  if (cp === TATWEEL) return true;
  const f = FORMS[cp];
  return !!f && f[2] !== 0;
}
function joinsAfter(cp: number): boolean { // can connect to the previous letter
  if (cp === TATWEEL) return true;
  const f = FORMS[cp];
  return !!f && f[1] !== 0;
}
export function hasArabic(s: string): boolean {
  return /[\u0600-\u06FF]/.test(s);
}

/** Joins the letters of one logical-order string (no reordering). */
export function shape(input: string): string {
  const cps: number[] = [];
  for (const ch of Array.from(input)) {
    let cp = ch.codePointAt(0)!;
    if (isHaraka(cp)) continue; // drop diacritics, they break joining here
    cp = NORMALIZE[cp] || cp;
    cps.push(cp);
  }
  const out: number[] = [];
  for (let i = 0; i < cps.length; i++) {
    const cp = cps[i];
    const prev = i > 0 ? cps[i - 1] : -1;
    const next = i + 1 < cps.length ? cps[i + 1] : -1;
    const linkPrev = prev >= 0 && joinsBefore(prev) && joinsAfter(cp);
    if (cp === 0x0644 && LAM_ALEF[next]) { // lam + alef ligature
      out.push(LAM_ALEF[next][linkPrev ? 1 : 0]);
      i++;
      continue;
    }
    const f = FORMS[cp];
    if (!f) { out.push(cp); continue; }
    const linkNext = next >= 0 && joinsBefore(cp) && joinsAfter(next);
    let form = 0;
    if (linkPrev && linkNext) form = f[3];
    else if (linkPrev) form = f[1];
    else if (linkNext) form = f[2];
    out.push(form || f[0]);
  }
  return String.fromCodePoint(...out);
}

/** Splits into user-visible characters so emoji survive being reversed. */
function clusters(s: string): string[] {
  const out: string[] = [];
  let joinNext = false;
  for (const ch of Array.from(s)) {
    const cp = ch.codePointAt(0)!;
    const attach = cp === 0xFE0F || cp === 0xFE0E || cp === 0x200D || cp === 0x20E3 ||
      (cp >= 0x1F3FB && cp <= 0x1F3FF) || (cp >= 0xE0020 && cp <= 0xE007F);
    if (out.length && (attach || joinNext)) out[out.length - 1] += ch;
    else out.push(ch);
    joinNext = cp === 0x200D;
  }
  return out;
}

const STRONG_LTR = /[A-Za-z0-9\u00C0-\u024F]/;

/** Reverses one already-shaped line for a left-to-right engine. */
function visualLine(line: string): string {
  // Tokens: runs of LTR words stay in their own order, everything else flips.
  const words = line.split(" ");
  const groups: { ltr: boolean; words: string[] }[] = [];
  for (const w of words) {
    // Arabic-Indic numbers (١٠) are written left to right too, so they must not be flipped
    const ltr = (STRONG_LTR.test(w) && !hasArabic(w)) || /^[\u0660-\u0669]+[.:،,!?]*$/.test(w);
    const last = groups[groups.length - 1];
    if (last && last.ltr && ltr) last.words.push(w);
    else groups.push({ ltr, words: [w] });
  }
  const parts: string[] = [];
  for (let g = groups.length - 1; g >= 0; g--) {
    const grp = groups[g];
    if (grp.ltr) {
      // "1." / "93%:" -> trailing punctuation goes to the left, as RTL layout puts it
      const run = grp.words.join(" ");
      const m = run.match(/^(.*?)([.:،,!?]+)$/);
      parts.push(m ? m[2] + m[1] : run);
      continue;
    }
    for (let k = grp.words.length - 1; k >= 0; k--) {
      parts.push(clusters(grp.words[k]).reverse().map((c) => MIRROR[c] || c).join(""));
    }
  }
  return parts.join(" ");
}

/** Greedy word wrap on logical text. maxChars <= 0 means no wrapping. */
function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    if (maxChars <= 0) { lines.push(para); continue; }
    let cur = "";
    for (const w of para.split(" ")) {
      const len = (cur ? cur.length + 1 : 0) + w.length;
      if (cur && len > maxChars) { lines.push(cur); cur = w; }
      else cur = cur ? cur + " " + w : w;
    }
    lines.push(cur);
  }
  return lines;
}

/**
 * Logical Arabic text -> text that looks right in an engine without
 * Arabic support. Text without Arabic letters is returned unchanged.
 */
export function toVisual(text: string, maxCharsPerLine: number): string {
  if (!hasArabic(text)) return text;
  return wrap(text, maxCharsPerLine).map((l) => visualLine(shape(l))).join("\n");
}
