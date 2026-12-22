import { expect, it } from "vitest";
import { rankPlayers } from "./rank";

const p = (id: string, score: number, finishedAt: number | null = null) => ({ id, score, finishedAt });
const ranks = (m: Map<string, number>) => Object.fromEntries(m);

it("quiz ties share a rank and the next rank skips", () => {
  expect(ranks(rankPlayers("quiz", [p("d", 100), p("a", 300), p("b", 200), p("c", 200)]))).toEqual({ a: 1, b: 2, c: 2, d: 4 });
});
it("matching breaks a tie by earlier finish, and finished beats unfinished", () => {
  const list = [p("none", 800), p("late", 800, 900), p("early", 800, 500), p("top", 900)];
  expect(ranks(rankPlayers("matching", list))).toEqual({ top: 1, early: 2, late: 3, none: 4 });
});
it("two unfinished matching players with one score share a rank", () => {
  expect(ranks(rankPlayers("matching", [p("a", 100), p("b", 100)]))).toEqual({ a: 1, b: 1 });
});
