import { describe, expect, it } from "vitest";
import type { ActivitySetStore } from "@/lib/activitySets/types";
import type { QuestionSetStore } from "@/lib/questionSets/types";
import { MYSTERY_SEED_ID, importLegacy, parseLegacy } from "./importLegacy";
import { patchSet, removeSet } from "./reducers";
import { EMPTY_LIBRARY } from "./storage";

const q = (id: string, questions: string[], updatedAt = 1, name = id): QuestionSetStore => ({
  version: 1,
  activeSetId: null,
  sets: [{ id, name, questions, createdAt: 1, updatedAt }],
});
const a = (id: string, pairs: [string, string][], questionSetId?: string, updatedAt = 1, name = id): ActivitySetStore => ({
  version: 1,
  sets: [
    {
      id, name, labelA: "EN", labelB: "TH", createdAt: 1, updatedAt,
      items: pairs.map(([x, y], i) => ({ id: `${id}-${i}`, a: x, b: y })),
      templateConfig: { quiz: { rounds: 5 } },
      lastTemplate: "quiz",
      ...(questionSetId && { questionSetId }),
    },
  ],
});
const ids = (store: { sets: { id: string }[] }) => store.sets.map((s) => s.id).sort();

describe("importLegacy", () => {
  const sources = { questions: [q("qset_1", ["5 - 3 = ?"])], activities: [a("aset_1", [["cat", "แมว"]])] };
  const once = importLegacy(EMPTY_LIBRARY, sources);

  it("imports both kinds with their ids and nothing lost", () => {
    expect(ids(once)).toEqual(["aset_1", "qset_1"]);
    expect(once.sets.find((s) => s.id === "qset_1")?.items[0]).toMatchObject({ a: "5 - 3 = ?", b: "" });
    const act = once.sets.find((s) => s.id === "aset_1");
    expect(act).toMatchObject({ labelA: "EN", labelB: "TH", lastTemplate: "quiz", templateConfig: { quiz: { rounds: 5 } } });
    expect(act?.items).toEqual([{ id: "aset_1-0", a: "cat", b: "แมว" }]);
  });
  it("changes nothing the second time", () => {
    expect(importLegacy(once, sources)).toBe(once);
  });
  it("does not bring back a deleted set", () => {
    expect(ids(importLegacy(removeSet(once, "qset_1", 50), sources))).toEqual(["aset_1"]);
  });
  it("puts the newest sets first", () => {
    const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["x"], 9)], activities: [a("aset_1", [["c", "d"]], undefined, 5)] });
    expect(out.sets.map((s) => s.id)).toEqual(["qset_1", "aset_1"]);
  });
  it("uses the newer of two copies with one id", () => {
    const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["old"], 1), q("qset_1", ["new"], 5)], activities: [] });
    expect(out.sets).toHaveLength(1);
    expect(out.sets[0].items[0].a).toBe("new");
  });
  it("does not merge sets that only share a name", () => {
    const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["cat"], 1, "ชุด")], activities: [a("aset_1", [["cat", "แมว"]], undefined, 1, "ชุด")] });
    expect(out.sets).toHaveLength(2);
  });
  it("imports past 100 sets", () => {
    const questions = Array.from({ length: 60 }, (_, i) => q(`qset_${i}`, [`q${i}`]));
    const activities = Array.from({ length: 50 }, (_, i) => a(`aset_${i}`, [[`a${i}`, "b"]]));
    expect(importLegacy(EMPTY_LIBRARY, { questions, activities }).sets).toHaveLength(110);
  });
});

describe("copies made by the old hand-off", () => {
  const linked = a("aset_1", [["cat", "แมว"]], "qset_1");

  it("merges an unchanged copy", () => {
    const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["cat"])], activities: [linked] });
    expect(ids(out)).toEqual(["aset_1"]);
    expect(out.imported).toEqual({ qset_1: "aset_1", aset_1: "aset_1" });
  });
  it("keeps both when the copy was changed", () => {
    const out = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["cat", "new"])], activities: [linked] });
    expect(ids(out)).toEqual(["aset_1", "qset_1"]);
  });
  it("merges a copy whose twin was imported earlier", () => {
    const first = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["cat"])], activities: [] });
    const second = importLegacy({ ...first, activeSetId: "qset_1" }, { questions: [], activities: [linked] });
    expect(ids(second)).toEqual(["aset_1"]);
    expect(second.imported.qset_1).toBe("aset_1");
    expect(second.activeSetId).toBe("aset_1");
  });
  it("merges a copy that arrives after its twin", () => {
    const first = importLegacy(EMPTY_LIBRARY, { questions: [], activities: [linked] });
    const second = importLegacy(first, { questions: [q("qset_1", ["cat"])], activities: [linked] });
    expect(ids(second)).toEqual(["aset_1"]);
    expect(second.imported.qset_1).toBe("aset_1");
  });
  it("keeps both if the earlier twin has since been given answers", () => {
    const first = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["cat"])], activities: [] });
    const edited = patchSet(first, "qset_1", { items: [{ id: "x", a: "cat", b: "เหมียว" }] }, 2);
    expect(ids(importLegacy(edited, { questions: [], activities: [linked] }))).toEqual(["aset_1", "qset_1"]);
  });
  it("does not lose the copy when the set it came from was deleted here", () => {
    const first = removeSet(importLegacy(EMPTY_LIBRARY, { questions: [], activities: [linked] }), "aset_1", 50);
    expect(ids(importLegacy(first, { questions: [q("qset_1", ["cat"])], activities: [linked] }))).toEqual(["qset_1"]);
  });
});

describe("Mystery Board questions", () => {
  const sources = { questions: [], activities: [], mysteryQuestions: ["ก", "ข"] };
  it("are imported once under a fixed id", () => {
    const once = importLegacy(EMPTY_LIBRARY, sources);
    expect(once.sets[0]).toMatchObject({ id: MYSTERY_SEED_ID, name: "คำถามจากกระดานป้ายปริศนา" });
    expect(importLegacy(once, sources)).toBe(once);
    expect(importLegacy(once, { ...sources, mysteryQuestions: ["ค"] })).toBe(once);
  });
  it("are skipped when a set already holds them", () => {
    const out = importLegacy(EMPTY_LIBRARY, { ...sources, questions: [q("qset_1", ["ก", "ข"])] });
    expect(ids(out)).toEqual(["qset_1"]);
  });
});

it("reads every set of an old library, however many", () => {
  const raw = { version: 1, sets: Array.from({ length: 60 }, (_, i) => ({ id: `qset_${i}`, name: "n", questions: ["x"], updatedAt: 1 })) };
  expect(parseLegacy(raw, null).questions[0].sets).toHaveLength(60);
});

it("reads raw values, skipping junk", () => {
  expect(parseLegacy(5, null)).toEqual({ questions: [], activities: [] });
  expect(parseLegacy(q("qset_1", ["x"]), a("aset_1", [["c", "d"]])).questions[0].sets[0].id).toBe("qset_1");
});

describe("a newer copy of a set that is already here", () => {
  const stale = importLegacy(EMPTY_LIBRARY, { questions: [q("qset_1", ["old"])], activities: [a("aset_1", [["old", "x"]])] });

  it("replaces the stale one, as when this device was behind the account", () => {
    const newer = { questions: [q("qset_1", ["new"], 5)], activities: [a("aset_1", [["new", "y"]], undefined, 5)] };
    const out = importLegacy(stale, newer);
    expect(out.sets.map((s) => s.items[0].a)).toEqual(["new", "new"]);
    expect(importLegacy(out, newer)).toBe(out);
  });
  it("never replaces later work done here", () => {
    const edited = patchSet(stale, "aset_1", { name: "mine" }, 9);
    expect(importLegacy(edited, { questions: [], activities: [a("aset_1", [["new", "y"]], undefined, 5)] })).toBe(edited);
  });
  it("never replaces a set that has gained answers with bare questions", () => {
    const edited = patchSet(stale, "qset_1", { items: [{ id: "x", a: "old", b: "คำตอบ" }] }, 3);
    expect(importLegacy(edited, { questions: [q("qset_1", ["old"], 5)], activities: [] })).toBe(edited);
  });
  it("treats a copy without a date as the oldest", () => {
    const raw = { version: 1, sets: [{ id: "qset_1", name: "n", questions: ["undated"] }] };
    expect(importLegacy(stale, parseLegacy(raw, null))).toBe(stale);
  });
});
