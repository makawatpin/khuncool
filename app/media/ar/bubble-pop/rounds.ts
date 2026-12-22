/** Bubble rounds built from an activity set. Pure: no React, no DOM. */
import type { ActivityItem } from "@/lib/activitySets/types";
import { normalizeAnswer } from "@/app/game-maker/templates/quiz/quizModel";

/** collect: pop every right word before time runs out. pick: one right bubble per question. */
export type Play = "collect" | "pick";
export type Round = { id: string; prompt: string; correct: string[]; wrong: string[] };
export type QuestionCount = 5 | 10 | 15 | "all";

export const PICK_BUBBLES = 4;
const MIN_CORRECT = 2;
const MIN_WRONG = 2;

export function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Distinct non-empty texts, minus anything that reads the same as one in `except`. */
function distinct(texts: Array<string | undefined>, except: string[] = []): string[] {
  const taken = new Set(except.map(normalizeAnswer));
  const out: string[] = [];
  for (const text of texts) {
    const key = text ? normalizeAnswer(text) : "";
    if (!text || !key || taken.has(key)) continue;
    taken.add(key);
    out.push(text);
  }
  return out;
}

function groupBy(items: ActivityItem[], promptSide: "a" | "b"): Round[] {
  const wordSide = promptSide === "a" ? "b" : "a";
  const groups = new Map<string, ActivityItem[]>();
  for (const item of items) {
    const key = normalizeAnswer(item[promptSide]);
    if (key) groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const rounds: Round[] = [];
  for (const [key, members] of groups) {
    const correct = distinct(members.map((m) => m[wordSide]));
    // `wrong` is a distractor for side b, so it only fits when b holds the words.
    const own = promptSide === "a" ? members.map((m) => m.wrong) : [];
    const others = items.filter((i) => normalizeAnswer(i[promptSide]) !== key).map((i) => i[wordSide]);
    const wrong = distinct([...own, ...others], correct);
    if (correct.length >= MIN_CORRECT && wrong.length >= MIN_WRONG) {
      rounds.push({ id: key, prompt: members[0][promptSide], correct, wrong });
    }
  }
  return rounds;
}

/**
 * Categories with several right words. Sets may be written `category | word`
 * or `word | category`: the side that repeats is the category. If both do,
 * the side with fewer different values wins.
 */
export function collectGroups(items: ActivityItem[]): Round[] {
  const byA = groupBy(items, "a");
  const byB = groupBy(items, "b");
  if (!byA.length || !byB.length) return byA.length ? byA : byB;
  const kinds = (side: "a" | "b") => new Set(items.map((i) => normalizeAnswer(i[side]))).size;
  return kinds("a") <= kinds("b") ? byA : byB;
}

/** `turns` rounds; categories repeat only once every one has been used. */
export function buildCollectRounds(items: ActivityItem[], turns: number, rng: () => number): Round[] {
  const groups = shuffled(collectGroups(items), rng);
  if (!groups.length) return [];
  return Array.from({ length: turns }, (_, i) => groups[i % groups.length]);
}

/** Up to three wrong answers: the teacher's own first, then other items' answers. */
function pickWrong(item: ActivityItem, all: ActivityItem[], rng: () => number): string[] {
  const prompt = normalizeAnswer(item.a);
  const same = all.filter((i) => normalizeAnswer(i.a) === prompt);
  const others = shuffled(all.filter((i) => normalizeAnswer(i.a) !== prompt), rng);
  return distinct([item.wrong, ...others.map((i) => i.b)], same.map((i) => i.b)).slice(0, PICK_BUBBLES - 1);
}

export function buildPickRounds(items: ActivityItem[], count: QuestionCount, rng: () => number): Round[] {
  const out: Round[] = [];
  for (const item of shuffled(items, rng)) {
    if (count !== "all" && out.length >= count) break;
    const wrong = pickWrong(item, items, rng);
    if (wrong.length) out.push({ id: item.id, prompt: item.a, correct: [item.b], wrong });
  }
  return out;
}

export function canPlay(play: Play, items: ActivityItem[]): boolean {
  return play === "collect"
    ? collectGroups(items).length > 0
    : items.some((item) => pickWrong(item, items, () => 0).length > 0);
}
