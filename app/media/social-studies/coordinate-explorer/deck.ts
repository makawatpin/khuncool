import type { Category, Mission } from "./types";

const EASY_START = 3;

export function countAvailable(bank: Mission[], categories: Category[]): number {
  return bank.filter((m) => categories.includes(m.category)).length;
}

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A game's questions: easy first so nobody gives up in round one, harder as
 * the game goes on, and never three coordinate-reading questions in a row
 * (the skill children find hardest).
 */
export function drawMissions(
  bank: Mission[],
  opts: { count: number; categories: Category[]; rng: () => number },
): Mission[] {
  const pool = shuffle(bank.filter((m) => opts.categories.includes(m.category)), opts.rng);
  const count = Math.min(opts.count, pool.length);
  const start = pool.filter((m) => m.level === 1).slice(0, Math.min(EASY_START, count));
  const rest = pool.filter((m) => !start.includes(m)).slice(0, count - start.length);
  const out = [...start, ...rest.sort((a, b) => a.level - b.level)];

  for (let i = 2; i < out.length; i++) {
    if (out[i].category !== "coords" || out[i - 1].category !== "coords" || out[i - 2].category !== "coords") continue;
    const j = out.findIndex((m, k) => k > i && m.category !== "coords");
    if (j < 0) break;
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
