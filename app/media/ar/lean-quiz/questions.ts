/** Two-choice questions built from an activity set. Pure: no React, no DOM. */
import type { ActivityItem } from "@/lib/activitySets/types";
import { normalizeAnswer } from "@/app/game-maker/templates/quiz/quizModel";

export type LeanQuestion = {
  id: string;
  prompt: string;
  left: string;
  right: string;
  correct: "left" | "right";
};

export type QuestionCount = 5 | 10 | 15 | "all";

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The teacher's own distractor, else another item's answer that differs from this one. */
export function distractorFor(item: ActivityItem, all: ActivityItem[], rng: () => number): string | null {
  if (item.wrong) return item.wrong;
  const answer = normalizeAnswer(item.b);
  const pool = all.filter((other) => other.id !== item.id && normalizeAnswer(other.b) !== answer && other.b.trim());
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))].b;
}

export function buildLeanQuestions(items: ActivityItem[], count: QuestionCount, rng: () => number): LeanQuestion[] {
  const out: LeanQuestion[] = [];
  for (const item of shuffled(items, rng)) {
    if (count !== "all" && out.length >= count) break;
    const wrong = distractorFor(item, items, rng);
    if (wrong === null) continue;
    const correct = rng() < 0.5 ? "left" : "right";
    out.push({
      id: item.id,
      prompt: item.a,
      left: correct === "left" ? item.b : wrong,
      right: correct === "left" ? wrong : item.b,
      correct,
    });
  }
  return out;
}

export function canPlay(items: ActivityItem[]): boolean {
  return items.some((item) => distractorFor(item, items, () => 0) !== null);
}
