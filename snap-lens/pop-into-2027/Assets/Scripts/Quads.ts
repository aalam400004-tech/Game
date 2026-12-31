// Quads.ts — many pieces of one picture as squares of one mesh. No Lens Studio API here: it only collects numbers.

/** Values of one corner: x, y, z and its place in the picture */
export const CORNER = 5;

export class Quads {
  v: number[] = [];
  i: number[] = [];
  /** to: from stage pixels to the world */
  constructor(private to: (x: number, y: number) => number[]) { }

  clear() {
    this.v.length = this.i.length = 0;
  }

  /** box: left, top, width, height around the point x, y; turned clockwise around it. cell: left, top, right, bottom in the picture, 0..1, y down */
  add(x: number, y: number, box: number[], deg: number, cell: number[]) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), first = this.v.length / CORNER;
    for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const u = box[0] + p * box[2], v = box[1] + q * box[3], w = this.to(x + u * c - v * s, y + u * s + v * c);
      this.v.push(w[0], w[1], w[2], cell[0] + p * (cell[2] - cell[0]), 1 - cell[1] - q * (cell[3] - cell[1])); // pictures begin at the bottom here
    }
    this.i.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
}
