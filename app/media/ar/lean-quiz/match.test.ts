import { describe, expect, it } from "vitest";
import type { LeanQuestion } from "./questions";
import { DEFAULT_TEAMS, beginCountdown, lockAnswer, nextQuestion, pauseQuestion, ranking, startMatch } from "./match";

const q = (i: number, correct: "left" | "right" = "right"): LeanQuestion => ({
  id: `q${i}`, prompt: `p${i}`, left: "L", right: "R", correct,
});
const qs = [q(0), q(1), q(2)];
const teams2 = DEFAULT_TEAMS.slice(0, 2);
const counting = (s = startMatch("teams", qs, teams2)) => beginCountdown(s);

describe("match", () => {
  it("DEFAULT_TEAMS has six named colours", () => {
    expect(DEFAULT_TEAMS).toHaveLength(6);
    expect(DEFAULT_TEAMS[0]).toEqual({ name: "ทีมแดง", color: "#E5484D" });
  });
  it("countdown → reveal on right", () => {
    const s = lockAnswer(counting(), "right");
    expect(s.phase).toBe("reveal");
    expect(s.answer).toBe("right");
  });
  it("correct answer scores current team in teams mode", () => {
    const s = lockAnswer(counting(), "right");
    expect(s.teams[0].score).toBe(1);
    expect(s.teams[1].score).toBe(0);
    expect(s.correctCount).toBe(1);
  });
  it("wrong answer scores nothing", () => {
    const s = lockAnswer(counting(), "left");
    expect(s.teams[0].score).toBe(0);
    expect(s.correctCount).toBe(0);
  });
  it("free mode counts correct but has no teams", () => {
    const s = lockAnswer(beginCountdown(startMatch("free", qs, teams2)), "right");
    expect(s.teams).toEqual([]);
    expect(s.correctCount).toBe(1);
  });
  it("lock with none enters grace", () => {
    const s = lockAnswer(counting(), "none");
    expect(s.phase).toBe("grace");
    expect(s.graceUsed).toBe(true);
    expect(lockAnswer(counting(), "center").phase).toBe("grace");
  });
  it("grace then right reveals and scores", () => {
    const s = lockAnswer(lockAnswer(counting(), "none"), "right");
    expect(s.phase).toBe("reveal");
    expect(s.teams[0].score).toBe(1);
  });
  it("grace then none reveals with null and no score", () => {
    const s = lockAnswer(lockAnswer(counting(), "none"), "none");
    expect(s.phase).toBe("reveal");
    expect(s.answer).toBeNull();
    expect(s.teams[0].score).toBe(0);
  });
  it("turn rotates across teams and resets per question", () => {
    let s = nextQuestion(lockAnswer(lockAnswer(counting(), "none"), "left"));
    expect(s.turn).toBe(1);
    expect(s.phase).toBe("ready");
    expect(s.answer).toBeNull();
    expect(s.graceUsed).toBe(false);
    s = nextQuestion(lockAnswer(beginCountdown(s), "right"));
    expect(s.turn).toBe(0);
    expect(s.teams[1].score).toBe(1);
  });
  it("last question goes to done", () => {
    let s = startMatch("free", [q(0)], []);
    s = nextQuestion(lockAnswer(beginCountdown(s), "left"));
    expect(s.phase).toBe("done");
  });
  it("beginCountdown and nextQuestion ignored in the wrong phase", () => {
    const s = startMatch("teams", qs, teams2);
    expect(nextQuestion(s)).toBe(s);
    const r = lockAnswer(beginCountdown(s), "right");
    expect(beginCountdown(r)).toBe(r);
    expect(lockAnswer(r, "left")).toBe(r);
  });
  it("ranking sorts by score, stable on ties", () => {
    let s = startMatch("teams", qs, DEFAULT_TEAMS.slice(0, 3));
    s = nextQuestion(lockAnswer(beginCountdown(s), "left")); // team 0 wrong
    s = lockAnswer(beginCountdown(s), "right"); // team 1 right
    expect(ranking(s).map((t) => t.name)).toEqual(["ทีมน้ำเงิน", "ทีมแดง", "ทีมเขียว"]);
  });
});

describe("pauseQuestion", () => {
  it("returns a running countdown to ready and resets grace", () => {
    const s = pauseQuestion(lockAnswer(counting(), "none"));
    expect(s.phase).toBe("ready");
    expect(s.graceUsed).toBe(false);
  });
  it("leaves reveal and ready untouched", () => {
    const r = lockAnswer(counting(), "right");
    expect(pauseQuestion(r)).toBe(r);
    const ready = startMatch("teams", qs, teams2);
    expect(pauseQuestion(ready)).toBe(ready);
  });
});
