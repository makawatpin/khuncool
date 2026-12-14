import { describe, expect, it } from "vitest";
import { detectLang, flip, isLast, next, prev, startFlash } from "./flashcardsModel";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const IDS = ["a", "b", "c", "d", "e"];

describe("startFlash", () => {
  it("orders every id exactly once, starting on card 0, face up", () => {
    const s = startFlash(IDS, seeded(7));
    expect([...s.order].sort()).toEqual([...IDS]);
    expect(s.index).toBe(0);
    expect(s.flipped).toBe(false);
  });
  it("does not mutate the input", () => {
    const input = [...IDS];
    startFlash(input, seeded(3));
    expect(input).toEqual(IDS);
  });
  it("handles an empty list", () => {
    expect(startFlash([], seeded(1)).order).toEqual([]);
  });
});

describe("navigation", () => {
  const base = { order: IDS, index: 0, flipped: false };
  it("flip toggles", () => {
    expect(flip(base).flipped).toBe(true);
    expect(flip(flip(base)).flipped).toBe(false);
  });
  it("next moves on and resets flipped", () => {
    expect(next(flip(base))).toEqual({ order: IDS, index: 1, flipped: false });
  });
  it("next at the last index stays", () => {
    const last = { ...base, index: 4 };
    expect(next(last).index).toBe(4);
    expect(isLast(last)).toBe(true);
    expect(isLast(base)).toBe(false);
  });
  it("prev is clamped at 0 and resets flipped", () => {
    expect(prev(flip(base))).toEqual({ order: IDS, index: 0, flipped: false });
    expect(prev({ ...base, index: 2, flipped: true }).index).toBe(1);
  });
});

describe("detectLang", () => {
  it("detects Thai and Latin", () => {
    expect(detectLang("กล้วย")).toBe("th");
    expect(detectLang("apple pie")).toBe("en");
    expect(detectLang("apple ผล")).toBe("th");
  });
});
