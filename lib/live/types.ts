/** ห้องเกมสด: types and limits shared by the server, the teacher's screen and the students' phones. */

export type LiveGame = "quiz" | "matching";
export type LivePhase = "lobby" | "question" | "reveal" | "playing" | "finished" | "closed";

export type QuizSettings = { count: number; seconds: 10 | 20 | 30 };
export type MatchingSettings = { count: number; minutes: 1 | 2 | 3 | 5 };

export type LiveQuestion = { prompt: string; choices: string[]; correctIndex: number };
/** One word pair. `left` and `right` are random card ids, so the ids alone never give a pair away.
 *  `accepts` lists every right card that counts as correct for `left`; it stays on the server. */
export type LivePair = { left: string; right: string; a: string; b: string; accepts?: string[] };

export type LiveContent =
  | { game: "quiz"; questions: LiveQuestion[] }
  | { game: "matching"; rounds: LivePair[][] };

export type OpenInput = {
  title: string;
  items: { a: string; b: string }[];
  /** Devices the teacher expects; these seats are booked for the room. */
  seats: number;
  /** Close the teacher's other open room first. */
  replace: boolean;
} & ({ game: "quiz"; settings: QuizSettings } | { game: "matching"; settings: MatchingSettings });

/**
 * Devices allowed at once across every room, kept below the Realtime
 * connection limit of the Supabase plan (200 on Free). Raise it here after an
 * upgrade.
 */
export const LIVE_CAPACITY = 180;
export const ROOM_MAX = 50;
export const DEFAULT_SEATS = 35;
export const NAME_MAX = 20;
/** Answers are still accepted this long after the deadline, for slow networks. */
export const GRACE_MS = 1500;

export const QUIZ_SECONDS = [10, 20, 30] as const;
export const MATCHING_MINUTES = [1, 2, 3, 5] as const;
export const COUNT_LIMITS: Record<LiveGame, { min: number; max: number; start: number }> = {
  quiz: { min: 1, max: 50, start: 5 },
  matching: { min: 3, max: 20, start: 8 },
};
export const PAIRS_PER_ROUND = 4;

/** Answer tiles carry a letter as well as a colour, the same on both screens. */
export const LETTERS = ["ก", "ข", "ค", "ง"] as const;
