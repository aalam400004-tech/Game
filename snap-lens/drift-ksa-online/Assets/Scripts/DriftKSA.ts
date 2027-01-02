// DriftKSA.ts — Drift KSA online: free roam in the streets of Riyadh with other people. No round, no points, no winner.
// The lens opens on the street at once; people come in while you drive (Online.ts). The garage (car, paint, time of the day) is one button away.
//
// Inspector (3 slots):
//   Ui     : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font   : Assets/Fonts/QamoosTajawal-ExtraBold
//   Online : a Connected Lens Module asset (Asset Browser, +). Without it the game works, but alone.
// Everything else is made here. Keep the folder names: Scripts, Textures, Audio.
// Driving: Drive.ts. The city: World.ts. The cars: Models.ts, Far.ts. The others: Online.ts. Words: Words.ts. Places: Layout.ts.
// Do not read pixels here (getPixels): Lens Studio forbids it together with Connected Lenses, as it does with everything that could tell about the person.

import { Car, CAR as FEEL, DEG, Free, Hands, hit, Round, Said, wrap } from "./Drive";
import { FAR } from "./Far";
import { ANGLE, BUBBLE, CARDS, CHEER, COLOURS, COUNT, DROP, GARAGE, GO, GOLD, INK, LANG, LIFT, MINI, NEAR, PADS, PAINT, REACT, SAND, SPEED, SPOTS, STAGED, TAG, TIMES, TIME_SIZE, TITLE, UNDER, WHITE } from "./Layout";
import { INFO, MODELS, PARTS } from "./Models";
import { Other, Party, PEOPLE, Shot } from "./Online";
import { FIRST, Lang, Word, WORDS } from "./Words";
import { asphalt, dome, drive, Driver, edge, enter, FACES, ground, GROUPS, horizon, indoors, KINDS, lines, Marks, near, palms, seen, small, Smoke, Solid, Soup, standing, STRETCHES, town, walks } from "./World";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ DriftKSA: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  accord_body: load(() => requireAsset("../Textures/accord_body.jpg"), "accord_body.jpg") as Texture,
  accord_coat: load(() => requireAsset("../Textures/accord_coat.png"), "accord_coat.png") as Texture,
  accord_cut: load(() => requireAsset("../Textures/accord_cut.png"), "accord_cut.png") as Texture,
  accord_wheel: load(() => requireAsset("../Textures/accord_wheel.png"), "accord_wheel.png") as Texture,
  brake: load(() => requireAsset("../Textures/brake.png"), "brake.png") as Texture,
  brake_on: load(() => requireAsset("../Textures/brake_on.png"), "brake_on.png") as Texture,
  camry_body: load(() => requireAsset("../Textures/camry_body.jpg"), "camry_body.jpg") as Texture,
  camry_coat: load(() => requireAsset("../Textures/camry_coat.png"), "camry_coat.png") as Texture,
  camry_cut: load(() => requireAsset("../Textures/camry_cut.png"), "camry_cut.png") as Texture,
  camry_wheel: load(() => requireAsset("../Textures/camry_wheel.png"), "camry_wheel.png") as Texture,
  card: load(() => requireAsset("../Textures/card.png"), "card.png") as Texture,
  card_on: load(() => requireAsset("../Textures/card_on.png"), "card_on.png") as Texture,
  cruiser_body: load(() => requireAsset("../Textures/cruiser_body.jpg"), "cruiser_body.jpg") as Texture,
  cruiser_coat: load(() => requireAsset("../Textures/cruiser_coat.png"), "cruiser_coat.png") as Texture,
  cruiser_cut: load(() => requireAsset("../Textures/cruiser_cut.png"), "cruiser_cut.png") as Texture,
  cruiser_wheel: load(() => requireAsset("../Textures/cruiser_wheel.png"), "cruiser_wheel.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  elantra_body: load(() => requireAsset("../Textures/elantra_body.jpg"), "elantra_body.jpg") as Texture,
  elantra_coat: load(() => requireAsset("../Textures/elantra_coat.png"), "elantra_coat.png") as Texture,
  elantra_cut: load(() => requireAsset("../Textures/elantra_cut.png"), "elantra_cut.png") as Texture,
  elantra_wheel: load(() => requireAsset("../Textures/elantra_wheel.png"), "elantra_wheel.png") as Texture,
  far: load(() => requireAsset("../Textures/far.png"), "far.png") as Texture,
  floor: load(() => requireAsset("../Textures/floor.png"), "floor.png") as Texture,
  gas: load(() => requireAsset("../Textures/gas.png"), "gas.png") as Texture,
  gas_on: load(() => requireAsset("../Textures/gas_on.png"), "gas_on.png") as Texture,
  go: load(() => requireAsset("../Textures/go.png"), "go.png") as Texture,
  hand: load(() => requireAsset("../Textures/hand.png"), "hand.png") as Texture,
  hand_on: load(() => requireAsset("../Textures/hand_on.png"), "hand_on.png") as Texture,
  left: load(() => requireAsset("../Textures/left.png"), "left.png") as Texture,
  left_on: load(() => requireAsset("../Textures/left_on.png"), "left_on.png") as Texture,
  mark: load(() => requireAsset("../Textures/mark.png"), "mark.png") as Texture,
  me: load(() => requireAsset("../Textures/me.png"), "me.png") as Texture,
  mini: load(() => requireAsset("../Textures/mini.png"), "mini.png") as Texture,
  mirror: load(() => requireAsset("../Textures/mirror.png"), "mirror.png") as Texture,
  mirror_night: load(() => requireAsset("../Textures/mirror_night.png"), "mirror_night.png") as Texture,
  palm: load(() => requireAsset("../Textures/palm.png"), "palm.png") as Texture,
  parked: load(() => requireAsset("../Textures/parked.jpg"), "parked.jpg") as Texture,
  pill: load(() => requireAsset("../Textures/pill.png"), "pill.png") as Texture,
  plate: load(() => requireAsset("../Textures/plate.png"), "plate.png") as Texture,
  react_bubble: load(() => requireAsset("../Textures/react_bubble.png"), "react_bubble.png") as Texture,
  react_clap: load(() => requireAsset("../Textures/react_clap.png"), "react_clap.png") as Texture,
  react_fire: load(() => requireAsset("../Textures/react_fire.png"), "react_fire.png") as Texture,
  react_horn: load(() => requireAsset("../Textures/react_horn.png"), "react_horn.png") as Texture,
  react_laugh: load(() => requireAsset("../Textures/react_laugh.png"), "react_laugh.png") as Texture,
  react_pad: load(() => requireAsset("../Textures/react_pad.png"), "react_pad.png") as Texture,
  react_pad_on: load(() => requireAsset("../Textures/react_pad_on.png"), "react_pad_on.png") as Texture,
  right: load(() => requireAsset("../Textures/right.png"), "right.png") as Texture,
  right_on: load(() => requireAsset("../Textures/right_on.png"), "right_on.png") as Texture,
  ring: load(() => requireAsset("../Textures/ring.png"), "ring.png") as Texture,
  road: load(() => requireAsset("../Textures/road.jpg"), "road.jpg") as Texture,
  shade: load(() => requireAsset("../Textures/shade.png"), "shade.png") as Texture,
  shadow: load(() => requireAsset("../Textures/shadow.png"), "shadow.png") as Texture,
  shas_body: load(() => requireAsset("../Textures/shas_body.jpg"), "shas_body.jpg") as Texture,
  shas_coat: load(() => requireAsset("../Textures/shas_coat.png"), "shas_coat.png") as Texture,
  shas_cut: load(() => requireAsset("../Textures/shas_cut.png"), "shas_cut.png") as Texture,
  shas_wheel: load(() => requireAsset("../Textures/shas_wheel.png"), "shas_wheel.png") as Texture,
  sky_day: load(() => requireAsset("../Textures/sky_day.jpg"), "sky_day.jpg") as Texture,
  sky_night: load(() => requireAsset("../Textures/sky_night.jpg"), "sky_night.jpg") as Texture,
  sky_sunset: load(() => requireAsset("../Textures/sky_sunset.jpg"), "sky_sunset.jpg") as Texture,
  smoke: load(() => requireAsset("../Textures/smoke.png"), "smoke.png") as Texture,
  tag_mine: load(() => requireAsset("../Textures/tag_mine.png"), "tag_mine.png") as Texture,
  town: load(() => requireAsset("../Textures/town.jpg"), "town.jpg") as Texture,
  town_night: load(() => requireAsset("../Textures/town_night.jpg"), "town_night.jpg") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  brake: load(() => requireAsset("../Audio/brake.wav"), "brake.wav") as AudioTrackAsset,
  combo: load(() => requireAsset("../Audio/combo.wav"), "combo.wav") as AudioTrackAsset,
  crash: load(() => requireAsset("../Audio/crash.wav"), "crash.wav") as AudioTrackAsset,
  engine: load(() => requireAsset("../Audio/engine.wav"), "engine.wav") as AudioTrackAsset,
  engine_high: load(() => requireAsset("../Audio/engine_high.wav"), "engine_high.wav") as AudioTrackAsset,
  go: load(() => requireAsset("../Audio/go.wav"), "go.wav") as AudioTrackAsset,
  horn: load(() => requireAsset("../Audio/horn.wav"), "horn.wav") as AudioTrackAsset,
  point: load(() => requireAsset("../Audio/point.wav"), "point.wav") as AudioTrackAsset,
  skid: load(() => requireAsset("../Audio/skid.wav"), "skid.wav") as AudioTrackAsset,
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav") as AudioTrackAsset,
};

/** at, look: what it has now. Lens Studio is only asked when something changes: that saves much time in every frame. */
interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; tex: Texture; at: string; look: string; }
interface Label { text: Text; st: ScreenTransform; on: boolean; at: string; look: string; }
/** One mesh. alpha and light are the ones it has now. */
interface Piece { obj: SceneObject; visual: RenderMeshVisual; builder: MeshBuilder; mat: Material; look: string; }
/** coat: a second layer with everything that is not paint. mirror: the street and the sky in the paint and the glass, see reflect() */
interface Body { root: Piece; coat: Piece; mirror: Piece; wheels: Piece[]; shade: Piece; }
/** The car of another player. shape: the meshes it has now; they are shared by all cars of that kind */
interface Rival { o: Other; root: Piece; coat: Piece; wheels: Piece[]; shade: Piece; shape: string; fine: boolean; marks: Marks; smoke: Smoke; }
/** A part of the city: made when the player comes near. far: how far its edge is seen; x, y: its middle; r: half of its length */
interface Part { piece: Piece; make: () => Soup; x: number; y: number; turn: number; r: number; far: number; kind: "floor" | "town" | "cars"; side: boolean; }

const CARS = ["elantra", "accord", "camry", "shas", "cruiser"];
type Time = "day" | "sunset" | "night";
const DAYS: Time[] = ["day", "sunset", "night"];
/** sky picture, picture of the houses, light on the ground, on the palms and the other cars, on the player's car, far away, smoke */
const LIGHT = {
  day: { sky: "sky_day", town: "town", ground: [1, 1, 1], things: [1, 1, 1], car: [1, 1, 1], far: [1, 1, 1], smoke: [1, 1, 1] },
  sunset: { sky: "sky_sunset", town: "town", ground: [0.94, 0.8, 0.74], things: [1, 0.86, 0.74], car: [1, 0.92, 0.85], far: [1, 0.82, 0.74], smoke: [1, 0.9, 0.8] },
  night: { sky: "sky_night", town: "town_night", ground: [0.42, 0.44, 0.55], things: [0.5, 0.54, 0.68], car: [0.8, 0.82, 0.92], far: [0.34, 0.38, 0.56], smoke: [0.6, 0.65, 0.8] },
};
/** Everybody begins here, on King Fahd Road, 90 m before a crossing, and looks north to the Kingdom tower. x, y, degrees */
const BEGIN = [8.2, 310, 90];
const STAGE_W = 1080, STAGE_H = 1920;
const PX_TO_SIZE = 0.465; // design pixels -> Lens text size, measured in Lens Studio
const STORE_CAR = "driftksa_car";
const STEP = 1 / 60;
/** The camera of tools/play.py: 7.3 m behind, 3.3 m up, 19 degrees down, 55 degrees wide */
const VIEW = { back: 7.3, high: 3.3, wide: 55 / DEG, pitch: 19 / DEG, far: 1600 };
const SEEN = { floor: 230, town: 560, cars: 62, palms: 260, fade: 380 };
/** how much of the street shows in the paint */
const MIRROR = { day: 0.62, sunset: 0.6, night: 0.95 };
/** other players: fine cars for so many of the nearest, closer than so many metres; names, smoke and marks up to */
const FINE = { most: 2, near: 20 }, NAMES = 70, SMOKES = 80;
const TRAFFIC = 4, MARKS = 280, PUFFS = 54, BUSY = 2;

const HORN = 4; // the last of REACT
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const pop = (t: number) => { const u = clamp(t / 0.28) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; };
const rgb = (h: string) => hex(h).map((v) => v / 255);
const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Numbers out of text: two bytes each */
function bytes(s: string): Uint8Array {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", t = new Uint8Array(128), n = s.length, end = s[n - 2] === "=" ? 2 : s[n - 1] === "=" ? 1 : 0, out = new Uint8Array((n / 4) * 3 - end);
  for (let i = 0; i < 64; i++) t[A.charCodeAt(i)] = i;
  for (let i = 0, o = 0; i < n; i += 4) {
    const q = (t[s.charCodeAt(i)] << 18) | (t[s.charCodeAt(i + 1)] << 12) | (t[s.charCodeAt(i + 2)] << 6) | t[s.charCodeAt(i + 3)];
    out[o++] = q >> 16; if (o < out.length) out[o++] = (q >> 8) & 255; if (o < out.length) out[o++] = q & 255;
  }
  return out;
}
const solids: { [name: string]: Solid } = {};
function solid(name: string): Solid {
  if (solids[name]) return solids[name];
  const [size, a, b] = MODELS[name], p = bytes(a), q = bytes(b), v: number[] = [], i: number[] = [];
  for (let k = 0; k < p.length; k += 2) { let n = p[k] | (p[k + 1] << 8); if (n > 32767) n -= 65536; v.push((k / 2) % 5 < 3 ? n * size : n / 32000); }
  let top = 0;
  for (let k = 0; k < q.length; k++) { let d = q[k]; if (d === 255) { d = q[k + 1] | (q[k + 2] << 8); k += 2; } i.push(top - d); if (!d) top++; } // how far back from the newest corner
  return (solids[name] = { v, i });
}

/** The body a few millimetres larger: the coat lies on it */
function lifted(car: string): Solid {
  const key = car + "_coat";
  if (solids[key]) return solids[key];
  const { v, i } = solid(car + "_body"), n = new Float32Array((v.length / 5) * 3), out: number[] = Array.from(v), same: { [k: string]: number } = {}, first: number[] = [];
  for (let k = 0; k < v.length / 5; k++) { const a = [0, 1, 2].map((e) => Math.round(v[k * 5 + e] * 500)).join(); if (same[a] === undefined) same[a] = k; first.push(same[a]); } // corners that were cut apart for the picture move together
  for (let t = 0; t < i.length; t += 3) {
    const [a, b, c] = [i[t] * 5, i[t + 1] * 5, i[t + 2] * 5], x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2], N = [y * Z - z * Y, z * X - x * Z, x * Y - y * X];
    for (let q = 0; q < 3; q++) for (let e = 0; e < 3; e++) n[first[i[t + q]] * 3 + e] += N[e];
  }
  for (let k = 0; k < first.length; k++) { const q = first[k] * 3, l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1; for (let e = 0; e < 3; e++) out[k * 5 + e] += (n[q + e] / l) * 0.006; }
  return (solids[key] = { v: out, i: chosen(car, 0, i) });
}
/** Only these triangles of a model, and the corners they need */
function some(s: Solid, i: ArrayLike<number>): Solid {
  const v: number[] = [], out: number[] = [], to: { [k: number]: number } = {};
  for (let k = 0; k < i.length; k++) { const a = i[k]; if (to[a] === undefined) { to[a] = v.length / 5; for (let e = 0; e < 5; e++) v.push(s.v[a * 5 + e]); } out.push(to[a]); }
  return { v, i: out };
}
/** The model for a car that is a little away: Far.ts */
function farther(name: string, from: Solid): Solid { const b = bytes(FAR[name]), i: number[] = []; for (let k = 0; k < b.length; k += 2) i.push(b[k] | (b[k + 1] << 8)); return some(from, i); }

/** The triangles of a car that have this mark: 0 something else than paint, 1 it shines */
function chosen(car: string, mark: number, i: number[] | ArrayLike<number>): number[] {
  const all = i as number[], p = PARTS[car] && bytes(PARTS[car][mark]);
  return p ? all.filter((_, k) => { const t = Math.floor(k / 3); return (p[t >> 3] >> (t & 7)) & 1; }) : mark ? [] : all;
}

/** What every corner of a car sees in its paint. The picture tools/mirror.py makes is the whole street round the car: middle = straight up, edge = LOW away from it */
class Mirror {
  s: Solid; private n: number[] = []; private was = "";
  constructor(car: string) {
    const { v, i } = solid(car + "_body"), spot: { [k: string]: number } = {}, at: number[] = [], face: number[] = [], round: number[][] = [], V: number[] = [], I: number[] = [], made: { [k: string]: number } = {};
    for (let k = 0; k < v.length; k += 5) { const a = Math.round(v[k] * 1000) + "," + Math.round(v[k + 1] * 1000) + "," + Math.round(v[k + 2] * 1000); if (spot[a] === undefined) { spot[a] = round.length; round.push([]); } at.push(spot[a]); }
    for (let t = 0; t < i.length; t += 3) { // the way every triangle looks, x east, y north, z up; longer for a larger one
      const [a, b, c] = [i[t] * 5, i[t + 1] * 5, i[t + 2] * 5], x = v[b] - v[a], y = v[a + 2] - v[b + 2], z = v[b + 1] - v[a + 1], X = v[c] - v[a], Y = v[a + 2] - v[c + 2], Z = v[c + 1] - v[a + 1];
      face.push(y * Z - z * Y, z * X - x * Z, x * Y - y * X); for (let q = 0; q < 3; q++) round[at[i[t + q]]].push(t);
    }
    const q = chosen(car, 1, Array.from(i, (_, k) => k)), ways = PARTS[car][2] ? bytes(PARTS[car][2]) : null; // where they begin in i; the way every corner of the heavy model looks
    for (let k = 0; k < q.length; k += 3) {
      const t = q[k], a = face[t], b = face[t + 1], c = face[t + 2], l = Math.hypot(a, b, c);
      if (l < 1e-9) continue;
      for (let e = 0; e < 3; e++) { // neighbours on the same smooth piece share one direction, over an edge they do not
        const p = i[t + e]; let x = 0, y = 0, z = 0;
        if (ways) { x = (ways[p * 2] - 128) / 127; y = (ways[p * 2 + 1] - 128) / 127; z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const o = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(o)) * (y < 0 ? -1 : 1); } } else for (const f of round[at[p]]) { const A = face[f], B = face[f + 1], C = face[f + 2]; if (A * a + B * b + C * c > 0.79 * l * Math.hypot(A, B, C)) { x += A; y += B; z += C; } }
        const m = Math.hypot(x, y, z) || 1; x /= m; y /= m; z /= m;
        const key = at[p] + "," + Math.round(x * 24) + "," + Math.round(y * 24) + "," + Math.round(z * 24);
        if (made[key] === undefined) { made[key] = V.length / 5; V.push(v[p * 5] + x * 0.012, v[p * 5 + 1] + z * 0.012, v[p * 5 + 2] - y * 0.012, 0, 0); this.n.push(x, y, z); }
        I.push(made[key]);
      }
    }
    this.s = { v: V, i: I };
  }
  /** turn: of the car; x, y, z: from the car to the camera, in the city. false: nothing moved */
  look(turn: number, x: number, y: number, z: number): boolean {
    const key = [turn * 200, x * 25, y * 25, z * 25].map(Math.round).join();
    if (key === this.was) return false;
    this.was = key;
    const C = Math.cos(turn), S = Math.sin(turn), ex = x * C + y * S, ey = y * C - x * S, v = this.s.v as number[], n = this.n;
    for (let k = 0, o = 0; k < v.length; k += 5, o += 3) {
      const a = n[o], b = n[o + 1], c = n[o + 2]; let p = v[k] - ex, q = -v[k + 2] - ey, r = v[k + 1] - z; // corners are kept as x, z, -y
      const l = 1 / Math.sqrt(p * p + q * q + r * r); p *= l; q *= l; r *= l;
      const d = 2 * (p * a + q * b + r * c); p -= d * a; q -= d * b; r -= d * c;
      const h = Math.sqrt(p * p + q * q) + 1e-6, f = (0.5 * Math.min(1, Math.acos(Math.max(-1, Math.min(1, r))) / 2.2)) / h;
      v[k + 3] = 0.5 + (p * C - q * S) * f; v[k + 4] = 0.5 + (p * S + q * C) * f;
    }
    return true;
  }
}
const mirrors: { [car: string]: Mirror } = {};

@component
export class DriftKSA extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("للتجربة بس: يكتب معلومات اللعبة على الشاشة")
  testNumbers: boolean = false; // a new name: the tick of an older version is not taken over

  @input
  @allowUndefined
  @hint("Connected Lens Module من Asset Browser، عشان اللعب مع الناس")
  online: ConnectedLensModule;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private eye: Camera;
  private layer3d: LayerSet;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private world: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  private sprites: { [k: string]: Sprite } = {};
  private labels: { [k: string]: Label } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private numbersLabel: Text = null;
  private fps = 30;
  private worst = 99;

  private sky: Piece;
  private farPiece: Piece;
  private asphaltPiece: Piece;
  private parts: Part[] = [];
  private palmsPiece: Piece;
  private marksPiece: Piece;
  private smokePiece: Piece;
  private mine: Body;
  private traffic: { d: Driver; root: Piece; shade: Piece }[] = [];
  private asphaltAt = "";
  private soup = new Soup();

  private jobs: (() => void)[] = []; // heavy things, one in each frame
  private lang: Lang = FIRST;
  private state: "menu" | "play" = "play";
  private party: Party;
  private rivals: Rival[] = [];
  private meshes: { [name: string]: RenderMesh } = {};
  private spot = 0; // our place among those who begin together
  private placed = -9;
  private said = { kind: 0, n: 0, at: -9 }; // our last reaction
  private heardAt: { [id: string]: { n: number; kind: number; at: number } } = {};
  private since = 0;
  private time: Time = "day";
  private choice = 0;
  private paint = 6;
  private fingers: { [id: number]: string } = {};
  private full = false;
  private lift = 0;
  private drop = 0;

  private car = new Car(0, 0, 0);
  private round = new Round();
  private marks = new Marks(MARKS);
  private smoke = new Smoke(PUFFS, Math.random);
  private look = 0; // the way the camera looks
  private shake = 0;
  private room = VIEW.back; // from the camera to the car
  private bumped = -9;
  private clock = 0;
  private last = -1;
  private left = 0; // part of a step that is still to be driven
  private frame = 0;
  private cheer = { words: "", more: "", at: -9, color: GOLD };

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.font) {
      print("❌ DriftKSA: حط Screen Image في خانة Ui، والخط في خانة Font");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    try { const s = global.persistentStorageSystem.store; const c = s.getInt(STORE_CAR) || 1 + Math.floor(Math.random() * CARS.length * PAINT.length); { this.choice = Math.floor((c - 1) / 8) % CARS.length; this.paint = (c - 1) % 8; } } catch (e) { print("⚠️ DriftKSA store: " + e); }
    this.buildCity();
    this.buildScreen();
    this.buildAudio();
    if (this.testNumbers) this.buildNumbers();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.party = new Party(this.online, { joined: (n) => this.joined(n), came: (o) => this.say("came", o.name || this.w("guest"), WHITE) }, [CARS.length, PAINT.length], () => getTime(), this.testNumbers);
    this.place();
    this.dress();
    this.to("play");
    this.say("start", "", WHITE);
    for (const c of CARS) for (const far of [true, false]) this.jobs.push(() => this.meshOf(c, far)); // before the first of them comes
    this.party.find();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onStart(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.onMove(e));
    this.createEvent("TouchEndEvent").bind((e) => this.onEnd(e));
    try {
      this.createEvent("OnFullScreenEnterEvent").bind(() => (this.full = true));
      this.createEvent("OnFullScreenExitEvent").bind(() => { this.full = false; this.fingers = {}; });
    } catch (e) { /* an older Snapchat: no full screen */ }
  }

  /** The lens takes the touches; on the first screen a swipe still goes to Snapchat. A double tap never flips the camera. */
  private touches(swipe: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", swipe);
    } catch (e) {
      print("⚠️ DriftKSA touch: " + e);
    }
  }

  private findCamera(o: SceneObject): Camera {
    while (o) {
      const c = o.getComponent("Component.Camera") as Camera;
      if (c) return c;
      o = o.getParent();
    }
    return null;
  }

  // ---------------- the city ----------------

  private material(tex: Texture): Material {
    const m = this.template.mainMaterial.clone();
    if (tex) m.mainPass.baseTex = tex;
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    return m;
  }

  /** ground: lies flat, drawn in its order without depth. solid: hides what is behind it. air: smoke, hidden by solid things. */
  private piece(name: string, tex: Texture, kind: "ground" | "solid" | "air", order = 0, parent: SceneObject = null): Piece {
    const obj = global.scene.createSceneObject(name), mat = this.material(tex);
    if (parent) obj.setParent(parent);
    const builder = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]);
    obj.layer = this.layer3d;
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    try { const p = mat.mainPass; p.twoSided = true; p.depthTest = kind !== "ground"; p.depthWrite = kind === "solid"; } catch (e) { print("⚠️ DriftKSA material: " + e); }
    const visual = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = mat;
    visual.setRenderOrder(order || this.order++);
    return { obj, visual, builder, mat, look: "" };
  }

  private fill(p: Piece, s: Solid) {
    const b = p.builder;
    if (b.getIndicesCount() > 0) b.eraseIndices(0, b.getIndicesCount()); // Lens Studio refuses to erase nothing
    if (b.getVerticesCount() > 0) b.eraseVertices(0, b.getVerticesCount());
    if (!s.i.length) { p.obj.enabled = false; return; }
    b.appendVerticesInterleaved(s.v as number[]);
    b.appendIndices(s.i as number[]);
    b.updateMesh();
  }

  private tint(p: Piece, c: number[], alpha = 1) {
    const look = c.join() + "," + alpha;
    if (p.look === look) return;
    p.look = look;
    p.mat.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha);
  }

  private buildCity() {
    const o = global.scene.createSceneObject("DriftCamera"), cam = o.createComponent("Component.Camera") as Camera, u = this.uiCam;
    this.layer3d = LayerSet.makeUnique();
    o.layer = this.layer3d;
    cam.type = Camera.Type.Perspective;
    cam.near = 0.5;
    cam.far = VIEW.far;
    cam.renderTarget = u.renderTarget;
    cam.renderLayer = this.layer3d;
    cam.renderOrder = u.renderOrder - 1;
    try { cam.enableClearDepth = true; cam.devicePropertyUsage = Camera.DeviceProperty.None; } catch (e) { /* as it is */ }
    this.eye = cam;

    // the order of drawing. Flat things have no depth, they lie on each other; the palms and the smoke are see-through, so they come last
    const O = { sky: 50, far: 51, road: 52, lines: 53, walks: 54, marks: 55, shade: 56, town: 60, cars: 61, mine: 62, coat: 63, mirror: 64, palms: 65, smoke: 66 };
    this.sky = this.piece("Sky", TEX.sky_day, "ground", O.sky);
    this.fill(this.sky, dome());
    this.farPiece = this.piece("Far", TEX.far, "ground", O.far);
    this.asphaltPiece = this.piece("Asphalt", TEX.road, "ground", O.road);
    const part = (name: string, tex: Texture, order: number, kind: "floor" | "town" | "cars", at: { x: number; y: number; turn: number }, r: number, make: () => Soup) => { const piece = this.piece(name, tex, kind === "floor" ? "ground" : "solid", order); piece.obj.enabled = false; this.parts.push({ piece, make, x: at.x, y: at.y, turn: at.turn, r, far: SEEN[kind], kind, side: kind === "town" || name.startsWith("Walk") }); };
    STRETCHES.forEach((q, i) => part("Lines" + i, TEX.floor, O.lines, "floor", q, q.long / 2, () => lines(q)));
    FACES.forEach((f, i) => { part("Walk" + i, TEX.floor, O.walks, "floor", f, f.long / 2, () => walks(i)); part("Town" + i, TEX.town, O.town, "town", f, f.long / 2, () => town(i)); });
    const low = KINDS.map((k) => solid("low_" + ["camry", "elantra", "accord", "cruiser", "shas"][k]));
    GROUPS.forEach((g, i) => part("Parked" + i, TEX.parked, O.cars, "cars", { x: g.x, y: g.y, turn: 0 }, 45, () => standing(g, (k) => low[k])));
    this.marksPiece = this.piece("Marks", TEX.mark, "ground", O.marks);
    this.marksPiece.obj.enabled = false;
    const shades = Array.from({ length: TRAFFIC + 1 }, (_, i) => this.piece("Shade" + i, TEX.shadow, "ground", O.shade));
    for (let i = 0; i < TRAFFIC; i++) {
      const root = this.piece("Other" + i, TEX.parked, "solid", O.cars), shade = shades[i + 1];
      this.fill(root, low[i]);
      this.shadow(shade, 4.7);
      root.obj.enabled = shade.obj.enabled = false;
      this.traffic.push({ d: { x: 0, y: 0, head: 0, speed: 0, road: -1, lane: 0, stop: 0 }, root, shade });
    }
    for (let i = 0; i < PEOPLE.most - 1; i++) {
      const root = this.piece("Rival" + i, null, "solid", O.mine);
      root.obj.enabled = false;
      const shade = this.piece("RivalShade" + i, TEX.shadow, "ground", O.shade);
      this.shadow(shade, 4.7); shade.obj.enabled = false;
      this.rivals.push({ o: null, root, coat: this.piece("RivalCoat" + i, null, "air", O.coat, root.obj), wheels: [0, 1, 2, 3].map((k) => this.piece("RivalWheel" + i + k, null, "solid", O.mine, root.obj)), shade, shape: "", fine: false, marks: new Marks(70), smoke: new Smoke(16, Math.random) });
    }
    const root = this.piece("Mine", null, "solid", O.mine);
    this.mine = { root, coat: this.piece("Coat", null, "air", O.coat, root.obj), mirror: this.piece("Mirror", TEX.mirror, "air", O.mirror, root.obj), wheels: [0, 1, 2, 3].map((i) => this.piece("Wheel" + i, null, "solid", O.mine, root.obj)), shade: shades[0] };
    this.palmsPiece = this.piece("Palms", TEX.palm, "air", O.palms);
    this.smokePiece = this.piece("Smoke", TEX.smoke, "air", O.smoke);
  }

  /** The soft shadow under a car of this length */
  private shadow(p: Piece, long: number) {
    const q = new Soup(), a = long / 2 + 0.75, b = 1.75;
    q.quad(q.add(-a, -b, 0, 0.01, 0.01), q.add(a, -b, 0, 0.99, 0.01), q.add(a, b, 0, 0.99, 0.99), q.add(-a, b, 0, 0.01, 0.99));
    this.fill(p, q);
  }

  private shape(b: Body, car: string) {
    const body = solid(car + "_body"), wheel = solid(car + "_wheel"), at = INFO[car].wheels;
    this.fill(b.root, body);
    this.fill(b.coat, lifted(car));
    b.root.mat.mainPass.baseTex = TEX[car + "_body"];
    b.coat.mat.mainPass.baseTex = TEX[car + "_coat"];
    b.wheels.forEach((w, i) => { const s = new Soup(); s.join(wheel, 0, 0, 0, at[i][1] < 0 ? Math.PI : 0); this.fill(w, s); w.mat.mainPass.baseTex = TEX[car + "_wheel"]; });
    this.shadow(b.shade, at[0][0] - at[2][0] + 1.9);
  }

  /** The mesh of a car for the other players, made once. Gives the names: body, coat, wheel */
  private meshOf(car: string, far: boolean): string[] {
    const k = car + (far ? "_far_" : "_near_"), names = ["body", "coat", "wheel"].map((n) => k + n);
    if (this.meshes[names[0]]) return names;
    const body = solid(car + "_body"), coat = lifted(car), wheel = solid(car + "_wheel");
    [far ? farther(car + "_body", body) : body, far ? farther(car + "_body", coat) : some(coat, coat.i), far ? farther(car + "_wheel", wheel) : wheel].forEach((s, i) => {
      const b = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]);
      b.topology = MeshTopology.Triangles; b.indexType = MeshIndexType.UInt16;
      b.appendVerticesInterleaved(s.v as number[]); b.appendIndices(s.i as number[]); b.updateMesh();
      this.meshes[names[i]] = b.getMesh();
    });
    return names;
  }

  // ---------------- paint ----------------

  /** The chosen car in the chosen paint */
  private dress() {
    const car = CARS[this.choice];
    this.shape(this.mine, car);
    this.lightCar();
    if (PARTS[car] && !mirrors[car]) this.jobs.unshift(() => { if (!mirrors[car]) mirrors[car] = new Mirror(car); });
    try { global.persistentStorageSystem.store.putInt(STORE_CAR, 1 + this.choice * 8 + this.paint); } catch (e) { /* only a memory */ }
  }

  /** The paint is the colour of the body; the light of the day is on everything */
  private lightCar() {
    const L = LIGHT[this.time].car, c = rgb(PAINT[this.paint]), { root, coat, wheels, mirror } = this.mine, night = this.time === "night";
    mirror.mat.mainPass.baseTex = night ? TEX.mirror_night : TEX.mirror;
    this.tint(mirror, night ? [1, 1, 1] : L, MIRROR[this.time]);
    const least = night ? [0.115, 0.12, 0.155] : [0, 0, 0]; // the street lamps: a black car must not vanish in the night
    this.tint(root, c.map((v, k) => Math.max(v * L[k], least[k])));
    for (const p of [coat, ...wheels]) this.tint(p, L);
  }
  private lightRival(r: Rival) {
    const L = LIGHT[this.time].car, c = rgb(PAINT[r.o.paint]), least = this.time === "night" ? [0.115, 0.12, 0.155] : [0, 0, 0];
    this.tint(r.root, c.map((v, k) => Math.max(v * L[k], least[k])));
    for (const p of [r.coat, ...r.wheels]) this.tint(p, L);
  }

  // ---------------- the screen ----------------

  private makeObject(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    if (parent) o.setParent(parent);
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  private sprite(name: string, tex: Texture) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name), img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.material(tex);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false, tex, at: "", look: "" };
  }

  private words(name: string, outline = 0) {
    const o = this.makeObject(this.stageST.getSceneObject(), name), t = o.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Shrink;
    t.verticalOverflow = VerticalOverflow.Shrink;
    if (outline) try { const c = rgb(INK); t.outlineSettings.enabled = true; t.outlineSettings.size = outline; t.outlineSettings.fill.color = new vec4(c[0], c[1], c[2], 1); } catch (e) { /* without */ }
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    o.enabled = false;
    this.labels[name] = { text: t, st: o.getComponent("Component.ScreenTransform") as ScreenTransform, on: false, at: "", look: "" };
  }

  /** Back to front */
  private buildScreen() {
    const S = (...n: string[]) => n.forEach((x) => this.sprite(x, TEX.pill));
    this.stageST = this.makeObject(this.ui.getParent(), "DriftStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    const all = Array.from({ length: PEOPLE.most }, (_, i) => i);
    for (const i of all) S("Tag" + i, "Bubble" + i, "Face" + i);
    S("Dim", "SpeedPlate", "AnglePlate", "CountPlate", "GaragePlate", "MiniBack");
    this.road("MiniTwo", TEX.dot);
    this.road("MiniThree", TEX.dot);
    S(...all.map((i) => "Blip" + i), "Me", ...Object.keys(PADS).map((k) => "Pad_" + k), ...Object.keys(REACT).map((k) => "React_" + k), ...Object.keys(REACT).map((k) => "Icon_" + k), "LangPlate", ...DAYS.map((d) => "Day_" + d));
    CARS.forEach((_, i) => S("Card" + i, "Small" + i));
    PAINT.forEach((_, i) => S("Dot" + i, "Ring" + i));
    S("Go");
    for (const n of [...all.map((i) => "Name" + i), "Speed", "Kmh", "Angle", "Count", "CountNumber", "Garage", "Lang", ...DAYS.map((d) => "DayWord_" + d), "GoWord", "Gas", "Brake", "Hand", "AngleNumber"]) this.words(n);
    for (const n of ["Title", "Under", "Cheer", "CheerNumber"]) this.words(n, n === "Title" ? 0.16 : 0.12);
  }

  /** The lines of the small map: meshes on the camera of the screen */
  private minis: { [name: string]: Piece } = {};
  private road(name: string, tex: Texture) {
    const p = this.piece(name, tex, "ground");
    p.obj.layer = this.ui.layer;
    p.obj.enabled = false;
    this.minis[name] = p;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("DriftAudio");
    holder.setParent(this.getSceneObject());
    for (const k of [...Object.keys(SND), "horn_other"]) { // two horns can be heard at once
      const track = SND[k.replace("_other", "")];
      if (!track) continue;
      const o = global.scene.createSceneObject("Snd_" + k);
      o.setParent(holder);
      const c = o.createComponent("Component.AudioComponent") as AudioComponent;
      c.audioTrack = track;
      try { c.playbackMode = Audio.PlaybackMode.LowLatency; } catch (e) { /* older runtime */ }
      this.sounds[k] = c;
    }
  }

  private play(k: string, volume = 1) {
    try {
      const c = this.sounds[k];
      if (!c) return;
      if (c.isPlaying()) c.stop(false);
      c.volume = volume;
      c.play(1);
    } catch (e) {
      print("⚠️ DriftKSA audio: " + e);
    }
  }

  /** A sound that goes on as long as its volume is above zero. pitch: only where Lens Studio can change it */
  private hum(k: string, volume: number) {
    try {
      const c = this.sounds[k];
      if (!c) return;
      if (volume < 0.02) { if (c.isPlaying()) c.stop(true); return; }
      c.volume = volume;
      if (!c.isPlaying()) c.play(-1);
    } catch (e) {
      print("⚠️ DriftKSA audio: " + e);
    }
  }

  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
    const at = (x: number, y: number) => { const p = this.stageST.localPointToWorldPoint(new vec2(x, y)); return [p.x, p.y, p.z]; }, o = at(-1, 1), r = at(1, 1), d = at(-1, -1);
    this.world = [o, r.map((v, k) => (v - o[k]) / STAGE_W), d.map((v, k) => (v - o[k]) / STAGE_H)];
    // the same width of the street on every screen; a tall one sees more sky and ground
    this.eye.aspect = aspect;
    this.eye.fov = 2 * Math.atan(Math.tan(VIEW.wide / 2) / Math.min(aspect, want * 1.15));
    try { this.full = (global.scene as any).isFullScreen ? (global.scene as any).isFullScreen() : this.full; } catch (e) { /* an older Snapchat */ }
  }

  private toStage(p: vec2): number[] {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  // ---------------- touches ----------------

  private padAt(x: number, y: number): string {
    let best = "", least = 1e9;
    for (const k in PADS) {
      const [l, t, w, h] = PADS[k], top = t - this.lift;
      if (x < l - NEAR || x > l + w + NEAR || y < top - NEAR || y > top + h + NEAR * 4) continue;
      const far = Math.abs(x - l - w / 2);
      if (far < least) { least = far; best = k; }
    }
    return best;
  }

  private onStart(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition()), on = (b: number[], m = 8) => x >= b[0] - m && x <= b[0] + b[2] + m && y >= b[1] - m && y <= b[1] + b[3] + m;
    if (this.state === "play") {
      const up = this.lift, D = this.drop, [cx, cy, cw, ch] = COUNT, [gx, gy, gw, gh] = GARAGE;
      const react = Object.keys(REACT).find((q) => { const b = REACT[q]; return on([b[0], b[1] - up, b[2], b[3]], 6); });
      if (react && this.party.count) { this.react(react); return; }
      if (on([gx, gy + D, gw, gh], 8)) { this.play("tap"); this.to("menu"); return; }
      if (on([cx, cy + D, cw, ch], 8) && this.lonely) { this.play("tap"); this.party.find(); return; }
      const k = (this.fingers[e.getTouchId()] = this.padAt(x, y));
      if (k === "brake" && this.car.forward > 8) this.play("brake", 0.6);
      return;
    }
    if (on(GO)) { this.go(); return; }
    if (on([LANG[0] - LANG[2] / 2, LANG[1] - LANG[3] / 2, LANG[2], LANG[3]], 14)) { this.lang = this.lang === "ar" ? "en" : "ar"; this.play("tap"); return; }
    DAYS.forEach((d, i) => { const [cx, cy] = TIMES[i]; if (on([cx - TIME_SIZE[0] / 2, cy - TIME_SIZE[1] / 2, TIME_SIZE[0], TIME_SIZE[1]], 6)) { this.time = d; this.play("tap"); this.place(); } });
    CARS.forEach((_, i) => { if (on([CARDS.x + i * CARDS.step, CARDS.y, CARDS.w, CARDS.h], 5)) { this.choice = i; this.play("tap"); this.dress(); } });
    PAINT.forEach((_, i) => { if (Math.hypot(x - COLOURS.x - i * COLOURS.step, y - COLOURS.y) < 56) { this.paint = i; this.play("tap"); this.dress(); } });
  }

  private onMove(e: TouchMoveEvent) {
    if (this.state !== "play" || this.fingers[e.getTouchId()] === undefined) return;
    const [x, y] = this.toStage(e.getTouchPosition()), k = this.padAt(x, y);
    if (k) this.fingers[e.getTouchId()] = k; // the thumb slides from one button to the next
  }

  private onEnd(e: TouchEndEvent) {
    delete this.fingers[e.getTouchId()];
  }

  private held(k: string): boolean {
    for (const id in this.fingers) if (this.fingers[id] === k) return true;
    return false;
  }

  // ---------------- the game ----------------

  private to(s: "menu" | "play") {
    this.state = s;
    this.since = 0;
    this.fingers = {};
    this.touches(s !== "play");
    this.place();
  }

  /** We are with people now: everybody begins at the same place, side by side */
  private joined(n: number) {
    this.spot = n;
    if (this.state !== "play") return;
    this.place();
    if (this.party.count) this.say("joined", "", WHITE);
  }
  /** nobody is there, and a button can look for people again */
  private get lonely(): boolean { return this.party.state === "alone" || (this.party.state === "on" && !this.party.count); }

  private react(k: string) {
    const kind = Object.keys(REACT).indexOf(k) + 1;
    if (this.clock - this.said.at < (this.said.kind === HORN ? 2 : 1.5)) return;
    this.said = { kind, n: (this.said.n + 1) % 100, at: this.clock };
    this.party.soon();
    this.play(kind === HORN ? "horn" : "tap", kind === HORN ? 0.8 : 1);
  }

  /** The car at the beginning for this time of the day, everything clean */
  private place() {
    const [, , deg] = BEGIN, taken = this.party.list.filter((o) => o.here), free = (k: number) => !taken.some((o) => Math.abs(o.x - SPOTS[k][0]) < 2.6 && Math.abs(o.y - SPOTS[k][1]) < 6);
    let k = this.spot % SPOTS.length;
    for (let n = 0; n < SPOTS.length && !free(k); n++) k = (k + 1) % SPOTS.length; // the first one where nobody stands
    const [x, y] = this.state === "menu" ? BEGIN : SPOTS[k];
    this.placed = this.clock;
    for (const o of this.party.list) o.ghost = true;
    this.car = new Car(x, y, deg / DEG);
    this.look = this.car.head;
    this.round = new Round();
    this.marks.clear();
    for (const r of this.rivals) { r.marks.clear(); r.smoke.puffs = []; }
    this.smoke.puffs = [];
    this.marksPiece.obj.enabled = this.smokePiece.obj.enabled = false;
    const L = LIGHT[this.time];
    this.sky.mat.mainPass.baseTex = TEX[L.sky];
    for (const p of this.parts) if (p.kind === "town") p.piece.mat.mainPass.baseTex = TEX[L.town]; else this.tint(p.piece, p.kind === "floor" ? L.ground : L.things);
    for (const p of [this.asphaltPiece, this.marksPiece]) this.tint(p, L.ground);
    for (const t of this.traffic) this.tint(t.root, L.things);
    this.tint(this.farPiece, L.far);
    this.tint(this.palmsPiece, L.things);
    this.lightCar();
    for (const t of this.traffic) t.d.road = -1;
  }

  private go() {
    this.to("play");
    this.play("go");
  }

  private say(w: Word, more = "", color = GOLD) {
    this.cheer = { words: this.w(w), more, at: this.clock, color };
  }

  private hear(out: Said[]) {
    for (const { what, n } of out) {
      if (what === "combo") { this.say("combo", "x" + n); this.play("combo"); }
      else if (what === "clean" || what === "strong") { this.say(what); this.play("point"); }
      else if (what === "full") { this.say("full"); this.play("combo"); }
    }
  }

  private hands(): Hands {
    return { turn: (this.held("left") ? 1 : 0) - (this.held("right") ? 1 : 0), gas: this.held("gas"), brake: this.held("brake"), hand: this.held("hand") };
  }

  private stepGame(dt: number, h: Hands) {
    const c = this.car, out: Said[] = [], far = Math.abs(c.slip) * DEG;
    c.step(dt, h);
    const [x, y] = edge(c.x, c.y);
    if (x !== c.x || y !== c.y) { c.x = x; c.y = y; c.vx *= 0.9; c.vy *= 0.9; }
    let hard = -1;
    this.free.step(dt, c, h);
    for (const w of near(c.x, c.y)) if (!this.free.passes(w)) hard = Math.max(hard, hit(c, w));
    for (const { d } of this.traffic) if (d.road >= 0 && Math.hypot(d.x - c.x, d.y - c.y) < 6) { const k = hit(c, { x: d.x, y: d.y, turn: d.head, w: 4.6, d: 1.9 }); if (k >= 0) { d.stop = 2.5; hard = Math.max(hard, k); } }
    for (const o of this.party.list) {
      if (!o.here) continue;
      const gap = Math.hypot(o.x - c.x, o.y - c.y);
      if (o.ghost) { if (gap > 5.5 && this.clock - this.placed > 3) o.ghost = false; }
      else if (gap < 6) hard = Math.max(hard, hit(c, { x: o.x, y: o.y, turn: o.head, w: 4.5, d: 1.84 }));
    }
    if (hard > 2.5 && this.clock - this.bumped > 0.4) { this.bumped = this.clock; this.shake = Math.min(1, hard / 12); this.play("crash", clamp(hard / 10, 0.3, 1)); this.round.crash(out); }
    if (this.state === "play") this.round.step(dt, c, out);
    const slide = far > 12 && c.speed > 4 ? clamp((far - 8) / 25) * clamp(c.speed / 12, 0.35, 1) : h.hand && c.speed > 4 ? 0.5 : 0, [bx, by] = INFO[CARS[this.choice]].wheels[3];
    this.smoke.step(dt, c.x, c.y, c.head, Math.abs(by), Math.abs(bx), c.vx, c.vy, slide);
    if (this.marks.step(c.x, c.y, c.head, Math.abs(by), Math.abs(bx), slide > 0.15)) this.newMarks = true;
    this.sliding = slide;
    this.squeal = mix(this.squeal, slide, 1 - Math.exp(-dt * 10));
    this.hear(out);
  }
  private free = new Free();
  private newMarks = false;
  private sliding = 0;
  private squeal = 0;

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.clock += dt;
    this.since += dt;
    this.frame++;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.clock > 4) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.lift = this.full ? 0 : LIFT;
    this.drop = this.full ? 0 : DROP;
    const job = this.frame > 2 ? this.jobs.shift() : null;
    if (job) job();

    if (this.state === "play") {
      const h = this.hands();
      this.left += dt;
      for (let n = 0; this.left >= STEP && n < 8; n++, this.left -= STEP) this.stepGame(STEP, h);
    }
    else this.sliding = 0;
    this.party.step(dt, () => this.shot());
    this.listen();
    this.drawCity(dt);
    for (const k in this.sprites) this.sprites[k].on = false;
    for (const k in this.labels) this.labels[k].on = false;
    for (const k in this.minis) if (this.state !== "play") this.minis[k].obj.enabled = false;
    if (this.state === "menu") this.drawMenu();
    else this.drawPlay();
    for (const k in this.sprites) { const s = this.sprites[k]; if (s.obj.enabled !== s.on) s.obj.enabled = s.on; }
    for (const k in this.labels) { const l = this.labels[k], o = l.st.getSceneObject(); if (o.enabled !== l.on) o.enabled = l.on; }
    const v = this.state === "play" ? this.car.kmh : 0;
    const loud = this.state === "play" ? 0.2 + 0.25 * clamp(v / 90) + (this.held("gas") ? 0.15 : 0) : 0, up = clamp((v - 25) / 65);
    this.hum("engine", loud * (1 - up));
    this.hum("engine_high", loud * up);
    this.hum("skid", this.state === "play" ? Math.max(this.squeal * 0.6, this.skids * 0.45) : 0);
    if (this.numbersLabel) this.writeNumbers();
  }

  /** What the others are told about us */
  private shot(): Shot {
    const c = this.car;
    return { t: getTime(), x: c.x, y: c.y, head: c.head, vx: c.vx, vy: c.vy, wheel: c.wheel, slide: this.sliding, car: this.choice, paint: this.paint, here: this.state === "play", kind: this.said.kind, n: this.said.n };
  }

  /** New reactions and horns of the others */
  private listen() {
    for (const o of this.party.list) {
      const h = this.heardAt[o.id];
      if (!o.talks) continue;
      if (!h) { this.heardAt[o.id] = { n: o.n, kind: 0, at: -9 }; continue; } // what it said before we came is old
      if (h.n === o.n) continue;
      const soon = this.clock - h.at < 1; // our own limit, whatever the other phone sends
      h.n = o.n;
      if (soon) continue;
      h.kind = o.kind; h.at = this.clock;
      if (o.kind === HORN && o.here && this.state === "play") { const v = clamp(1 - Math.hypot(o.x - this.car.x, o.y - this.car.y) / 60); if (v > 0.03) this.play("horn_other", v * 0.9); }
    }
  }

  // ---------------- drawing the city ----------------

  private stand(o: SceneObject, x: number, y: number, z: number, turn: number, tip = 0, lean = 0) {
    const t = o.getTransform(), up = new vec3(0, 1, 0);
    let q = quat.angleAxis(turn, up);
    if (tip) q = q.multiply(quat.angleAxis(tip, new vec3(0, 0, 1)));
    if (lean) q = q.multiply(quat.angleAxis(lean, new vec3(1, 0, 0)));
    t.setWorldPosition(new vec3(x, z, -y));
    t.setWorldRotation(q);
  }

  private drawCity(dt: number) {
    const c = this.car, L = LIGHT[this.time], V = VIEW;
    // the camera follows the way the car goes, not its nose: so the drift is seen from the side
    const way = c.speed > 3 && c.forward > -1 ? Math.atan2(c.vy, c.vx) : c.head, want = way + 0.18 * wrap(c.head - way);
    this.look += wrap(want - this.look) * (1 - Math.exp(-dt * (c.speed > 3 ? 4.5 : 2.5)));
    this.shake *= Math.exp(-dt * 5);
    const menu = this.state === "menu", turn = c.head + STAGED.turn + 0.22 * Math.sin(this.since * 0.5), look = menu ? turn + Math.PI : this.look, full = menu ? STAGED.far : V.back + clamp(c.speed / FEEL.top);
    let room = full;
    while (!menu && room > 2.5 && indoors(c.x - Math.cos(look) * room, c.y - Math.sin(look) * room)) room -= 0.5; // a wall behind the car: closer and higher
    this.room = menu || room < this.room ? room : mix(this.room, room, 1 - Math.exp(-dt * 3));
    const back = this.room, high = menu ? STAGED.high : V.high + 0.45 * (full - back) + Math.sin(this.clock * 47) * 0.14 * this.shake, pitch = menu ? STAGED.pitch / DEG : V.pitch + (this.full ? 0 : 5 / DEG) + 0.06 * (full - back);
    const cx = c.x - Math.cos(look) * back, cy = c.y - Math.sin(look) * back, e = this.eye.getTransform();
    this.seat = [cx, cy, high]; this.sight = [look, pitch];
    e.setWorldPosition(new vec3(cx, high, -cy));
    e.setWorldRotation(quat.angleAxis(look - Math.PI / 2, new vec3(0, 1, 0)).multiply(quat.angleAxis(-pitch + Math.sin(this.clock * 39) * 0.02 * this.shake, new vec3(1, 0, 0))));
    this.sky.obj.getTransform().setWorldPosition(new vec3(cx, high, -cy));

    const key = Math.floor(cx / 10) + "," + Math.floor(cy / 10), near2 = this.frame % 2 === 0 || menu;
    if (key !== this.asphaltAt) { this.asphaltAt = key; asphalt(cx, cy, this.soup); this.fill(this.asphaltPiece, this.soup); }
    this.farPiece.obj.getTransform().setWorldPosition(new vec3(cx, 0, -cy));
    if (near2) { horizon(this.soup, cx, cy); this.fill(this.farPiece, this.soup); palms(this.soup, look, cx, cy, SEEN.palms); this.show(this.palmsPiece, this.soup.i.length > 0); if (this.soup.i.length) this.fill(this.palmsPiece, this.soup); }
    let made = 0;
    const C = Math.cos(look), S = Math.sin(look);
    const gap = (p: Part) => { const dx = p.x - cx, dy = p.y - cy, ux = Math.cos(p.turn), uy = Math.sin(p.turn), along = clamp(-(dx * ux + dy * uy), -p.r, p.r); return Math.hypot(dx + along * ux, dy + along * uy); };
    const close = this.parts.filter((p) => p.kind === "cars").map(gap).sort((a, b) => a - b); // at a crossing there would be too many groups of parked cars: the two nearest, a third one only when it is close
    for (const p of this.parts) {
      // how far it is from the camera, and is any end of it ahead
      const dx = p.x - cx, dy = p.y - cy, ux = Math.cos(p.turn), uy = Math.sin(p.turn), far = gap(p), on = far < p.far && dx * C + dy * S + Math.abs(ux * C + uy * S) * p.r > -14 && (!p.side || seen(p, cx, cy)) && (p.kind !== "cars" || far <= close[1] || (far === close[2] && far < 30));
      if (on && p.make && (made < BUSY || this.frame < 3)) { made++; this.fill(p.piece, p.make()); p.make = null; }
      this.show(p.piece, on && !p.make);
      if (on && p.kind === "town") this.tint(p.piece, L.town === "town" ? L.things : [1, 1, 1], Math.round(10 * clamp((SEEN.town - far) / (SEEN.town - SEEN.fade))) / 10);
    }
    this.drawCars(dt, menu);
    this.drawRivals(dt, menu);

    if (this.newMarks && this.frame % 2 === 0) { this.newMarks = false; this.soup.clear(); this.marks.draw(this.soup); for (const r of this.rivals) if (r.o) r.marks.draw(this.soup); if (this.soup.i.length) { this.marksPiece.obj.enabled = true; this.fill(this.marksPiece, this.soup); } }
    this.soup.clear();
    for (const r of this.rivals) if (r.o) r.smoke.draw(this.soup, look, cx, cy, high);
    this.smoke.draw(this.soup, look, cx, cy, high);
    const some = this.soup.i.length > 0;
    if (some) { this.fill(this.smokePiece, this.soup); this.tint(this.smokePiece, L.smoke); }
    if (this.smokePiece.obj.enabled !== some) this.smokePiece.obj.enabled = some;
  }

  private show(p: Piece, on: boolean) { if (p.obj.enabled !== on) p.obj.enabled = on; }

  private drawCars(dt: number, menu: boolean) {
    const c = this.car, { root, wheels, shade } = this.mine, info = INFO[CARS[this.choice]], turn = c.head;
    {
      this.rise += (ground(c.x, c.y) - this.rise) * (1 - Math.exp(-dt * 14));
      this.stand(root.obj, c.x, c.y, this.rise, turn, 0, clamp(c.w * c.speed * 0.0022, -0.06, 0.06));
      this.stand(shade.obj, c.x, c.y, this.rise, turn);
      this.reflect(turn);
      wheels.forEach((w, i) => { const [x, y] = info.wheels[i], t = w.obj.getTransform(); t.setLocalPosition(new vec3(x, info.r, -y)); t.setLocalRotation(quat.angleAxis(x > 0 ? c.wheel * 0.5 - clamp(c.slip, -0.5, 0.5) * (c.sliding ? 0.8 : 0) : 0, new vec3(0, 1, 0)).multiply(quat.angleAxis(-c.rolled / info.r * 1, new vec3(0, 0, 1)))); });
    }
    const quiet = menu || this.party.count > 0; // with people the street is theirs: cars that only one of them sees would be in the way
    for (const { d, root: other, shade: under } of this.traffic) {
      if (quiet) { d.road = -1; this.show(other, false); this.show(under, false); continue; }
      const far = Math.hypot(d.x - c.x, d.y - c.y);
      if (d.road < 0 || far > 300 || !drive(d, dt)) { d.road = -1; if (!enter(d, c.x, c.y, 110, 260, Math.random)) d.road = -1; }
      const on = d.road >= 0;
      this.show(other, on); this.show(under, on);
      if (on) { this.stand(other.obj, d.x, d.y, 0, d.head); this.stand(under.obj, d.x, d.y, 0, d.head); }
    }
  }
  private rise = 0;

  /** The cars of the others, with their smoke and their marks */
  private drawRivals(dt: number, menu: boolean) {
    const list = this.party.list, c = this.car, seen = (o: Other) => !menu && o.here && this.onScreen(o.x, o.y, 0.7)[2] > -5 && Math.hypot(o.x - this.seat[0], o.y - this.seat[1]) > 2.9 && /* never a car around the camera */ Math.hypot(o.x - c.x, o.y - c.y) < 300;
    this.skids = 0;
    for (const r of this.rivals) if (r.o && list.indexOf(r.o) < 0) { r.o = null; r.marks.clear(); r.smoke.puffs = []; this.newMarks = true; this.show(r.root, false); this.show(r.shade, false); }
    for (const o of list) if (!this.rivals.some((r) => r.o === o)) { const r = this.rivals.find((q) => !q.o); if (r) r.o = o; }
    const far = (r: Rival) => Math.hypot(r.o.x - c.x, r.o.y - c.y), order = this.rivals.filter((r) => r.o).sort((a, b) => far(a) - far(b));
    order.forEach((r, i) => {
      const o = r.o, on = seen(o), d = far(r), car = CARS[o.car], info = INFO[car];
      if (!menu && o.here && d < SMOKES) {
        const [bx, by] = info.wheels[3];
        r.smoke.step(dt, o.x, o.y, o.head, Math.abs(by), Math.abs(bx), o.vx, o.vy, o.slide);
        if (r.marks.step(o.x, o.y, o.head, Math.abs(by), Math.abs(bx), o.slide > 0.15)) this.newMarks = true;
        this.skids = Math.max(this.skids, o.slide * clamp(1 - d / 60));
      } else r.smoke.puffs = [];
      this.show(r.root, on); this.show(r.shade, on);
      if (!on) return;
      r.fine = i < FINE.most && d < FINE.near + (r.fine ? 4 : 0);
      const shape = car + r.fine;
      if (r.shape !== shape) {
        r.shape = shape;
        const [b, k, w] = this.meshOf(car, !r.fine).map((n) => this.meshes[n]);
        r.root.visual.mesh = b; r.coat.visual.mesh = k; for (const q of r.wheels) { q.visual.mesh = w; q.mat.mainPass.baseTex = TEX[car + "_wheel"]; }
        r.root.mat.mainPass.baseTex = TEX[car + "_body"]; r.coat.mat.mainPass.baseTex = TEX[car + "_coat"];
      }
      this.lightRival(r);
      const z = ground(o.x, o.y), speed = Math.hypot(o.vx, o.vy), slip = speed < 2 ? 0 : wrap(o.head - Math.atan2(o.vy, o.vx));
      this.stand(r.root.obj, o.x, o.y, z, o.head);
      this.stand(r.shade.obj, o.x, o.y, z, o.head);
      r.wheels.forEach((w, k) => { const [x, y] = info.wheels[k], other = y < 0, t = w.obj.getTransform(); t.setLocalPosition(new vec3(x, info.r, -y)); t.setLocalRotation(quat.angleAxis((other ? Math.PI : 0) + (x > 0 ? o.wheel * 0.5 - clamp(slip, -0.5, 0.5) * (o.slide > 0.15 ? 0.8 : 0) : 0), new vec3(0, 1, 0)).multiply(quat.angleAxis((other ? 1 : -1) * (o.rolled / info.r), new vec3(0, 0, 1)))); });
    });
  }
  private skids = 0;
  private sight = [0, 0]; // where the camera looks: around, down

  /** A place in the city on the screen: x, y in pixels, and how far it is in front of the camera */
  private onScreen(x: number, y: number, z: number): number[] {
    const [cx, cy, high] = this.seat, [look, down] = this.sight, dx = x - cx, dy = y - cy, C = Math.cos(look), S = Math.sin(look), f = dx * C + dy * S, r = dx * S - dy * C, u = z - high, c = Math.cos(down), s = Math.sin(down);
    const deep = f * c - u * s, up = f * s + u * c, k = Math.tan(this.eye.fov / 2) * Math.max(deep, 0.01), X = r / (k * this.eye.aspect), Y = up / k;
    return [((X / this.stage.hw + 1) / 2) * STAGE_W, ((1 - Y / this.stage.hh) / 2) * STAGE_H, deep];
  }

  /** The street moves over the car while it turns, as on a real one */
  private reflect(turn: number) {
    const car = CARS[this.choice], from = PARTS[car], p = this.mine.mirror;
    this.show(p, !!from);
    if (!from) return;
    const m = mirrors[car] || (mirrors[car] = new Mirror(car)), [x, y, z] = this.seat;
    if (m.look(turn, x - this.car.x, y - this.car.y, z - this.rise) || this.mirrored !== car) { this.fill(p, m.s); this.mirrored = car; }
  }
  private mirrored = "";
  private seat = [0, 0, 0]; // where the camera is

  // ---------------- drawing the screen ----------------

  private rect(x: number, y: number, w: number, h: number): Rect {
    return Rect.create((x / STAGE_W) * 2 - 1, ((x + w) / STAGE_W) * 2 - 1, 1 - ((y + h) / STAGE_H) * 2, 1 - (y / STAGE_H) * 2);
  }

  /** left, top, width, height */
  private put(name: string, b: number[], tex: Texture, color = WHITE, alpha = 1, k = 1, deg = 0) {
    if (alpha <= 0.01 || k <= 0.01 || !tex) return;
    const s = this.sprites[name], w = b[2] * k, h = b[3] * k, x = b[0] + b[2] / 2 - w / 2, y = b[1] + b[3] / 2 - h / 2, at = x + "," + y + "," + w + "," + h + "," + deg, look = color + alpha;
    s.on = true;
    if (s.tex !== tex) { s.tex = tex; s.img.mainPass.baseTex = tex; }
    if (s.look !== look) { const c = rgb(color); s.look = look; s.img.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha); }
    if (s.at !== at) { s.at = at; s.st.anchors = this.rect(x, y, w, h); if (deg || name === "Me") s.st.rotation = quat.angleAxis(-deg / DEG, new vec3(0, 0, 1)); }
  }

  /** The middle of the words at x, y; size in pixels */
  private write(name: string, words: string, x: number, y: number, size: number, wide: number, color = SAND, alpha = 1) {
    if (size <= 1 || alpha <= 0.01 || !words) return;
    const l = this.labels[name], t = l.text, down = (/[\u0600-\u06FF]/.test(words) ? 13 : 17) / 92, at = x + "," + (y + down * size) + "," + wide + "," + size, look = color + alpha;
    l.on = true;
    if (l.at !== at) { l.at = at; l.st.anchors = this.rect(x - wide / 2, y + down * size - size * 0.8, wide, size * 1.6); t.size = size * PX_TO_SIZE; }
    if (l.look !== look) { const c = rgb(color); l.look = look; t.textFill.color = new vec4(c[0], c[1], c[2], Math.min(1, alpha)); }
    if (t.text !== words) t.text = words;
  }
  /** A word and its number beside it: the number on the left in Arabic, on the right in English */
  private pair(name: string, word: string, number: string, x: number, y: number, size: number, color: string) {
    const side = this.lang === "ar" ? -1 : 1, a = word.length * size * 0.5, b = number.length * size * 0.62, gap = size * 0.3, all = a + b + gap;
    this.write(name, word, x - side * (all / 2 - a / 2), y, size, a * 1.5, color);
    this.write(name + "Number", number, x + side * (all / 2 - b / 2), y, size, b * 1.6, color);
  }
  private w(k: Word): string { return WORDS[k][this.lang]; }

  private drawMenu() {
    const t = this.since;
    this.put("Dim", [-400, 1000, 1880, 1700], TEX.shade, WHITE, 0.82);
    this.write("Title", this.w("title"), TITLE[0], TITLE[1], this.lang === "ar" ? 104 : 124, 1000, WHITE);
    this.write("Under", this.w("under"), UNDER[0], UNDER[1], 38, 900, WHITE);
    this.put("LangPlate", [LANG[0] - LANG[2] / 2, LANG[1] - LANG[3] / 2, LANG[2], LANG[3]], TEX.pill, INK, 0.66);
    this.write("Lang", this.w("other"), LANG[0], LANG[1], 36, LANG[2] - 30);
    DAYS.forEach((d, i) => {
      const on = d === this.time, [x, y] = TIMES[i];
      this.put("Day_" + d, [x - TIME_SIZE[0] / 2, y - TIME_SIZE[1] / 2, TIME_SIZE[0], TIME_SIZE[1]], TEX.pill, on ? GOLD : INK, on ? 1 : 0.66);
      this.write("DayWord_" + d, this.w(d), x, y, 34, TIME_SIZE[0] - 20, on ? INK : SAND);
    });
    const size = (tex: Texture, W: number, H: number) => { const a = tex.getWidth() / Math.max(1, tex.getHeight()), w = Math.min(W, H * a); return [w, w / a]; };
    CARS.forEach((n, i) => {
      const x = CARDS.x + i * CARDS.step, on = i === this.choice, tex = TEX[n + "_cut"];
      this.put("Card" + i, [x, CARDS.y, CARDS.w, CARDS.h], on ? TEX.card_on : TEX.card);
      if (tex) { const [w, h] = size(tex, 168, 104); this.put("Small" + i, [x + CARDS.w / 2 - w / 2, CARDS.y + CARDS.h / 2 - h / 2, w, h], tex); }
    });
    PAINT.forEach((c, i) => {
      const x = COLOURS.x + i * COLOURS.step, on = i === this.paint, r = COLOURS.r + (on ? 5 : 0);
      this.put("Dot" + i, [x - r, COLOURS.y - r, 2 * r, 2 * r], TEX.dot, c);
      this.put("Ring" + i, [x - r - 7, COLOURS.y - r - 7, 2 * r + 14, 2 * r + 14], TEX.ring, on ? GOLD : WHITE, on ? 1 : 0.55);
    });
    const beat = 1 + 0.015 * Math.sin(t * 5);
    this.put("Go", GO, TEX.go, WHITE, 1, beat);
    this.write("GoWord", this.w("go"), GO[0] + GO[2] / 2, GO[1] + 62, 74 * beat, 760, WHITE);
  }

  private drawPlay() {
    this.drawNames();
    const r = this.round, c = this.car, D = this.drop, party = this.party, plate = (n: string, b: number[], a = 0.5) => this.put(n, [b[0], b[1] + D, b[2], b[3]], TEX[b[3] > 120 ? "plate" : "pill"], INK, a);
    plate("SpeedPlate", SPEED);
    this.write("Speed", String(Math.round(c.kmh)), SPEED[0] + 115, SPEED[1] + D + 62, 96, 220, WHITE);
    this.write("Kmh", this.w("kmh"), SPEED[0] + 115, SPEED[1] + D + 124, 30, 200, GOLD);
    if (party.state !== "off") {
      plate("CountPlate", COUNT, 0.62);
      const n = party.count + 1, dots = ".".repeat(1 + (Math.floor(this.clock * 2) % 3));
      if (party.count && this.lang === "en") this.write("Count", n + " " + this.w("people"), COUNT[0] + 125, COUNT[1] + D + 32, 34, 230, WHITE);
      else if (party.count) this.pair("Count", this.w("people"), String(n), COUNT[0] + 125, COUNT[1] + D + 32, 34, WHITE);
      else this.write("Count", this.lonely ? this.w("find") : this.w("looking") + dots, COUNT[0] + 125, COUNT[1] + D + 32, 34, 230, this.lonely ? GOLD : WHITE);
    }
    plate("GaragePlate", GARAGE, 0.62);
    this.write("Garage", this.w("cars"), GARAGE[0] + 125, GARAGE[1] + D + 32, 34, 230, WHITE);
    { plate("AnglePlate", ANGLE, 0.62); this.pair("Angle", this.w("angle"), r.angle + "°", ANGLE[0] + 95, ANGLE[1] + D + 31, 34, r.angle >= 40 ? "#FF8A6B" : WHITE); }
    for (const k in PADS) { const b = PADS[k]; this.put("Pad_" + k, [b[0], b[1] - this.lift, b[2], b[3]], TEX[k + (this.held(k) ? "_on" : "")]); }
    const pad = (n: string, k: string, w: Word) => { const b = PADS[k]; this.write(n, this.w(w), b[0] + b[2] / 2, b[1] - this.lift + b[3] * 0.76, Math.min(50, b[2] * 0.26), b[2] - 14, WHITE); };
    pad("Gas", "gas", "gas"); pad("Brake", "brake", "brake"); pad("Hand", "hand", "hand");
    const rest = this.clock - this.said.at, wait = this.said.kind === HORN ? 2 : 1.5;
    Object.keys(REACT).forEach((k, i) => {
      const [x, y, w, h] = REACT[k], b = [x, y - this.lift, w, h], a = rest < wait ? 0.4 : 1;
      if (!party.count) return; // nobody would see it
      this.put("React_" + k, b, rest < 0.2 && this.said.kind === i + 1 ? TEX.react_pad_on : TEX.react_pad, WHITE, rest < 0.2 ? 1 : a);
      this.put("Icon_" + k, [b[0] + w * 0.16, b[1] + h * 0.16, w * 0.68, h * 0.68], TEX["react_" + k], WHITE, rest < 0.2 ? 1 : a);
    });
    this.drawMini();
    const t = this.clock - this.cheer.at;
    if (t < 1.6) { // the number has a line of its own: in Arabic it would jump to the other side
      const on = clamp((1.6 - t) / 0.3), y = CHEER[1] + this.drop - 24 * t;
      this.write("Cheer", this.cheer.words, CHEER[0], y, 62 * pop(t), 1000, this.cheer.color, on);
      this.write("CheerNumber", this.cheer.more, CHEER[0], y + 78, 76 * pop(t - 0.08), 600, this.cheer.color, on);
    }
  }

  private drawMini() {
    const [x, top, r] = MINI, y = top + this.drop, c = this.car, [o, a, d] = this.world;
    this.put("MiniBack", [x - r - 8, y - r - 8, 2 * r + 16, 2 * r + 16], TEX.mini);
    this.party.list.forEach((o, i) => { // the others; those farther away stand on the edge, so you can find them
      if (!o.here || i >= PEOPLE.most) return;
      let dx = (o.x - c.x) * 0.42, dy = (c.y - o.y) * 0.42; const l = Math.hypot(dx, dy), k = l > r - 8 ? (r - 8) / l : 1; dx *= k; dy *= k;
      this.put("Blip" + i, [x + dx - 11, y + dy - 11, 22, 22], TEX.dot, "#5BE0FF");
    });
    this.put("Me", [x - 22, y - 25, 44, 48], TEX.me, WHITE, 1, 1, 90 - c.head * DEG);
    if (this.frame % 3 && this.minis.MiniTwo.obj.enabled) return;
    for (const [name, kind, half, color, alpha] of [["MiniTwo", 2, 2.5, "#F4E2BF", 0.65], ["MiniThree", 3, 4, GOLD, 1]] as [string, number, number, string, number][]) {
      const s = this.soup, p = this.minis[name];
      s.clear();
      const at = (X: number, Y: number) => { s.v.push(o[0] + X * a[0] + Y * d[0], o[1] + X * a[1] + Y * d[1], o[2] + X * a[2] + Y * d[2], 0.5, 0.5); return s.count - 1; };
      for (const [x0, y0, x1, y1] of small(c.x, c.y, r, 0.42, kind)) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * half, ny = ((x1 - x0) / l) * half; s.quad(at(x + x0 + nx, y + y0 + ny), at(x + x0 - nx, y + y0 - ny), at(x + x1 - nx, y + y1 - ny), at(x + x1 + nx, y + y1 + ny)); }
      p.obj.enabled = s.i.length > 0;
      if (s.i.length) { this.fill(p, s); this.tint(p, rgb(color), alpha); }
    }
  }

  /** The names over the cars, and the reactions on top of them: ours first, then from near to far; nothing lies on something else */
  private drawNames() {
    const P = this.party;
    if (P.state !== "on" || !P.count) return;
    const D = this.drop, c = this.car, high = (car: number) => (car > 2 ? 2.2 : 1.75), full: number[][] = [[MINI[0] - MINI[2], MINI[1] - MINI[2] + D, 2 * MINI[2], 2 * MINI[2]], [SPEED[0], SPEED[1] + D, SPEED[2], 224], [COUNT[0], COUNT[1] + D, COUNT[2], 144]];
    const hits = (b: number[]) => full.some((q) => b[0] < q[0] + q[2] + 4 && b[0] + b[2] > q[0] - 4 && b[1] < q[1] + q[3] + 4 && b[1] + b[3] > q[1] - 4);
    const all = P.list.filter((o) => o.here).map((o) => ({ o, d: Math.hypot(o.x - c.x, o.y - c.y) })).filter((q) => q.d < NAMES).sort((a, b) => a.d - b.d);
    const draw = (slot: number, name: string, x: number, y: number, z: number, d: number, mine: boolean, kind: number, age: number) => {
      const [X, Y, deep] = this.onScreen(x, y, z);
      if (deep < 2 || X < -60 || X > STAGE_W + 60) return;
      const k = mine ? 1 : clamp(12 / d, 0.76, 1), w = (Array.from(name).length * TAG.size * (/[\u0600-\u06FF]/.test(name) ? 0.47 : 0.56) + TAG.more) * k, h = TAG.high * k, stay = kind === HORN ? 1 : 2.5, shows = kind > 0 && age < stay, bw = BUBBLE.wide * k, bh = bw * 1.156, left = clamp(X, w / 2 + 12, STAGE_W - w / 2 - 12);
      const box = (top: number, b: boolean) => (b ? [left - Math.max(w, bw) / 2, top - bh, Math.max(w, bw), h + bh] : [left - w / 2, top, w, h]);
      for (const bubble of shows ? [true, false] : [false]) for (let up = 0; up <= 230; up += 12) {
        const top = Y - 8 - h - up;
        if (hits(box(top, bubble))) continue;
        full.push(box(top, bubble));
        const a = mine ? 1 : clamp((NAMES - d) / 12);
        this.put("Tag" + slot, [left - w / 2, top, w, h], mine ? TEX.tag_mine : TEX.pill, mine ? WHITE : INK, mine ? 1 : 0.66 * a);
        this.write("Name" + slot, name, left, top + h / 2, TAG.size * k, w - 16, mine ? GOLD : WHITE, a);
        if (bubble) {
          const u = age / 0.25, grow = u < 0.6 ? (u / 0.6) * 1.15 : u < 1 ? 1.15 - ((u - 0.6) / 0.4) * 0.15 : 1, out = clamp((stay - age) / 0.3), W = bw * grow, H = bh * grow, f = W * 0.74;
          this.put("Bubble" + slot, [left - W / 2, top - H, W, H], TEX.react_bubble, WHITE, out);
          this.put("Face" + slot, [left - f / 2, top - H + (W - f) / 2, f, f], TEX["react_" + Object.keys(REACT)[kind - 1]], WHITE, out);
        }
        return;
      }
    };
    draw(0, P.me || this.w("me"), c.x, c.y, this.rise + high(this.choice), 0, true, this.said.kind, this.clock - this.said.at);
    all.forEach(({ o, d }, i) => { const h = this.heardAt[o.id]; if (i < PEOPLE.most - 1) draw(i + 1, o.name || this.w("guest"), o.x, o.y, high(o.car), d, false, h ? h.kind : 0, h ? this.clock - h.at : 99); });
  }

  // ---------------- numbers, for testing ----------------

  private buildNumbers() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, 0.4, 0.58);
    this.numbersLabel = o.createComponent("Component.Text") as Text;
    this.numbersLabel.size = 26;
    this.numbersLabel.setRenderOrder(this.order++);
  }

  private writeNumbers() {
    const c = this.car;
    this.numbersLabel.text = this.state.toUpperCase() + "   FPS " + Math.round(this.fps) + "  LOW " + Math.round(this.worst) + "  FULL " + (this.full ? "yes" : "no")
      + "\nX " + Math.round(c.x) + "  Y " + Math.round(c.y) + "  SLIP " + Math.round(c.slip * DEG) + "  SMOKE " + this.smoke.puffs.length
      + "\nTOUCHES " + Object.keys(this.fingers).map((k) => this.fingers[k as any] || "?").join(",") + "  JOBS " + this.jobs.length
      + "\nNET " + this.party.state + "  PEOPLE " + (this.party.count + 1) + "  SENT " + this.party.sent + "  GOT " + this.party.got + "\n" + this.party.note.slice(0, 44);
  }
}
