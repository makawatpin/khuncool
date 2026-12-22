import { sanitizeActivitySetStore } from "@/lib/activitySets/storage";
import type { ActivitySet, ActivitySetStore } from "@/lib/activitySets/types";
import { normalizeQuestions, sanitizeQuestionSetStore } from "@/lib/questionSets/storage";
import type { QuestionSet, QuestionSetStore } from "@/lib/questionSets/types";
import { DEFAULT_LABEL_A, DEFAULT_LABEL_B, answeredOf, normalizeItems, questionsOf } from "./storage";
import type { LibrarySet, LibraryStore } from "./types";

/*
 * Brings sets from the two older libraries into this one. Safe to run on
 * every load, with sources from this device and from the account in any
 * order: a set comes in once, a deleted one stays deleted, and only a copy
 * dated later than the one here replaces it.
 */

export type LegacySources = {
  questions: QuestionSetStore[];
  activities: ActivitySetStore[];
  /** Typed into Mystery Board by a teacher who never had a question library. */
  mysteryQuestions?: string[];
};

export const MYSTERY_SEED_ID = "qset_mystery-board";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The sanitizers date an undated set "now", which would make it win every time. */
function dated(value: unknown): unknown {
  if (!isRecord(value) || !Array.isArray(value.sets)) return value;
  return {
    ...value,
    sets: value.sets.map((set) => (isRecord(set) && typeof set.updatedAt !== "number" ? { ...set, updatedAt: 0 } : set)),
  };
}

export function parseLegacy(questions: unknown, activities: unknown): LegacySources {
  const q = sanitizeQuestionSetStore(dated(questions));
  const a = sanitizeActivitySetStore(dated(activities));
  return { questions: q ? [q] : [], activities: a ? [a] : [] };
}

function newestById<T extends { id: string; updatedAt: number }>(sets: T[]): Map<string, T> {
  const out = new Map<string, T>();
  for (const set of sets) {
    const seen = out.get(set.id);
    if (!seen || set.updatedAt > seen.updatedAt) out.set(set.id, set);
  }
  return out;
}

function fromActivity(set: ActivitySet): LibrarySet {
  const { questionSetId, ...rest } = set;
  void questionSetId;
  return { ...rest, items: normalizeItems(set.items) };
}

/** Whole lines become questions. Text that looks like "5 - 3 = ?" is never split. */
function fromQuestions(set: QuestionSet): LibrarySet {
  return {
    id: set.id,
    name: set.name,
    labelA: DEFAULT_LABEL_A,
    labelB: DEFAULT_LABEL_B,
    items: normalizeItems(set.questions.map((question, i) => ({ id: `${set.id}-${i}`, a: question, b: "" }))),
    createdAt: set.createdAt,
    updatedAt: set.updatedAt,
    templateConfig: {},
  };
}

const sameQuestions = (x: readonly string[], y: readonly string[]) =>
  JSON.stringify(normalizeQuestions(x)) === JSON.stringify(normalizeQuestions(y));

export function importLegacy(library: LibraryStore, sources: LegacySources): LibraryStore {
  const activities = newestById(sources.activities.flatMap((store) => store.sets));
  const questions = newestById(sources.questions.flatMap((store) => store.sets));
  const imported = { ...library.imported };
  const known = (id: string) => Object.hasOwn(imported, id);
  let sets = library.sets;
  let activeSetId = library.activeSetId;
  let changed = false;
  const added: LibrarySet[] = [];
  const find = (id: string) => sets.find((s) => s.id === id) ?? added.find((s) => s.id === id);

  for (const source of activities.values()) {
    if (known(source.id)) {
      const mine = sets.find((s) => s.id === source.id);
      if (mine && source.updatedAt > mine.updatedAt) {
        sets = sets.map((s) => (s.id === source.id ? fromActivity(source) : s));
        changed = true;
      }
      continue;
    }
    added.push(fromActivity(source));
    imported[source.id] = source.id;
    changed = true;

    // Its question-only copy may have come in earlier. Still the same text? One set.
    const twinId = source.questionSetId;
    const twin = twinId ? sets.find((s) => s.id === twinId) : undefined;
    if (twin && answeredOf(twin).length === 0 && sameQuestions(questionsOf(twin), source.items.map((i) => i.a))) {
      sets = sets.filter((s) => s !== twin);
      imported[twin.id] = source.id;
      if (activeSetId === twin.id) activeSetId = source.id;
    }
  }

  for (const source of questions.values()) {
    if (known(source.id)) {
      const mine = sets.find((s) => s.id === source.id);
      if (mine && source.updatedAt > mine.updatedAt && answeredOf(mine).length === 0) {
        sets = sets.map((s) => (s.id === source.id ? { ...fromQuestions(source), templateConfig: s.templateConfig } : s));
        changed = true;
      }
      continue;
    }
    const twin = [...activities.values()].find(
      (a) => a.questionSetId === source.id && find(a.id) && sameQuestions(source.questions, a.items.map((i) => i.a)),
    );
    if (!twin) added.push(fromQuestions(source));
    imported[source.id] = twin ? twin.id : source.id;
    changed = true;
  }

  const seed = normalizeQuestions(sources.mysteryQuestions ?? []);
  if (seed.length && !known(MYSTERY_SEED_ID)) {
    const same = [...sets, ...added].find((s) => sameQuestions(questionsOf(s), seed));
    if (!same) {
      const now = Date.now();
      added.push(
        fromQuestions({ id: MYSTERY_SEED_ID, name: "คำถามจากกระดานป้ายปริศนา", questions: seed, createdAt: now, updatedAt: now }),
      );
    }
    imported[MYSTERY_SEED_ID] = same ? same.id : MYSTERY_SEED_ID;
    changed = true;
  }

  if (!changed) return library;
  added.sort((x, y) => y.updatedAt - x.updatedAt);
  return { ...library, activeSetId, sets: [...sets, ...added], imported };
}
