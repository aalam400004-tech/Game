// Ink.ts — the pen: a coloured line with a white edge, painted into plain pixels while the finger moves. No Lens Studio API here.
// Pixels: row 0 at the bottom, like Texture pixels. Points given to it: x to the right, y DOWN from the top.

const PIECE = 10; // a curve is painted in pieces of about this many pixels

export class Ink {
  readonly px: Uint8Array; // RGBA. White everywhere at the start, so the edges never look grey
  /** Painted pixels since clear(), to know if anything is there. */
  empty = true;
  private under: Uint8Array; // the colour below the stroke that is being painted
  private cover: Uint8Array; // how much this stroke covers the pixel
  private owner: Uint16Array; // the last stroke that painted the pixel
  private stroke = 0;
  private dirty = [0, 0, 0, 0]; // [x0, y0, x1, y1), rows from the bottom
  private color = [0, 0, 0];
  private last: number[] = null; // the last point of the finger
  private mid: number[] = null; // the line is painted up to here

  /** half, edge: half of the width of the colour, and of the white around it, in pixels. */
  constructor(readonly w: number, readonly h: number, private half: number, private edge: number) {
    this.px = new Uint8Array(w * h * 4);
    this.under = new Uint8Array(w * h * 3);
    this.cover = new Uint8Array(w * h);
    this.owner = new Uint16Array(w * h);
    this.clear();
  }

  clear() {
    this.px.fill(255);
    for (let i = 3; i < this.px.length; i += 4) this.px[i] = 0;
    this.owner.fill(0);
    this.stroke = 0;
    this.empty = true;
    this.last = this.mid = null;
    this.dirty = [0, 0, this.w, this.h];
  }

  /** Is there ink at this pixel? y from the top. */
  filled(x: number, y: number): boolean {
    return this.px[((this.h - 1 - y) * this.w + x) * 4 + 3] > 127;
  }

  down(x: number, y: number, color: number[]) {
    this.stroke++;
    this.color = color;
    this.last = this.mid = [x, y];
    this.line(x, y, x, y);
  }

  /** The finger is here now. The line follows it as a smooth curve through the middles of its steps. */
  move(x: number, y: number) {
    if (!this.last) return;
    const [cx, cy] = this.last, [ax, ay] = this.mid, bx = (cx + x) / 2, by = (cy + y) / 2;
    if (Math.hypot(x - cx, y - cy) < 1) return;
    const n = Math.max(1, Math.ceil((Math.hypot(cx - ax, cy - ay) + Math.hypot(bx - cx, by - cy)) / PIECE));
    let px = ax, py = ay;
    for (let i = 1; i <= n; i++) {
      const t = i / n, s = 1 - t, qx = s * s * ax + 2 * s * t * cx + t * t * bx, qy = s * s * ay + 2 * s * t * cy + t * t * by;
      this.line(px, py, qx, qy);
      px = qx;
      py = qy;
    }
    this.last = [x, y];
    this.mid = [bx, by];
  }

  up() {
    if (this.last) this.line(this.mid[0], this.mid[1], this.last[0], this.last[1]);
    this.last = this.mid = null;
  }

  /** White never covers a colour; a new colour covers the old one. */
  private line(ax: number, ay: number, bx: number, by: number) {
    ay = this.h - ay;
    by = this.h - by;
    const { w, h, px, under, cover, owner, half, edge, stroke } = this, R = edge + 1, [r, g, b] = this.color;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(w, Math.ceil(Math.max(ax, bx) + R));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - R)), y1 = Math.min(h, Math.ceil(Math.max(ay, by) + R));
    if (x1 <= x0 || y1 <= y0) return;
    this.empty = false;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, far = (edge + 0.5) * (edge + 0.5);
    for (let y = y0; y < y1; y++) {
      const qy = y + 0.5 - ay;
      for (let x = x0, i = y * w + x0; x < x1; x++, i++) {
        const qx = x + 0.5 - ax;
        let t = l2 > 0 ? (qx * dx + qy * dy) / l2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = qx - dx * t, ey = qy - dy * t, d2 = ex * ex + ey * ey;
        if (d2 >= far) continue;
        const d = Math.sqrt(d2), k = i * 4, a = edge + 0.5 - d, c = half + 0.5 - d;
        const alpha = a >= 1 ? 255 : Math.round(a * 255);
        if (alpha > px[k + 3]) px[k + 3] = alpha;
        if (c <= 0) continue;
        const v = c >= 1 ? 255 : Math.round(c * 255), u = i * 3;
        if (owner[i] !== stroke) {
          owner[i] = stroke;
          cover[i] = 0;
          under[u] = px[k];
          under[u + 1] = px[k + 1];
          under[u + 2] = px[k + 2];
        }
        if (v <= cover[i]) continue;
        cover[i] = v;
        const m = v / 255;
        px[k] = under[u] + (r - under[u]) * m;
        px[k + 1] = under[u + 1] + (g - under[u + 1]) * m;
        px[k + 2] = under[u + 2] + (b - under[u + 2]) * m;
      }
    }
    const d = this.dirty;
    this.dirty = d[2] <= d[0] ? [x0, y0, x1, y1] : [Math.min(d[0], x0), Math.min(d[1], y0), Math.max(d[2], x1), Math.max(d[3], y1)];
  }

  /** The changed part as its own pixels, or null. */
  take(): { x: number; y: number; w: number; h: number; px: Uint8Array } | null {
    const [x0, y0, x1, y1] = this.dirty, w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return null;
    this.dirty = [0, 0, 0, 0];
    if (w === this.w && h === this.h) return { x: 0, y: 0, w, h, px: this.px };
    const px = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const from = ((y0 + y) * this.w + x0) * 4;
      px.set(this.px.subarray(from, from + w * 4), y * w * 4);
    }
    return { x: x0, y: y0, w, h, px };
  }
}
