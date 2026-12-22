/**
 * What the teacher's screen and a student's phone may see of a room. This is
 * the only place that turns database rows into something sent to a browser,
 * so the rule "no answer leaves the server early" lives here.
 */
import { rankPlayers } from "./rank";
import type { LiveContent, LiveGame, LivePair, LivePhase, MatchingSettings, QuizSettings } from "./types";

export type RoomRow = {
  id: string;
  code: string;
  title: string;
  game: LiveGame;
  phase: LivePhase;
  locked: boolean;
  content: LiveContent;
  settings: QuizSettings | MatchingSettings;
  question_index: number;
  started_at: string | null;
  deadline: string | null;
  room_topic: string;
  host_topic: string;
  play_no: number;
  version: number;
};
export type PlayerRow = {
  id: string;
  seat: number;
  score: number;
  finished_at: string | null;
  last_seen_at: string;
  removed: boolean;
};
export type AnswerRow = {
  player_id: string;
  play_no: number;
  question_index: number;
  choice: number;
  correct: boolean;
  points: number;
};
export type MatchRow = { player_id: string; play_no: number; left_card: string; right_card: string; correct: boolean };

/** Epoch milliseconds, all by the server's clock. */
export type Clock = { serverNow: number; startedAt: number | null; deadline: number | null };

export type HostPlayer = {
  id: string;
  seat: number;
  score: number;
  online: boolean;
  rank: number;
  /** Quiz: questions answered this play. Matching: pairs found. */
  progress: number;
  /** Quiz: has answered the current question. */
  answeredNow: boolean;
};
export type HostView = Clock & {
  roomId: string;
  code: string;
  title: string;
  game: LiveGame;
  phase: LivePhase;
  version: number;
  playNo: number;
  locked: boolean;
  roomTopic: string;
  hostTopic: string;
  players: HostPlayer[];
  question: null | {
    index: number;
    total: number;
    prompt: string;
    choices: string[];
    answered: number;
    correctIndex: number | null;
    counts: number[] | null;
  };
  matching: null | { totalPairs: number };
  misses: { label: string; count: number }[];
};

export type Card = { id: string; text: string };
export type PlayerView = Clock & {
  game: LiveGame;
  phase: LivePhase;
  version: number;
  playNo: number;
  roomTopic: string;
  me: { id: string; seat: number; score: number; rank: number | null };
  question: null | {
    index: number;
    total: number;
    choiceCount: number;
    picked: number | null;
    result: null | { correctIndex: number; correct: boolean; points: number };
  };
  matching: null | { rounds: { left: Card[]; right: Card[] }[]; matched: [string, string][]; total: number };
};

const ONLINE_MS = 45_000;
const MAX_MISSES = 3;

const ms = (iso: string | null) => (iso === null ? null : Date.parse(iso));
const clock = (room: RoomRow, now: number): Clock => ({ serverNow: now, startedAt: ms(room.started_at), deadline: ms(room.deadline) });

function ranksOf(room: RoomRow, players: PlayerRow[]): Map<string, number> {
  const present = players.filter((p) => !p.removed);
  return rankPlayers(room.game, present.map((p) => ({ id: p.id, score: p.score, finishedAt: ms(p.finished_at) })));
}

/** Small seeded generator (FNV-1a seed, mulberry32), so a reload deals the same board. */
function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function missesOf(room: RoomRow, answers: AnswerRow[], matches: MatchRow[]): HostView["misses"] {
  if (room.phase !== "finished") return [];
  const wrong = new Map<string, number>();
  const add = (label: string | undefined) => label !== undefined && wrong.set(label, (wrong.get(label) ?? 0) + 1);
  if (room.content.game === "quiz") {
    const { questions } = room.content;
    for (const a of answers) if (!a.correct) add(questions[a.question_index]?.prompt);
  } else {
    const byLeft = new Map(room.content.rounds.flat().map((p: LivePair) => [p.left, `${p.a} – ${p.b}`]));
    for (const m of matches) if (!m.correct) add(byLeft.get(m.left_card));
  }
  return [...wrong]
    .map(([label, count]) => ({ label, count }))
    .sort((x, y) => y.count - x.count)
    .slice(0, MAX_MISSES);
}

export function toHostView(room: RoomRow, players: PlayerRow[], allAnswers: AnswerRow[], allMatches: MatchRow[], now: number): HostView {
  const answers = allAnswers.filter((a) => a.play_no === room.play_no);
  const matches = allMatches.filter((m) => m.play_no === room.play_no);
  const current = answers.filter((a) => a.question_index === room.question_index);
  const answeredNow = new Set(current.map((a) => a.player_id));
  const ranks = ranksOf(room, players);

  let question: HostView["question"] = null;
  if (room.content.game === "quiz" && (room.phase === "question" || room.phase === "reveal")) {
    const { questions } = room.content;
    const q = questions[room.question_index];
    const open = room.phase === "question";
    question = {
      index: room.question_index,
      total: questions.length,
      prompt: q.prompt,
      choices: q.choices,
      answered: current.length,
      correctIndex: open ? null : q.correctIndex,
      counts: open ? null : q.choices.map((_, i) => current.filter((a) => a.choice === i).length),
    };
  }

  return {
    ...clock(room, now),
    roomId: room.id,
    code: room.code,
    title: room.title,
    game: room.game,
    phase: room.phase,
    version: room.version,
    playNo: room.play_no,
    locked: room.locked,
    roomTopic: room.room_topic,
    hostTopic: room.host_topic,
    players: players
      .filter((p) => !p.removed)
      .sort((x, y) => x.seat - y.seat)
      .map((p) => ({
        id: p.id,
        seat: p.seat,
        score: p.score,
        online: now - Date.parse(p.last_seen_at) < ONLINE_MS,
        rank: ranks.get(p.id) ?? 0,
        progress:
          room.game === "quiz"
            ? answers.filter((a) => a.player_id === p.id).length
            : matches.filter((m) => m.player_id === p.id && m.correct).length,
        answeredNow: answeredNow.has(p.id),
      })),
    question,
    matching: room.content.game === "matching" ? { totalPairs: room.content.rounds.flat().length } : null,
    misses: missesOf(room, answers, matches),
  };
}

export function toPlayerView(
  room: RoomRow,
  me: PlayerRow,
  players: PlayerRow[],
  allAnswers: AnswerRow[],
  allMatches: MatchRow[],
  now: number,
): PlayerView {
  const mine = allAnswers.filter((a) => a.player_id === me.id && a.play_no === room.play_no);
  const picked = mine.find((a) => a.question_index === room.question_index);
  const answering = room.phase === "question";

  let question: PlayerView["question"] = null;
  if (room.content.game === "quiz" && (answering || room.phase === "reveal")) {
    const q = room.content.questions[room.question_index];
    question = {
      index: room.question_index,
      total: room.content.questions.length,
      choiceCount: q.choices.length,
      picked: picked?.choice ?? null,
      result: answering ? null : { correctIndex: q.correctIndex, correct: picked?.correct ?? false, points: picked?.points ?? 0 },
    };
  }

  let matching: PlayerView["matching"] = null;
  if (room.content.game === "matching" && room.phase === "playing") {
    const { rounds } = room.content;
    // host_topic never reaches a phone; without it the order could be worked out there.
    const rng = seeded(`${me.id}:${room.play_no}:${room.host_topic}`);
    matching = {
      rounds: rounds.map((round) => ({
        left: shuffled(round, rng).map((p) => ({ id: p.left, text: p.a })),
        right: shuffled(round, rng).map((p) => ({ id: p.right, text: p.b })),
      })),
      matched: allMatches
        .filter((m) => m.player_id === me.id && m.play_no === room.play_no && m.correct)
        .map((m) => [m.left_card, m.right_card]),
      total: rounds.flat().length,
    };
  }

  const rankVisible = room.phase === "reveal" || room.phase === "finished" || (room.phase === "playing" && me.finished_at !== null);
  return {
    ...clock(room, now),
    game: room.game,
    phase: room.phase,
    version: room.version,
    playNo: room.play_no,
    roomTopic: room.room_topic,
    me: {
      id: me.id,
      seat: me.seat,
      // A total that just jumped would give away that the open question went well.
      score: me.score - (answering ? (picked?.points ?? 0) : 0),
      rank: rankVisible ? (ranksOf(room, players).get(me.id) ?? null) : null,
    },
    question,
    matching,
  };
}
