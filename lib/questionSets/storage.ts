import type { QuestionSet, QuestionSetStore } from "./types";

export const QUESTION_SETS_STORAGE_KEY = "khuncool.questionsets.v1";

export const MAX_SETS = 50;
export const MAX_QUESTIONS = 200;
export const MAX_QUESTION_LENGTH = 300;

/**
 * One question per line, trimmed, blanks and duplicates dropped. Mirrors
 * `parseQuestions` in boardModel.ts, plus the de-duplication and caps that a
 * stored set needs but an ad-hoc board does not.
 */
export function normalizeQuestions(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const line of raw) {
    const question = line.trim().replace(/\s+/g, " ").slice(0, MAX_QUESTION_LENGTH);
    if (!question || seen.has(question)) continue;
    seen.add(question);
    normalized.push(question);
  }
  return normalized.slice(0, MAX_QUESTIONS);
}

function sanitizeSet(value: unknown): QuestionSet | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<QuestionSet>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.name !== "string" ||
    !Array.isArray(candidate.questions)
  ) {
    return null;
  }
  const now = Date.now();
  return {
    id: candidate.id,
    name: candidate.name.trim().slice(0, 80) || "ชุดคำถาม",
    questions: normalizeQuestions(
      candidate.questions.filter((q): q is string => typeof q === "string"),
    ),
    createdAt: typeof candidate.createdAt === "number" ? candidate.createdAt : now,
    updatedAt: typeof candidate.updatedAt === "number" ? candidate.updatedAt : now,
  };
}

export function sanitizeQuestionSetStore(value: unknown): QuestionSetStore | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<QuestionSetStore>;
  if (candidate.version !== 1 || !Array.isArray(candidate.sets)) return null;
  const sets = candidate.sets
    .map(sanitizeSet)
    .filter((set): set is QuestionSet => set !== null)
    .slice(0, MAX_SETS);
  const activeSetId = sets.some((set) => set.id === candidate.activeSetId)
    ? candidate.activeSetId!
    : sets[0]?.id ?? null;
  return { version: 1, activeSetId, sets };
}
