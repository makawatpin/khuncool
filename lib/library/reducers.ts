import type { TemplateId } from "@/lib/activitySets/types";
import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  DEFAULT_SET_NAME,
  MAX_ANSWER_LENGTH,
  MAX_LIBRARY_SETS,
  cleanText,
  createLibrarySetId,
  normalizeItems,
} from "./storage";
import type { LibraryItem, LibrarySet, LibraryStore } from "./types";

/*
 * Every reducer returns the same store reference when nothing matched. The
 * hook relies on that: a change of reference is what counts as an edit.
 */

export type CreateInput = {
  name?: string;
  items?: readonly LibraryItem[];
  lastTemplate?: TemplateId;
  labelA?: string;
  labelB?: string;
};

export type SetPatch = Partial<Pick<LibrarySet, "name" | "labelA" | "labelB" | "items" | "lastTemplate">>;

function mapSet(store: LibraryStore, id: string, fn: (set: LibrarySet) => LibrarySet): LibraryStore {
  if (!store.sets.some((set) => set.id === id)) return store;
  return { ...store, sets: store.sets.map((set) => (set.id === id ? fn(set) : set)) };
}

export function addSet(
  store: LibraryStore,
  input: CreateInput,
  now: number,
): { store: LibraryStore; id: string | null } {
  if (store.sets.length >= MAX_LIBRARY_SETS) return { store, id: null };
  const set: LibrarySet = {
    id: createLibrarySetId(),
    name: cleanText(input.name, DEFAULT_SET_NAME),
    labelA: cleanText(input.labelA, DEFAULT_LABEL_A),
    labelB: cleanText(input.labelB, DEFAULT_LABEL_B),
    items: normalizeItems(input.items ?? []),
    createdAt: now,
    updatedAt: now,
    templateConfig: {},
    ...(input.lastTemplate && { lastTemplate: input.lastTemplate }),
  };
  return { store: { ...store, activeSetId: set.id, sets: [set, ...store.sets] }, id: set.id };
}

export function patchSet(store: LibraryStore, id: string, patch: SetPatch, now: number): LibraryStore {
  return mapSet(store, id, (set) => ({
    ...set,
    // Playing a set is not a change to its questions, so it must not beat a real edit made elsewhere.
    updatedAt: Object.keys(patch).every((field) => field === "lastTemplate") ? set.updatedAt : now,
    ...(patch.name !== undefined && { name: cleanText(patch.name, DEFAULT_SET_NAME) }),
    ...(patch.labelA !== undefined && { labelA: cleanText(patch.labelA, DEFAULT_LABEL_A) }),
    ...(patch.labelB !== undefined && { labelB: cleanText(patch.labelB, DEFAULT_LABEL_B) }),
    ...(patch.items !== undefined && { items: normalizeItems(patch.items) }),
    ...(patch.lastTemplate !== undefined && { lastTemplate: patch.lastTemplate }),
  }));
}

export function setTemplateConfig(
  store: LibraryStore,
  id: string,
  template: TemplateId,
  config: Record<string, unknown>,
): LibraryStore {
  return mapSet(store, id, (set) => ({
    ...set,
    templateConfig: { ...set.templateConfig, [template]: { ...set.templateConfig[template], ...config } },
  }));
}

export function removeSet(store: LibraryStore, id: string, now: number): LibraryStore {
  const sets = store.sets.filter((set) => set.id !== id);
  if (sets.length === store.sets.length) return store;
  return {
    ...store,
    sets,
    activeSetId: store.activeSetId === id ? (sets[0]?.id ?? null) : store.activeSetId,
    deleted: { ...store.deleted, [id]: now },
  };
}

/**
 * Whether the columns can change places without losing text: a row with only
 * one side filled would be dropped, before or after, and a long question does not fit as an answer.
 */
export function canSwap(items: readonly LibraryItem[]): boolean {
  return items.every((item) => item.a.trim() !== "" && item.b.trim() !== "" && item.a.trim().length <= MAX_ANSWER_LENGTH);
}

export function swapSides(store: LibraryStore, id: string, now: number): LibraryStore {
  const target = store.sets.find((set) => set.id === id);
  if (!target || !canSwap(target.items)) return store;
  return mapSet(store, id, (set) => ({
    ...set,
    updatedAt: now,
    labelA: set.labelB,
    labelB: set.labelA,
    // A distractor belongs to the old answer side, so swapping drops it.
    items: set.items.map((item) => ({ id: item.id, a: item.b, b: item.a })),
  }));
}

export function setActive(store: LibraryStore, id: string): LibraryStore {
  if (store.activeSetId === id || !store.sets.some((set) => set.id === id)) return store;
  return { ...store, activeSetId: id };
}
