import { describe, expect, it } from "vitest";
import {
  addSet,
  patchSet,
  removeSet,
  setTemplateConfig,
  swapSides,
} from "./reducers";
import { SAMPLE_SETS } from "./samples";
import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  EMPTY_ACTIVITY_SET_STORE,
  MAX_SETS,
  normalizeItems,
} from "./storage";
import type { ActivityItem, ActivitySetStore } from "./types";

const items: ActivityItem[] = [
  { id: "i1", a: "apple", b: "แอปเปิล" },
  { id: "i2", a: "banana", b: "กล้วย" },
];

function storeWith(count: number): ActivitySetStore {
  let store: ActivitySetStore = EMPTY_ACTIVITY_SET_STORE;
  for (let i = 0; i < count; i++) store = addSet(store, { name: `s${i}` }, 1).store;
  return store;
}

describe("addSet", () => {
  it("prepends a normalized set with defaults", () => {
    const first = addSet(EMPTY_ACTIVITY_SET_STORE, { name: "A" }, 10);
    const second = addSet(
      first.store,
      { name: "  B  ", items: [...items, { id: "x", a: " ", b: "y" }], lastTemplate: "quiz" },
      20,
    );
    expect(second.id).toBe(second.store.sets[0].id);
    const set = second.store.sets[0];
    expect(set.name).toBe("B");
    expect(set.items).toEqual(items);
    expect(set.labelA).toBe(DEFAULT_LABEL_A);
    expect(set.labelB).toBe(DEFAULT_LABEL_B);
    expect(set.lastTemplate).toBe("quiz");
    expect(set.createdAt).toBe(20);
    expect(set.updatedAt).toBe(20);
    expect(set.templateConfig).toEqual({});
    expect(second.store.sets).toHaveLength(2);
    expect(EMPTY_ACTIVITY_SET_STORE.sets).toHaveLength(0);
  });

  it("refuses at the cap", () => {
    const full = storeWith(MAX_SETS);
    expect(full.sets).toHaveLength(MAX_SETS);
    const result = addSet(full, { name: "extra" }, 2);
    expect(result.id).toBeNull();
    expect(result.store).toBe(full);
  });
});

describe("patchSet", () => {
  it("stores the default name when the name is cleared", () => {
    const { store, id } = addSet(EMPTY_ACTIVITY_SET_STORE, { name: "x" }, 1);
    expect(patchSet(store, id!, { name: "  " }, 2).sets[0].name).toBe("ชุดกิจกรรมใหม่");
  });
  it("normalizes items and bumps updatedAt", () => {
    const { store, id } = addSet(EMPTY_ACTIVITY_SET_STORE, { name: "A" }, 10);
    const next = patchSet(
      store,
      id!,
      { items: [{ id: "i1", a: "  apple ", b: "x" }, { id: "i2", a: "", b: "y" }] },
      99,
    );
    expect(next.sets[0].items).toEqual([{ id: "i1", a: "apple", b: "x" }]);
    expect(next.sets[0].updatedAt).toBe(99);
    expect(store.sets[0].updatedAt).toBe(10);
  });

  it("leaves other sets and unknown ids alone", () => {
    const store = storeWith(2);
    expect(patchSet(store, "nope", { name: "z" }, 5).sets).toEqual(store.sets);
  });
});

describe("swapSides", () => {
  it("swaps items and labels", () => {
    const { store, id } = addSet(EMPTY_ACTIVITY_SET_STORE, { items }, 1);
    const withLabels = patchSet(store, id!, { labelA: "EN", labelB: "TH" }, 2);
    const next = swapSides(withLabels, id!);
    expect(next.sets[0].labelA).toBe("TH");
    expect(next.sets[0].labelB).toBe("EN");
    expect(next.sets[0].items).toEqual([
      { id: "i1", a: "แอปเปิล", b: "apple" },
      { id: "i2", a: "กล้วย", b: "banana" },
    ]);
  });
});

describe("setTemplateConfig", () => {
  it("merges without touching other templates", () => {
    const { store, id } = addSet(EMPTY_ACTIVITY_SET_STORE, {}, 1);
    const a = setTemplateConfig(store, id!, "quiz", { rounds: 5 });
    const b = setTemplateConfig(a, id!, "quiz", { timer: true });
    const c = setTemplateConfig(b, id!, "matching", { pairs: 6 });
    expect(c.sets[0].templateConfig).toEqual({
      quiz: { rounds: 5, timer: true },
      matching: { pairs: 6 },
    });
    expect(store.sets[0].templateConfig).toEqual({});
  });
});

describe("removeSet", () => {
  it("removes by id", () => {
    const { store, id } = addSet(storeWith(2), {}, 1);
    expect(removeSet(store, id!).sets).toHaveLength(2);
  });
});

describe("SAMPLE_SETS", () => {
  it("includes the required samples", () => {
    const keys = SAMPLE_SETS.map((s) => s.key);
    expect(keys).toEqual(expect.arrayContaining(["fruits-en", "times-6", "animals-en"]));
    expect(SAMPLE_SETS.find((s) => s.key === "times-6")?.items).toHaveLength(12);
    expect(SAMPLE_SETS.find((s) => s.key === "fruits-en")?.items).toHaveLength(10);
    expect(SAMPLE_SETS.find((s) => s.key === "animals-en")?.items).toHaveLength(10);
  });

  it("times-6 is correct", () => {
    const set = SAMPLE_SETS.find((s) => s.key === "times-6")!;
    set.items.forEach((item, i) => {
      expect(item).toEqual({ a: `6 × ${i + 1}`, b: String(6 * (i + 1)) });
    });
  });

  it.each(SAMPLE_SETS.map((s) => [s.key, s] as const))(
    "%s survives normalizeItems and has 4+ distinct answers",
    (_key, set) => {
      const withIds = set.items.map((p, i) => ({ id: `t${i}`, ...p }));
      expect(normalizeItems(withIds)).toEqual(withIds);
      expect(new Set(set.items.map((p) => p.b)).size).toBeGreaterThanOrEqual(4);
    },
  );
});

describe("swapSides with wrong", () => {
  it("drops wrong because it belonged to the old answer side", () => {
    let store = addSet(EMPTY_ACTIVITY_SET_STORE, { items: [{ id: "i1", a: "q", b: "42", wrong: "48" }] }, 1).store;
    const id = store.sets[0].id;
    store = swapSides(store, id);
    expect(store.sets[0].items[0]).toEqual({ id: "i1", a: "42", b: "q" });
  });
});
