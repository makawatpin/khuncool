import { describe, expect, it } from "vitest";
import { seeded } from "@/app/team-obby/course";
import { countAvailable, drawMissions } from "./deck";
import type { Category, Mission } from "./types";

const CATS: Category[] = ["coords", "line", "direction", "place", "terrain", "disaster"];
const bank: Mission[] = CATS.flatMap((category) =>
  [1, 1, 2, 3, 2].map((level, i) => ({
    id: `${category}-${i}`, category, level: level as 1 | 2 | 3, view: "asean" as const,
    prompt: "", target: { kind: "point" as const, at: [100, 10] as [number, number] }, knowledge: "", source: "",
  })),
);

describe("drawMissions", () => {
  it("draws the requested count without repeats", () => {
    const d = drawMissions(bank, { count: 15, categories: CATS, rng: seeded(3) });
    expect(d).toHaveLength(15);
    expect(new Set(d.map((m) => m.id)).size).toBe(15);
  });
  it("first three are level 1", () => {
    for (let s = 1; s <= 50; s++) {
      const d = drawMissions(bank, { count: 10, categories: CATS, rng: seeded(s) });
      expect(d.slice(0, 3).every((m) => m.level === 1)).toBe(true);
    }
  });
  it("never three coords in a row", () => {
    for (let s = 1; s <= 50; s++) {
      const d = drawMissions(bank, { count: 15, categories: ["coords", "line"], rng: seeded(s) });
      for (let i = 2; i < d.length; i++) {
        expect([d[i - 2], d[i - 1], d[i]].every((m) => m.category === "coords")).toBe(false);
      }
    }
  });
  it("later rounds are not easier than the middle", () => {
    const d = drawMissions(bank, { count: 15, categories: CATS, rng: seeded(9) });
    const avg = (xs: Mission[]) => xs.reduce((a, m) => a + m.level, 0) / xs.length;
    expect(avg(d.slice(10))).toBeGreaterThanOrEqual(avg(d.slice(3, 8)));
  });
  it("respects categories", () => {
    const d = drawMissions(bank, { count: 6, categories: ["terrain", "place"], rng: seeded(1) });
    expect(d.every((m) => m.category === "terrain" || m.category === "place")).toBe(true);
  });
  it("returns fewer when bank is short", () => {
    expect(drawMissions(bank, { count: 10, categories: ["line"], rng: seeded(1) })).toHaveLength(5);
    expect(countAvailable(bank, ["line", "coords"])).toBe(10);
  });
  it("only coords left still returns them all", () => {
    expect(drawMissions(bank, { count: 5, categories: ["coords"], rng: seeded(2) })).toHaveLength(5);
  });
});
