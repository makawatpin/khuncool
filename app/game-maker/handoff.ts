import { MAX_SETS } from "@/lib/questionSets/storage";
import type { ActivitySet } from "@/lib/activitySets/types";

export type HandoffPlan = { action: "update"; id: string } | { action: "create" } | { action: "full" };

export const HANDOFF_FULL_MESSAGE = `คลังคำถามเต็ม ${MAX_SETS} ชุดแล้ว ลบชุดเก่าในหน้าชุดคำถามก่อน`;

/** Linked by questionSetId only — never by name, so a hand-made set is safe. */
export function planHandoff(
  set: ActivitySet,
  questionSetIds: string[],
  questionSetCount: number,
): HandoffPlan {
  if (set.questionSetId && questionSetIds.includes(set.questionSetId)) {
    return { action: "update", id: set.questionSetId };
  }
  return questionSetCount < MAX_SETS ? { action: "create" } : { action: "full" };
}
