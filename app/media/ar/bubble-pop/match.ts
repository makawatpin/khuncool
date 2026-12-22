/** Match state for the bubble game. Pure transitions: no React, no timers. */
import type { Mode, Team } from "../lean-quiz/match";
import type { Speed } from "./bubbles";
import type { Play, Round } from "./rounds";

export type Phase = "ready" | "countdown" | "playing" | "reveal" | "done";

/** What the setup screen hands to the game. */
export type BubbleConfig = {
  play: Play;
  rounds: Round[];
  mode: Mode;
  teams: Array<{ name: string; color: string }>;
  /** Length of a round (collect) or a question (pick). */
  seconds: number;
  speed: Speed;
};

export type MatchState = {
  play: Play;
  mode: Mode;
  rounds: Round[];
  index: number;
  phase: Phase;
  teams: Team[];
  turn: number;
  /** Words touched this round, in order. */
  hits: string[];
  misses: string[];
  /** Points this round; never below zero. */
  roundScore: number;
  /** Whole class, for free mode. */
  total: number;
};

export function startMatch({ play, mode, rounds, teams }: Pick<BubbleConfig, "play" | "mode" | "rounds" | "teams">): MatchState {
  return {
    play,
    mode,
    rounds,
    index: 0,
    phase: rounds.length ? "ready" : "done",
    teams: mode === "teams" ? teams.map((t) => ({ ...t, score: 0 })) : [],
    turn: 0,
    hits: [],
    misses: [],
    roundScore: 0,
    total: 0,
  };
}

const fresh = { hits: [], misses: [], roundScore: 0 };

/** Collect counts 3-2-1 first; pick starts as soon as the teacher says go. */
export function beginRound(s: MatchState): MatchState {
  return s.phase === "ready" ? { ...s, ...fresh, phase: s.play === "collect" ? "countdown" : "playing" } : s;
}

export function startPlaying(s: MatchState): MatchState {
  return s.phase === "countdown" ? { ...s, phase: "playing" } : s;
}

export function isRight(s: MatchState, text: string): boolean {
  return s.rounds[s.index].correct.includes(text);
}

function reveal(s: MatchState): MatchState {
  return {
    ...s,
    phase: "reveal",
    total: s.total + s.roundScore,
    teams: s.teams.map((t, i) => (i === s.turn ? { ...t, score: t.score + s.roundScore } : t)),
  };
}

/** A bubble was touched. In pick the first touch is the answer. */
export function touchWord(s: MatchState, text: string): MatchState {
  if (s.phase !== "playing") return s;
  const next = isRight(s, text)
    ? { ...s, hits: [...s.hits, text], roundScore: s.roundScore + 1 }
    : { ...s, misses: [...s.misses, text], roundScore: Math.max(0, s.roundScore - 1) };
  return s.play === "pick" ? reveal(next) : next;
}

export function timeUp(s: MatchState): MatchState {
  return s.phase === "playing" ? reveal(s) : s;
}

/** Leaving the game mid-round: that round starts over from ready. */
export function pauseRound(s: MatchState): MatchState {
  return s.phase === "countdown" || s.phase === "playing" ? { ...s, ...fresh, phase: "ready" } : s;
}

export function nextRound(s: MatchState): MatchState {
  if (s.phase !== "reveal") return s;
  if (s.index >= s.rounds.length - 1) return { ...s, phase: "done" };
  return {
    ...s,
    ...fresh,
    index: s.index + 1,
    phase: "ready",
    turn: s.teams.length ? (s.turn + 1) % s.teams.length : 0,
  };
}
