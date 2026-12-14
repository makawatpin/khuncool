import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@/lib/activitySets/types";
import { buildQuestion, isDone, nextQuestion, normalizeAnswer, pick, startQuiz } from "./quizModel";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const item = (id: string, a: string, b: string): ActivityItem => ({ id, a, b });
const SIX = [
  item("1", "cat", "แมว"),
  item("2", "dog", "หมา"),
  item("3", "bird", "นก"),
  item("4", "fish", "ปลา"),
  item("5", "cow", "วัว"),
  item("6", "pig", "หมู"),
];

describe("normalizeAnswer", () => {
  it("trims, collapses spaces and lowercases Latin", () => {
    expect(normalizeAnswer("  Big   Dog ")).toBe("big dog");
    expect(normalizeAnswer("ใหญ่")).toBe("ใหญ่");
  });
});

describe("buildQuestion", () => {
  it("offers 4 choices, exactly one correct, none equal after normalizing", () => {
    for (let seed = 1; seed < 20; seed++) {
      const q = buildQuestion(SIX[0], SIX, seeded(seed));
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter((c) => c === "แมว")).toHaveLength(1);
      expect(q.choices[q.correctIndex]).toBe("แมว");
      expect(new Set(q.choices.map(normalizeAnswer)).size).toBe(4);
      expect(q.prompt).toBe("cat");
      expect(q.itemId).toBe("1");
    }
  });
  it("never offers another item's identical answer as a distractor", () => {
    const items = [item("1", "big", "ใหญ่"), item("2", "large", "ใหญ่"), item("3", "small", "เล็ก"), item("4", "tiny", " ใหญ่ ")];
    for (let seed = 1; seed < 30; seed++) {
      const q = buildQuestion(items[0], items, seeded(seed));
      expect(q.choices.filter((c) => normalizeAnswer(c) === "ใหญ่")).toHaveLength(1);
      expect(q.choices).toHaveLength(2);
    }
  });
  it("gives 2 choices for 2 items", () => {
    const q = buildQuestion(SIX[0], SIX.slice(0, 2), seeded(2));
    expect(q.choices).toHaveLength(2);
    expect(q.choices[q.correctIndex]).toBe("แมว");
  });
  it("varies the correct position", () => {
    const seen = new Set<number>();
    for (let seed = 1; seed < 40; seed++) seen.add(buildQuestion(SIX[0], SIX, seeded(seed)).correctIndex);
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe("quiz state", () => {
  it("asks every item once", () => {
    const s = startQuiz(SIX, seeded(5));
    expect(s.questions.map((q) => q.itemId).sort()).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(s.index).toBe(0);
    expect(s.picked).toBeNull();
    expect(s.correctCount).toBe(0);
  });
  it("pick twice keeps the first pick and counts once", () => {
    const s0 = startQuiz(SIX, seeded(5));
    const right = s0.questions[0].correctIndex;
    const s1 = pick(s0, right);
    const s2 = pick(s1, (right + 1) % 4);
    expect(s2.picked).toBe(right);
    expect(s2.correctCount).toBe(1);
  });
  it("a wrong pick does not count", () => {
    const s0 = startQuiz(SIX, seeded(5));
    expect(pick(s0, (s0.questions[0].correctIndex + 1) % 4).correctCount).toBe(0);
  });
  it("nextQuestion advances only after a pick; isDone after the last", () => {
    let s = startQuiz(SIX.slice(0, 2), seeded(1));
    expect(nextQuestion(s)).toBe(s);
    s = nextQuestion(pick(s, 0));
    expect(s.index).toBe(1);
    expect(s.picked).toBeNull();
    expect(isDone(s)).toBe(false);
    s = nextQuestion(pick(s, 0));
    expect(isDone(s)).toBe(true);
  });
  it("ignores out-of-range picks", () => {
    const s = startQuiz(SIX, seeded(5));
    expect(pick(s, 9)).toBe(s);
  });
});
