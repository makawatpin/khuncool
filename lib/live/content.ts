/** Turns a teacher's word set into what a room plays. Pure; runs on the server. */
import type { ActivityItem } from "@/lib/activitySets/types";
import { MATCHING_MAX_PROMPT } from "@/app/game-maker/templates/meta";
import { MAX_ANSWER_LENGTH, MAX_ITEMS, MAX_NAME_LENGTH, MAX_QUESTION_LENGTH } from "@/lib/library/storage";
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

/** Whether the set itself pairs `prompt`'s word with `answer`'s meaning, in any of its items. */
const isRight = (prompt: Item, answer: Item, all: readonly Item[]) => all.some((x) => samePrompt(x, prompt) && sameAnswer(x, answer));

/** The items whose answer is wrong for this question. It needs at least one. */
function distractorsFor<T extends Item>(item: T, all: readonly T[]): T[] {
  return all.filter((other) => !isRight(item, other, all));
}
const hasDistractor = (item: Item, all: readonly Item[]) => distractorsFor(item, all).length > 0;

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

/**
 * Up to `count` pairs for the board. A card that is also right for another word
 * would be judged wrong there, so such a pair is used only to reach the minimum.
 */
function pickPairs<T extends Item>(order: readonly T[], count: number): T[] {
  const picked: T[] = [];
  const spare: T[] = [];
  for (const item of uniquePrompts(order)) {
    const clash = picked.some((p) => !sameAnswer(p, item) && (isRight(p, item, order) || isRight(item, p, order)));
    (clash ? spare : picked).push(item);
  }
  return [...picked, ...spare.slice(0, Math.max(0, COUNT_LIMITS.matching.min - picked.length))].slice(0, count);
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
        const { prompt, choices, correctIndex } = buildQuestion(item, distractorsFor(item, items), rng);
        return { prompt, choices, correctIndex };
      });
    return { game: "quiz", questions };
  }

  const nextId = cardIds(rng);
  const picked = pickPairs(order, input.settings.count);
  const rounds = makeRounds(picked, PAIRS_PER_ROUND, rng).map((round) => {
    const pairs = round.map((item) => ({ left: nextId(), right: nextId(), a: item.a, b: item.b }));
    // Two words with one meaning may take each other's card.
    return pairs.map((pair) => ({ ...pair, accepts: pairs.filter((other) => sameAnswer(other, pair)).map((other) => other.right) }));
  });
  return { game: "matching", rounds };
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

function parseItems(value: unknown, maxPrompt: number): Item[] | null {
  if (!Array.isArray(value) || value.length > MAX_ITEMS) return null;
  const items: Item[] = [];
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.a !== "string" || typeof raw.b !== "string") return null;
    const a = raw.a.trim();
    const b = raw.b.trim();
    if (!a || !b || a.length > maxPrompt || b.length > MAX_ANSWER_LENGTH) return null;
    items.push({ a, b });
  }
  return items;
}

/** Validates the body of "เปิดห้อง". Null when anything is out of range. */
export function parseOpenInput(body: unknown): OpenInput | null {
  if (!isRecord(body) || !isRecord(body.settings)) return null;
  const items = parseItems(body.items, body.game === "matching" ? MATCHING_MAX_PROMPT : MAX_QUESTION_LENGTH);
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
