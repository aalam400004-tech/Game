// World.ts — the city as plain numbers: wide straight streets, shops on both sides, what can be hit, the smoke and the marks of the tyres. No Lens Studio API here.
// Metres, x east, y north, z up. Corners are given to Lens Studio as x, z, -y.
// The streets keep the names and the order of the real ones in Riyadh; they are straight and nearer to each other, to be good for drifting.
import { Wall } from "./Drive";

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

/** Streets from south to north and from west to east: where their middle lies */
export const ACROSS = [0, 400, 800, 1200, 1600]; // Makkah Road, Tahlia, Oruba, King Abdullah, Northern Ring
export const ALONG = [-320, 0, 300]; // Takhassusi, King Fahd, Olaya
/** From the middle of a street: the asphalt ends (4 lanes on each side), the walk with the palms, the parking, the walk of the shops, the shops. The numbers of tools/play.py, the pictures that were agreed on. */
export const SIDE = { road: 17, walk: 19.5, park: 27, shops: 29.5 };
const LANE = 4.25, KERB = 0.17, WALK = SIDE.walk - SIDE.road, PARK = SIDE.park - SIDE.road, DEEP = SIDE.shops - SIDE.road, HOUSE = 16.5;
const W = ACROSS.length, H = ALONG.length;
const AREA = [ALONG[0], ACROSS[0], ALONG[H - 1], ACROSS[W - 1]];

// ---------- the pictures: tools/pack_art.py puts the parts at these places ----------
type Cell = number[]; // u0, v0, u1, v1; v = 1 is the top
const cell = (x: number, y: number, w: number, h: number, W: number, H: number, e = 1.5): Cell => [(x + e) / W, 1 - (y + h - e) / H, (x + w - e) / W, 1 - (y + e) / H];
const F = (x: number, y: number, w: number, h: number, e = 1.5) => cell(x, y, w, h, 2048, 1024, e), T = (x: number, y: number, w: number, h: number, e = 1.5) => cell(x, y, w, h, 2048, 2048, e);
/** floor.png: everything flat on the street */
const FLOOR = { walk: F(0, 0, 512, 1024, 4), kerb: F(512, 0, 512, 64, 3), white: F(520, 100, 80, 56, 8), yellow: F(616, 100, 80, 56, 8), shade: F(512, 192, 256, 384), old: F(800, 192, 128, 512, 2), crack: [0, 1, 2, 3].map((q) => F(1024 + (q % 2) * 512, Math.floor(q / 2) * 512, 512, 512, 2)) };
/** town.png: everything that stands, except the palms and the cars */
const flatten = (c: Cell): Cell => { const u = (c[0] + c[2]) / 2, v = (c[1] + c[3]) / 2; return [u, v, u, v]; };
const swatch = (k: number) => flatten(T(k * 96, 1952, 96, 96));
const TOWN = { shop: [0, 1, 2, 3].map((k) => T(0, k * 400, 1024, 400)), office: [0, 1, 2].map((k) => T(1024, k * 682, 682, 682)), wall: T(1712, 0, 336, 672, 4), sign: [0, 1, 2, 3, 4, 5].map((k) => T((k % 3) * 341, 1604 + Math.floor(k / 3) * 171, 341, 171)), pole: swatch(0), bulb: swatch(1), black: swatch(2), red: swatch(3), amber: swatch(4), green: swatch(5), post: swatch(6), cars: [7, 8, 9].map(swatch) };

// ---------- the sides of the streets ----------
/** One side of a street. x, y: its middle where the asphalt ends; turn: 0 looks south, a quarter more looks east ... a runs along it, b goes from the kerb to the shops */
export interface Face { x: number; y: number; turn: number; long: number; /** shops go on around the corner */ inside: boolean; seed: number; sign: number; }
export const FACES: Face[] = [];
/** One stretch of a street between two crossings */
export interface Stretch { x: number; y: number; turn: number; long: number; seed: number; }
export const STRETCHES: Stretch[] = [];
interface Frame { x: number; y: number; turn: number; }
/** a along, b across -> x, y */
export const place = (f: Frame, a: number, b: number): number[] => { const c = Math.cos(f.turn), n = Math.sin(f.turn); return [f.x + a * c - b * n, f.y + a * n + b * c]; };
const dice = (seed: number) => { let s = (seed * 7919 + 13) % 2147483647; for (let i = 0; i < 3; i++) s = (s * 48271) % 2147483647; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const Q = Math.PI / 2;
{
  let n = 1;
  for (const x of ALONG) for (let j = 0; j + 1 < W; j++) STRETCHES.push({ x, y: (ACROSS[j] + ACROSS[j + 1]) / 2, turn: Q, long: ACROSS[j + 1] - ACROSS[j] - 2 * SIDE.road, seed: n++ });
  for (const y of ACROSS) for (let i = 0; i + 1 < H; i++) STRETCHES.push({ x: (ALONG[i] + ALONG[i + 1]) / 2, y, turn: 0, long: ALONG[i + 1] - ALONG[i] - 2 * SIDE.road, seed: n++ });
  const R = SIDE.road, add = (x: number, y: number, k: number, long: number, inside: boolean, sign = -1) => FACES.push({ x, y, turn: k * Q, long, inside, seed: n++, sign });
  // who has the shops on the right drives to the smaller a: k = 0 to the west, 1 to the south, 2 to the east, 3 to the north
  for (let i = 0; i + 1 < H; i++) for (let j = 0; j + 1 < W; j++) {
    const x0 = ALONG[i] + R, x1 = ALONG[i + 1] - R, y0 = ACROSS[j] + R, y1 = ACROSS[j + 1] - R, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    add(x, y0, 0, x1 - x0, false, i === 1 ? 0 : -1); add(x1, y, 1, y1 - y0, false, 4); add(x, y1, 2, x1 - x0, false, i === 0 ? 1 : -1); add(x0, y, 3, y1 - y0, false, i === 1 ? [0, 2, 1, 2][j] : [3, 2, 5, 2][j]);
  }
  // around the map the shops have no gap: nobody drives out
  for (let j = 0; j + 1 < W; j++) { const lo = ACROSS[j] - (j ? 0 : R), hi = ACROSS[j + 1] + (j + 2 < W ? 0 : R); add(AREA[0] - R, (lo + hi) / 2, 1, hi - lo, true, j ? 4 : -1); add(AREA[2] + R, (lo + hi) / 2, 3, hi - lo, true, j < W - 2 ? [5, 2, 5, 2][j] : -1); }
  for (let i = 0; i + 1 < H; i++) { const lo = ALONG[i] - (i ? 0 : R), hi = ALONG[i + 1] + (i + 2 < H ? 0 : R); add((lo + hi) / 2, AREA[1] - R, 2, hi - lo, true); add((lo + hi) / 2, AREA[3] + R, 0, hi - lo, true); }
}

// ---------- what lies flat ----------
/** A flat rectangle; b goes with the width of its picture */
function slab(s: Soup, f: Frame, a0: number, a1: number, b0: number, b1: number, z: number, c: Cell) {
  const p = (a: number, b: number, u: number, v: number) => { const [x, y] = place(f, a, b); return s.add(x, y, z, u, v); };
  s.quad(p(a0, b0, c[0], c[1]), p(a0, b1, c[2], c[1]), p(a1, b1, c[2], c[3]), p(a1, b0, c[0], c[3]));
}
/** Cuts a long way into pieces of about `step` */
function pieces(a: number, b: number, step: number, each: (a0: number, a1: number) => void) { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i < n; i++) each(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n); }

/** Asphalt around the player: tiles of 10 m that stay where they are */
export function asphalt(x: number, y: number, s: Soup) {
  const T = 10, N = 12, X = Math.floor(x / T), Y = Math.floor(y / T), flat = (x0: number, y0: number, w: number, d: number, c: Cell) => s.quad(s.add(x0, y0, 0, c[0], c[1]), s.add(x0 + w, y0, 0, c[2], c[1]), s.add(x0 + w, y0 + d, 0, c[2], c[3]), s.add(x0, y0 + d, 0, c[0], c[3]));
  s.clear();
  const R = 1500, r = N * T, c = [0, 0, 0.06, 0.06]; // further away the picture is only a grey
  flat(X * T - R, Y * T - R, 2 * R, R - r, c); flat(X * T - R, Y * T + r + T, 2 * R, R - r, c); flat(X * T - R, Y * T - r, R - r, 2 * r + T, c); flat(X * T + r + T, Y * T - r, R - r, 2 * r + T, c);
  for (let a = X - N; a <= X + N; a++) for (let b = Y - N; b <= Y + N; b++) flat(a * T, b * T, T, T, [0, 0, 1, 1]);
}

/** Old marks, cracks, two yellow lines in the middle, white dashes, where people cross */
export function lines(q: Stretch): Soup {
  const s = new Soup(), h = q.long / 2, rnd = dice(q.seed), L = FLOOR;
  for (let i = 0; i < 12; i++) { const b = -13 + 26 * rnd(), a = -h + (q.long - 30) * rnd(), c = (rnd() - 0.5) * 0.06; for (const d of [0, 1.55]) for (let t = 0; t < 26; t += 2) { const at = b + d + (c * t * t) / 9, f: Frame = { x: 0, y: 0, turn: q.turn }; [f.x, f.y] = place(q, a + t, at); slab(s, f, 0, 2, -0.12, 0.12, 0, L.old); } }
  const n = Math.round(q.long / 8);
  for (let i = 0; i < n; i++) { const kind = [0, 1, 2, 3, 0, 1][i % 6], k = 4.5 + 3.5 * rnd(), f: Frame = { x: 0, y: 0, turn: kind < 3 ? rnd() * 6.28 : q.turn }; [f.x, f.y] = place(q, -h + ((i + rnd()) * q.long) / n, -15 + 30 * rnd()); slab(s, f, -k / 2, k / 2, -k / 2, k / 2, 0, L.crack[kind]); }
  for (const t of [-1, 1]) {
    slab(s, q, -h - 2, h + 2, t * 0.22 - 0.075, t * 0.22 + 0.075, 0, L.yellow);
    slab(s, q, -h, h, t * 16.55 - 0.07, t * 16.55 + 0.07, 0, L.white);
    for (const k of [1, 2, 3]) for (let a = -h + 3; a + 3 < h - 2; a += 9) slab(s, q, a, a + 3, t * k * LANE - 0.075, t * k * LANE + 0.075, 0, L.white);
    for (let b = -16; b < 16; b++) slab(s, q, t * (h + 1) - 1.4, t * (h + 1) + 1.4, b, b + 0.5, 0, L.white);
  }
  return s;
}

/** Everything that stands along one side: palms, lamps, cars. Made when it is needed. */
export interface Row { palms: number[][]; lamps: number[]; cars: number[][]; shops: { a0: number; a1: number; kind: number }[]; }
const rows: Row[] = [];
export function row(i: number): Row {
  if (rows[i]) return rows[i];
  const f = FACES[i], r: Row = { palms: [], lamps: [], cars: [], shops: [] }, rnd = dice(f.seed), h = f.long / 2, room = f.inside ? h + DEEP : h - DEEP, gap = (a: number) => f.inside && crossing(f, a);
  for (let a = -h + 6; a < h - 5; a += 12) if (!gap(a)) { const [x, y] = place(f, a + (rnd() - 0.5) * 1.6, 1.3); r.palms.push([x, y, 0.92 + 0.28 * rnd(), rnd() < 0.5 ? 1 : 0]); }
  for (let a = -h + 12; a < h - 8; a += 36) if (!gap(a)) r.lamps.push(a);
  // the cars stand close in groups; the openings between the groups are wide, so that a car that gets in can turn and come out
  for (let a = -h + DEEP + 2.8 + 2.8 * Math.floor(rnd() * 5); a < h - DEEP - 2; a += 2.8 * (5 + Math.floor(rnd() * 4))) for (const n = 3 + Math.floor(rnd() * 5), from = a; a < from + 2.8 * n - 0.1 && a < h - DEEP - 2; a += 2.8) r.cars.push([a, Math.floor(rnd() * 8)]);
  const n = Math.max(1, Math.round((2 * room) / 24)), w = (2 * room) / n; let k = Math.floor(rnd() * 4);
  for (let q = 0; q < n; q++, k++) r.shops.push({ a0: -room + q * w, a1: -room + (q + 1) * w, kind: k % 5 === 3 ? 4 + (k % 3) : k % 4 });
  return (rows[i] = r);
}
/** A long side without a gap: here a street comes to it */
function crossing(f: Frame, a: number): boolean { const [x, y] = place(f, a, 0), up = Math.abs(Math.sin(f.turn)) > 0.5; return (up ? ACROSS : ALONG).some((v) => Math.abs((up ? y : x) - v) < SIDE.road + 1); }

/** The walks with their kerbs, the lines of the parking, the shade of the palms */
export function walks(i: number): Soup {
  const s = new Soup(), f = FACES[i], h = f.long / 2, L = FLOOR, top = L.kerb[3] - (L.kerb[3] - L.kerb[1]) * 0.2;
  const kerb = (a0: number, a1: number, b: number) => pieces(a0, a1, 8, (p, q) => {
    const at = (a: number, d: number, z: number, u: number, v: number) => { const [x, y] = place(f, a, b + d); return s.add(x, y, z, u, v); };
    s.quad(at(p, 0, 0, L.kerb[0], L.kerb[1]), at(q, 0, 0, L.kerb[2], L.kerb[1]), at(q, 0, KERB, L.kerb[2], top), at(p, 0, KERB, L.kerb[0], top));
    s.quad(at(p, 0, KERB, L.kerb[0], top), at(q, 0, KERB, L.kerb[2], top), at(q, 0.18, KERB, L.kerb[2], L.kerb[3]), at(p, 0.18, KERB, L.kerb[0], L.kerb[3]));
  });
  const inner = f.inside ? h + DEEP : h - PARK, walk = (a0: number, a1: number, b: number) => { pieces(a0, a1, 5, (p, q) => slab(s, f, p, q, b, b + WALK, KERB, L.walk)); kerb(a0, a1, b); };
  walk(-inner, inner, PARK); walk(-h, h, 0);
  if (!f.inside) for (const t of [-1, 1]) { slab(s, f, t > 0 ? h - WALK : -h, t > 0 ? h : -h + WALK, WALK, PARK, KERB, L.walk); } // around the corner
  for (let a = -h + DEEP + 1.4; a < h - DEEP; a += 2.8) slab(s, f, a - 0.055, a + 0.055, 4.8, 9.9, 0, L.white);
  for (const p of row(i).palms) slab(s, { x: p[0] + 2.9, y: p[1] + 4.1, turn: (52 * Math.PI) / 180 }, -4.5 * p[2], 4.5 * p[2], 3 * p[2], -3 * p[2], 0, L.shade);
  return s;
}

// ---------- what stands ----------
/** A box without a floor, all sides in one picture */
function box(s: Soup, f: Frame, a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, c: Cell) {
  const P = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => place(f, a, b)), up = (k: number, z: number, u: number, v: number) => s.add(P[k][0], P[k][1], z, u, v);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.quad(up(k, z0, c[0], c[1]), up(n, z0, c[2], c[1]), up(n, z1, c[2], c[3]), up(k, z1, c[0], c[3])); }
  s.quad(up(0, z1, c[0], c[1]), up(1, z1, c[2], c[1]), up(2, z1, c[2], c[3]), up(3, z1, c[0], c[3]));
}
/** A standing picture from a0 to a1; seen from the side where a0 is on the left */
function board(s: Soup, f: Frame, a0: number, b0: number, a1: number, b1: number, z0: number, z1: number, c: Cell) {
  const p = place(f, a0, b0), q = place(f, a1, b1);
  s.quad(s.add(p[0], p[1], z0, c[0], c[1]), s.add(q[0], q[1], z0, c[2], c[1]), s.add(q[0], q[1], z1, c[2], c[3]), s.add(p[0], p[1], z1, c[0], c[3]));
}
/** The shops of one side with the lamps, the lights, the blue sign, and a plain shape for every car that stands there (from near the real one covers it) */
export function town(i: number): Soup {
  const s = new Soup(), f = FACES[i], r = row(i), h = f.long / 2, K = TOWN;
  r.shops.forEach((q, n) => {
    const high = q.kind < 4 ? 10 : 24, c = q.kind < 4 ? K.shop[q.kind] : K.office[q.kind - 4], beside = [r.shops[n - 1], r.shops[n + 1]];
    board(s, f, q.a0, DEEP, q.a1, DEEP, KERB, high, c);
    [q.a0, q.a1].forEach((edge, e) => { const a = beside[e] ? edge : edge + (e ? -0.3 : 0.3); /* behind the shops of the other street */ if (!beside[e] || (high > 10 && beside[e].kind < 4)) { const end = !beside[e] && high > 10; board(s, f, a, e ? DEEP : DEEP + HOUSE, a, e ? DEEP + HOUSE : DEEP, KERB, high, end ? [c[0], c[1], c[0] + (c[2] - c[0]) * 0.68, c[3]] : K.wall); } });
  });
  for (const a of r.lamps) { box(s, f, a - 0.09, a + 0.09, 0.62, 0.8, 0, 10.4, K.pole); box(s, f, a - 0.06, a + 0.06, -1.9, 0.7, 10.35, 10.5, K.pole); box(s, f, a - 0.18, a + 0.18, -2.5, -1.5, 10.3, 10.42, K.bulb); }
  if (!f.inside) for (const t of [-1, 1]) { // the lights at both ends, for those who come over the crossing
    const a = t * (h - 2); box(s, f, a - 0.14, a + 0.14, 0.76, 1.04, 0, 7.1, K.post); box(s, f, a - 0.09, a + 0.09, -11.4, 0.9, 6.5, 6.68, K.post);
    for (const d of [3.4, 7.1, 10.8]) { box(s, f, a + t * 0.05 - 0.15, a + t * 0.05 + 0.15, -d - 0.23, -d + 0.23, 5.95, 7.35, K.black); [K.red, K.amber, K.green].forEach((c, n) => { const z = 7.1 - n * 0.44, e = a + t * 0.22; board(s, f, e, -d - 0.15, e, -d + 0.15, z - 0.15, z + 0.15, c); }); }
  }
  if (f.sign >= 0) { const a = -h + 45; box(s, f, a - 0.28, a - 0.02, 0.78, 1.04, 0, 8.7, K.pole); for (const z of [6.4, 8.1]) box(s, f, a - 0.22, a - 0.08, -5.4, 0.9, z, z + 0.14, K.pole); board(s, f, a, -6.4, a, -0.8, 5.9, 8.7, K.sign[f.sign]); board(s, f, a - 0.01, -0.8, a - 0.01, -6.4, 5.9, 8.7, K.pole); }
  const b = (SIDE.walk + SIDE.park) / 2 - SIDE.road;
  for (const [a, kind] of r.cars) { const c = K.cars[[0, 1, 2, 0, 1, 2, 0, 2][kind]]; box(s, f, a - 0.74, a + 0.74, b - 1.9, b + 1.9, 0.35, 0.82, c); if (kind !== 4) board(s, f, a - 0.6, b - 0.2, a + 0.6, b - 0.2, 0.82, 1.28, K.black); }
  return s;
}
/** The cars that stand, in groups of about 90 m. kind: which car in which paint */
export interface Group { x: number; y: number; cars: number[][]; }
export const GROUPS: Group[] = [];
const PAINTED = ["camry", "elantra", "accord", "cruiser", "shas"];
export const KINDS = ["camry", "elantra", "accord", "cruiser", "shas", "camry", "cruiser", "elantra"].map((n) => PAINTED.indexOf(n));
FACES.forEach((f, i) => {
  const n = Math.max(1, Math.round(f.long / 90)), g: Group[] = [], b = (SIDE.walk + SIDE.park) / 2 - SIDE.road;
  for (let k = 0; k < n; k++) { const [x, y] = place(f, (-0.5 + (k + 0.5) / n) * f.long, b); g.push({ x, y, cars: [] }); }
  for (const [a, kind] of row(i).cars) { const [x, y] = place(f, a, b); g[Math.min(n - 1, Math.floor((a / f.long + 0.5) * n))].cars.push([x, y, f.turn + Q, kind]); } // the nose to the shops
  for (const q of g) if (q.cars.length) GROUPS.push(q);
});
export function standing(g: Group, part: (kind: number) => Solid): Soup { const s = new Soup(); for (const [x, y, turn, kind] of g.cars) s.join(part(kind), x, y, 0, turn); return s; }

/** Pictures that always look at the camera, the farthest first: the palms */
const PALMS: { [key: string]: number[][] } = {};
const CELL = 40, key = (x: number, y: number) => Math.floor(x / CELL) + "," + Math.floor(y / CELL);
FACES.forEach((_, i) => row(i).palms.forEach((p) => (PALMS[key(p[0], p[1])] = PALMS[key(p[0], p[1])] || []).push(p)));
export function palms(s: Soup, look: number, cx: number, cy: number, far: number) {
  s.clear();
  const c = Math.cos(look), n = Math.sin(look), all: [number, number[]][] = [], X = Math.floor(cx / CELL), Y = Math.floor(cy / CELL), N = Math.ceil(far / CELL);
  for (let a = X - N; a <= X + N; a++) for (let b = Y - N; b <= Y + N; b++) { const q = PALMS[a + "," + b]; if (q) for (const p of q) { const dx = p[0] - cx, dy = p[1] - cy, ahead = dx * c + dy * n; if (ahead > 4.5 && ahead < far && Math.abs(dy * c - dx * n) < ahead * 0.75 + 6) all.push([dx * dx + dy * dy, p]); } }
  all.sort((p, q) => q[0] - p[0]);
  for (const [d, p] of all) { const l = Math.sqrt(d) || 1, rx = ((p[1] - cy) / l) * 3.2 * p[2], ry = (-(p[0] - cx) / l) * 3.2 * p[2], u = p[3] ? 0.997 : 0.003, high = 9.6 * p[2]; s.quad(s.add(p[0] - rx, p[1] - ry, 0.1, u, 0.003), s.add(p[0] + rx, p[1] + ry, 0.1, 1 - u, 0.003), s.add(p[0] + rx, p[1] + ry, 0.1 + high, 1 - u, 0.997), s.add(p[0] - rx, p[1] - ry, 0.1 + high, u, 0.997)); }
}

// ---------- far away ----------
/** far.png: the skyline below, the towers above it. x, y of a tower; how wide; its picture. They come nearer slowly, so they always stand over the houses. */
const FAR = { line: cell(0, 656, 2048, 360, 2048, 1024), towers: [{ x: -30, y: 2000, w: 125, c: cell(0, 0, 320, 640, 2048, 1024) }, { x: 20, y: -700, w: 112, c: cell(330, 0, 320, 640, 2048, 1024) }] };
/** Around the camera: the city in the haze, then the towers. Places from the camera. */
export function horizon(s: Soup, cx: number, cy: number) {
  s.clear();
  const R = 850, c = FAR.line, W = c[2] - c[0], LOW = [0.3, 0.57], low = ((LOW[1] - LOW[0]) * Math.PI) / 3, all = (0.57 * Math.PI) / 3, N = Math.round((2 * Math.PI - all) / low);
  // the part of the picture with KAFD once, in the north-west; the low houses all around, every second time mirrored
  const part = (t0: number, t1: number, u0: number, u1: number) => { for (let j = 0; j < 2; j++) { const at = (q: number, z: number, v: number) => { const t = t0 + (t1 - t0) * q; return s.add(R * Math.cos(t), R * Math.sin(t), z, c[0] + W * (u0 + (u1 - u0) * q), v); }; s.quad(at(j / 2, -6, c[1]), at((j + 1) / 2, -6, c[1]), at((j + 1) / 2, R * 0.18, c[3]), at(j / 2, R * 0.18, c[3])); } };
  const from = Math.PI / 2 + 0.16 + all, step = (2 * Math.PI - all) / N;
  part(from, from - all, 0, 0.57);
  for (let k = 0; k < N; k++) part(from + (k + 1) * step, from + k * step, LOW[k % 2], LOW[1 - (k % 2)]);
  for (const t of FAR.towers) { const dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy), far = 500 + 0.2 * d, k = 800 / far, x = (dx / d) * 800, y = (dy / d) * 800, rx = ((dy / d) * t.w * k) / 2, ry = ((-dx / d) * t.w * k) / 2, high = t.w * k * ((t.c[3] - t.c[1]) / (t.c[2] - t.c[0])) * 0.5; s.quad(s.add(x - rx, y - ry, -5, t.c[0], t.c[1]), s.add(x + rx, y + ry, -5, t.c[2], t.c[1]), s.add(x + rx, y + ry, high - 5, t.c[2], t.c[3]), s.add(x - rx, y - ry, high - 5, t.c[0], t.c[3])); }
}
/** The sky, once around. Its picture goes from 0 to 62 degrees. */
export function dome(): Soup {
  const s = new Soup(), R = 900, N = 24, up = [-8, 0, 6, 14, 24, 36, 50, 62, 89], TURN = 0.9;
  for (let a = 0; a < N; a++) for (let e = 0; e + 1 < up.length; e++) {
    const at = (k: number, j: number) => { const t = (k * 2 * Math.PI) / N, r = (up[j] * Math.PI) / 180; return s.add(R * Math.cos(r) * Math.cos(t), R * Math.cos(r) * Math.sin(t), R * Math.sin(r), clamp(((a + Math.round(TURN * N)) % N + (k - a)) / N, 0.0005, 0.9995), clamp(up[j] / 62, 0.004, 0.996)); };
    s.quad(at(a, e), at(a + 1, e), at(a + 1, e + 1), at(a, e + 1));
  }
  return s;
}

/** true: from this place the side may be seen. Not from behind its shops, and over to the next street only through a crossing. */
export function seen(f: Frame, cx: number, cy: number): boolean {
  const c = Math.cos(f.turn), n = Math.sin(f.turn), before = (cx - f.x) * n - (cy - f.y) * c;
  if (before < -DEEP) return false;
  const up = Math.abs(n) > 0.5;
  return before < 64 || (up ? ACROSS : ALONG).some((v) => Math.abs((up ? cy : cx) - v) < SIDE.shops + 2);
}

// ---------- what can be hit ----------
const walls: { [key: string]: Wall[] } = {};
const keep = (b: Wall) => { const c = Math.abs(Math.cos(b.turn)), n = Math.abs(Math.sin(b.turn)), rx = (b.w * c + b.d * n) / 2, ry = (b.w * n + b.d * c) / 2; for (let p = Math.floor((b.x - rx) / CELL); p <= Math.floor((b.x + rx) / CELL); p++) for (let q = Math.floor((b.y - ry) / CELL); q <= Math.floor((b.y + ry) / CELL); q++) (walls[p + "," + q] = walls[p + "," + q] || []).push(b); };
FACES.forEach((f, i) => {
  const r = row(i), h = f.long / 2, room = f.inside ? h + DEEP : h - DEEP, post = (a: number, b: number) => { const [x, y] = place(f, a, b); keep({ x, y, turn: f.turn, w: 0.4, d: 0.4 }); };
  { const [x, y] = place(f, 0, DEEP + HOUSE / 2); keep({ x, y, turn: f.turn, w: 2 * room, d: HOUSE }); }
  for (const p of r.palms) keep({ x: p[0], y: p[1], turn: 0, w: 0.5, d: 0.5 });
  for (const a of r.lamps) post(a, 0.7);
  if (!f.inside) for (const t of [-1, 1]) post(t * (h - 2), 0.9);
  if (f.sign >= 0) post(-h + 45, 0.9);
});
// a car that stands is solid as far as the shops: behind it there is no room to turn, the player would be caught
for (const g of GROUPS) for (const [x, y, turn] of g.cars) keep({ x: x + 2 * Math.cos(turn), y: y + 2 * Math.sin(turn), turn, w: 8.5, d: 1.8 });
/** Everything solid within a few metres */
export function near(x: number, y: number): Wall[] {
  const out: Wall[] = [];
  for (const a of [-4, 4]) for (const b of [-4, 4]) for (const w of walls[key(x + a, y + b)] || []) if (out.indexOf(w) < 0) out.push(w);
  return out;
}
/** true: this place is inside a house */
export function indoors(x: number, y: number, room = 0.8): boolean {
  for (const w of walls[key(x, y)] || []) { if (w.w < 10) continue; const dx = x - w.x, dy = y - w.y, c = Math.cos(w.turn), n = Math.sin(w.turn); if (Math.abs(dx * c + dy * n) < w.w / 2 + room && Math.abs(dy * c - dx * n) < w.d / 2 + room) return true; }
  return false;
}
/** Keeps a place inside the map */
export const edge = (x: number, y: number): number[] => [clamp(x, AREA[0] - 29, AREA[2] + 29), clamp(y, AREA[1] - 29, AREA[3] + 29)];
/** How high the ground is: the walks are a little higher than the street */
export function ground(x: number, y: number): number {
  const off = (v: number, all: number[]) => Math.min(...all.map((m) => Math.abs(v - m))), d = Math.min(off(x, ALONG), off(y, ACROSS));
  return (d > SIDE.road && d < SIDE.walk) || (d > SIDE.park && d < SIDE.shops) ? KERB : 0;
}

// ---------- the other cars ----------
/** [3, x, y, x, y] */
export const ROADS: number[][] = [...ALONG.map((x) => [x === 0 ? 3 : 2, x, AREA[1], x, AREA[3]]), ...ACROSS.map((y) => [2, AREA[0], y, AREA[2], y])];
export interface Driver { x: number; y: number; head: number; speed: number; road: number; lane: number; stop: number; }
/** Puts a car on a street between `least` and `most` metres away, or gives false */
export function enter(d: Driver, x: number, y: number, least: number, most: number, rnd: () => number): boolean {
  for (let t = 0; t < 30; t++) {
    const road = Math.floor(rnd() * ROADS.length), r = ROADS[road], u = rnd(), X = r[1] + (r[3] - r[1]) * u, Y = r[2] + (r[4] - r[2]) * u, far = Math.hypot(X - x, Y - y);
    if (far < least || far > most) continue;
    d.road = road; d.head = Math.atan2(r[4] - r[2], r[3] - r[1]) + (rnd() < 0.5 ? 0 : Math.PI); d.speed = 11 + 6 * rnd(); d.stop = 0;
    d.lane = LANE * (2.5 + Math.floor(rnd() * 2)); // they drive on the right, as in Riyadh, and leave the middle to the player
    d.x = X + Math.sin(d.head) * d.lane; d.y = Y - Math.cos(d.head) * d.lane;
    return true;
  }
  return false;
}
/** false: its street has ended */
export function drive(d: Driver, dt: number): boolean {
  if (d.stop > 0) { d.stop -= dt; return true; }
  d.x += Math.cos(d.head) * d.speed * dt; d.y += Math.sin(d.head) * d.speed * dt;
  return d.x > AREA[0] - 8 && d.x < AREA[2] + 8 && d.y > AREA[1] - 8 && d.y < AREA[3] + 8;
}

// ---------- marks and smoke ----------
/** Black marks of the two rear wheels: the newest pieces replace the oldest */
export class Marks {
  private p: number[][] = []; // x, y of both edges of both wheels, which third of the picture
  private n = 0;
  private last: number[] = null;
  constructor(private most: number) { }
  clear() { this.p = []; this.last = null; }
  get some(): boolean { return this.p.length > 1; }
  /** on: the wheels slide now. true: something new to draw */
  step(x: number, y: number, head: number, wide: number, back: number, on: boolean): boolean {
    if (!on) { if (!this.last) return false; this.last = null; this.p.push(null); return false; }
    if (this.last && Math.hypot(x - this.last[0], y - this.last[1]) < 0.66) return false;
    this.last = [x, y];
    const c = Math.cos(head), s = Math.sin(head), q: number[] = [];
    for (const t of [1, -1]) for (const e of [0.17, -0.17]) q.push(x - back * c - (t * wide + e) * s, y - back * s + (t * wide + e) * c);
    q.push(this.n++ % 3);
    this.p.push(q);
    while (this.p.length > this.most) this.p.shift();
    return true;
  }
  draw(s: Soup) {
    s.clear();
    for (let k = 1; k < this.p.length; k++) {
      const a = this.p[k - 1], b = this.p[k];
      if (!a || !b) continue;
      const lo = b[8] / 3, hi = lo + 1 / 3;
      for (const w of [0, 4]) s.quad(s.add(a[w], a[w + 1], 0, 0.01, lo), s.add(a[w + 2], a[w + 3], 0, 0.99, lo), s.add(b[w + 2], b[w + 3], 0, 0.99, hi), s.add(b[w], b[w + 1], 0, 0.01, hi));
    }
  }
}
interface Puff { kind: number; x: number; y: number; z: number; vx: number; vy: number; t: number; life: number; r: number; spin: number; }
/** Smoke of the tyres. smoke.png: two clouds, each in eight steps from thick to nearly gone. */
export class Smoke {
  puffs: Puff[] = [];
  private due = 0;
  constructor(private most: number, private rnd: () => number) { }
  step(dt: number, x: number, y: number, head: number, wide: number, back: number, vx: number, vy: number, thick: number) {
    for (const p of this.puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += 0.9 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; }
    this.puffs = this.puffs.filter((p) => p.t < p.life);
    this.due += thick * 30 * dt;
    for (; this.due >= 1; this.due--) {
      const t = this.rnd() < 0.5 ? 1 : -1, c = Math.cos(head), s = Math.sin(head), R = () => this.rnd() - 0.5;
      if (this.puffs.length >= this.most) this.puffs.shift();
      this.puffs.push({ kind: this.puffs.length % 2, x: x - back * c - t * wide * s + R() * 0.5, y: y - back * s + t * wide * c + R() * 0.5, z: 0.22, vx: vx * 0.45 - c * 2.6 + R() * 2, vy: vy * 0.45 - s * 2.6 + R() * 2, t: 0, life: 1 + this.rnd() * 0.8, r: 0.4 + this.rnd() * 0.3, spin: this.rnd() * 6.28 });
    }
  }
  /** look: the way the camera looks. The farthest puff first. */
  draw(s: Soup, look: number, cx: number, cy: number, high: number) {
    s.clear();
    const c = Math.cos(look), n = Math.sin(look), far = (p: Puff) => (p.x - cx) * c + (p.y - cy) * n;
    for (const p of this.puffs.slice().sort((a, b) => far(b) - far(a))) {
      const close = far(p);
      if (close < 3.6) continue; // never a white screen
      const u = p.t / p.life, r = p.r * (1 + 2.6 * Math.sqrt(u)), k = Math.min(7, Math.max(Math.floor(u * 8), Math.ceil((6.5 - close) * 2))), a = p.spin + u * 0.8, C = Math.cos(a) * r, S = Math.sin(a) * r, z = p.z + r * 0.5;
      const B = 1 + Math.min(1.7 / close, 0.25); // a little further away but as large: the car cuts it at its outline, not in the middle of a door
      const at = (e: number, f: number) => { const X = e * C - f * S, Z = e * S + f * C; return s.add(cx + (p.x + n * X - cx) * B, cy + (p.y - c * X - cy) * B, high + (z + Z - high) * B, (k + 0.5 + e * 0.49) / 8, (p.kind + 0.5 + f * 0.49) / 2); };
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
