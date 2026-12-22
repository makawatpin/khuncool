import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  MAX_NAME_LENGTH,
  MAX_SETS,
  createActivitySetId,
  normalizeItems,
} from "./storage";
import type {
  ActivityItem,
  ActivitySet,
  ActivitySetStore,
  TemplateId,
} from "./types";

const DEFAULT_NAME = "ชุดกิจกรรมใหม่";

function cleanName(name: string | undefined, fallback: string): string {
  return name?.trim().slice(0, MAX_NAME_LENGTH) || fallback;
}

function cleanLabel(label: string, fallback: string): string {
  return label.trim().slice(0, MAX_NAME_LENGTH) || fallback;
}

function mapSet(
  store: ActivitySetStore,
  id: string,
  fn: (set: ActivitySet) => ActivitySet,
): ActivitySetStore {
  if (!store.sets.some((set) => set.id === id)) return store;
  return { ...store, sets: store.sets.map((set) => (set.id === id ? fn(set) : set)) };
}

export function addSet(
  store: ActivitySetStore,
  input: { name?: string; items?: ActivityItem[]; lastTemplate?: TemplateId },
  now: number,
): { store: ActivitySetStore; id: string | null } {
  if (store.sets.length >= MAX_SETS) return { store, id: null };
  const set: ActivitySet = {
    id: createActivitySetId(),
    name: cleanName(input.name, DEFAULT_NAME),
    labelA: DEFAULT_LABEL_A,
    labelB: DEFAULT_LABEL_B,
    items: normalizeItems(input.items ?? []),
    createdAt: now,
    updatedAt: now,
    templateConfig: {},
    ...(input.lastTemplate && { lastTemplate: input.lastTemplate }),
  };
  return { store: { ...store, sets: [set, ...store.sets] }, id: set.id };
}

export function patchSet(
  store: ActivitySetStore,
  id: string,
  patch: Partial<
    Pick<ActivitySet, "name" | "labelA" | "labelB" | "items" | "lastTemplate" | "questionSetId">
  >,
  now: number,
): ActivitySetStore {
  return mapSet(store, id, (set) => {
    const next: ActivitySet = { ...set, updatedAt: now };
    if (patch.name !== undefined) next.name = cleanName(patch.name, DEFAULT_NAME);
    if (patch.labelA !== undefined) next.labelA = cleanLabel(patch.labelA, DEFAULT_LABEL_A);
    if (patch.labelB !== undefined) next.labelB = cleanLabel(patch.labelB, DEFAULT_LABEL_B);
    if (patch.items !== undefined) next.items = normalizeItems(patch.items);
    if (patch.lastTemplate !== undefined) next.lastTemplate = patch.lastTemplate;
    if (patch.questionSetId !== undefined) next.questionSetId = patch.questionSetId;
    return next;
  });
}

export function setTemplateConfig(
  store: ActivitySetStore,
  id: string,
  template: TemplateId,
  config: Record<string, unknown>,
): ActivitySetStore {
  return mapSet(store, id, (set) => ({
    ...set,
    templateConfig: {
      ...set.templateConfig,
      [template]: { ...set.templateConfig[template], ...config },
    },
  }));
}

export function removeSet(store: ActivitySetStore, id: string): ActivitySetStore {
  return { ...store, sets: store.sets.filter((set) => set.id !== id) };
}

export function swapSides(store: ActivitySetStore, id: string): ActivitySetStore {
  return mapSet(store, id, (set) => ({
    ...set,
    labelA: set.labelB,
    labelB: set.labelA,
    // A distractor belongs to the old answer side, so swapping drops it.
    items: set.items.map((item) => ({ id: item.id, a: item.b, b: item.a })),
  }));
}
