import { describe, expect, it } from "vitest";
import { HOLD_MS, newSpawner, pickBubbles, spawnCollect, stepBubbles, touches, type Bubble } from "./bubbles";

const stage = { w: 1280, h: 720 };
const round = { id: "r", prompt: "p", correct: ["ก", "ข", "ค"], wrong: ["x", "y", "z"] };
const bubble = (over: Partial<Bubble> = {}): Bubble => ({
  id: 1, text: "ก", x: 0.5, y: 0.6, speed: 0.1, stopY: null, held: 0, status: "float", age: 0, ...over,
});

describe("touch", () => {
  it("is a circle in pixels, not in stage fractions", () => {
    // Reach is 0.165 * 720 = 118.8px: 0.09 of the width, 0.165 of the height.
    expect(touches(bubble(), { x: 0.59, y: 0.6 }, stage)).toBe(true);
    expect(touches(bubble(), { x: 0.6, y: 0.6 }, stage)).toBe(false);
    expect(touches(bubble(), { x: 0.5, y: 0.76 }, stage)).toBe(true);
  });
});

describe("stepBubbles", () => {
  it("rises, and leaves behind the prompt", () => {
    expect(stepBubbles([bubble()], 1000, [], stage, "collect").bubbles[0].y).toBeCloseTo(0.5);
    expect(stepBubbles([bubble({ y: 0.21 })], 1000, [], stage, "collect").bubbles).toEqual([]);
  });
  it("a passing arm does not pop it, a resting hand does", () => {
    const hand = [{ x: 0.5, y: 0.6 }];
    let r = stepBubbles([bubble({ speed: 0 })], 60, hand, stage, "collect");
    expect(r.hit).toEqual([]);
    r = stepBubbles(r.bubbles, HOLD_MS.collect - 60, hand, stage, "collect");
    expect(r.hit).toEqual([1]);
  });
  it("one dropped frame does not restart the hold", () => {
    const hand = [{ x: 0.5, y: 0.6 }];
    let r = stepBubbles([bubble({ speed: 0 })], 300, hand, stage, "pick");
    r = stepBubbles(r.bubbles, 66, [], stage, "pick");
    expect(r.bubbles[0].held).toBe(168);
  });
  it("a popped bubble lingers, cannot be hit again, then goes", () => {
    const hand = [{ x: 0.5, y: 0.6 }];
    const r = stepBubbles([bubble({ status: "right" })], 500, hand, stage, "collect");
    expect(r).toMatchObject({ hit: [], bubbles: [{ age: 500 }] });
    expect(stepBubbles(r.bubbles, 200, hand, stage, "collect").bubbles).toEqual([]);
  });
  it("pick bubbles stop at their place", () => {
    const start = pickBubbles(["1", "2", "3", "4"]);
    const r = stepBubbles(start, 5000, [], stage, "pick");
    expect(r.bubbles.map((b) => b.y)).toEqual(start.map((b) => b.stopY));
  });
});

describe("pickBubbles", () => {
  it.each([[["1", "2"]], [["1", "2", "3"]], [["1", "2", "3", "4"]]])("%j do not overlap, also on a portrait phone", (texts) => {
    for (const s of [stage, { w: 360, h: 640 }]) {
      const list = pickBubbles(texts);
      const size = 0.27 * Math.min(s.w, s.h);
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
        expect(Math.hypot((a.x - b.x) * s.w, (a.stopY! - b.stopY!) * s.h)).toBeGreaterThan(size);
      }));
    }
  });
});

describe("spawnCollect", () => {
  it("over a long round keeps a right word up, no duplicates, at most five", () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let bubbles: Bubble[] = [];
    let spawner = newSpawner();
    let most = 0;
    for (let t = 0; t < 60_000; t += 50) {
      bubbles = stepBubbles(bubbles, 50, [], stage, "collect").bubbles;
      ({ bubbles, spawner } = spawnCollect(bubbles, spawner, 50, round, "normal", rng));
      most = Math.max(most, bubbles.length);
      expect(new Set(bubbles.map((b) => b.text)).size).toBe(bubbles.length);
      if (bubbles.length >= 2) expect(bubbles.some((b) => round.correct.includes(b.text))).toBe(true);
    }
    expect(most).toBeGreaterThanOrEqual(4);
    expect(most).toBeLessThanOrEqual(5);
  });
});
