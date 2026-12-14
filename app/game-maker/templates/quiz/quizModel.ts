/** Quiz: pure question building and state transitions, no React, no DOM. */
import type { ActivityItem } from "@/lib/activitySets/types";

export type Question = { itemId: string; prompt: string; choices: string[]; correctIndex: number };
export type QuizState = { questions: Question[]; index: number; picked: number | null; correctCount: number };

const MAX_CHOICES = 4;

/** Trim, collapse runs of spaces, lowercase Latin letters (Thai is unaffected). */
export function normalizeAnswer(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Fisher-Yates over a copy, driven by `rng` (0 <= rng() < 1). */
function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One question for `item`: its `a` as the prompt, its `b` plus up to three
 * distractors taken from other items' `b`. A distractor never normalizes to
 * the correct answer or to another distractor, so there is one right choice.
 */
export function buildQuestion(item: ActivityItem, all: ActivityItem[], rng: () => number): Question {
  const taken = new Set([normalizeAnswer(item.b)]);
  const distractors: string[] = [];
  for (const other of shuffled(all, rng)) {
    if (distractors.length >= MAX_CHOICES - 1) break;
    if (other.id === item.id) continue;
    const key = normalizeAnswer(other.b);
    if (!key || taken.has(key)) continue;
    taken.add(key);
    distractors.push(other.b);
  }
  const choices = shuffled([item.b, ...distractors], rng);
  return { itemId: item.id, prompt: item.a, choices, correctIndex: choices.indexOf(item.b) };
}

export function startQuiz(items: ActivityItem[], rng: () => number): QuizState {
  return {
    questions: shuffled(items, rng).map((it) => buildQuestion(it, items, rng)),
    index: 0,
    picked: null,
    correctCount: 0,
  };
}

/** Reveal an answer. No-op once a choice is picked or for an unknown choice. */
export function pick(s: QuizState, choiceIndex: number): QuizState {
  const q = s.questions[s.index];
  if (!q || s.picked !== null || choiceIndex < 0 || choiceIndex >= q.choices.length) return s;
  return { ...s, picked: choiceIndex, correctCount: s.correctCount + (choiceIndex === q.correctIndex ? 1 : 0) };
}

/** Move on; only after the current question is answered. index === length means done. */
export function nextQuestion(s: QuizState): QuizState {
  if (s.picked === null || s.index >= s.questions.length) return s;
  return { ...s, index: s.index + 1, picked: null };
}

export function isDone(s: QuizState): boolean {
  return s.index >= s.questions.length;
}
