// Lights.ts — lamps and rays as squares of one mesh, with their pictures from lights.png (tools/make_lights.py). No Lens Studio API here: it only collects numbers.

/** Values of one corner: x, y, z and its place in lights.png */
export const CORNER = 5;
const LAMP = 120, RAY = 30, LEVELS = 4, WIDE = 5 * LAMP, HIGH = LEVELS * (LAMP + RAY);

export class Lights {
  v: number[] = [];
  i: number[] = [];
  /** to: from stage pixels to the world */
  constructor(private to: (x: number, y: number) => number[]) { }

  clear() {
    this.v.length = this.i.length = 0;
  }

  /** left, top, width, height around the point x, y; turned clockwise around it. cell: in pixels of the picture, y down */
  private square(x: number, y: number, box: number[], deg: number, cell: number[]) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), first = this.v.length / CORNER;
    for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const u = box[0] + p * box[2], v = box[1] + q * box[3], w = this.to(x + u * c - v * s, y + u * s + v * c);
      this.v.push(w[0], w[1], w[2], (cell[0] + p * cell[2]) / WIDE, 1 - (cell[1] + q * cell[3]) / HIGH); // pictures begin at the bottom here
    }
    this.i.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  private level(alpha: number): number {
    return Math.max(0, Math.min(LEVELS - 1, Math.round((1 - alpha) * LEVELS)));
  }

  /** hue: 0 .. 4. k: 1 = 60 pixels from the middle to the edge. */
  lamp(x: number, y: number, hue: number, k: number, alpha = 1) {
    if (alpha < 0.12 || k <= 0) return;
    this.square(x, y, [-60 * k, -60 * k, 120 * k, 120 * k], 0, [hue * LAMP + 1, this.level(alpha) * (LAMP + RAY) + 1, LAMP - 2, LAMP - 2]);
  }

  /** Its bright end is at x, y; k along the ray, ky across. */
  ray(x: number, y: number, hue: number, k: number, deg: number, alpha: number, ky: number) {
    if (alpha < 0.12 || k <= 0) return;
    this.square(x, y, [-104 * k, -14 * ky, 120 * k, 28 * ky], deg, [hue * LAMP + 1, this.level(alpha) * (LAMP + RAY) + LAMP + 1, LAMP - 2, RAY - 2]);
  }
}
