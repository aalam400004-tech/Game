// Quiz.ts — game logic without any Lens Studio API (so tools/test.cjs can test it).

import { RANKS, RIDDLES, ROUND_SIZE, Rank, Riddle } from "./RiddleData";

export interface Question { q: string; options: string[]; correct: number; id: number; }

export type Rng = () => number;

function shuffle<T>(list: T[], rng: Rng): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/**
 * Picks ROUND_SIZE riddles. Riddles in `seen` are skipped while enough fresh
 * ones are left, so playing again gives new riddles. `seen` is updated.
 */
export function makeRound(rng: Rng, seen: { [id: number]: boolean }, pool: Riddle[] = RIDDLES): Question[] {
  let fresh = pool.map((_, i) => i).filter((i) => !seen[i]);
  if (fresh.length < ROUND_SIZE) {
    for (const k in seen) delete seen[k];
    fresh = pool.map((_, i) => i);
  }
  const ids = shuffle(fresh, rng).slice(0, ROUND_SIZE);
  return ids.map((id) => {
    seen[id] = true;
    const r = pool[id];
    const order = shuffle([0, 1, 2, 3], rng);
    return { id, q: r.q, options: order.map((k) => r.a[k]), correct: order.indexOf(0) };
  });
}

export function rankFor(score: number): Rank {
  let best = RANKS[0];
  for (const r of RANKS) if (score >= r.min) best = r;
  return best;
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function arNum(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
}

export function progressLabel(i: number): string {
  return "سؤال " + arNum(i + 1) + " من " + arNum(ROUND_SIZE);
}

export function scoreLabel(score: number): string {
  return arNum(score) + " من " + arNum(ROUND_SIZE);
}
