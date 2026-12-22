/** Turns a teacher's word set into what a room plays. Pure; runs on the server. */
import type { ActivityItem } from "@/lib/activitySets/types";
import { MAX_ITEMS, MAX_NAME_LENGTH, MAX_SIDE_LENGTH } from "@/lib/activitySets/storage";
import { buildQuestion, normalizeAnswer } from "@/app/game-maker/templates/quiz/quizModel";
import { makeRounds } from "@/app/game-maker/templates/matching/matchingModel";
import {
  COUNT_LIMITS,
  MATCHING_MINUTES,
  NAME_MAX,
  PAIRS_PER_ROUND,
  QUIZ_SECONDS,
  ROOM_MAX,
  type LiveContent,
  type LiveGame,
  type LivePair,
  type OpenInput,
} from "./types";

type Item = { a: string; b: string };

const samePrompt = (x: Item, y: Item) => normalizeAnswer(x.a) === normalizeAnswer(y.a);
const sameAnswer = (x: Item, y: Item) => normalizeAnswer(x.b) === normalizeAnswer(y.b);

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A question needs a wrong choice: another item with a different prompt and a different answer. */
function hasDistractor<T extends Item>(item: T, all: readonly T[]): boolean {
  return all.some((other) => !samePrompt(other, item) && !sameAnswer(other, item));
}

/** Later items repeating a prompt go: with them, some boards end on two cards that do not match. */
function uniquePrompts<T extends Item>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = normalizeAnswer(item.a);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** How many more items the set needs before a room can play `game`; 0 when playable. */
export function liveMissing(game: LiveGame, items: readonly Item[]): number {
  if (game === "matching") return Math.max(0, COUNT_LIMITS.matching.min - uniquePrompts(items).length);
  const answers = new Set(items.map((item) => normalizeAnswer(item.b))).size;
  return Math.max(0, 2 - answers, items.some((item) => hasDistractor(item, items)) ? 0 : 1);
}

const ID_CHARS = "23456789abcdefghjkmnpqrstuvwxyz";

function cardIds(rng: () => number): () => string {
  const used = new Set<string>();
  return () => {
    for (;;) {
      let id = "";
      for (let i = 0; i < 8; i++) id += ID_CHARS[Math.min(ID_CHARS.length - 1, Math.floor(rng() * ID_CHARS.length))];
      if (!used.has(id)) {
        used.add(id);
        return id;
      }
    }
  };
}

/** Null when the set has too few usable items for the chosen game. */
export function buildContent(input: OpenInput, rng: () => number): LiveContent | null {
  if (liveMissing(input.game, input.items) > 0) return null;
  const items: ActivityItem[] = input.items.map((item, i) => ({ id: String(i), a: item.a, b: item.b }));
  const order = shuffled(items, rng);

  if (input.game === "quiz") {
    const questions = order
      .filter((item) => hasDistractor(item, items))
      .slice(0, input.settings.count)
      .map((item) => {
        // Another item with this prompt is also a right answer, so it may not be a distractor.
        const pool = items.filter((other) => other.id === item.id || !samePrompt(other, item));
        const { prompt, choices, correctIndex } = buildQuestion(item, pool, rng);
        return { prompt, choices, correctIndex };
      });
    return { game: "quiz", questions };
  }

  const nextId = cardIds(rng);
  const picked = uniquePrompts(order).slice(0, input.settings.count);
  const rounds = makeRounds(picked, PAIRS_PER_ROUND, rng).map((round) =>
    round.map((item) => ({ left: nextId(), right: nextId(), a: item.a, b: item.b })),
  );
  return { game: "matching", rounds };
}

/** Whether two cards go together. Null when they are not a left and a right card of one round. */
export function checkPair(rounds: LivePair[][], left: string, right: string): boolean | null {
  for (const round of rounds) {
    const x = round.find((pair) => pair.left === left);
    const y = round.find((pair) => pair.right === right);
    if (x && y) return x === y || sameAnswer(x, y) || samePrompt(x, y);
    if (x || y) return null;
  }
  return null;
}

/** A student's display name, or null when blank, too long or not text. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ");
  return name.length >= 1 && name.length <= NAME_MAX ? name : null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function wholeBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function parseItems(value: unknown): Item[] | null {
  if (!Array.isArray(value) || value.length > MAX_ITEMS) return null;
  const items: Item[] = [];
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.a !== "string" || typeof raw.b !== "string") return null;
    const a = raw.a.trim();
    const b = raw.b.trim();
    if (!a || !b || a.length > MAX_SIDE_LENGTH || b.length > MAX_SIDE_LENGTH) return null;
    items.push({ a, b });
  }
  return items;
}

/** Validates the body of "เปิดห้อง". Null when anything is out of range. */
export function parseOpenInput(body: unknown): OpenInput | null {
  if (!isRecord(body) || !isRecord(body.settings)) return null;
  const items = parseItems(body.items);
  if (!items || typeof body.title !== "string" || !wholeBetween(body.seats, 1, ROOM_MAX)) return null;
  const base = {
    title: body.title.trim().slice(0, MAX_NAME_LENGTH),
    items,
    seats: body.seats,
    replace: body.replace === true,
  };
  const { count, seconds, minutes } = body.settings;
  if (body.game === "quiz") {
    const { min, max } = COUNT_LIMITS.quiz;
    const time = QUIZ_SECONDS.find((s) => s === seconds);
    if (!wholeBetween(count, min, max) || !time) return null;
    return { ...base, game: "quiz", settings: { count, seconds: time } };
  }
  if (body.game === "matching") {
    const { min, max } = COUNT_LIMITS.matching;
    const time = MATCHING_MINUTES.find((m) => m === minutes);
    if (!wholeBetween(count, min, max) || !time) return null;
    return { ...base, game: "matching", settings: { count, minutes: time } };
  }
  return null;
}
