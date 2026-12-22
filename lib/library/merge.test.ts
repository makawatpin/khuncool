import { expect, it } from "vitest";
import { mergeLibraries } from "./merge";
import { patchSet, removeSet, swapSides } from "./reducers";
import { EMPTY_LIBRARY, sanitizeLibrary } from "./storage";
import type { LibrarySet, LibraryStore } from "./types";

const set = (id: string, updatedAt = 1, a = "q", b = ""): LibrarySet => ({
  id, name: id, labelA: "A", labelB: "B", items: [{ id: `i-${id}`, a, b }], createdAt: 1, updatedAt, templateConfig: {},
});
const lib = (...sets: LibrarySet[]): LibraryStore => ({ ...EMPTY_LIBRARY, sets });
const ids = (store: LibraryStore) => store.sets.map((s) => s.id);

it("keeps the sets of both sides, and the later copy of a shared one", () => {
  const merged = mergeLibraries(lib(set("x", 5, "mine"), set("m")), lib(set("x", 9, "theirs"), set("t")), true);
  expect(ids(merged)).toEqual(["x", "m", "t"]);
  expect(merged.sets[0].items[0].a).toBe("theirs");
});

it("settles copies of the same date by the side asked for", () => {
  const mine = lib(set("x", 5, "mine"));
  const theirs = lib(set("x", 5, "theirs"));
  expect(mergeLibraries(mine, theirs, true).sets[0].items[0].a).toBe("mine");
  expect(mergeLibraries(mine, theirs, false).sets[0].items[0].a).toBe("theirs");
});

it("keeps a deleted set deleted on both sides, unless it was edited later", () => {
  const removed = removeSet(lib(set("x", 5), set("y", 5)), "x", 8);
  expect(ids(mergeLibraries(removed, lib(set("x", 5), set("y", 5)), true))).toEqual(["y"]);
  expect(ids(mergeLibraries(lib(set("x", 5), set("y", 5)), removed, true))).toEqual(["y"]);
  expect(ids(mergeLibraries(removed, lib(set("x", 9)), true))).toEqual(["y", "x"]);
  // The mark survives storage.
  expect(sanitizeLibrary(JSON.parse(JSON.stringify(removed)))).toEqual(removed);
});

it("joins a question-only twin another device brought in separately", () => {
  const mine = { ...lib(set("aset_1", 5, "cat", "แมว")), imported: { aset_1: "aset_1", qset_1: "aset_1" } };
  const theirs = { ...lib(set("qset_1", 5, "cat")), imported: { qset_1: "qset_1" } };
  for (const merged of [mergeLibraries(mine, theirs, true), mergeLibraries(theirs, mine, true)]) {
    expect(ids(merged)).toEqual(["aset_1"]);
    expect(merged.imported.qset_1).toBe("aset_1");
  }
});

it("keeps the open set, and playing or swapping dates a set correctly", () => {
  const mine = { ...lib(set("x", 5, "a", "b")), activeSetId: "x" };
  expect(mergeLibraries(mine, { ...lib(set("t")), activeSetId: "t" }, true).activeSetId).toBe("x");
  expect(patchSet(mine, "x", { lastTemplate: "quiz" }, 99).sets[0].updatedAt).toBe(5);
  expect(swapSides(mine, "x", 99).sets[0].updatedAt).toBe(99);
});
