// Fx.ts — the shape of every burst, as plain data. No Lens API (the preview draws the same particles).
//
// Rule: every burst starts at the EDGE of a face feature and flies OUTWARD, so it is big and clear
// but never parks on the eyes / nose. Rings stay under ~0.6 face widths.
//
// Units: x, y = screen fractions from the top-left. Sizes and speeds = screen-width units (per second).

import { FacePoints, Pt } from "./Layout";
import { Inst } from "./Music";

export type FxTex = "ring" | "star" | "glow";

export interface Particle {
  tex: FxTex; x: number; y: number; vx: number; vy: number;
  s0: number; s1: number; dur: number; spin: number;
}

const UP = -Math.PI / 2;

/**
 * Particles for one hit.
 *   k       1 = live hit, 0.6 = loop playback (smaller, fewer)
 *   spread  the Fx Spread input
 *   left    for the bell: which cheek
 */
export function burstParticles(inst: Inst, P: FacePoints, k: number, spread: number, aspect: number, left: boolean): Particle[] {
  const out: Particle[] = [];
  const w = P.faceW * k;
  const sp = spread > 0 ? spread : 1;
  const one = (tex: FxTex, x: number, y: number, vx: number, vy: number, s0: number, s1: number, dur: number, spin = 0) =>
    out.push({ tex, x, y, vx, vy, s0, s1, dur, spin });
  // n particles on a fan of angles a0..a1 (0 = right, -PI/2 = up), starting r0 away from p, flying outward
  const fan = (tex: FxTex, p: Pt, n: number, a0: number, a1: number, r0: number, speed: number, s0: number, s1: number, dur: number, spin = 0) => {
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? (a0 + a1) / 2 : a0 + ((a1 - a0) * i) / (n - 1);
      const c = Math.cos(a), s = Math.sin(a);
      one(tex, p.x + c * r0, p.y + s * r0 * aspect, c * speed, s * speed, s0, s1, dur, spin);
    }
  };
  const few = k < 1;
  switch (inst) {
    case Inst.Kick: { // forehead -> up
      const p = P.forehead;
      one("ring", p.x, p.y, 0, -0.16 * sp, w * 0.22, w * 0.6, 0.55);
      one("glow", p.x, p.y, 0, -0.1 * sp, w * 0.3, w * 0.12, 0.35);
      fan("glow", p, few ? 3 : 5, UP - 1.1, UP + 1.1, w * 0.12, 0.42 * sp, w * 0.17, w * 0.06, 0.6);
      break;
    }
    case Inst.Crash: { // mouth -> stars out to the sides and down, away from the eyes
      const p = P.mouth;
      one("ring", p.x, p.y, 0, 0, w * 0.18, w * 0.55, 0.4);
      fan("star", p, few ? 5 : 8, -0.35, Math.PI + 0.35, w * 0.2, 0.5 * sp, w * 0.3, w * 0.13, 0.8, 4);
      break;
    }
    case Inst.Bell: { // cheek -> star floats up and out
      const p = left ? P.cheekL : P.cheekR;
      const dir = left ? -1 : 1;
      const q = { x: p.x + dir * w * 0.12, y: p.y };
      one("star", q.x, q.y, dir * 0.1 * sp, -0.32 * sp, w * 0.45, w * 0.26, 0.95, 1.5);
      one("ring", q.x, q.y, 0, 0, w * 0.18, w * 0.5, 0.45);
      fan("glow", q, few ? 2 : 3, UP + dir * 0.4, UP + dir * 1.2, w * 0.15, 0.3 * sp, w * 0.12, w * 0.04, 0.7);
      break;
    }
    case Inst.Snare:
    case Inst.Clap: { // beside the cheek -> sideways
      const isLeft = inst === Inst.Snare;
      const p = isLeft ? P.cheekL : P.cheekR;
      const dir = isLeft ? -1 : 1;
      const q = { x: p.x + dir * w * 0.18 * sp, y: p.y };
      const o = isLeft ? Math.PI : 0;
      one("ring", q.x, q.y, dir * 0.08, 0, w * 0.2, w * 0.6, 0.45);
      fan("glow", q, few ? 3 : 5, o - 0.7, o + 0.7, w * 0.1, 0.55 * sp, w * 0.18, w * 0.06, 0.55);
      break;
    }
    case Inst.Hat: { // lips -> small dots fall down and out
      const p = P.lips;
      one("ring", p.x, p.y, 0, 0, w * 0.1, w * 0.32, 0.3);
      fan("glow", p, few ? 3 : 5, 0.35, Math.PI - 0.35, w * 0.12, 0.32 * sp, w * 0.14, w * 0.05, 0.45);
      break;
    }
  }
  return out;
}

function easeOut(p: number): number { return 1 - (1 - p) * (1 - p); }

/** Where a particle is `dt` seconds after it was born (null = finished). Same motion the lens uses. */
export function particleAt(q: Particle, dt: number, aspect: number): { x: number; y: number; size: number; alpha: number; angle: number } {
  const p = Math.min(1, dt / q.dur);
  if (p >= 1) return null;
  const travel = dt * (1 - p * 0.5);
  return {
    x: q.x + q.vx * travel,
    y: q.y + q.vy * travel * aspect,
    size: q.s0 + (q.s1 - q.s0) * easeOut(p),
    alpha: 1 - p * p,
    angle: q.spin * dt,
  };
}
