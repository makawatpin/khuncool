/*
 * Whose turn it is, where each team's pin is and who is winning: pure state,
 * no React. Every function returns the same object when the move is not
 * allowed in the current phase, so the UI can call them freely.
 *
 * A round: intro (globe) → placing (teams take turns; placed pins stay
 * hidden) → reveal (all pins and the answer at once) → scoreboard → next.
 */

import type { LonLat } from "./geo";
import { scorePin } from "./scoring";
import type { Countries, Mission, PinScore } from "./types";

export type TeamState = { name: string; color: string; mark: string; score: number; satelliteUsed: boolean };
export type Phase = "intro" | "placing" | "reveal" | "scoreboard" | "podium";
export type RoundResult = PinScore & { team: number; satelliteBonus: number };

export type Game = {
  teams: TeamState[];
  missions: Mission[];
  round: number;
  phase: Phase;
  /** Turn order this round; rotates by one each round. */
  order: number[];
  current: number | null;
  pins: (LonLat | null)[];
  draft: LonLat | null;
  /** Teams in the order they confirmed, for undo. */
  history: number[];
  satelliteTeam: number | null;
  results: RoundResult[] | null;
};

export const SATELLITE_GAP = 150;
export const SATELLITE_BONUS = 30;

export const TEAM_PRESETS = [
  { name: "ทีมแดง", color: "#E5383B", mark: "ด" },
  { name: "ทีมฟ้า", color: "#2F7DE1", mark: "ฟ" },
  { name: "ทีมเขียว", color: "#16A05D", mark: "ข" },
  { name: "ทีมเหลือง", color: "#E0A100", mark: "ล" },
  { name: "ทีมม่วง", color: "#8B4FD8", mark: "ม" },
  { name: "ทีมส้ม", color: "#EE6A1F", mark: "ส" },
];

export function newGame(teams: { name: string; color: string; mark: string }[], missions: Mission[]): Game {
  return {
    teams: teams.map((t) => ({ ...t, score: 0, satelliteUsed: false })),
    missions,
    round: 0,
    phase: "intro",
    order: teams.map((_, i) => i),
    current: null,
    pins: teams.map(() => null),
    draft: null,
    history: [],
    satelliteTeam: null,
    results: null,
  };
}

const nextWaiting = (g: Game, pins: (LonLat | null)[]) => g.order.find((t) => pins[t] === null) ?? null;

export function startPlacing(g: Game): Game {
  if (g.phase !== "intro") return g;
  return { ...g, phase: "placing", current: nextWaiting(g, g.pins) };
}

export function setDraft(g: Game, pin: LonLat): Game {
  if (g.phase !== "placing" || g.current === null) return g;
  return { ...g, draft: pin };
}

export function confirmPin(g: Game): Game {
  if (g.phase !== "placing" || g.current === null || !g.draft) return g;
  const pins = g.pins.map((p, i) => (i === g.current ? g.draft : p));
  return { ...g, pins, draft: null, history: [...g.history, g.current], current: nextWaiting(g, pins) };
}

export function selectTeam(g: Game, team: number): Game {
  if (g.phase !== "placing" || g.pins[team] !== null || team === g.current) return g;
  return { ...g, current: team, draft: null };
}

export function undoPin(g: Game): Game {
  if (g.phase !== "placing" || g.history.length === 0) return g;
  const team = g.history[g.history.length - 1];
  return {
    ...g,
    current: team,
    draft: g.pins[team],
    pins: g.pins.map((p, i) => (i === team ? null : p)),
    history: g.history.slice(0, -1),
  };
}

export function canReveal(g: Game): boolean {
  return g.phase === "placing" && g.pins.every((p) => p !== null);
}

export function reveal(g: Game, countries: Countries): Game {
  if (!canReveal(g)) return g;
  const mission = g.missions[g.round];
  const results: RoundResult[] = g.pins.map((pin, team) => {
    const s = scorePin(mission, pin as LonLat, countries);
    const satelliteBonus = g.satelliteTeam === team && s.medal === "gold" ? SATELLITE_BONUS : 0;
    return { ...s, team, satelliteBonus };
  });
  const teams = g.teams.map((t, i) => ({ ...t, score: t.score + results[i].points + results[i].satelliteBonus }));
  return { ...g, phase: "reveal", teams, results, current: null, draft: null };
}

export function toScoreboard(g: Game): Game {
  if (g.phase !== "reveal") return g;
  return { ...g, phase: "scoreboard" };
}

export function nextRound(g: Game): Game {
  if (g.phase !== "scoreboard") return g;
  const round = g.round + 1;
  if (round >= g.missions.length) return { ...g, phase: "podium" };
  const n = g.teams.length;
  return {
    ...g,
    round,
    phase: "intro",
    order: g.teams.map((_, i) => (i + round) % n),
    current: null,
    pins: g.teams.map(() => null),
    draft: null,
    history: [],
    satelliteTeam: null,
    results: null,
  };
}

/** Rubber band for the teams at the back: once a game, only while behind. */
export function canUseSatellite(g: Game, team: number): boolean {
  if (g.phase !== "placing" || g.satelliteTeam !== null || g.pins[team] !== null) return false;
  const t = g.teams[team];
  if (!t || t.satelliteUsed) return false;
  const scores = g.teams.map((x) => x.score);
  const min = Math.min(...scores), max = Math.max(...scores);
  if (min === max) return false;
  return t.score === min || max - t.score > SATELLITE_GAP;
}

export function useSatellite(g: Game, team: number): Game {
  if (!canUseSatellite(g, team)) return g;
  return {
    ...g,
    satelliteTeam: team,
    teams: g.teams.map((t, i) => (i === team ? { ...t, satelliteUsed: true } : t)),
  };
}

export function standings(g: Game): number[] {
  return g.teams.map((_, i) => i).sort((a, b) => g.teams[b].score - g.teams[a].score || a - b);
}
