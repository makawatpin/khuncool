import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@/lib/activitySets/types";
import { buildLeanQuestions, canPlay, distractorFor } from "./questions";

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const many = (n: number): ActivityItem[] =>
  Array.from({ length: n }, (_, i) => ({ id: `i${i}`, a: `q${i}`, b: `ans${i}` }));

describe("distractorFor", () => {
  it("uses wrong when present", () =>
    expect(distractorFor({ id: "1", a: "q", b: "42", wrong: "48" }, [], seeded())).toBe("48"));
  it("falls back to another item's b, never one equal to the answer", () => {
    const items: ActivityItem[] = [
      { id: "1", a: "q1", b: "42" },
      { id: "2", a: "q2", b: "42 " },
      { id: "3", a: "q3", b: "48" },
    ];
    for (let seed = 1; seed < 20; seed++) expect(distractorFor(items[0], items, seeded(seed))).toBe("48");
  });
  it("returns null when no distractor possible", () => {
    const only: ActivityItem = { id: "1", a: "q", b: "x" };
    expect(distractorFor(only, [only], seeded())).toBeNull();
  });
});

describe("canPlay", () => {
  it("canPlay false when no distractor possible", () => expect(canPlay([{ id: "1", a: "q", b: "x" }])).toBe(false));
  it("canPlay false when all answers equal", () =>
    expect(canPlay([{ id: "1", a: "q", b: "x" }, { id: "2", a: "r", b: "X" }])).toBe(false));
  it("canPlay true for one item with wrong", () => expect(canPlay([{ id: "1", a: "q", b: "x", wrong: "y" }])).toBe(true));
});

describe("buildLeanQuestions", () => {
  it("caps at count and 'all' returns every buildable", () => {
    expect(buildLeanQuestions(many(12), 5, seeded())).toHaveLength(5);
    expect(buildLeanQuestions(many(12), "all", seeded())).toHaveLength(12);
    expect(buildLeanQuestions(many(3), 10, seeded())).toHaveLength(3);
  });
  it("places correct on both sides across many questions", () => {
    const items = many(40);
    const qs = buildLeanQuestions(items, "all", seeded(7));
    expect(qs.some((q) => q.correct === "left")).toBe(true);
    expect(qs.some((q) => q.correct === "right")).toBe(true);
    for (const q of qs) {
      const item = items.find((i) => i.a === q.prompt)!;
      expect(q.correct === "left" ? q.left : q.right).toBe(item.b);
      expect(q.correct === "left" ? q.right : q.left).not.toBe(item.b);
      expect(q.id).toBe(item.id);
    }
  });
});
