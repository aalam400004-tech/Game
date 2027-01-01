// World.ts — the city as plain numbers: streets, houses, palms, what can be hit, the smoke and the marks of the tyres. No Lens Studio API here.
// Metres, x east, y north, z up. Corners are given to Lens Studio as x, z, -y.
import { Wall } from "./Drive";
import { AREA, ARENA, ARENAS, HALF, HOUSES, PALMS, ROADS, TOWERS } from "./Roads";

/** Corners and triangles of one mesh. A corner: three places and two of the picture (v = 1 is its top). */
export class Soup {
  v: number[] = [];
  i: number[] = [];
  get count(): number { return this.v.length / 5; }
  clear() { this.v.length = this.i.length = 0; }
  add(x: number, y: number, z: number, u: number, v: number): number { this.v.push(x, z, -y, u, v); return this.count - 1; }
  quad(a: number, b: number, c: number, d: number) { this.i.push(a, b, c, a, c, d); }
  /** Another mesh in it, turned around z, made k times as large and moved */
  join(m: Solid, x: number, y: number, z: number, turn: number, k = 1) {
    const first = this.count, c = Math.cos(turn) * k, s = Math.sin(turn) * k, v = m.v;
    for (let j = 0; j < v.length; j += 5) { const X = v[j], Y = -v[j + 2]; this.v.push(x + X * c - Y * s, z + v[j + 1] * k, -(y + X * s + Y * c), v[j + 3], v[j + 4]); }
    for (let j = 0; j < m.i.length; j++) this.i.push(first + m.i[j]);
  }
}
export interface Solid { v: ArrayLike<number>; i: ArrayLike<number>; }

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Roads are drawn in pieces this long: one picture each */
const PIECE = 24;
/** metres of the six facade pictures: width, height (city.json) */
export const LOOK = [[24, 14], [20, 21], [26, 28], [22, 17], [24, 36], [28, 24]]; // so many metres of a house one facade picture shows
/** The six facades in the picture of the city: left, top, right, bottom, 0..1, y down. And a spot for the roofs. */
export type Cells = number[][];

/** The pictures of a street lie along it, piece after piece */
export function streets(kind: number): Soup {
  const s = new Soup(), w = HALF[kind];
  for (const r of ROADS) {
    if (r[0] !== kind) continue;
    const p: number[][] = [];
    for (let k = 1; k + 3 < r.length; k += 2) { // cut into pieces
      const [ax, ay, bx, by] = [r[k], r[k + 1], r[k + 2], r[k + 3]], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / PIECE));
      for (let j = 0; j < n; j++) p.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
    }
    p.push([r[r.length - 2], r[r.length - 1]]);
    const side = p.map((q, j) => { const a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]; });
    for (let j = 0; j + 1 < p.length; j++) {
      const long = clamp(Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]) / PIECE, 0.1), at = (q: number, t: number, v: number) => s.add(p[q][0] + side[q][0] * t, p[q][1] + side[q][1] * t, 0, t > 0 ? 0 : 1, v);
      s.quad(at(j, 1, 0), at(j, -1, 0), at(j + 1, -1, long), at(j + 1, 1, long));
    }
  }
  return s;
}

/** Plain asphalt where streets meet, and the four places for drifting */
export function plazas(): Soup {
  const s = new Soup(), ends: { [k: string]: number } = {}, tile = 14;
  for (const r of ROADS) for (const k of [1, r.length - 2]) { const key = r[k] + "," + r[k + 1]; ends[key] = Math.max(ends[key] || 0, HALF[r[0]]); }
  for (const key in ends) {
    const [x, y] = key.split(",").map(Number), r = ends[key] * 1.02, m = s.add(x, y, 0, 0.5, 0.5), ring: number[] = [];
    for (let j = 0; j < 14; j++) { const a = (j * Math.PI) / 7; ring.push(s.add(x + r * Math.cos(a), y + r * Math.sin(a), 0, 0.5 + 0.48 * Math.cos(a), 0.5 + 0.48 * Math.sin(a))); }
    ring.forEach((q, j) => s.i.push(m, q, ring[(j + 1) % 14]));
  }
  for (const [x, y] of ARENAS) for (let a = -ARENA / 2; a < ARENA / 2; a += tile) for (let b = -ARENA / 2; b < ARENA / 2; b += tile) flat(s, x + a, y + b, tile, tile);
  return s;
}
function flat(s: Soup, x: number, y: number, w: number, d: number, z = 0, c = [0, 0, 1, 1]) {
  s.quad(s.add(x, y, z, c[0], c[1]), s.add(x + w, y, z, c[2], c[1]), s.add(x + w, y + d, z, c[2], c[3]), s.add(x, y + d, z, c[0], c[3]));
}

/** White circles, parking bays and the yellow and black edge of the places for drifting. Colours of lines.png from the left: white, yellow, black, old tyre marks. */
export function lines(): Soup {
  const s = new Soup(), ink = (k: number) => [(k + 0.5) / 4, 0.5, (k + 0.5) / 4, 0.5], h = ARENA / 2;
  const ring = (x: number, y: number, r: number, w: number, c: number, from = 0, to = 2 * Math.PI) => {
    const n = Math.max(8, Math.round((r * (to - from)) / 1.6)), k = ink(c)[0];
    for (let j = 0, a = -1, b = -1; j <= n; j++) { const t = from + ((to - from) * j) / n, p = s.add(x + (r - w) * Math.cos(t), y + (r - w) * Math.sin(t), 0, k, 0.5), q = s.add(x + (r + w) * Math.cos(t), y + (r + w) * Math.sin(t), 0, k, 0.5); if (j) s.quad(a, b, q, p); a = p; b = q; }
  };
  ARENAS.forEach(([x, y], n) => {
    ring(x, y, 14, 0.13, 0); ring(x, y, 30, 0.13, 0);
    for (let j = 0; j < 7; j++) { const a = j * 2.4 + n, d = 12 + 7 * (j % 4), r = 5 + (j % 3) * 1.6; for (const e of [0, 1.5]) ring(x + d * Math.cos(a), y + d * Math.sin(a), r + e, 0.11, 3, a, a + 4.6); }
    for (const t of [-1, 1]) for (let b = -h + 12; b <= h - 12; b += 3) flat(s, x + (t > 0 ? h - 10 : -h + 2), y + b, 8, 0.12, 0, ink(0));
    for (let b = -h; b < h; b += 2) for (const t of [-1, 1]) { const c = ink(1 + (Math.round((b + h) / 2) % 2)); flat(s, x + b, y + t * h - 0.25, 2, 0.5, 0, c); flat(s, x + t * h - 0.25, y + b, 0.5, 2, 0, c); }
  });
  return s;
}

/** Sand under everything, always around the player: snapped to its own pattern, so it stays still */
export function sand(x: number, y: number, s: Soup) {
  const T = 60, N = 9; s.clear();
  const X = Math.floor(x / T) * T, Y = Math.floor(y / T) * T;
  for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) flat(s, X + a * T, Y + b * T, T, T);
}

export const BLOCK = 300; // houses are drawn by blocks of the map this large
/** All houses by the block they stand in: key "column,row" */
export function houses(cells: Cells, roof: number[]): { [key: string]: Soup } {
  const out: { [key: string]: Soup } = {};
  for (const [x, y, deg, w, d, h, look] of HOUSES) {
    const key = Math.floor(x / BLOCK) + "," + Math.floor(y / BLOCK), s = (out[key] = out[key] || new Soup()), t = (deg * Math.PI) / 180;
    // one of the three pictures that fit this height best; a taller house shows its picture twice, a lower one a part of it
    const storeys = (q: number) => Math.max(1, Math.round(h / LOOK[q][1])), fit = (q: number) => Math.abs(h / storeys(q) / LOOK[q][1] - 1);
    const q = LOOK.map((_, k) => k).sort((a, b) => fit(a) - fit(b))[look % 3], c = cells[q], ny = storeys(q), high = h / ny;
    const at = (a: number, b: number) => [x + a * (w / 2) * Math.cos(t) - b * (d / 2) * Math.sin(t), y + a * (w / 2) * Math.sin(t) + b * (d / 2) * Math.cos(t)];
    const P = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    for (let k = 0; k < 4; k++) { // four walls; the picture is never stretched, a small house shows a part of it
      const A = P[k], B = P[(k + 1) % 4], long = k % 2 ? d : w, nx = Math.max(1, Math.round(long / LOOK[q][0])), u1 = c[0] + (c[2] - c[0]) * Math.min(1, long / nx / LOOK[q][0]), low = 1 - c[3], top = low + (c[3] - c[1]) * Math.min(1, high / LOOK[q][1]);
      const on = (f: number) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = on(i / nx), b = on((i + 1) / nx), z = j * high; s.quad(s.add(a[0], a[1], z, c[0], low), s.add(b[0], b[1], z, u1, low), s.add(b[0], b[1], z + high, u1, top), s.add(a[0], a[1], z + high, c[0], top)); }
    }
    const u = (roof[0] + roof[2]) / 2, v = 1 - (roof[1] + roof[3]) / 2;
    s.quad(...(P.map((p) => s.add(p[0], p[1], h, u, v)) as [number, number, number, number]));
  }
  return out;
}

export const GROVE = 150; // palms by blocks of this size
const grove: { [key: string]: number[][] } = {};
/** every sixth palm is a lamp instead, its arm over the street */
PALMS.forEach((p, i) => { const n = PALMS[i + 1] || p; if (i % 6 === 3) p = [p[0], p[1], Math.atan2(n[1] - p[1], n[0] - p[0])]; const k = Math.floor(p[0] / GROVE) + "," + Math.floor(p[1] / GROVE); (grove[k] = grove[k] || []).push(p); });
export const GROVES = Object.keys(grove);
export function palms(key: string, palm: Solid, lamp: Solid): Soup {
  const s = new Soup();
  for (const [x, y, way] of grove[key]) { if (way !== undefined) { s.join(lamp, x, y, 0, way, 1); continue; } const r = Math.abs(Math.sin(x * 12.9 + y * 78.2)) ; s.join(palm, x, y, 0, r * 6.28, 0.85 + 0.3 * r); }
  return s;
}

// ---------- what can be hit ----------
const CELL = 40;
const walls: { [key: string]: Wall[] } = {};
const keep = (b: Wall) => { const r = Math.hypot(b.w, b.d) / 2; for (let a = Math.floor((b.x - r) / CELL); a <= Math.floor((b.x + r) / CELL); a++) for (let c = Math.floor((b.y - r) / CELL); c <= Math.floor((b.y + r) / CELL); c++) (walls[a + "," + c] = walls[a + "," + c] || []).push(b); };
for (const [x, y, deg, w, d] of HOUSES) keep({ x, y, turn: (deg * Math.PI) / 180, w, d });
for (const [x, y] of PALMS) keep({ x, y, turn: 0, w: 0.5, d: 0.5 });
/** Where the towers touch the ground: Kingdom is turned to face its place for drifting */
const FEET = [[32, 95], [87, 149], [23, 23]];
TOWERS.forEach(([x, y], i) => keep({ x, y, turn: 0, w: FEET[i][0], d: FEET[i][1] }));
/** Everything solid within a few metres */
export function near(x: number, y: number): Wall[] {
  const out: Wall[] = [];
  for (const a of [-4, 4]) for (const b of [-4, 4]) for (const w of walls[Math.floor((x + a) / CELL) + "," + Math.floor((y + b) / CELL)] || []) if (out.indexOf(w) < 0) out.push(w);
  return out;
}
/** true: this place is inside a house or a tower */
export function indoors(x: number, y: number, room = 0.8): boolean {
  for (const w of walls[Math.floor(x / CELL) + "," + Math.floor(y / CELL)] || []) { if (w.w < 2) continue; const c = Math.cos(w.turn), s = Math.sin(w.turn), a = x - w.x, b = y - w.y; if (Math.abs(a * c + b * s) < w.w / 2 + room && Math.abs(b * c - a * s) < w.d / 2 + room) return true; }
  return false;
}
/** Keeps a place inside the map */
export const edge = (x: number, y: number): number[] => [clamp(x, AREA[0] + 30, AREA[2] - 30), clamp(y, AREA[1] + 30, AREA[3] - 30)];

// ---------- the other cars ----------
export interface Driver { x: number; y: number; head: number; speed: number; road: number; at: number; way: number; stop: number; }
const inArena = (x: number, y: number, m = 0) => ARENAS.some(([a, b]) => Math.abs(x - a) < ARENA / 2 + m && Math.abs(y - b) < ARENA / 2 + m);
/** Puts a car on a street between `least` and `most` metres away, or gives false */
export function enter(d: Driver, x: number, y: number, least: number, most: number, rnd: () => number): boolean {
  for (let t = 0; t < 30; t++) {
    const road = Math.floor(rnd() * ROADS.length), r = ROADS[road], k = 1 + 2 * Math.floor(rnd() * ((r.length - 3) / 2)), u = rnd(), X = r[k] + (r[k + 2] - r[k]) * u, Y = r[k + 1] + (r[k + 3] - r[k + 1]) * u, far = Math.hypot(X - x, Y - y);
    if (far < least || far > most || inArena(X, Y, 10)) continue;
    d.road = road; d.way = rnd() < 0.5 ? 1 : -1; d.at = k; d.x = X; d.y = Y; d.speed = 9 + 5 * rnd(); d.stop = 0;
    const a = Math.atan2(r[k + 3] - r[k + 1], r[k + 2] - r[k]); d.head = d.way > 0 ? a : a + Math.PI;
    const o = lane(r[0]); d.x += Math.sin(d.head) * o; d.y -= Math.cos(d.head) * o;
    return true;
  }
  return false;
}
/** They drive on the right, as in Riyadh */
const lane = (kind: number) => (kind === 3 ? 11 : 5);
/** false: its street has ended */
export function drive(d: Driver, dt: number): boolean {
  if (d.stop > 0) { d.stop -= dt; return true; }
  const r = ROADS[d.road], to = d.way > 0 ? d.at + 2 : d.at, o = lane(r[0]), a = [r[d.at], r[d.at + 1]], b = [r[d.at + 2], r[d.at + 3]], t = Math.atan2(b[1] - a[1], b[0] - a[0]) + (d.way > 0 ? 0 : Math.PI);
  const gx = r[to] + Math.sin(t) * o, gy = r[to + 1] - Math.cos(t) * o, left = (gx - d.x) * Math.cos(t) + (gy - d.y) * Math.sin(t);
  if (left < 3) { d.at += 2 * d.way; if (d.at < 1 || d.at + 3 >= r.length + 0) { d.at -= 2 * d.way; return false; } return true; }
  let turn = Math.atan2(gy - d.y, gx - d.x) - d.head; turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
  d.head += clamp(turn, -1.2 * dt, 1.2 * dt);
  d.x += Math.cos(d.head) * d.speed * dt; d.y += Math.sin(d.head) * d.speed * dt;
  return !inArena(d.x, d.y, 2);
}

// ---------- marks and smoke ----------
/** Black marks of the two rear wheels: the newest pieces replace the oldest */
export class Marks {
  private p: number[][] = []; // x, y of both edges of both wheels; on
  private last: number[] = null;
  constructor(private most: number) { }
  clear() { this.p = []; this.last = null; }
  get some(): boolean { return this.p.length > 1; }
  /** on: the wheels slide now. true: something new to draw */
  step(x: number, y: number, head: number, wide: number, back: number, on: boolean): boolean {
    if (!on) { if (!this.last) return false; this.last = null; this.p.push(null); return false; }
    if (this.last && Math.hypot(x - this.last[0], y - this.last[1]) < 0.7) return false;
    this.last = [x, y];
    const c = Math.cos(head), s = Math.sin(head), q: number[] = [];
    for (const t of [1, -1]) for (const e of [0.13, -0.13]) q.push(x - back * c - (t * wide + e) * s, y - back * s + (t * wide + e) * c);
    this.p.push(q);
    while (this.p.length > this.most) this.p.shift();
    return true;
  }
  draw(s: Soup) {
    s.clear();
    for (let k = 1; k < this.p.length; k++) {
      const a = this.p[k - 1], b = this.p[k];
      if (!a || !b) continue;
      for (const w of [0, 4]) s.quad(s.add(a[w], a[w + 1], 0, 0, 0.5), s.add(a[w + 2], a[w + 3], 0, 1, 0.5), s.add(b[w + 2], b[w + 3], 0, 1, 0.5), s.add(b[w], b[w + 1], 0, 0, 0.5));
    }
  }
}
interface Puff { x: number; y: number; z: number; vx: number; vy: number; t: number; life: number; r: number; spin: number; }
/** Smoke of the tyres. smoke.png has four pictures side by side, from thick to nearly gone. */
export class Smoke {
  puffs: Puff[] = [];
  private due = 0;
  constructor(private most: number, private rnd: () => number) { }
  step(dt: number, x: number, y: number, head: number, wide: number, back: number, vx: number, vy: number, thick: number) {
    for (const p of this.puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += 0.9 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; }
    this.puffs = this.puffs.filter((p) => p.t < p.life);
    this.due += thick * 20 * dt;
    for (; this.due >= 1; this.due--) {
      const t = this.rnd() < 0.5 ? 1 : -1, c = Math.cos(head), s = Math.sin(head), R = () => this.rnd() - 0.5;
      if (this.puffs.length >= this.most) this.puffs.shift();
      this.puffs.push({ x: x - back * c - t * wide * s + R() * 0.5, y: y - back * s + t * wide * c + R() * 0.5, z: 0.35, vx: vx * 0.45 - c * 2.6 + R() * 2, vy: vy * 0.45 - s * 2.6 + R() * 2, t: 0, life: 0.8 + this.rnd() * 0.7, r: 0.42 + this.rnd() * 0.35, spin: this.rnd() * 6.28 });
    }
  }
  /** look: the way the camera looks. The farthest puff first. */
  draw(s: Soup, look: number, cx: number, cy: number) {
    s.clear();
    const c = Math.cos(look), n = Math.sin(look), far = (p: Puff) => (p.x - cx) * c + (p.y - cy) * n;
    for (const p of this.puffs.slice().sort((a, b) => far(b) - far(a))) {
      const close = far(p);
      if (close < 3.6) continue; // never a white screen
      const u = p.t / p.life, r = p.r * (1 + 2.5 * Math.sqrt(u)), k = Math.min(3, Math.max(Math.floor(u * 4), close < 5 ? 3 : close < 6.3 ? 2 : 0)), a = p.spin + u * 0.8, C = Math.cos(a) * r, S = Math.sin(a) * r, z = p.z + r * 0.55;
      const at = (e: number, f: number) => { const X = e * C - f * S, Z = e * S + f * C; return s.add(p.x + n * X, p.y - c * X, z + Z, (k + 0.5 + e * 0.48) / 4, 0.5 + f * 0.48); };
      s.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
    }
  }
}

/** The lines of the small round map around the player, cut at its edge. Places in pixels from its middle, north up. */
export function small(x: number, y: number, r: number, k: number, kind: number): number[][] {
  const out: number[][] = [];
  for (const q of ROADS) {
    if ((q[0] === 3) !== (kind === 3)) continue;
    for (let j = 1; j + 3 < q.length; j += 2) {
      const ax = (q[j] - x) * k, ay = (y - q[j + 1]) * k, dx = (q[j + 2] - q[j]) * k, dy = (q[j + 1] - q[j + 3]) * k, A = dx * dx + dy * dy, B = ax * dx + ay * dy, D = B * B - A * (ax * ax + ay * ay - r * r);
      if (A < 1e-9 || D <= 0) continue;
      const e = Math.sqrt(D), t0 = clamp((-B - e) / A), t1 = clamp((-B + e) / A);
      if (t1 > t0) out.push([ax + dx * t0, ay + dy * t0, ax + dx * t1, ay + dy * t1]);
    }
  }
  return out;
}
