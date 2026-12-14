import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@/lib/activitySets/types";
import { isDone, isRoundDone, makeRounds, nextRound, select, startMatch } from "./matchingModel";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const item = (id: string, a: string, b: string): ActivityItem => ({ id, a, b });
const many = (n: number) => Array.from({ length: n }, (_, i) => item(`i${i}`, `a${i}`, `b${i}`));

describe("makeRounds", () => {
  it("splits 13 items at perRound 6 into balanced rounds of 3-6 summing to 13", () => {
    const rounds = makeRounds(many(13), 6, seeded(1));
    for (const r of rounds) {
      expect(r.length).toBeGreaterThanOrEqual(3);
      expect(r.length).toBeLessThanOrEqual(6);
    }
    expect(rounds.reduce((n, r) => n + r.length, 0)).toBe(13);
    expect(new Set(rounds.flat().map((i) => i.id)).size).toBe(13);
  });
  it("makes one round for 2 items", () => {
    const rounds = makeRounds(many(2), 6, seeded(1));
    expect(rounds.map((r) => r.length)).toEqual([2]);
  });
  it("never leaves a round under 3 when total allows (7 at 6)", () => {
    expect(makeRounds(many(7), 6, seeded(2)).map((r) => r.length).sort()).toEqual([3, 4]);
  });
});

describe("select", () => {
  const items = [item("1", "cat", "แมว"), item("2", "dog", "หมา"), item("3", "bird", "นก")];
  const start = () => startMatch(items, 6, seeded(3), 1000);
  const key = (id: string, side: "a" | "b") => `${id}:${side}`;

  it("starts with shuffled columns of the round's cards", () => {
    const s = start();
    expect(s.left.every((c) => c.side === "a")).toBe(true);
    expect(s.right.every((c) => c.side === "b")).toBe(true);
    expect(s.left).toHaveLength(3);
    expect(s.startedAt).toBe(1000);
  });
  it("switches selection on same-side reselect", () => {
    let r = select(start(), key("1", "a"));
    expect(r.result).toBe("selected");
    r = select(r.state, key("2", "a"));
    expect(r.result).toBe("selected");
    expect(r.state.selected).toBe(key("2", "a"));
  });
  it("matches a correct pair and locks it", () => {
    const r1 = select(start(), key("1", "a"));
    const r2 = select(r1.state, key("1", "b"));
    expect(r2.result).toBe("match");
    expect(r2.state.matched.has(key("1", "a"))).toBe(true);
    expect(r2.state.matched.has(key("1", "b"))).toBe(true);
    expect(r2.state.selected).toBeNull();
  });
  it("counts a miss and clears the selection", () => {
    const r2 = select(select(start(), key("1", "a")).state, key("2", "b"));
    expect(r2.result).toBe("miss");
    expect(r2.state.mistakes).toBe(1);
    expect(r2.state.selected).toBeNull();
  });
  it("accepts duplicate meanings", () => {
    const dup = [item("1", "cat", "แมว"), item("2", "kitty", "แมว"), item("3", "dog", "หมา")];
    const s = startMatch(dup, 6, seeded(4), 0);
    const r = select(select(s, key("1", "a")).state, key("2", "b"));
    expect(r.result).toBe("match");
  });
  it("accepts an equivalent pair in either click order", () => {
    const dup = [item("a", "cat", "แมว"), item("b", "kitty", "แมว"), item("c", "dog", "หมา")];
    let s = startMatch(dup, 6, seeded(4), 0);
    let r = select(select(s, key("b", "b")).state, key("a", "a"));
    expect(r.result).toBe("match");
    s = r.state;
    r = select(select(s, key("b", "a")).state, key("a", "b"));
    expect(r.result).toBe("match");
  });
  it("accepts duplicate prompts in reverse order and leaves the rest matchable", () => {
    const dup = [item("1", "cat", "แมว"), item("2", "cat", "เหมียว"), item("3", "dog", "หมา")];
    let s = startMatch(dup, 6, seeded(4), 0);
    let r = select(select(s, key("2", "a")).state, key("1", "b"));
    expect(r.result).toBe("match");
    s = r.state;
    r = select(select(s, key("1", "a")).state, key("2", "b"));
    expect(r.result).toBe("match");
  });
  it("ignores matched cards", () => {
    const m = select(select(start(), key("1", "a")).state, key("1", "b")).state;
    expect(select(m, key("1", "a")).result).toBe("ignored");
    expect(select(m, "nope").result).toBe("ignored");
  });
  it("advances rounds and finishes", () => {
    let s = startMatch(many(8), 6, seeded(5), 0);
    expect(s.rounds).toHaveLength(2);
    let guard = 0;
    while (!isDone(s) && guard++ < 20) {
      for (const c of [...s.left]) {
        s = select(select(s, c.key).state, `${c.itemId}:b`).state;
      }
      expect(isRoundDone(s)).toBe(true);
      s = nextRound(s);
    }
    expect(isDone(s)).toBe(true);
    expect(s.mistakes).toBe(0);
  });
});
