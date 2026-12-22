import { describe, expect, it } from "vitest";
import { buildContent, cleanName, liveMissing, parseOpenInput } from "./content";
import type { LiveContent, OpenInput } from "./types";

type Item = { a: string; b: string };
const item = (a: string, b: string): Item => ({ a, b });
const many = (n: number) => Array.from({ length: n }, (_, i) => item(`คำ${i}`, `แปล${i}`));
const quiz = (items: Item[], count: number): OpenInput => ({
  game: "quiz", title: "ชุด", items, seats: 35, replace: false, settings: { count, seconds: 20 },
});
const matching = (items: Item[], count: number): OpenInput => ({
  game: "matching", title: "ชุด", items, seats: 35, replace: false, settings: { count, minutes: 2 },
});
const questions = (c: LiveContent | null) => {
  if (c?.game !== "quiz") throw new Error("expected quiz content");
  return c.questions;
};
const rounds = (c: LiveContent | null) => {
  if (c?.game !== "matching") throw new Error("expected matching content");
  return c.rounds;
};

describe("quiz content", () => {
  it("keeps another right answer out of the distractors", () => {
    const items = [item("animal", "dog"), item("Animal ", "cat"), item("colour", "red"), item("food", "rice")];
    const animal = questions(buildContent(quiz(items, 4), Math.random)).filter(
      (q) => q.prompt.trim().toLowerCase() === "animal",
    );
    expect(animal).toHaveLength(2);
    for (const q of animal) expect(q.choices.filter((x) => x === "dog" || x === "cat")).toHaveLength(1);
  });
  it("keeps another right answer out even when a third item carries it", () => {
    const items = [item("สวย", "beautiful"), item("สวย", "pretty"), item("น่ารัก", "pretty"), item("ใหญ่", "big"), item("เล็ก", "small")];
    for (let i = 0; i < 50; i++)
      for (const q of questions(buildContent(quiz(items, 5), Math.random)).filter((x) => x.prompt === "สวย"))
        expect(q.choices.filter((c) => c === "beautiful" || c === "pretty")).toHaveLength(1);
  });
  it("never asks a question whose only other choice is also right", () => {
    const items = [item("สวย", "beautiful"), item("สวย", "pretty"), item("น่ารัก", "pretty")];
    const made = questions(buildContent(quiz(items, 5), Math.random));
    expect(made.map((q) => q.prompt)).toEqual(["น่ารัก"]);
  });
  it("points correctIndex at the item's own answer", () => {
    for (const q of questions(buildContent(quiz(many(6), 6), Math.random)))
      expect(q.choices[q.correctIndex]).toBe(q.prompt.replace("คำ", "แปล"));
  });
  it("is null when every question is left with one choice", () => {
    expect(buildContent(quiz([item("a", "Dog"), item("b", "dog")], 2), Math.random)).toBeNull();
  });
  it("uses the whole set when it is smaller than count", () => {
    expect(questions(buildContent(quiz(many(3), 5), Math.random))).toHaveLength(3);
  });
  it("takes only count questions from a bigger set", () => {
    expect(questions(buildContent(quiz(many(12), 5), Math.random))).toHaveLength(5);
  });
});

describe("matching content", () => {
  it.each([[8, [4, 4]], [5, [3, 2]], [3, [3]]])("splits %i pairs into rounds", (n, sizes) => {
    expect(rounds(buildContent(matching(many(n), n), Math.random)).map((r) => r.length)).toEqual(sizes);
  });
  it("drops a repeated prompt, ignoring case and spaces", () => {
    const items = [item("Dog", "หมา"), item("dog ", "สุนัข"), item("cat", "แมว"), item("bird", "นก")];
    expect(rounds(buildContent(matching(items, 8), Math.random)).flat()).toHaveLength(3);
  });
  it("leaves out a card that is a right answer for another word on the board", () => {
    const items = [item("สวย", "beautiful"), item("สวย", "pretty"), item("น่ารัก", "pretty"), ...many(4)];
    for (let i = 0; i < 50; i++) {
      const pairs = rounds(buildContent(matching(items, 8), Math.random)).flat();
      const beautiful = pairs.some((p) => p.a === "สวย" && p.b === "beautiful");
      expect(beautiful && pairs.some((p) => p.a === "น่ารัก")).toBe(false);
      expect(pairs.length).toBeGreaterThanOrEqual(5);
    }
  });
  it("still plays a small set that has such a card", () => {
    const items = [item("สวย", "beautiful"), item("สวย", "pretty"), item("น่ารัก", "pretty"), item("ใหญ่", "big")];
    expect(liveMissing("matching", items)).toBe(0);
    for (let i = 0; i < 50; i++) expect(rounds(buildContent(matching(items, 8), Math.random)).flat()).toHaveLength(3);
  });
  it("is null with fewer than 3 usable pairs", () => {
    expect(buildContent(matching(many(2), 8), Math.random)).toBeNull();
  });
  it("gives every card its own id", () => {
    const pairs = rounds(buildContent(matching(many(20), 20), Math.random)).flat();
    expect(new Set(pairs.flatMap((p) => [p.left, p.right])).size).toBe(40);
  });
});

describe("which cards a pair accepts", () => {
  const made = rounds(buildContent(matching([item("big", "ใหญ่"), item("large", "ใหญ่ "), item("small", "เล็ก"), item("tiny", "จิ๋ว")], 4), Math.random)).flat();
  const of = (a: string) => made.find((p) => p.a === a)!;
  it("takes only its own card when the meaning is unique", () => expect(of("small").accepts).toEqual([of("small").right]));
  it("takes either card of two equal meanings", () =>
    expect([...of("big").accepts!].sort()).toEqual([of("big").right, of("large").right].sort()));
  it("never accepts a card of another round", () => {
    const same = rounds(buildContent(matching(many(8).map((x) => item(x.a, "เหมือนกัน")), 8), Math.random));
    for (const round of same) for (const pair of round) expect(pair.accepts!.every((id) => round.some((p) => p.right === id))).toBe(true);
  });
});

describe("liveMissing", () => {
  it("counts unique prompts for matching", () => {
    expect(liveMissing("matching", [item("a", "1"), item("A", "2"), item("b", "3")])).toBe(1);
  });
  it("counts distinct answers for quiz", () => {
    expect(liveMissing("quiz", [item("a", "x"), item("b", "X ")])).toBe(1);
  });
  it("is 0 when playable", () => {
    expect(liveMissing("quiz", many(2))).toBe(0);
    expect(liveMissing("matching", many(3))).toBe(0);
  });
  it("agrees with buildContent when every item shares one prompt", () => {
    const items = [item("animal", "dog"), item("animal", "cat")];
    expect(buildContent(quiz(items, 5), Math.random)).toBeNull();
    expect(liveMissing("quiz", items)).toBeGreaterThan(0);
  });
});

describe("parseOpenInput", () => {
  it("accepts a valid quiz and trims its items", () => {
    const parsed = parseOpenInput({ ...quiz([item(" a ", " b "), item("c", "d")], 5), extra: 1 });
    expect(parsed).toEqual(quiz([item("a", "b"), item("c", "d")], 5));
  });
  it("accepts a valid matching game", () => {
    expect(parseOpenInput(matching(many(3), 8))).toEqual(matching(many(3), 8));
  });
  it.each([0, 51, 2.5, "35", null])("rejects seats %s", (seats) => {
    expect(parseOpenInput({ ...quiz(many(3), 5), seats })).toBeNull();
  });
  it.each([
    ["seconds 15", { ...quiz(many(3), 5), settings: { count: 5, seconds: 15 } }],
    ["minutes 4", { ...matching(many(3), 8), settings: { count: 8, minutes: 4 } }],
    ["quiz count 51", quiz(many(3), 51)],
    ["matching count 2", matching(many(3), 2)],
    ["201 items", quiz(many(201), 5)],
    ["a 121-character answer", quiz([item("a", "ก".repeat(121)), item("c", "d")], 5)],
    ["an unknown game", { ...quiz(many(3), 5), game: "duck" }],
    ["items that are not text", { ...quiz(many(3), 5), items: [{ a: 1, b: 2 }] }],
    ["null", null],
  ])("rejects %s", (_name, body) => expect(parseOpenInput(body)).toBeNull());
});

describe("cleanName", () => {
  it("trims and collapses spaces", () => expect(cleanName("  น้อง   ฟ้า ")).toBe("น้อง ฟ้า"));
  it("keeps 20 characters of Thai", () => expect(cleanName("ก".repeat(20))).toBe("ก".repeat(20)));
  it.each(["", "   ", "ก".repeat(21), 5, null])("rejects %s", (v) => expect(cleanName(v)).toBeNull());
});

describe("question length", () => {
  const body = (game: "quiz" | "matching", length: number) => ({
    ...(game === "quiz" ? quiz([item("ก".repeat(length), "ข"), item("b", "c")], 2) : matching([item("ก".repeat(length), "ข"), ...many(3)], 3)),
  });
  it("lets a quiz ask up to 300 characters", () => {
    expect(parseOpenInput(body("quiz", 300))).not.toBeNull();
    expect(parseOpenInput(body("quiz", 301))).toBeNull();
  });
  it("keeps matching cards to 120", () => {
    expect(parseOpenInput(body("matching", 120))).not.toBeNull();
    expect(parseOpenInput(body("matching", 121))).toBeNull();
  });
});
