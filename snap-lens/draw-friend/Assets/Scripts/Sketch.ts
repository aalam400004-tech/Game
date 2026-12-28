// Sketch.ts — the whole living drawing as triangles: skin, cheeks, hair, eyes, mouth, lines. No Lens Studio API here.

import { FREE, LINE, PARTS, TINT } from "./Layout";
import { plain, wax } from "./Palette";
import { alive, Face, filled, gap, hair, inside, Live, P, PLAY, pupil, skin, Stroke } from "./Rules";
import { Shape } from "./Shape";

export interface Way {
  /** From places on the head to stage pixels, the size of one em there, and how the drawing leans (degrees) */
  to: (p: P) => P; em: number; lean: number;
  /** On the paper: skin, hair, larger movements and wax. On the face: lines with a white border. */
  paper: boolean;
  /** Where the eyes look, in em */
  look: P;
  /** 1 for a line that wakes now .. 0 */
  wake: (stroke: number) => number;
}

export function sketch(out: Shape, all: Stroke[], f: Face, now: Live, way: Way) {
  const { to, em, paper, look, lean } = way, boost = paper ? PLAY.boost : 1, big = paper ? PLAY.eyes : 1;
  const lines = all.map((s) => alive(s, f, now, boost)), cols = (c: [number, number, number][]): P[][] => c.map(([x, top, low]) => [to([x, top]), to([x, low])]);
  if (paper) {
    all.forEach((s, i) => {
      if (s.kind !== "head" || !filled(s)) return;
      out.fill(cols(skin(s, lines[i])), plain("skin"));
      for (const side of [-1, 1]) { const [x, y] = to([side * f.cheek * PARTS.cheek.x, f.mouth * PARTS.cheek.y]); out.disc(x, y, PARTS.cheek.w * em, PARTS.cheek.h * em, plain("cheek"), 14, lean); }
    });
    for (const s of all) if (s.kind === "hair") out.fill(cols(hair(s)), plain("hair"));
  }
  all.forEach((s, i) => {
    if (!filled(s)) return;
    if (s.kind === "mouth") {
      const c = gap(s, f, now, boost), T = PARTS.tongue;
      if (s.loop) out.fill(cols(inside(lines[i])), plain("lips")); // drawn lips: dark only between them
      out.fill(cols(c), plain("mouth"));
      if (now.open <= T.from) return;
      const [mx, my] = [s.mid[0], s.mid[1] + 0.8 * now.open * boost + T.down], tongue: [number, number, number][] = [];
      for (const [x, top, low] of c) { // the tongue stays inside the mouth
        const u = (x - mx) / T.w, h = Math.abs(u) < 1 ? T.h * Math.sqrt(1 - u * u) : 0, a = Math.max(top, my - h), b = Math.min(low, my + h);
        if (h > 0 && b > a) tongue.push([x, a, b]);
      }
      out.fill(cols(tongue), plain("tongue"));
    } else if (s.kind === "eyeL" || s.kind === "eyeR") {
      const c = inside(lines[i]), at = c[c.length >> 1];
      out.fill(cols(c), plain("white"));
      if (!at || pupil(all, s.kind) !== s) return;
      const r = Math.min(s.half[0], s.half[1] * 1.3) * PARTS.pupil * big, flat = Math.min(1, (at[2] - at[1]) / (2 * s.half[1] * big)), y = (at[1] + at[2]) / 2 + look[1] * flat, x = s.mid[0] + look[0];
      const [px, py] = to([x, y]), [hx, hy] = to([x + r * 0.3, y - r * 0.35 * flat]);
      out.disc(px, py, r * em, r * em * flat, plain(TINT.eyeL), 14, lean);
      out.disc(hx, hy, r * 0.3 * em, r * 0.3 * em * flat, plain("white"), 8, lean);
    }
  });
  let free = 0;
  all.forEach((s, i) => {
    const tint = s.kind === "free" ? FREE[free++ % FREE.length] : TINT[s.kind], thin = s.kind === "eyeL" || s.kind === "eyeR" ? LINE.eye : 1, grow = 1 + LINE.wake * way.wake(i), w = (paper ? LINE.paper : LINE.face) * em * grow;
    for (const l of lines[i]) {
      const p = l.map(to);
      if (paper) out.waxLine(p, (w * thin * 1.4) / 2, wax(tint), w * thin * 5); // the ragged edges of the wax need some room
      else {
        out.line(p, (w + LINE.border * em) / 2, plain("white"));
        out.line(p, (w * thin) / 2, plain(tint));
      }
    }
  });
}
