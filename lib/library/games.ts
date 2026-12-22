/** The games that open straight from a question set: what each needs, and its link. */
import { APP_ROUTES, PUBLIC_ROUTES } from "@/app/game-maker/routes";
import { MATCHING_MAX_PROMPT, gameItems, missingItems, templateMeta } from "@/app/game-maker/templates/meta";
import type { TemplateId } from "@/lib/activitySets/types";
import { liveMissing } from "@/lib/live/content";
import type { LiveGame } from "@/lib/live/types";
import { answeredOf, questionsOf } from "./storage";
import type { LibrarySet } from "./types";

export type GameId = "random-question" | "mystery-board" | TemplateId | "live";

/** "teacher": the game only asks, the teacher judges. "auto": the game checks the answer. */
export type LibraryGame = { id: GameId; name: string; icon: string; group: "teacher" | "auto" };

const template = (id: TemplateId): LibraryGame => {
  const { name, icon } = templateMeta(id);
  return { id, name, icon, group: "auto" };
};

export const LIBRARY_GAMES: readonly LibraryGame[] = [
  { id: "random-question", name: "สุ่มคำถาม", icon: "🎲", group: "teacher" },
  { id: "mystery-board", name: "ป้ายปริศนา", icon: "🗂️", group: "teacher" },
  template("quiz"),
  template("matching"),
  template("flashcards"),
  template("anagram"),
  { id: "live", name: "เล่นสดบนมือถือ", icon: "📱", group: "auto" },
];

export type Readiness = {
  ready: boolean;
  /** Items the game would use, out of `total`. */
  used: number;
  total: number;
  /** What is missing, or how many items are left out. Empty when all are used. */
  note: string;
};

type Items = Pick<LibrarySet, "items">;

export function readiness(id: GameId, set: Items): Readiness {
  if (set.items.length === 0) return { ready: false, used: 0, total: 0, note: "ต้องมีคำถามอย่างน้อย 1 ข้อ" };
  if (id === "random-question" || id === "mystery-board") {
    const count = questionsOf(set).length;
    return { ready: true, used: count, total: count, note: "" };
  }

  const total = set.items.length;
  // A live room runs a quiz or a matching race. The quiz speaks for it unless only matching works.
  const base: TemplateId = id !== "live" ? id : liveReady("quiz", set) || !liveReady("matching", set) ? "quiz" : "matching";
  const used = gameItems(base, set).length;
  const ready = id === "live" ? liveReady("quiz", set) || liveReady("matching", set) : missingItems(base, set) === 0;
  if (ready) return { ready, used, total, note: used < total ? `ใช้ ${used} จาก ${total} ข้อ` : "" };
  return { ready, used, total, note: whatIsMissing(base, set) };
}

const liveReady = (game: LiveGame, set: Items) => liveMissing(game, gameItems(game, set)) === 0;

function whatIsMissing(id: TemplateId, set: Items): string {
  const { minItems } = templateMeta(id);
  const answered = answeredOf(set).length;
  if (answered < minItems) return `ต้องมีคำตอบอีก ${minItems - answered} ข้อ`;
  if (id === "quiz") return "ต้องมีคำตอบที่ต่างกันอีก 1 แบบ";
  if (id === "anagram") return "ต้องมีคำที่ยาว 2–14 ตัวอักษร";
  return `ต้องมีคำถามที่ไม่ยาวเกิน ${MATCHING_MAX_PROMPT} ตัวอักษรอีก ${missingItems(id, set)} ข้อ`;
}

export function gameHref(id: GameId, setId: string, inApp: boolean): string {
  const routes = inApp ? APP_ROUTES : PUBLIC_ROUTES;
  const set = encodeURIComponent(setId);
  if (id === "random-question") return `${routes.randomQuestion}?fromSet=${set}`;
  if (id === "mystery-board") return `${routes.mysteryBoard}?fromSet=${set}`;
  return id === "live" ? `${routes.home}?set=${set}&live=1` : `${routes.home}?set=${set}&play=${id}`;
}

