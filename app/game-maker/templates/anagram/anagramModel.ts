/** Anagram: pure word scrambling and placement rules, no React, no DOM. */
import type { ActivityItem } from "@/lib/activitySets/types";

export type Side = "a" | "b";
export type Tile = { key: string; g: string };
export type AnagramState = {
  /** Playable words for the chosen side, in play order. */
  words: string[];
  /** The other side of each word, shown as the hint. */
  hints: string[];
  index: number;
  /** Tile key per letter slot (spaces are not slots); null while empty. */
  placed: (string | null)[];
  tiles: Tile[];
  /** Indices (in the grapheme sequence) of the fixed spaces. */
  slots: number[];
  hintShown: boolean;
  revealed: boolean;
  /** Words the class built without the reveal. */
  solved: number;
};

export const MAX_GRAPHEMES = 14;

let segmenter: Intl.Segmenter | null = null;

/** Split into grapheme clusters, so Thai vowels and tone marks stay with their consonant. */
export function graphemes(text: string): string[] {
  if (!text) return [];
  segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

const isSpace = (g: string) => /^\s+$/.test(g);
const letterCount = (text: string) => graphemes(text).filter((g) => !isSpace(g)).length;

export function isPlayableWord(text: string): boolean {
  const n = letterCount(text);
  return n > 1 && n <= MAX_GRAPHEMES;
}

/** Items whose chosen side is longer than MAX_GRAPHEMES (skipped in the game). */
export function tooLongCount(items: ActivityItem[], side: Side): number {
  return items.filter((it) => letterCount(it[side]) > MAX_GRAPHEMES).length;
}

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffled letter tiles plus the positions of fixed spaces; never the original order if another exists. */
export function scramble(text: string, rng: () => number): { tiles: Tile[]; slots: number[] } {
  const all = graphemes(text);
  const slots: number[] = [];
  const letters: string[] = [];
  all.forEach((g, i) => {
    if (isSpace(g)) slots.push(i);
    else letters.push(g);
  });
  let order = shuffled(letters, rng);
  const same = (o: string[]) => o.every((g, i) => g === letters[i]);
  const canDiffer = new Set(letters).size > 1;
  if (canDiffer) {
    for (let tries = 0; same(order) && tries < 20; tries++) order = shuffled(letters, rng);
    // Deterministic fallback: rotate until different.
    for (let r = 1; same(order) && r < order.length; r++) order = [...order.slice(r), ...order.slice(0, r)];
  }
  return { tiles: order.map((g, i) => ({ key: `t${i}`, g })), slots };
}

function deal(word: string, rng: () => number) {
  const { tiles, slots } = scramble(word, rng);
  return { tiles, slots, placed: tiles.map(() => null as string | null), hintShown: false, revealed: false };
}

export function startAnagram(items: ActivityItem[], side: Side, rng: () => number): AnagramState {
  const other: Side = side === "a" ? "b" : "a";
  const picked = shuffled(
    items.filter((it) => isPlayableWord(it[side])),
    rng,
  );
  const words = picked.map((it) => it[side]);
  const hints = picked.map((it) => it[other]);
  return {
    words,
    hints,
    index: 0,
    solved: 0,
    ...(words.length ? deal(words[0], rng) : { tiles: [], slots: [], placed: [], hintShown: false, revealed: false }),
  };
}

export function isDone(state: AnagramState): boolean {
  return state.index >= state.words.length;
}

/** First empty slot, or -1 when full. */
export function nextEmptySlot(state: AnagramState): number {
  return state.placed.indexOf(null);
}

export function placeTile(state: AnagramState, tileKey: string): AnagramState {
  if (isDone(state) || state.revealed) return state;
  if (!state.tiles.some((t) => t.key === tileKey) || state.placed.includes(tileKey)) return state;
  const at = nextEmptySlot(state);
  if (at < 0) return state;
  const placed = state.placed.slice();
  placed[at] = tileKey;
  return { ...state, placed };
}

export function removeTile(state: AnagramState, slot: number): AnagramState {
  if (isDone(state) || state.revealed || state.placed[slot] == null) return state;
  const placed = state.placed.slice();
  placed[slot] = null;
  return { ...state, placed };
}

/** The graphemes currently in the slots, in order (empty slots skipped). */
function placedLetters(state: AnagramState): (string | null)[] {
  return state.placed.map((k) => state.tiles.find((t) => t.key === k)?.g ?? null);
}

/** null until every slot is filled; then whether the letters spell the word. */
export function checkWord(state: AnagramState): boolean | null {
  if (isDone(state) || state.placed.some((k) => k === null)) return null;
  const target = graphemes(state.words[state.index]).filter((g) => !isSpace(g));
  return placedLetters(state).every((g, i) => g === target[i]);
}

export function showHint(state: AnagramState): AnagramState {
  return state.hintShown ? state : { ...state, hintShown: true };
}

/** Put every tile in its right slot. */
export function reveal(state: AnagramState): AnagramState {
  if (isDone(state)) return state;
  const target = graphemes(state.words[state.index]).filter((g) => !isSpace(g));
  const used = new Set<string>();
  const placed = target.map((g) => {
    const tile = state.tiles.find((t) => t.g === g && !used.has(t.key));
    if (!tile) return null;
    used.add(tile.key);
    return tile.key;
  });
  return { ...state, placed, revealed: true };
}

/** Count the current word as built by the class (not when revealed). */
export function solveWord(state: AnagramState): AnagramState {
  return state.revealed ? state : { ...state, solved: state.solved + 1 };
}

export function nextWord(state: AnagramState, rng: () => number): AnagramState {
  const index = state.index + 1;
  if (index >= state.words.length) return { ...state, index, tiles: [], slots: [], placed: [] };
  return { ...state, index, ...deal(state.words[index], rng) };
}
