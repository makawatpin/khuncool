import { beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_LIBRARY,
  LIBRARY_STORAGE_KEY,
  MAX_LIBRARY_SETS,
  answeredOf,
  createLibrarySetId,
  normalizeItems,
  questionsOf,
  resolveSet,
  sanitizeLibrary,
  saveLibrary,
} from "./storage";
import { loadLibrary } from "./load";

const row = (a: string, b = "", id = a + b) => ({ id, a, b });

describe("normalizeItems", () => {
  it("keeps a question that has no answer", () => {
    expect(normalizeItems([row("ทำไมฟ้าสีฟ้า")])).toEqual([row("ทำไมฟ้าสีฟ้า")]);
  });
  it("drops a row with only an answer", () => {
    expect(normalizeItems([row("", "แมว")])).toEqual([]);
  });
  it("drops a repeated pair but keeps the same question with another answer", () => {
    expect(normalizeItems([row("cat", "แมว"), row(" cat ", "แมว", "x"), row("cat")])).toHaveLength(2);
  });
  it("cuts questions at 300 and answers at 120", () => {
    const [only] = normalizeItems([row("ก".repeat(400), "ข".repeat(400))]);
    expect([only.a.length, only.b.length]).toEqual([300, 120]);
  });
  it("keeps a distractor only next to an answer it differs from", () => {
    expect(normalizeItems([{ ...row("6×7", "42"), wrong: " 48 " }])[0].wrong).toBe("48");
    expect("wrong" in normalizeItems([{ ...row("q"), wrong: "x" }])[0]).toBe(false);
    expect("wrong" in normalizeItems([{ ...row("q", "x"), wrong: "x" }])[0]).toBe(false);
  });
  it("caps the item count at 200", () => {
    expect(normalizeItems(Array.from({ length: 250 }, (_, i) => row(`q${i}`)))).toHaveLength(200);
  });
});

describe("sanitizeLibrary", () => {
  it("round-trips unanswered items and never cuts sets over the limit", () => {
    const sets = Array.from({ length: MAX_LIBRARY_SETS + 30 }, (_, i) => ({ id: `s${i}`, name: "n", items: [row("q")] }));
    const out = sanitizeLibrary(JSON.parse(JSON.stringify({ version: 1, sets, imported: { old: "s1", bad: 5 } })));
    expect(out?.sets).toHaveLength(MAX_LIBRARY_SETS + 30);
    expect(out?.sets[0].items[0]).toEqual(row("q"));
    expect(out?.imported).toEqual({ old: "s1" });
  });
  it("keeps labels, game settings and the last game", () => {
    const set = { id: "s", name: "n", labelA: "EN", labelB: "TH", items: [], createdAt: 1, updatedAt: 2, lastTemplate: "quiz", templateConfig: { quiz: { rounds: 5 } } };
    expect(sanitizeLibrary({ version: 1, activeSetId: "s", sets: [set], imported: {} })).toEqual({ version: 1, activeSetId: "s", sets: [set], imported: {} });
  });
  it("drops an active id that no longer exists", () => {
    expect(sanitizeLibrary({ version: 1, activeSetId: "gone", sets: [] })?.activeSetId).toBeNull();
  });
  it("rejects anything that is not a v1 library", () => {
    expect(sanitizeLibrary(null)).toBeNull();
    expect(sanitizeLibrary({ version: 2, sets: [] })).toBeNull();
    expect(sanitizeLibrary({ version: 1, sets: "x" })).toBeNull();
  });
});

it("splits a set into unique questions and answered items", () => {
  const set = { items: [row("cat", "แมว"), row("cat", "เหมียว"), row("why")] };
  expect(questionsOf(set)).toEqual(["cat", "why"]);
  expect(answeredOf(set).map((i) => i.b)).toEqual(["แมว", "เหมียว"]);
});

it("makes ids links can carry", () => {
  expect(createLibrarySetId()).toMatch(/^set_[A-Za-z0-9_-]+$/);
  expect(EMPTY_LIBRARY.sets).toEqual([]);
});


describe("loading and saving in this browser", () => {
  const Q = "khuncool.questionsets.v1";
  const A = "khuncool.activitysets.v1";
  let slots: Map<string, string>;
  const legacyQ = JSON.stringify({ version: 1, activeSetId: null, sets: [{ id: "qset_1", name: "ก", questions: ["cat"], createdAt: 1, updatedAt: 1 }] });
  const legacyA = JSON.stringify({ version: 1, sets: [{ id: "aset_1", name: "ข", items: [{ id: "i", a: "cat", b: "แมว" }], questionSetId: "qset_1", createdAt: 1, updatedAt: 1 }] });

  beforeEach(() => {
    slots = new Map([[Q, legacyQ], [A, legacyA]]);
    (globalThis as { window?: unknown }).window = {
      localStorage: { getItem: (k: string) => slots.get(k) ?? null, setItem: (k: string, v: string) => void slots.set(k, v) },
    };
  });

  it("imports the old sets without touching their slots", () => {
    expect(loadLibrary().sets.map((s) => s.id)).toEqual(["aset_1"]);
    expect([slots.get(Q), slots.get(A)]).toEqual([legacyQ, legacyA]);
    expect(JSON.parse(slots.get(LIBRARY_STORAGE_KEY)!).sets).toHaveLength(1);
  });
  it("writes nothing on a browser that has no sets", () => {
    slots.clear();
    expect(loadLibrary()).toBe(EMPTY_LIBRARY);
    expect(slots.size).toBe(0);
  });
  it("seeds from Mystery Board only when there were no question sets", () => {
    slots.clear();
    slots.set("khuncool.mysteryboard", JSON.stringify({ questions: ["ถาม"] }));
    expect(loadLibrary().sets).toHaveLength(1);
    slots.delete(LIBRARY_STORAGE_KEY);
    slots.set(Q, JSON.stringify({ version: 1, activeSetId: null, sets: [] }));
    expect(loadLibrary().sets).toHaveLength(0);
  });
  it("keeps a broken slot aside and imports again", () => {
    slots.set(LIBRARY_STORAGE_KEY, "{oops");
    expect(loadLibrary().sets).toHaveLength(1);
    expect(slots.get(`${LIBRARY_STORAGE_KEY}.corrupt`)).toBe("{oops");
  });
  it("reports a refused save", () => {
    expect(saveLibrary(EMPTY_LIBRARY)).toBe(true);
    window.localStorage.setItem = () => {
      throw new Error("full");
    };
    expect(saveLibrary(EMPTY_LIBRARY)).toBe(false);
    expect(loadLibrary().sets.length).toBeGreaterThan(0);
  });
  it("finds a set by its own id or an old one", () => {
    const store = loadLibrary();
    expect(resolveSet(store, "qset_1")?.id).toBe("aset_1");
    expect(resolveSet(store, "aset_1")?.id).toBe("aset_1");
    expect(resolveSet(store, "nope")).toBeNull();
    expect(resolveSet(store, "toString")).toBeNull();
  });
});
