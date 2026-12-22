/** Match state for the lean quiz. Pure transitions: no React, no timers. */
import type { LeanQuestion } from "./questions";
import type { Side } from "./side";

export type Mode = "teams" | "free";
export type Team = { name: string; color: string; score: number };
export type Phase = "ready" | "countdown" | "grace" | "reveal" | "done";
export type Countdown = 3 | 5 | 8;

export type MatchState = {
  mode: Mode;
  questions: LeanQuestion[];
  index: number;
  phase: Phase;
  teams: Team[];
  turn: number;
  answer: "left" | "right" | null;
  correctCount: number;
  graceUsed: boolean;
};

/** What the setup screen hands to the game. */
export type LeanConfig = {
  questions: LeanQuestion[];
  mode: Mode;
  teams: Array<{ name: string; color: string }>;
  countdown: Countdown;
};

export const DEFAULT_TEAMS: Array<{ name: string; color: string }> = [
  { name: "ทีมแดง", color: "#E5484D" },
  { name: "ทีมน้ำเงิน", color: "#3E63DD" },
  { name: "ทีมเขียว", color: "#30A46C" },
  { name: "ทีมเหลือง", color: "#F5B400" },
  { name: "ทีมม่วง", color: "#8E4EC6" },
  { name: "ทีมส้ม", color: "#F76B15" },
];

export function startMatch(
  mode: Mode,
  questions: LeanQuestion[],
  teams: Array<{ name: string; color: string }>,
): MatchState {
  return {
    mode,
    questions,
    index: 0,
    phase: questions.length ? "ready" : "done",
    teams: mode === "teams" ? teams.map((t) => ({ ...t, score: 0 })) : [],
    turn: 0,
    answer: null,
    correctCount: 0,
    graceUsed: false,
  };
}

export function beginCountdown(s: MatchState): MatchState {
  return s.phase === "ready" ? { ...s, phase: "countdown" } : s;
}

function reveal(s: MatchState, answer: "left" | "right" | null): MatchState {
  const right = answer !== null && answer === s.questions[s.index].correct;
  return {
    ...s,
    phase: "reveal",
    answer,
    correctCount: s.correctCount + (right ? 1 : 0),
    teams: right && s.mode === "teams"
      ? s.teams.map((t, i) => (i === s.turn ? { ...t, score: t.score + 1 } : t))
      : s.teams,
  };
}

export function lockAnswer(s: MatchState, side: Side): MatchState {
  const picked = side === "left" || side === "right" ? side : null;
  if (s.phase === "countdown") {
    if (picked) return reveal(s, picked);
    return s.graceUsed ? reveal(s, null) : { ...s, phase: "grace", graceUsed: true };
  }
  if (s.phase === "grace") return reveal(s, picked);
  return s;
}

/** Leaving the game mid-question: a running countdown or grace starts over from ready. */
export function pauseQuestion(s: MatchState): MatchState {
  return s.phase === "countdown" || s.phase === "grace" ? { ...s, phase: "ready", graceUsed: false } : s;
}

export function nextQuestion(s: MatchState): MatchState {
  if (s.phase !== "reveal") return s;
  if (s.index >= s.questions.length - 1) return { ...s, phase: "done" };
  return {
    ...s,
    index: s.index + 1,
    phase: "ready",
    turn: s.teams.length ? (s.turn + 1) % s.teams.length : 0,
    answer: null,
    graceUsed: false,
  };
}

export function ranking(s: Pick<MatchState, "teams">): Team[] {
  return s.teams.map((t, i) => ({ t, i })).sort((x, y) => y.t.score - x.t.score || x.i - y.i).map(({ t }) => t);
}
