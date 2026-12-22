import type { LiveGame } from "./types";

export type Scored = { id: string; score: number; finishedAt: number | null };

/** Rank per player id. Equal results share a rank and the next one skips (1, 2, 2, 4). */
export function rankPlayers(game: LiveGame, players: readonly Scored[]): Map<string, number> {
  // Only the matching race is decided by who finished first.
  const finish = (p: Scored) => (game === "matching" ? (p.finishedAt ?? Infinity) : 0);
  const order = [...players].sort((x, y) => {
    if (x.score !== y.score) return y.score - x.score;
    return finish(x) === finish(y) ? 0 : finish(x) - finish(y);
  });
  const ranks = new Map<string, number>();
  order.forEach((p, i) => {
    const prev = order[i - 1];
    const tied = prev && prev.score === p.score && finish(prev) === finish(p);
    ranks.set(p.id, tied ? ranks.get(prev.id)! : i + 1);
  });
  return ranks;
}
