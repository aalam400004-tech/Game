// Palette.ts — where each colour stands in palette.png (tools/make_palette.py makes it in the same order). One picture for all colours: a whole drawing is one mesh.

import { FREE, TINT } from "./Layout";

/** The colours of the lines, each once */
export const LINES: string[] = Object.keys(TINT).map((k) => TINT[k]).concat(FREE).filter((c, i, all) => all.indexOf(c) === i);
const PLAIN = ["white", "skin", "hair", "mouth", "tongue", "lips", "cheek"];
/** Stripes in the picture: lines with wax, lines plain, fills */
export const STRIPES = LINES.length * 2 + PLAIN.length;

const middle = (i: number): number => (i + 0.5) / STRIPES;
/** Across the picture: the middle of a plain colour, by the colour of a line or the name of a fill */
export function plain(c: string): number {
  const i = LINES.indexOf(c);
  return middle(i >= 0 ? LINES.length + i : LINES.length * 2 + PLAIN.indexOf(c));
}
/** Across the picture: from edge to edge of the wax of a line */
export function wax(c: string): number[] {
  const i = LINES.indexOf(c);
  return [(i + 0.06) / STRIPES, (i + 0.94) / STRIPES];
}
