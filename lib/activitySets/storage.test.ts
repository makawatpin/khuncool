import { describe, expect, it } from "vitest";
import {
  DEFAULT_LABEL_A,
  DEFAULT_LABEL_B,
  MAX_ITEMS,
  MAX_SETS,
  MAX_SIDE_LENGTH,
  createActivitySetId,
  normalizeItems,
  rowsToItems,
  sanitizeActivitySetStore,
} from "./storage";
import type { ActivityItem } from "./types";

const item = (a: string, b: string, id = `i_${a}_${b}`) => ({ id, a, b });

describe("normalizeItems", () => {
  it("drops incomplete rows", () => {
    expect(normalizeItems([item("x", ""), item("", "y")])).toEqual([]);
  });

  it("trims and collapses whitespace, keeping ids", () => {
    expect(normalizeItems([item("  big   dog ", " หมา ", "keep")])).toEqual([
      { id: "keep", a: "big dog", b: "หมา" },
    ]);
  });

  it("drops duplicate pairs but keeps same prompt with another answer", () => {
    const result = normalizeItems([
      item("cat", "แมว"),
      item("cat", "แมว", "dup"),
      item("cat", "แมวน้อย"),
    ]);
    expect(result.map((r) => r.b)).toEqual(["แมว", "แมวน้อย"]);
  });

  it("cuts a side to the max length", () => {
    const [only] = normalizeItems([item("a".repeat(150), "b")]);
    expect(only.a).toHaveLength(MAX_SIDE_LENGTH);
  });

  it("caps the item count", () => {
    const many = Array.from({ length: 250 }, (_, i) => item(`q${i}`, `a${i}`));
    expect(normalizeItems(many)).toHaveLength(MAX_ITEMS);
  });
});

describe("createActivitySetId", () => {
  it("uses the aset_ prefix", () => {
    expect(createActivitySetId().startsWith("aset_")).toBe(true);
  });
});

describe("sanitizeActivitySetStore", () => {
  const set = (over: Record<string, unknown> = {}) => ({
    id: "aset_1",
    name: "ชุดทดสอบ",
    labelA: "คำ",
    labelB: "ความหมาย",
    items: [item("a", "b")],
    createdAt: 1,
    updatedAt: 2,
    templateConfig: {},
    ...over,
  });

  it("rejects anything that is not a v1 store", () => {
    expect(sanitizeActivitySetStore(null)).toBeNull();
    expect(sanitizeActivitySetStore({ version: 2, sets: [] })).toBeNull();
    expect(sanitizeActivitySetStore({ version: 1, sets: "x" })).toBeNull();
  });

  it("drops sets with no id", () => {
    const result = sanitizeActivitySetStore({
      version: 1,
      sets: [set({ id: undefined }), set({ id: "aset_2" })],
    });
    expect(result?.sets.map((s) => s.id)).toEqual(["aset_2"]);
  });

  it("fills missing templateConfig and labels", () => {
    const result = sanitizeActivitySetStore({
      version: 1,
      sets: [set({ templateConfig: undefined, labelA: undefined, labelB: undefined })],
    });
    expect(result?.sets[0].templateConfig).toEqual({});
    expect(result?.sets[0].labelA).toBe(DEFAULT_LABEL_A);
    expect(result?.sets[0].labelB).toBe(DEFAULT_LABEL_B);
  });

  it("caps the number of sets", () => {
    const sets = Array.from({ length: MAX_SETS + 5 }, (_, i) => set({ id: `aset_${i}` }));
    expect(sanitizeActivitySetStore({ version: 1, sets })?.sets).toHaveLength(MAX_SETS);
  });

  it("drops an unknown lastTemplate and keeps a valid one", () => {
    const bad = sanitizeActivitySetStore({ version: 1, sets: [set({ lastTemplate: "nope" })] });
    expect(bad?.sets[0].lastTemplate).toBeUndefined();
    const good = sanitizeActivitySetStore({ version: 1, sets: [set({ lastTemplate: "quiz" })] });
    expect(good?.sets[0].lastTemplate).toBe("quiz");
  });
});

describe("wrong distractor", () => {
  it("normalizeItems keeps a cleaned wrong and drops an empty one", () => {
    const out = normalizeItems([
      { id: "1", a: "6×7", b: "42", wrong: "  48 " },
      { id: "2", a: "x", b: "y", wrong: "  " },
    ]);
    expect(out[0].wrong).toBe("48");
    expect("wrong" in out[1]).toBe(false);
  });

  it("normalizeItems drops wrong equal to b", () => {
    const out = normalizeItems([{ id: "1", a: "x", b: "y", wrong: " y " }]);
    expect("wrong" in out[0]).toBe(false);
  });

  it("sanitizeActivitySetStore keeps wrong from stored JSON", () => {
    const store = sanitizeActivitySetStore({
      version: 1,
      sets: [{ id: "s1", name: "n", items: [{ id: "1", a: "6×7", b: "42", wrong: "48" }] }],
    });
    expect(store?.sets[0].items[0].wrong).toBe("48");
  });
});

describe("rowsToItems", () => {
  it("keeps wrong when an editor saves its rows", () => {
    expect(rowsToItems([{ id: "1", a: "q", b: "42", wrong: "48" }, { id: "2", a: "x", b: "y" }])).toEqual([
      { id: "1", a: "q", b: "42", wrong: "48" },
      { id: "2", a: "x", b: "y" },
    ]);
  });
  it("drops fields that are not part of an item", () => {
    const row = { id: "1", a: "q", b: "42", extra: true } as unknown as ActivityItem;
    expect(rowsToItems([row])).toEqual([{ id: "1", a: "q", b: "42" }]);
  });
});
