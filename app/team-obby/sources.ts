import type { ActivityItem } from "@/lib/activitySets/types";
import { answeredOf, questionsOf, resolveSet } from "@/lib/library/storage";
import type { LibraryStore } from "@/lib/library/types";
import { MIN_ITEMS } from "./questions";

export type Source =
  | { kind: "pairs"; name: string; items: ActivityItem[] }
  | { kind: "teacher"; name: string; questions: string[] };

export type SourceOption = { value: string; label: string; group: string; source: Source };

/** The teacher's sets: as four-choice questions when enough have answers, and as questions the teacher asks. */
export function librarySources(store: LibraryStore): { pairs: SourceOption[]; teacher: SourceOption[] } {
  const pairs: SourceOption[] = [];
  const teacher: SourceOption[] = [];
  for (const set of store.sets) {
    const items = answeredOf(set);
    const questions = questionsOf(set);
    if (items.length >= MIN_ITEMS) {
      pairs.push({ value: `act:${set.id}`, label: `${set.name} (${items.length} ข้อ)`, group: "ชุดคำถามของฉัน", source: { kind: "pairs", name: set.name, items } });
    }
    if (questions.length) {
      teacher.push({ value: `qset:${set.id}`, label: `${set.name} (${questions.length} ข้อ, ครูกดถูก/ผิด)`, group: "ครูเป็นคนถาม", source: { kind: "teacher", name: set.name, questions } });
    }
  }
  return { pairs, teacher };
}

/** A remembered choice, pointed at the set its old one was merged into. */
export function resolveSource(value: string, store: LibraryStore): string {
  const [, kind, id] = /^(act|qset):(.+)$/.exec(value) ?? [];
  const set = id ? resolveSet(store, id) : null;
  return set ? `${kind}:${set.id}` : value;
}
