/*
 * Whose turn it is and how far each team has got: pure state, no React.
 *
 * A turn: the team sees a question (the class may help) → right answer earns
 * one run at the next segment → reaching the next checkpoint moves the team
 * on. A wrong answer or a run that runs out of time leaves the team where it
 * was. First team onto the finish pad wins.
 */

export type Team = { name: string; color: string; seg: number; correct: number; asked: number };

export type Phase = "turn" | "question" | "result" | "countdown" | "run" | "runEnd" | "won";

export type Match = {
  teams: Team[];
  current: number;
  round: number;
  phase: Phase;
  segments: number;
  lastCorrect: boolean | null;
  runOk: boolean | null;
  winner: number | null;
};

export const TEAM_PRESETS = [
  { name: "ทีมแดง", color: "#F0384A" },
  { name: "ทีมฟ้า", color: "#2F86F6" },
  { name: "ทีมเขียว", color: "#1FB86B" },
  { name: "ทีมเหลือง", color: "#F5B400" },
];

export function newMatch(teams: { name: string; color: string }[], segments: number): Match {
  return {
    teams: teams.map((t) => ({ ...t, seg: 0, correct: 0, asked: 0 })),
    current: 0,
    round: 1,
    phase: "turn",
    segments,
    lastCorrect: null,
    runOk: null,
    winner: null,
  };
}

function patchTeam(m: Match, i: number, patch: Partial<Team>): Team[] {
  return m.teams.map((t, k) => (k === i ? { ...t, ...patch } : t));
}

export function showQuestion(m: Match): Match {
  if (m.phase !== "turn") return m;
  return { ...m, phase: "question", lastCorrect: null, runOk: null };
}

export function answer(m: Match, correct: boolean): Match {
  if (m.phase !== "question") return m;
  const t = m.teams[m.current];
  return {
    ...m,
    phase: "result",
    lastCorrect: correct,
    teams: patchTeam(m, m.current, { asked: t.asked + 1, correct: t.correct + (correct ? 1 : 0) }),
  };
}

export function startCountdown(m: Match): Match {
  if (m.phase !== "result" || !m.lastCorrect) return m;
  return { ...m, phase: "countdown" };
}

export function startRun(m: Match): Match {
  if (m.phase !== "countdown") return m;
  return { ...m, phase: "run" };
}

/** The run is over: `reached` says whether the runner made the next pad. */
export function endRun(m: Match, reached: boolean): Match {
  if (m.phase !== "run") return m;
  const t = m.teams[m.current];
  const seg = reached ? Math.min(m.segments, t.seg + 1) : t.seg;
  const teams = patchTeam(m, m.current, { seg });
  if (seg >= m.segments) return { ...m, teams, phase: "won", runOk: reached, winner: m.current };
  return { ...m, teams, phase: "runEnd", runOk: reached };
}

/** Hand over to the next team. */
export function nextTurn(m: Match): Match {
  if (m.phase === "won") return m;
  const next = (m.current + 1) % m.teams.length;
  return {
    ...m,
    current: next,
    round: next === 0 ? m.round + 1 : m.round,
    phase: "turn",
    lastCorrect: null,
    runOk: null,
  };
}

/** Teacher's correction: move a team a checkpoint forward or back. */
export function nudge(m: Match, team: number, delta: number): Match {
  if (m.phase === "won" || m.phase === "run" || m.phase === "countdown") return m;
  const t = m.teams[team];
  if (!t) return m;
  const seg = Math.max(0, Math.min(m.segments, t.seg + delta));
  const teams = patchTeam(m, team, { seg });
  if (seg >= m.segments) return { ...m, teams, phase: "won", winner: team };
  return { ...m, teams };
}

/** Teams ordered for the podium: furthest first, then most right answers. */
export function standings(m: Match): number[] {
  return m.teams
    .map((_, i) => i)
    .sort((a, b) => {
      const ta = m.teams[a];
      const tb = m.teams[b];
      if (a === m.winner) return -1;
      if (b === m.winner) return 1;
      return tb.seg - ta.seg || tb.correct - ta.correct || a - b;
    });
}
