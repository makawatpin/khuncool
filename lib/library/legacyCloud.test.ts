import { describe, expect, it } from "vitest";
import { legacyFromRow, takeLegacyDirty } from "./legacyCloud";

const questionSets = { version: 1, activeSetId: null, sets: [{ id: "qset_1", name: "n", questions: ["x"], createdAt: 1, updatedAt: 1 }] };
const activitySets = { version: 1, sets: [{ id: "aset_1", name: "n", items: [{ id: "i", a: "cat", b: "แมว" }], createdAt: 1, updatedAt: 1 }] };

describe("legacyFromRow", () => {
  it("reads both old slots", () => {
    const out = legacyFromRow({ questionSets, activitySets, savings: {} });
    expect(out.questions[0].sets[0].id).toBe("qset_1");
    expect(out.activities[0].sets[0].id).toBe("aset_1");
  });
  it("is empty for a new account or junk", () => {
    expect(legacyFromRow(null)).toEqual({ questions: [], activities: [] });
    expect(legacyFromRow({ questionSets: 5, activitySets: "x" })).toEqual({ questions: [], activities: [] });
  });
});

describe("takeLegacyDirty", () => {
  const fake = (init: Record<string, string>) => {
    const m = new Map(Object.entries(init));
    return {
      m,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };
  it("moves the unsynced mark to the library, once", () => {
    const s = fake({ "khuncool.__dirty.questionSets": "1", "khuncool.__dirty.activitySets": "1" });
    expect(takeLegacyDirty(s)).toBe(true);
    expect(Object.fromEntries(s.m)).toEqual({ "khuncool.__dirty.library": "1" });
    expect(takeLegacyDirty(s)).toBe(false);
  });
  it("writes nothing when all was synced", () => {
    const s = fake({});
    expect(takeLegacyDirty(s)).toBe(false);
    expect(s.m.size).toBe(0);
  });
});
