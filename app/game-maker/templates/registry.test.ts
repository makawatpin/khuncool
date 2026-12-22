import { describe, expect, it } from "vitest";
import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";
import { TEMPLATE_IDS, TEMPLATE_META, missingItems } from "./meta";

function setWith(count: number, answer?: (i: number) => string): ActivitySet {
  return {
    id: "s1",
    name: "ชุด",
    labelA: "a",
    labelB: "b",
    items: Array.from({ length: count }, (_, i) => ({
      id: `i${i}`,
      a: `q${i}`,
      b: answer ? answer(i) : `ans${i}`,
    })),
    createdAt: 0,
    updatedAt: 0,
    templateConfig: {},
  };
}

describe("missingItems", () => {
  it("matching needs 3", () => {
    expect(missingItems("matching", setWith(2))).toBe(1);
    expect(missingItems("matching", setWith(3))).toBe(0);
  });

  it("quiz needs 2", () => {
    expect(missingItems("quiz", setWith(2))).toBe(0);
    expect(missingItems("quiz", setWith(1))).toBe(1);
  });

  it("quiz counts distinct answers, since one answer leaves nothing to choose", () => {
    expect(missingItems("quiz", setWith(3, () => "same"))).toBe(1);
  });

  it("does not count questions without an answer", () => {
    expect(missingItems("matching", setWith(5, () => ""))).toBe(3);
    expect(missingItems("flashcards", setWith(5, () => ""))).toBe(1);
  });

  it("flashcards and anagram need 1", () => {
    expect(missingItems("flashcards", setWith(0))).toBe(1);
    expect(missingItems("anagram", setWith(0))).toBe(1);
    expect(missingItems("anagram", setWith(1))).toBe(0);
  });
});

describe("TEMPLATE_META", () => {
  it("lists every TemplateId in order", () => {
    const expected: TemplateId[] = ["matching", "quiz", "flashcards", "anagram"];
    expect(TEMPLATE_META.map((t) => t.id)).toEqual(expected);
    expect(TEMPLATE_IDS).toEqual(expected);
  });

  it("uses the agreed Thai game names", () => {
    expect(TEMPLATE_META.map((t) => t.name)).toEqual([
      "จับคู่",
      "ตอบคำถาม",
      "บัตรคำพลิก",
      "เรียงตัวอักษร",
    ]);
  });

  it("gives each template Thai copy and a minimum", () => {
    for (const t of TEMPLATE_META) {
      expect(t.name).toBeTruthy();
      expect(t.blurb).toBeTruthy();
      expect(t.icon).toBeTruthy();
      expect(t.minItems).toBeGreaterThanOrEqual(1);
    }
  });
});
