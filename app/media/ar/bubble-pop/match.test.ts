import { describe, expect, it } from "vitest";
import { beginRound, nextRound, pauseRound, startMatch, startPlaying, timeUp, touchWord } from "./match";
import type { Play } from "./rounds";

const teams = [{ name: "แดง", color: "red" }, { name: "น้ำเงิน", color: "blue" }];
const round = { id: "r", prompt: "p", correct: ["ก", "ข"], wrong: ["x"] };
const start = (play: Play, mode: "teams" | "free" = "teams", n = 2) =>
  startMatch({ play, mode, teams, rounds: Array.from({ length: n }, () => round) });

describe("collect", () => {
  const playing = () => startPlaying(beginRound(start("collect")));
  it("counts down before playing", () => {
    expect(beginRound(start("collect")).phase).toBe("countdown");
    expect(playing().phase).toBe("playing");
  });
  it("adds and takes points, never below zero, and pays the team at time up", () => {
    let s = touchWord(playing(), "x");
    expect(s.roundScore).toBe(0);
    s = touchWord(touchWord(touchWord(touchWord(s, "ก"), "ข"), "ก"), "x");
    expect(s).toMatchObject({ phase: "playing", roundScore: 2, hits: ["ก", "ข", "ก"], misses: ["x", "x"] });
    s = timeUp(s);
    expect(s).toMatchObject({ phase: "reveal", total: 2 });
    expect(s.teams.map((t) => t.score)).toEqual([2, 0]);
    expect(touchWord(s, "ก")).toBe(s);
    expect(timeUp(s)).toBe(s);
  });
  it("a paused round starts over with nothing scored", () => {
    expect(pauseRound(touchWord(playing(), "ก"))).toMatchObject({ phase: "ready", roundScore: 0, hits: [] });
  });
});

describe("pick", () => {
  it("the first touch is the answer", () => {
    const s = beginRound(start("pick"));
    expect(s.phase).toBe("playing");
    expect(touchWord(s, "ก")).toMatchObject({ phase: "reveal", total: 1 });
    expect(touchWord(s, "x")).toMatchObject({ phase: "reveal", total: 0, misses: ["x"] });
    expect(timeUp(s)).toMatchObject({ phase: "reveal", hits: [], misses: [] });
  });
  it("passes the turn, then finishes", () => {
    let s = nextRound(touchWord(beginRound(start("pick")), "ก"));
    expect(s).toMatchObject({ phase: "ready", index: 1, turn: 1, hits: [], roundScore: 0 });
    s = nextRound(timeUp(beginRound(s)));
    expect(s.phase).toBe("done");
  });
  it("free mode has no teams, and no rounds means done", () => {
    expect(touchWord(beginRound(start("pick", "free")), "ก")).toMatchObject({ teams: [], total: 1 });
    expect(start("pick", "free", 0).phase).toBe("done");
  });
});
