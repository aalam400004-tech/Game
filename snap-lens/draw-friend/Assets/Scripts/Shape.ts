// Shape.ts — thick lines and filled shapes made of triangles, new in every frame; later ones lie over earlier ones. No Lens Studio API here: it only collects numbers.

/** Values of one corner: x, y, z and its place in palette.png */
export const CORNER = 5;

export class Shape {
  v: number[] = [];
  i: number[] = [];
  /** to: from stage pixels to the world */
  constructor(private to: (x: number, y: number) => number[]) { }

  clear() {
    this.v.length = this.i.length = 0;
  }

  private corner(x: number, y: number, u: number, w = 0.5): number {
    const [a, b, c] = this.to(x, y);
    this.v.push(a, b, c, u, w);
    return this.v.length / CORNER - 1;
  }

  /** u: the colour. A turned oval when lean is given (degrees, clockwise). */
  disc(x: number, y: number, rx: number, ry: number, u: number, n = 10, lean = 0) {
    const t = (lean * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), mid = this.corner(x, y, u), first = mid + 1;
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n, dx = rx * Math.cos(a), dy = ry * Math.sin(a);
      this.corner(x + dx * c - dy * s, y + dx * s + dy * c, u);
    }
    for (let k = 0; k < n; k++) this.i.push(mid, first + k, first + ((k + 1) % n));
  }

  /** The direction across the line at point k, `half` long */
  private across(p: number[][], k: number, half: number): number[] {
    const q = p[Math.max(0, k - 1)], r = p[Math.min(p.length - 1, k + 1)], d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    return [(-(r[1] - q[1]) / d) * half, ((r[0] - q[0]) / d) * half];
  }

  /** A line of one colour with round ends. half: half of its width. */
  line(p: number[][], half: number, u: number) {
    if (p.length === 0) return;
    this.disc(p[0][0], p[0][1], half, half, u);
    if (p.length === 1) return;
    let a = -1, b = -1;
    for (let k = 0; k < p.length; k++) {
      const [nx, ny] = this.across(p, k, half), c = this.corner(p[k][0] + nx, p[k][1] + ny, u), e = this.corner(p[k][0] - nx, p[k][1] - ny, u);
      if (k > 0) this.i.push(a, b, c, b, e, c);
      a = c;
      b = e;
    }
    const z = p[p.length - 1];
    this.disc(z[0], z[1], half, half, u);
  }

  /** A line of wax: its picture lies along the line and begins again after `every` pixels. u: its two edges in the palette. */
  waxLine(p: number[][], half: number, u: number[], every: number) {
    if (p.length < 2) {
      if (p.length === 1) this.disc(p[0][0], p[0][1], half, half, (u[0] + u[1]) / 2);
      return;
    }
    let a = -1, b = -1, w = 0;
    for (let k = 0; k < p.length; k++) {
      const [nx, ny] = this.across(p, k, half), end = k === 0 ? -0.7 : k === p.length - 1 ? 0.7 : 0, x = p[k][0] + ny * end, y = p[k][1] - nx * end; // the ends stand out a little
      if (k > 0) {
        w += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) / every;
        const c = this.corner(x + nx, y + ny, u[0], Math.min(1, w)), e = this.corner(x - nx, y - ny, u[1], Math.min(1, w));
        this.i.push(a, b, c, b, e, c);
        a = c;
        b = e;
        if (w < 1 || k === p.length - 1) continue;
        w = 0;
      }
      a = this.corner(x + nx, y + ny, u[0], 0);
      b = this.corner(x - nx, y - ny, u[1], 0);
    }
  }

  /** The inside of a shape: for every column its upper and its lower end. */
  fill(columns: number[][][], u: number) {
    if (columns.length < 2) return;
    let a = -1, b = -1;
    columns.forEach(([top, low], k) => {
      const c = this.corner(top[0], top[1], u), e = this.corner(low[0], low[1], u);
      if (k > 0) this.i.push(a, b, c, b, e, c);
      a = c;
      b = e;
    });
  }
}
