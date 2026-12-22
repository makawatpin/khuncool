import { describe, expect, it } from "vitest";
import { EMPTY_LIBRARY } from "@/lib/library/storage";
import type { LibraryStore } from "@/lib/library/types";
import { librarySources, resolveSource } from "./sources";

const row = (a: string, b = "") => ({ id: a, a, b });
const base = { labelA: "a", labelB: "b", createdAt: 0, updatedAt: 0, templateConfig: {} };
const store: LibraryStore = {
  ...EMPTY_LIBRARY,
  imported: { qset_1: "aset_1", aset_1: "aset_1", qset_2: "qset_2" },
  sets: [
    { ...base, id: "aset_1", name: "คำศัพท์", items: [row("1", "x"), row("2", "y"), row("3", "z"), row("4", "w"), row("5")] },
    { ...base, id: "qset_2", name: "ถาม", items: [row("ทำไม")] },
    { ...base, id: "set_3", name: "ว่าง", items: [] },
  ],
};

describe("team obby sources", () => {
  it("offers answered items as pairs and every question to the teacher", () => {
    const { pairs, teacher } = librarySources(store);
    expect(pairs.map((o) => [o.value, o.source.kind === "pairs" && o.source.items.length])).toEqual([["act:aset_1", 4]]);
    expect(teacher.map((o) => [o.value, o.source.kind === "teacher" && o.source.questions.length])).toEqual([
      ["qset:aset_1", 5],
      ["qset:qset_2", 1],
    ]);
  });
  it("keeps a remembered choice working after its set was merged", () => {
    expect(resolveSource("qset:qset_1", store)).toBe("qset:aset_1");
    expect(resolveSource("act:aset_1", store)).toBe("act:aset_1");
    expect(resolveSource("demo:x", store)).toBe("demo:x");
    expect(resolveSource("qset:gone", store)).toBe("qset:gone");
  });
});
