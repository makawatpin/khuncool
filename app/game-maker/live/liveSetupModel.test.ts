import { describe, expect, it } from "vitest";
import type { HostPlayer } from "@/lib/live/views";
import { clampCount, countPresets, defaultCount, displayNames, raceTotals, topPlayers } from "./liveSetupModel";

describe("how many questions or pairs", () => {
  it("starts at 5 questions and 8 pairs, or the whole of a smaller set", () => {
    expect(defaultCount("quiz", 20)).toBe(5);
    expect(defaultCount("quiz", 3)).toBe(3);
    expect(defaultCount("matching", 20)).toBe(8);
    expect(defaultCount("matching", 6)).toBe(6);
  });
  it("stays within the game's limits and the set", () => {
    expect(clampCount("quiz", 0, 20)).toBe(1);
    expect(clampCount("quiz", 99, 200)).toBe(50);
    expect(clampCount("quiz", 12, 10)).toBe(10);
    expect(clampCount("matching", 1, 20)).toBe(3);
    expect(clampCount("matching", 99, 200)).toBe(20);
  });
  it("offers only shortcuts that fit, with the whole set last", () => {
    expect(countPresets("quiz", 12)).toEqual([{ label: "5", value: 5 }, { label: "10", value: 10 }, { label: "ทั้งหมด", value: 12 }]);
    expect(countPresets("quiz", 5)).toEqual([{ label: "ทั้งหมด", value: 5 }]);
    expect(countPresets("quiz", 200).at(-1)).toEqual({ label: "สูงสุด", value: 50 });
  });
});

describe("names on the teacher's screen", () => {
  const p = (id: string, seat: number) => ({ id, seat }) as HostPlayer;
  it("numbers a repeated name by seat, and falls back to the seat number", () => {
    const names = displayNames([p("c", 9), p("a", 2), p("b", 7)], { a: "ฟ้า", c: "ฟ้า" });
    expect(Object.fromEntries(names)).toEqual({ a: "ฟ้า", b: "ผู้เล่น 7", c: "ฟ้า 2" });
  });
  it("does not collide with a student who typed the number themselves", () => {
    const names = displayNames([p("a", 1), p("b", 2), p("c", 3)], { a: "ฟ้า", b: "ฟ้า 2", c: "ฟ้า" });
    expect(new Set(names.values()).size).toBe(3);
  });
});

it("sums a race over everyone taking part, leaving out phones that left with nothing", () => {
  const p = (progress: number, online: boolean) => ({ id: "", seat: 1, score: 0, rank: 1, answeredNow: false, progress, online });
  const room = { players: [p(8, true), p(3, false), p(0, true), p(0, false)], matching: { totalPairs: 8 } };
  expect(raceTotals(room)).toEqual({ found: 11, total: 24, done: 1, playing: 3 });
});

describe("names shown as leading", () => {
  const p = (seat: number, score: number, rank: number) => ({ id: `p${seat}`, seat, score, rank, answeredNow: false, progress: 0, online: true });
  const ids = (list: { id: string }[]) => list.map((x) => x.id);
  it("shows the best five of a full class", () => {
    const all = Array.from({ length: 12 }, (_, i) => p(i + 1, 1200 - i * 100, i + 1));
    expect(ids(topPlayers(all, 5))).toEqual(["p1", "p2", "p3", "p4", "p5"]);
  });
  it("never shows someone without points", () => {
    expect(ids(topPlayers([p(1, 0, 2), p(2, 100, 1), p(3, 0, 2), p(4, 0, 2)], 5))).toEqual(["p2"]);
  });
  it("shows at most the better half of a small room", () => {
    const five = [500, 400, 300, 200, 100].map((s, i) => p(i + 1, s, i + 1));
    expect(ids(topPlayers(five, 5))).toEqual(["p1", "p2", "p3"]);
    expect(ids(topPlayers(five.slice(0, 1), 5))).toEqual(["p1"]);
  });
});
