import { ACTIVITY_SETS_STORAGE_KEY } from "@/lib/activitySets/storage";
import { QUESTION_SETS_STORAGE_KEY } from "@/lib/questionSets/storage";
import { importLegacy, parseLegacy } from "./importLegacy";
import { EMPTY_LIBRARY, LIBRARY_STORAGE_KEY, sanitizeLibrary, saveLibrary } from "./storage";
import type { LibraryStore } from "./types";

const MYSTERY_BOARD_KEY = "khuncool.mysteryboard";

function parse(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function mysteryQuestions(raw: string | null): string[] {
  const value = parse(raw) as { questions?: unknown } | null;
  return Array.isArray(value?.questions) ? value.questions.filter((q): q is string => typeof q === "string") : [];
}

/**
 * This browser's library, with sets from the two older slots brought in.
 * Those slots are only read: they stay as the copy from before the move.
 */
export function loadLibrary(): LibraryStore {
  if (typeof window === "undefined") return EMPTY_LIBRARY;
  try {
    const storage = window.localStorage;
    const raw = storage.getItem(LIBRARY_STORAGE_KEY);
    const stored = sanitizeLibrary(parse(raw));
    if (raw !== null && !stored) {
      try {
        storage.setItem(`${LIBRARY_STORAGE_KEY}.corrupt`, raw);
      } catch {
        // No room to keep it; the older slots are still there to import from.
      }
    }
    const library = stored ?? EMPTY_LIBRARY;
    const oldQuestions = storage.getItem(QUESTION_SETS_STORAGE_KEY);
    const next = importLegacy(library, {
      ...parseLegacy(parse(oldQuestions), parse(storage.getItem(ACTIVITY_SETS_STORAGE_KEY))),
      ...(raw === null && oldQuestions === null && { mysteryQuestions: mysteryQuestions(storage.getItem(MYSTERY_BOARD_KEY)) }),
    });
    if (next !== library) saveLibrary(next);
    return next;
  } catch {
    // Storage blocked: start empty, the page still works for this visit.
    return EMPTY_LIBRARY;
  }
}
