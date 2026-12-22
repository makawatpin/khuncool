import { normalizeQuestions } from "@/lib/questionSets/storage";
import { answeredOf, questionsOf } from "./storage";
import type { LibrarySet, LibraryStore } from "./types";

const sameQuestions = (x: LibrarySet, y: LibrarySet) =>
  JSON.stringify(normalizeQuestions(questionsOf(x))) === JSON.stringify(normalizeQuestions(questionsOf(y)));

/**
 * One library out of two copies, set by set, so no device can replace the
 * whole library with an old one. The later copy of a set wins; `preferMine`
 * settles equal dates. A deleted set stays deleted unless edited afterwards.
 */
export function mergeLibraries(mine: LibraryStore, theirs: LibraryStore, preferMine: boolean): LibraryStore {
  const deleted: Record<string, number> = { ...mine.deleted };
  for (const [id, at] of Object.entries(theirs.deleted ?? {})) deleted[id] = Math.max(at, deleted[id] ?? 0);

  const byId = new Map(mine.sets.map((set) => [set.id, set]));
  for (const set of theirs.sets) {
    const own = byId.get(set.id);
    if (!own || set.updatedAt > own.updatedAt || (set.updatedAt === own.updatedAt && !preferMine)) byId.set(set.id, set);
  }
  for (const [id, at] of Object.entries(deleted)) {
    const set = byId.get(id);
    if (!set) continue;
    if (at >= set.updatedAt) byId.delete(id);
    else delete deleted[id];
  }

  // One device joined an old question-only set to its answered twin, the other had not yet.
  const imported = { ...theirs.imported, ...mine.imported };
  for (const [from, to] of [...Object.entries(theirs.imported), ...Object.entries(mine.imported)]) {
    if (from === to) continue;
    const twin = byId.get(from);
    const full = byId.get(to);
    if (twin && full && answeredOf(twin).length === 0 && sameQuestions(twin, full)) byId.delete(from);
    if (!byId.has(from)) imported[from] = to;
  }

  const active = [mine.activeSetId, theirs.activeSetId].find((id) => id !== null && byId.has(id)) ?? null;
  return {
    version: 1,
    activeSetId: active,
    sets: [...byId.values()],
    imported,
    ...(Object.keys(deleted).length > 0 && { deleted }),
  };
}
