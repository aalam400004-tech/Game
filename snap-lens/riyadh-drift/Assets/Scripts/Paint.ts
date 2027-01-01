// Paint.ts — another paint on a car, with the same light and shade, as in tools/car/photo.py (recolour). Plain pixels, no Lens Studio API here.
const LIN = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
const SRGB = Array.from({ length: 2049 }, (_, i) => { const c = i / 2048; return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); });
const srgb = (c: number) => SRGB[c <= 0 ? 0 : c >= 1 ? 2048 : Math.round(c * 2048)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** px, mask: RGBA of the same size; the mask is white (its red) where there is paint. Gives new pixels. */
export function repaint(px: Uint8Array, mask: Uint8Array, color: string): Uint8Array {
  const out = px.slice(), want = hex(color).map((c) => LIN[c]), count = [0, 1, 2, 3].map(() => new Uint32Array(1025)); let all = 0;
  const light = (i: number) => LIN[px[i]] * 0.2126 + LIN[px[i + 1]] * 0.7152 + LIN[px[i + 2]] * 0.0722;
  for (let i = 0; i < px.length; i += 4) if (mask[i] > 204) { all++; count[0][Math.round(light(i) * 1024)]++; for (const c of [0, 1, 2]) count[c + 1][Math.round(LIN[px[i + c]] * 1024)]++; }
  if (!all) return out;
  const middle = (h: Uint32Array) => { let n = 0; for (let k = 0; k <= 1024; k++) if ((n += h[k]) >= all / 2) return Math.max(k, 1) / 1024; return 1; };
  const ref = middle(count[0]), old = Math.min(middle(count[1]), middle(count[2]), middle(count[3])), ny = want[0] * 0.2126 + want[1] * 0.7152 + want[2] * 0.0722;
  let g = clamp(0.95 - (0.22 * Math.log(Math.max(ny, 0.02) / ref)) / Math.LN10, 0.45, 1.1);
  if (ny > 0.5 && ref < 0.3) g = Math.min(g, 0.34);
  const table = Array.from({ length: 1025 }, (_, k) => { const r = Math.pow(clamp(k / 1024 / ref, 0.03, 6), g); return ny > 0.5 ? (r > 1 ? 1 + (r - 1) * 0.12 : r) * 0.86 : r > 1 ? 1 + (r - 1) * 0.6 : r; });
  for (let i = 0; i < px.length; i += 4) {
    const m = mask[i] / 255;
    if (m < 0.02) continue;
    const Y = light(i), r = table[Math.round(Y * 1024)], add = (ny < 0.03 ? 0.012 * Math.pow(clamp(Y / ref, 0, 3), 1.5) : 0) + (ref < 0.35 ? 0.35 * clamp(Math.min(LIN[px[i]], LIN[px[i + 1]], LIN[px[i + 2]]) - old, 0, 1) : 0);
    for (let c = 0; c < 3; c++) out[i + c] = srgb(LIN[px[i + c]] * (1 - m) + (want[c] * r + add) * m);
  }
  return out;
}

/** A smaller mask at the size of its picture: its red in every pixel */
export function stretch(m: { w: number; h: number; px: Uint8Array }, w: number, h: number): Uint8Array {
  if (m.w === w && m.h === h) return m.px;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = clamp(((y + 0.5) * m.h) / h - 0.5, 0, m.h - 1), y0 = Math.floor(v), y1 = Math.min(m.h - 1, y0 + 1), b = v - y0;
    for (let x = 0; x < w; x++) {
      const u = clamp(((x + 0.5) * m.w) / w - 0.5, 0, m.w - 1), x0 = Math.floor(u), x1 = Math.min(m.w - 1, x0 + 1), a = u - x0, P = (X: number, Y: number) => m.px[(Y * m.w + X) * 4];
      out[(y * w + x) * 4] = (P(x0, y0) * (1 - a) + P(x1, y0) * a) * (1 - b) + (P(x0, y1) * (1 - a) + P(x1, y1) * a) * b;
    }
  }
  return out;
}
