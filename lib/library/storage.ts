import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";
import type { LibraryItem, LibrarySet, LibraryStore } from "./types";

export const LIBRARY_STORAGE_KEY = "khuncool.library.v1";

export const MAX_LIBRARY_SETS = 100;
export const MAX_ITEMS = 200;
export const MAX_QUESTION_LENGTH = 300;
export const MAX_ANSWER_LENGTH = 120;
export const MAX_NAME_LENGTH = 80;

export const DEFAULT_SET_NAME = "ชุดคำถามใหม่";
export const DEFAULT_LABEL_A = "คำถาม / คำศัพท์";
export const DEFAULT_LABEL_B = "คำตอบ";

const TEMPLATE_IDS: readonly TemplateId[] = ["matching", "quiz", "flashcards", "anagram"];

export const EMPTY_LIBRARY: LibraryStore = { version: 1, activeSetId: null, sets: [], imported: {} };

function randomToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createLibrarySetId(): string {
  return `set_${randomToken()}`;
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
}

export function cleanText(value: string | undefined, fallback: string): string {
  return clean(value, MAX_NAME_LENGTH) || fallback;
}

/**
 * Trims, cuts and de-duplicates items. A question without an answer is kept;
 * a row without a question is not. Ids survive, so React keys stay stable.
 */
export function normalizeItems(items: readonly LibraryItem[]): LibraryItem[] {
  const seen = new Set<string>();
  const result: LibraryItem[] = [];
  for (const item of items) {
    const a = clean(item.a, MAX_QUESTION_LENGTH);
    const b = clean(item.b, MAX_ANSWER_LENGTH);
    if (!a) continue;
    const key = `${a}\u0000${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const wrong = b ? clean(item.wrong, MAX_ANSWER_LENGTH) : "";
    result.push(wrong && wrong !== b ? { id: item.id, a, b, wrong } : { id: item.id, a, b });
  }
  return result.slice(0, MAX_ITEMS);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isItem = (value: unknown): value is LibraryItem => isRecord(value) && typeof value.id === "string";

function sanitizeSet(value: unknown): LibrarySet | null {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id) return null;
  const now = Date.now();
  const text = (v: unknown, fallback: string) => clean(v, MAX_NAME_LENGTH) || fallback;
  const last = TEMPLATE_IDS.find((id) => id === value.lastTemplate);
  return {
    id: value.id,
    name: text(value.name, DEFAULT_SET_NAME),
    labelA: text(value.labelA, DEFAULT_LABEL_A),
    labelB: text(value.labelB, DEFAULT_LABEL_B),
    items: normalizeItems(Array.isArray(value.items) ? value.items.filter(isItem) : []),
    createdAt: typeof value.createdAt === "number" ? value.createdAt : now,
    updatedAt: typeof value.updatedAt === "number" ? value.updatedAt : now,
    templateConfig: isRecord(value.templateConfig) ? (value.templateConfig as ActivitySet["templateConfig"]) : {},
    ...(last && { lastTemplate: last }),
  };
}

/** Never cuts the number of sets: an import may hold more than a teacher can create. */
export function sanitizeLibrary(value: unknown): LibraryStore | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.sets)) return null;
  const sets = value.sets.map(sanitizeSet).filter((set): set is LibrarySet => set !== null);
  const imported: Record<string, string> = {};
  if (isRecord(value.imported)) {
    for (const [from, to] of Object.entries(value.imported)) if (typeof to === "string") imported[from] = to;
  }
  const activeSetId = sets.some((set) => set.id === value.activeSetId) ? (value.activeSetId as string) : null;
  const deleted: Record<string, number> = {};
  if (isRecord(value.deleted)) {
    for (const [id, at] of Object.entries(value.deleted)) if (typeof at === "number") deleted[id] = at;
  }
  return { version: 1, activeSetId, sets, imported, ...(Object.keys(deleted).length > 0 && { deleted }) };
}

/** What a game that only asks needs: each question once. */
export function questionsOf(set: Pick<LibrarySet, "items">): string[] {
  return [...new Set(set.items.map((item) => item.a))];
}

/** What a game that checks answers needs. */
export function answeredOf(set: Pick<LibrarySet, "items">): LibraryItem[] {
  return set.items.filter((item) => item.b !== "");
}

/** The set with this id, or the one an old link's set was merged into. */
export function resolveSet(store: LibraryStore, id: string): LibrarySet | null {
  const own = store.sets.find((set) => set.id === id);
  if (own) return own;
  const target = Object.hasOwn(store.imported, id) ? store.imported[id] : null;
  return store.sets.find((set) => set.id === target) ?? null;
}

/** False when the browser refused (storage full or blocked), so the page can say so. */
export function saveLibrary(store: LibraryStore): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
