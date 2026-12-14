import { beforeEach, describe, expect, it } from "vitest";
import { questionsForSet, readFromSetParam } from "./fromSet";
import { QUESTION_SETS_STORAGE_KEY } from "./storage";

describe("readFromSetParam", () => {
  it("reads a qset_ id", () => {
    expect(readFromSetParam("?fromSet=qset_abc")).toBe("qset_abc");
    expect(readFromSetParam("?x=1&fromSet=qset_a-1_B")).toBe("qset_a-1_B");
  });
  it("rejects anything else", () => {
    expect(readFromSetParam("?fromSet=../x")).toBeNull();
    expect(readFromSetParam("?fromSet=abc")).toBeNull();
    expect(readFromSetParam("?fromSet=qset_")).toBeNull();
    expect(readFromSetParam("")).toBeNull();
    expect(readFromSetParam("?other=qset_a")).toBeNull();
  });
});

describe("questionsForSet", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    };
    store.set(
      QUESTION_SETS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        activeSetId: "qset_1",
        sets: [{ id: "qset_1", name: "ก", questions: ["ข", "ค"], createdAt: 1, updatedAt: 1 }],
      }),
    );
  });

  it("returns the questions of a known set", () => {
    expect(questionsForSet("qset_1")).toEqual(["ข", "ค"]);
  });
  it("returns null for an unknown id", () => {
    expect(questionsForSet("qset_nope")).toBeNull();
  });
});
