// Rig.ts: where the eyes and legs go on ANY drawing, and how it moves. Plain maths, no Lens Studio API here.
// Units: screen pixels on 1080x1920, y goes DOWN, turn in degrees clockwise. A figure's own origin is the middle of the drawing's box.

export interface Rig {
    /** Middle of the drawing inside the drawing picture, in picture pixels (top left origin) */
    cx: number; cy: number;
    /** Half size of the drawing after scaling, in screen pixels */
    halfW: number; halfH: number;
    /** Multiply picture pixels by this to get screen pixels */
    scale: number;
    /** Middle of the pair of eyes, and the scale of the eye pictures */
    eyes: { x: number; y: number; s: number };
    /** Where the two legs start: left, right */
    hips: number[][];
}
export interface Leg { knee: number[]; ankle: number[]; /** 1: the shoe points right, -1: left */ dir: number; turn: number }
export interface Pose {
    /** Moves the whole figure, on top of its place on the screen */
    dx: number; dy: number;
    /** Body only: turn and squash about the middle of the drawing. Legs do not turn with it. */
    turn: number; sx: number; sy: number;
    legs: Leg[];
    /** Pupils: -1..1 */
    look: number[];
    eyeScale: number; closed: boolean;
    /** 0..1: how far the legs have grown */
    grown: number;
}

/** Longest side of the living drawing on the screen */
export const FIGURE = 300;
/** Length of thigh and of shin (shorter only while the legs are growing: stretch the limb picture between its two ends) */
export const BONE = 54;
/** Height of the ankle above the sole */
export const SOLE = 38;
export const LEG = 96; // hip to ankle when standing; less than two bones, so the knee stays a little bent

/**
 * filled(x, y): is there ink at this pixel of the drawing picture (top left origin)? Returns null when nothing or only a dot was drawn.
 * step: look at every n-th pixel only.
 */
export function makeRig(w: number, h: number, filled: (x: number, y: number) => boolean, pixelSize: number, step = 3): Rig | null {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const low: number[] = []; // lowest ink of every column
    for (let x = 0; x < w; x += step) {
        let bottom = -1;
        for (let y = h - 1; y >= 0; y -= step) if (filled(x, y)) { if (bottom < 0) bottom = y; y0 = Math.min(y0, y); }
        low.push(bottom);
        if (bottom >= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, bottom); }
    }
    const bw = x1 - x0, bh = y1 - y0;
    if (!(Math.max(bw, bh) * pixelSize >= 60)) return null;
    const scale = Math.min(FIGURE / Math.max(bw, bh), pixelSize * 1.6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // a leg starts at the lowest ink around 28% / 72% of the width; a very thin drawing still gets its legs apart
    const hip = (side: number) => {
        const want = cx + side * bw * .22, reach = Math.max(bw * .13, step * 2);
        let best = -1, bx = want;
        for (let i = 0; i < low.length; i++) if (low[i] >= 0 && Math.abs(i * step - want) <= reach && low[i] > best) { best = low[i]; bx = i * step; }
        if (best < 0) { // a gap here: take the nearest column that has ink
            let near = Infinity;
            for (let i = 0; i < low.length; i++) if (low[i] >= 0 && Math.abs(i * step - want) < near) { near = Math.abs(i * step - want); best = low[i]; bx = i * step; }
        }
        return [(bx - cx) * scale, (best - cy) * scale - 8];
    };
    const hips = [hip(-1), hip(1)], gap = hips[1][0] - hips[0][0];
    if (gap < 44) { const m = (hips[0][0] + hips[1][0]) / 2; hips[0][0] = m - 22; hips[1][0] = m + 22; }
    const halfW = (bw * scale) / 2, halfH = (bh * scale) / 2, s = Math.max(.62, Math.min(1.05, (halfW * 2) / 235));
    return { cx, cy, halfW, halfH, scale, hips, eyes: { x: 0, y: Math.max(-halfH * .3, -halfH + 46 * s), s: halfH < 60 ? s * .85 : s } };
}

/** Bends the knee: hip and ankle are given, side is the way the knee points */
function leg(hip: number[], ankle: number[], side: number, dir: number, turn: number, bone = BONE): Leg {
    const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.max(1, Math.sqrt(dx * dx + dy * dy)), k = Math.min(1, (2 * bone - .5) / d);
    const a = [hip[0] + dx * k, hip[1] + dy * k], half = (d * k) / 2, up = Math.sqrt(Math.max(0, bone * bone - half * half));
    return { knee: [hip[0] + (dx * k) / 2 + (dy / d) * up * side, hip[1] + (dy * k) / 2 - (dx / d) * up * side], ankle: a, dir, turn };
}
/** Height of the figure's origin above the ground when it stands */
export const standing = (r: Rig) => Math.max(r.hips[0][1], r.hips[1][1]) + LEG + SOLE;
/** Hips after the body has turned and squashed, so the legs never come off */
function hipsOf(r: Rig, turn: number, sx: number, sy: number): number[][] {
    const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return r.hips.map(([x, y]) => [x * sx * c - y * sy * s, x * sx * s + y * sy * c]);
}
/** ground: sole height measured from the origin of a figure standing still */
const ankleY = (r: Rig) => standing(r) - SOLE;

/** Seconds of the coming-alive moment: eyes pop, it looks down, legs grow, it hops */
export const POP = 1.9;
export function pop(r: Rig, t: number): Pose {
    const back = (u: number) => { const v = Math.max(0, Math.min(1, u)) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
    const grown = back((t - .75) / .35), hop = t > 1.25 && t < 1.7 ? Math.sin(((t - 1.25) / .45) * Math.PI) : 0;
    const land = t >= 1.7 ? Math.exp(-(t - 1.7) * 14) : 0, start = t < .3 ? Math.sin((t / .3) * Math.PI) * .12 : 0;
    const sx = 1 + start + land * .12 - hop * .05, sy = 1 - start - land * .14 + hop * .07, h = hipsOf(r, 0, sx, sy), dy = -hop * 70;
    const legs = [-1, 1].map((k, i) => leg(h[i], [r.hips[i][0] + k * (10 + hop * 34), r.hips[i][1] + (ankleY(r) - r.hips[i][1]) * Math.max(0, Math.min(1, grown)) - hop * 34], k, k, -k * hop * 26, BONE * Math.max(.05, Math.min(1, grown))));
    return { dx: 0, dy, turn: 0, sx, sy, legs, look: t < .55 ? [0, -.2] : t < 1.2 ? [0, 1] : [0, 0], eyeScale: Math.max(0, back((t - .15) / .3)), closed: false, grown: Math.max(0, Math.min(1, grown)) };
}

/** One full walking cycle (two steps) in seconds, and how far it carries the figure */
export const STEP_TIME = .64, STRIDE = 150;
/** way: 1 walks right, -1 left. Move the figure's x by way * STRIDE * (t / STEP_TIME). A foot lands at every half cycle: play `step` then. */
export function walk(r: Rig, t: number, way: number): Pose {
    const u = t / STEP_TIME, bob = Math.abs(Math.sin(u * 2 * Math.PI)), turn = way * 3 + Math.sin(u * 2 * Math.PI) * 5, h = hipsOf(r, turn, 1, 1);
    const legs = [0, 1].map((i) => {
        const p = (u + i / 2) % 1, on = p < .5, q = on ? p * 2 : (p - .5) * 2; // first half on the ground, second half swinging forward
        const x = (on ? .25 - q * .5 : -.25 + (q * q * (3 - 2 * q)) * .5) * STRIDE * way, lift = on ? 0 : Math.sin(q * Math.PI) * 34;
        const toe = on ? 0 : 26 * Math.sin(q * 2 * Math.PI); // the heel comes up first, then the toe
        return leg(h[i], [r.hips[i][0] * .8 + x, ankleY(r) - lift - Math.abs(toe) * .5 + bob * 10], way, way, way * toe);
    });
    return { dx: 0, dy: -bob * 10, turn, sx: 1, sy: 1, legs, look: [way * .7, 0], eyeScale: 1, closed: u % 5 > 4.75, grown: 1 };
}

/** The leap from the ground to the head: move the origin along a curve while this plays, u from 0 to 1 */
export const LEAP = .7;
export function leap(r: Rig, u: number): Pose {
    const crouch = u < .2 ? Math.sin((u / .2) * Math.PI) : 0, air = Math.max(0, Math.sin(((u - .2) / .8) * Math.PI)), sx = 1 + crouch * .1 - air * .06, sy = 1 - crouch * .14 + air * .1, h = hipsOf(r, 0, sx, sy);
    return { dx: 0, dy: crouch * 14, turn: 0, sx, sy, legs: [-1, 1].map((k, i) => leg(h[i], [r.hips[i][0] + k * (8 + air * 30), ankleY(r) - crouch * 14 - air * 40], k, k, -k * air * 26)), look: [0, u < .8 ? -.9 : .4], eyeScale: 1 + air * .12, closed: false, grown: 1 };
}

/** Seconds of one beat of dance.wav (120 beats a minute) */
export const BEAT = .5;
/** Eight beats: four side kicks, two hops, a spin-like wiggle. t = the time inside dance.wav, so it stays on the beat. */
export function dance(r: Rig, t: number): Pose {
    const b = (t / BEAT) % 8, n = Math.floor(b), f = b - n, hit = Math.sin(f * Math.PI), side = n % 2 ? -1 : 1, G = ankleY(r);
    let turn = 0, dy = 0, sx = 1, sy = 1, a = [[r.hips[0][0] - 6, G, -1, 0], [r.hips[1][0] + 6, G, 1, 0]];
    if (n < 4) { // kick to one side, lean to the other
        turn = -side * 13 * hit; sy = 1 - .05 * (1 - hit); sx = 1 + .05 * (1 - hit);
        const i = side > 0 ? 1 : 0; a[i] = [r.hips[i][0] + side * (6 + 66 * hit), G - 58 * hit, side, -side * 34 * hit];
    } else if (n < 6) { // hop with both feet out
        dy = -58 * hit; sy = 1 + .1 * hit - .1 * (1 - hit); sx = 1 - .06 * hit + .08 * (1 - hit);
        a = a.map(([x], i) => { const k = i ? 1 : -1; return [x + k * 30 * hit, G - 30 * hit, k, -k * 26 * hit]; });
    } else { // wiggle: knees together and apart, body rocks twice a beat
        turn = Math.sin(b * 2 * Math.PI) * 11; dy = 8 * Math.abs(Math.sin(b * 2 * Math.PI));
        a = a.map(([x, y, k]) => [x, y - dy, k, 0]);
    }
    const h = hipsOf(r, turn, sx, sy);
    return { dx: 0, dy, turn, sx, sy, legs: a.map(([x, y, k, tt], i) => leg(h[i], [x, y], n >= 6 && Math.sin(b * 2 * Math.PI) > 0 ? -k : k, k, tt)), look: [side * .5, 0], eyeScale: 1, closed: n < 4 || n >= 6, grown: 1 };
}
