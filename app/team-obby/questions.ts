/*
 * Where the questions come from. Either a game-maker word set (word →
 * meaning pairs become four-choice questions, the same way the quiz game
 * builds them) or the teacher asks out loud and taps right or wrong.
 */
import type { ActivityItem } from "@/lib/activitySets/types";
import { buildQuestion, type Question } from "@/app/game-maker/templates/quiz/quizModel";

export const MIN_ITEMS = 4;

export type DemoSet = { id: string; name: string; items: ActivityItem[] };

const pairs = (id: string, list: [string, string][]): ActivityItem[] =>
  list.map(([a, b], i) => ({ id: `${id}-${i}`, a, b }));

export const DEMO_SETS: DemoSet[] = [
  {
    id: "demo-animals",
    name: "คำศัพท์สัตว์ภาษาอังกฤษ (ตัวอย่าง)",
    items: pairs("animals", [
      ["🐶", "dog"],
      ["🐱", "cat"],
      ["🐘", "elephant"],
      ["🐟", "fish"],
      ["🐦", "bird"],
      ["🐮", "cow"],
      ["🐷", "pig"],
      ["🦆", "duck"],
      ["🐰", "rabbit"],
      ["🐵", "monkey"],
      ["🐔", "chicken"],
      ["🐍", "snake"],
    ]),
  },
  {
    id: "demo-math",
    name: "บวกลบเลข ป.1–2 (ตัวอย่าง)",
    items: pairs("math", [
      ["3 + 4", "7"],
      ["5 + 5", "10"],
      ["9 − 3", "6"],
      ["8 + 6", "14"],
      ["12 − 4", "8"],
      ["7 + 8", "15"],
      ["10 − 1", "9"],
      ["6 + 7", "13"],
      ["15 − 5", "10"],
      ["4 + 9", "13"],
      ["11 − 6", "5"],
      ["2 + 9", "11"],
    ]),
  },
  {
    id: "demo-thai",
    name: "คำตรงข้ามภาษาไทย (ตัวอย่าง)",
    items: pairs("thai", [
      ["ใหญ่", "เล็ก"],
      ["สูง", "ต่ำ"],
      ["ร้อน", "หนาว"],
      ["มืด", "สว่าง"],
      ["เร็ว", "ช้า"],
      ["ยาว", "สั้น"],
      ["หนัก", "เบา"],
      ["ขึ้น", "ลง"],
      ["เปิด", "ปิด"],
      ["ใกล้", "ไกล"],
    ]),
  },
];

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Deals items in a shuffled order and reshuffles once every item was asked. */
export type Deck = { order: number[]; pos: number };

export function newDeck(count: number, rng: () => number): Deck {
  return { order: shuffled([...Array(count).keys()], rng), pos: 0 };
}

export function draw(deck: Deck, items: ActivityItem[], rng: () => number): { deck: Deck; question: Question } {
  let d = deck;
  if (d.pos >= d.order.length || d.order.length !== items.length) d = newDeck(items.length, rng);
  const item = items[d.order[d.pos]];
  return { deck: { ...d, pos: d.pos + 1 }, question: buildQuestion(item, items, rng) };
}

/** Plain questions (from a question set) for the "teacher judges" mode. */
export function drawPlain(deck: Deck, questions: string[], rng: () => number): { deck: Deck; text: string } {
  let d = deck;
  if (d.pos >= d.order.length || d.order.length !== questions.length) d = newDeck(questions.length, rng);
  return { deck: { ...d, pos: d.pos + 1 }, text: questions[d.order[d.pos]] };
}
