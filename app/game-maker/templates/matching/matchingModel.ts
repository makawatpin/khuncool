/** Matching: pure round building and selection rules, no React, no DOM. */
import type { ActivityItem } from "@/lib/activitySets/types";
import { normalizeAnswer } from "../quiz/quizModel";

export type Card = { key: string; itemId: string; side: "a" | "b"; text: string };
export type MatchState = {
  rounds: ActivityItem[][];
  roundIndex: number;
  left: Card[];
  right: Card[];
  selected: string | null;
  matched: Set<string>;
  mistakes: number;
  startedAt: number;
};
export type SelectResult = "selected" | "match" | "miss" | "ignored";

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffle, then split into the fewest rounds of <= perRound, sizes as even as possible. */
export function makeRounds(items: ActivityItem[], perRound: number, rng: () => number): ActivityItem[][] {
  const per = Math.max(1, Math.floor(perRound));
  const list = shuffled(items, rng);
  if (list.length === 0) return [];
  const count = Math.ceil(list.length / per);
  const base = Math.floor(list.length / count);
  const extra = list.length % count;
  const rounds: ActivityItem[][] = [];
  let at = 0;
  for (let r = 0; r < count; r++) {
    const size = base + (r < extra ? 1 : 0);
    rounds.push(list.slice(at, at + size));
    at += size;
  }
  return rounds;
}

function cardsFor(items: ActivityItem[], rng: () => number): Pick<MatchState, "left" | "right"> {
  const mk = (it: ActivityItem, side: "a" | "b"): Card => ({
    key: `${it.id}:${side}`,
    itemId: it.id,
    side,
    text: it[side],
  });
  return {
    left: shuffled(items.map((it) => mk(it, "a")), rng),
    right: shuffled(items.map((it) => mk(it, "b")), rng),
  };
}

export function startMatch(items: ActivityItem[], perRound: number, rng: () => number, now: number): MatchState {
  const rounds = makeRounds(items, perRound, rng);
  return {
    rounds,
    roundIndex: 0,
    ...cardsFor(rounds[0] ?? [], rng),
    selected: null,
    matched: new Set(),
    mistakes: 0,
    startedAt: now,
  };
}

function isPair(s: MatchState, x: Card, y: Card): boolean {
  if (x.side === y.side) return false;
  if (x.itemId === y.itemId) return true;
  // Equivalent meanings: one card's item shows the other card's text on that side.
  const all = s.left.concat(s.right);
  const textOf = (itemId: string, side: "a" | "b") => all.find((c) => c.itemId === itemId && c.side === side)?.text;
  const eq = (p: string | undefined, q: string | undefined) =>
    p !== undefined && q !== undefined && normalizeAnswer(p) === normalizeAnswer(q);
  return eq(textOf(x.itemId, y.side), y.text) || eq(textOf(y.itemId, x.side), x.text);
}

export function select(state: MatchState, cardKey: string): { state: MatchState; result: SelectResult } {
  const card = state.left.concat(state.right).find((c) => c.key === cardKey);
  if (!card || state.matched.has(cardKey)) return { state, result: "ignored" };
  const prev = state.selected ? state.left.concat(state.right).find((c) => c.key === state.selected) : undefined;
  if (!prev || prev.side === card.side) {
    const selected = state.selected === cardKey ? null : cardKey;
    return { state: { ...state, selected }, result: "selected" };
  }
  if (isPair(state, prev, card)) {
    const matched = new Set(state.matched);
    matched.add(prev.key);
    matched.add(card.key);
    return { state: { ...state, matched, selected: null }, result: "match" };
  }
  return { state: { ...state, selected: null, mistakes: state.mistakes + 1 }, result: "miss" };
}

export function isRoundDone(s: MatchState): boolean {
  return s.left.length > 0 && s.left.every((c) => s.matched.has(c.key)) && s.right.every((c) => s.matched.has(c.key));
}

export function isDone(s: MatchState): boolean {
  return s.roundIndex >= s.rounds.length;
}

/** Move to the next round (or past the last = done). Only once the round is finished. */
export function nextRound(s: MatchState, rng: () => number = Math.random): MatchState {
  if (isDone(s) || !isRoundDone(s)) return s;
  const roundIndex = s.roundIndex + 1;
  return {
    ...s,
    roundIndex,
    ...cardsFor(s.rounds[roundIndex] ?? [], rng),
    selected: null,
    matched: new Set(),
  };
}
