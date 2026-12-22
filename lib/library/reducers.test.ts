import { describe, expect, it } from "vitest";
import { addSet, canSwap, patchSet, removeSet, setActive, setTemplateConfig, swapSides } from "./reducers";
import { EMPTY_LIBRARY, MAX_LIBRARY_SETS } from "./storage";
import type { LibraryStore } from "./types";

const row = (a: string, b = "") => ({ id: a + b, a, b });

function storeWith(count: number): LibraryStore {
  let store = EMPTY_LIBRARY;
  for (let i = 0; i < count; i++) store = addSet(store, { name: `s${i}` }, 1).store;
  return store;
}

describe("addSet", () => {
  it("puts a cleaned set first and makes it active", () => {
    const { store, id } = addSet(storeWith(1), { name: "  B ", items: [row("q"), row("", "x")], labelA: "EN", lastTemplate: "quiz" }, 20);
    expect(store.sets[0]).toMatchObject({ id, name: "B", labelA: "EN", labelB: "คำตอบ", items: [row("q")], lastTemplate: "quiz", createdAt: 20, updatedAt: 20 });
    expect(store.activeSetId).toBe(id);
  });
  it("refuses at 100", () => {
    const full = storeWith(MAX_LIBRARY_SETS);
    const result = addSet(full, {}, 2);
    expect(result.id).toBeNull();
    expect(result.store).toBe(full);
  });
});

describe("patchSet", () => {
  it("cleans items, bumps updatedAt and names a cleared set", () => {
    const { store, id } = addSet(EMPTY_LIBRARY, { name: "A" }, 1);
    const next = patchSet(store, id!, { name: " ", items: [row(" q ")] }, 9).sets[0];
    expect(next).toMatchObject({ name: "ชุดคำถามใหม่", updatedAt: 9 });
    expect(next.items[0].a).toBe("q");
  });
});

it("returns the same store when nothing matches", () => {
  const store = storeWith(1);
  expect(patchSet(store, "nope", { name: "x" }, 1)).toBe(store);
  expect(setTemplateConfig(store, "nope", "quiz", {})).toBe(store);
  expect(removeSet(store, "nope", 50)).toBe(store);
  expect(swapSides(store, "nope", 50)).toBe(store);
  expect(setActive(store, "nope")).toBe(store);
});

it("merges game settings", () => {
  const { store, id } = addSet(EMPTY_LIBRARY, {}, 1);
  const next = setTemplateConfig(setTemplateConfig(store, id!, "quiz", { a: 1 }), id!, "quiz", { b: 2 });
  expect(next.sets[0].templateConfig).toEqual({ quiz: { a: 1, b: 2 } });
});

describe("swapSides", () => {
  it("does not swap while an answer is blank", () => {
    const { store, id } = addSet(EMPTY_LIBRARY, { items: [row("a", "b"), row("q")] }, 1);
    expect(swapSides(store, id!, 50)).toBe(store);
  });
  it("does not swap a question too long to be an answer", () => {
    const { store, id } = addSet(EMPTY_LIBRARY, { items: [row("ก".repeat(121), "b")] }, 1);
    expect(swapSides(store, id!, 50)).toBe(store);
  });
  it("swaps sides and labels, dropping distractors", () => {
    const { store, id } = addSet(EMPTY_LIBRARY, { items: [{ ...row("q", "42"), wrong: "48" }], labelA: "A", labelB: "B" }, 1);
    expect(swapSides(store, id!, 50).sets[0]).toMatchObject({ labelA: "B", labelB: "A", items: [{ id: "q42", a: "42", b: "q" }] });
  });
});

it("keeps `imported` when a set is removed and moves on from the active one", () => {
  const base = storeWith(2);
  const [first, second] = base.sets;
  const store = { ...base, imported: { old: first.id }, activeSetId: first.id };
  const next = removeSet(store, first.id, 50);
  expect(next.imported).toEqual({ old: first.id });
  expect(next.activeSetId).toBe(second.id);
});

it("refuses to swap while a row has an answer but no question", () => {
  expect(canSwap([{ id: "1", a: "apple", b: "แอปเปิล" }, { id: "2", a: "", b: "กล้วย" }])).toBe(false);
  expect(canSwap([{ id: "1", a: "apple", b: "แอปเปิล" }])).toBe(true);
});
