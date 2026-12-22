import type {
  ActivityItem,
  ActivitySet,
  ActivitySetStore,
  TemplateId,
} from "./types";

export const ACTIVITY_SETS_STORAGE_KEY = "khuncool.activitysets.v1";

export const MAX_SETS = 50;
export const MAX_ITEMS = 200;
export const MAX_SIDE_LENGTH = 120;
export const MAX_NAME_LENGTH = 80;

export const DEFAULT_LABEL_A = "คำ / โจทย์";
export const DEFAULT_LABEL_B = "ความหมาย / คำตอบ";

const TEMPLATE_IDS: readonly TemplateId[] = [
  "matching",
  "quiz",
  "flashcards",
  "anagram",
];

export const EMPTY_ACTIVITY_SET_STORE: ActivitySetStore = {
  version: 1,
  sets: [],
};

function randomToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createActivitySetId(): string {
  return `aset_${randomToken()}`;
}

export function createItemId(): string {
  return `item_${randomToken()}`;
}

function cleanSide(value: unknown): string {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, MAX_SIDE_LENGTH)
    : "";
}

/**
 * Trims and collapses whitespace, cuts each side to MAX_SIDE_LENGTH, drops
 * rows missing a side and repeated a/b pairs (first wins), caps at MAX_ITEMS.
 * Ids are kept so React keys stay stable while a teacher edits.
 */
export function normalizeItems(items: readonly ActivityItem[]): ActivityItem[] {
  const seen = new Set<string>();
  const result: ActivityItem[] = [];
  for (const item of items) {
    const a = cleanSide(item.a);
    const b = cleanSide(item.b);
    if (!a || !b) continue;
    const key = `${a}\u0000${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const wrong = cleanSide(item.wrong);
    result.push(wrong && wrong !== b ? { id: item.id, a, b, wrong } : { id: item.id, a, b });
  }
  return result.slice(0, MAX_ITEMS);
}

/** Editor rows → stored items: only item fields, keeping an optional `wrong`. */
export function rowsToItems(rows: readonly ActivityItem[]): ActivityItem[] {
  return rows.map(({ id, a, b, wrong }) => (wrong === undefined ? { id, a, b } : { id, a, b, wrong }));
}

function sanitizeItem(value: unknown): ActivityItem | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<ActivityItem>;
  if (typeof candidate.id !== "string") return null;
  return {
    id: candidate.id,
    a: typeof candidate.a === "string" ? candidate.a : "",
    b: typeof candidate.b === "string" ? candidate.b : "",
    ...(typeof candidate.wrong === "string" && { wrong: candidate.wrong }),
  };
}

function sanitizeSet(value: unknown): ActivitySet | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<ActivitySet>;
  if (typeof candidate.id !== "string" || !candidate.id) return null;
  const now = Date.now();
  const rawItems = Array.isArray(candidate.items) ? candidate.items : [];
  const templateConfig =
    candidate.templateConfig &&
    typeof candidate.templateConfig === "object" &&
    !Array.isArray(candidate.templateConfig)
      ? candidate.templateConfig
      : {};
  const set: ActivitySet = {
    id: candidate.id,
    name:
      typeof candidate.name === "string"
        ? candidate.name.trim().slice(0, MAX_NAME_LENGTH) || "ชุดกิจกรรม"
        : "ชุดกิจกรรม",
    labelA:
      typeof candidate.labelA === "string" && candidate.labelA.trim()
        ? candidate.labelA.trim().slice(0, MAX_NAME_LENGTH)
        : DEFAULT_LABEL_A,
    labelB:
      typeof candidate.labelB === "string" && candidate.labelB.trim()
        ? candidate.labelB.trim().slice(0, MAX_NAME_LENGTH)
        : DEFAULT_LABEL_B,
    items: normalizeItems(
      rawItems
        .map(sanitizeItem)
        .filter((item): item is ActivityItem => item !== null),
    ),
    createdAt: typeof candidate.createdAt === "number" ? candidate.createdAt : now,
    updatedAt: typeof candidate.updatedAt === "number" ? candidate.updatedAt : now,
    templateConfig,
  };
  if (
    typeof candidate.lastTemplate === "string" &&
    TEMPLATE_IDS.includes(candidate.lastTemplate)
  ) {
    set.lastTemplate = candidate.lastTemplate;
  }
  if (typeof candidate.questionSetId === "string") {
    set.questionSetId = candidate.questionSetId;
  }
  return set;
}

export function sanitizeActivitySetStore(value: unknown): ActivitySetStore | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<ActivitySetStore>;
  if (candidate.version !== 1 || !Array.isArray(candidate.sets)) return null;
  const sets = candidate.sets
    .map(sanitizeSet)
    .filter((set): set is ActivitySet => set !== null)
    .slice(0, MAX_SETS);
  return { version: 1, sets };
}

export function loadActivitySetStore(): ActivitySetStore {
  if (typeof window === "undefined") return EMPTY_ACTIVITY_SET_STORE;
  try {
    const raw = window.localStorage.getItem(ACTIVITY_SETS_STORAGE_KEY);
    if (raw) {
      const parsed = sanitizeActivitySetStore(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // Corrupt or blocked storage: start from an empty library.
  }
  return EMPTY_ACTIVITY_SET_STORE;
}

export function saveActivitySetStore(store: ActivitySetStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVITY_SETS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Private browsing / quota: in-memory state still works for this session.
  }
}
