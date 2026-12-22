/** One student's matching board: which round, what is selected, what is found. Pure. */
import type { PlayerView } from "@/lib/live/views";

type Matching = NonNullable<PlayerView["matching"]>;
type Pair = [left: string, right: string];
export type Board = {
  round: number;
  selected: string | null;
  /** The pair the server is checking. */
  pending: Pair | null;
  matched: Pair[];
};

const used = (matched: Pair[], id: string) => matched.some((pair) => pair.includes(id));

/** The first round with a card left to match, or the last round when there is none. */
function openRound(m: Matching, matched: Pair[]): number {
  const open = m.rounds.findIndex((round) => round.left.some((c) => !used(matched, c.id)));
  return open === -1 ? m.rounds.length - 1 : open;
}

export function boardFrom(m: Matching): Board {
  return { round: openRound(m, m.matched), selected: null, pending: null, matched: m.matched };
}

export function tap(board: Board, m: Matching, cardId: string): { board: Board; send: Pair | null } {
  const { left, right } = m.rounds[board.round];
  const isLeft = left.some((c) => c.id === cardId);
  const known = isLeft || right.some((c) => c.id === cardId);
  if (!known || board.pending || used(board.matched, cardId)) return { board, send: null };
  if (board.selected === cardId) return { board: { ...board, selected: null }, send: null };
  const other = board.selected;
  if (other === null || left.some((c) => c.id === other) === isLeft) return { board: { ...board, selected: cardId }, send: null };
  const send: Pair = isLeft ? [cardId, other] : [other, cardId];
  return { board: { ...board, selected: null, pending: send }, send };
}

/** The server's verdict on the pending pair. Moves on when the round is complete. */
export function settle(board: Board, m: Matching, correct: boolean): Board {
  if (!board.pending) return board;
  const matched = correct && !used(board.matched, board.pending[0]) ? [...board.matched, board.pending] : board.matched;
  return { ...board, pending: null, matched, round: openRound(m, matched) };
}

/** Takes in pairs the server has that this phone never heard about. Nothing found is ever taken back. */
export function sync(board: Board, m: Matching): Board {
  const missing = m.matched.filter(([left]) => !used(board.matched, left));
  if (missing.length === 0) return board;
  const matched = [...board.matched, ...missing];
  return {
    ...board,
    matched,
    selected: board.selected && used(matched, board.selected) ? null : board.selected,
    // While a check is running the round stays put; settle moves on.
    round: board.pending ? board.round : openRound(m, matched),
  };
}
