import type { ActivityItem, ActivitySet } from "@/lib/activitySets/types";

/** One question. `b === ""` means the teacher gave no answer. */
export type LibraryItem = ActivityItem;

/** Structurally an ActivitySet, so every game can play it. */
export type LibrarySet = Omit<ActivitySet, "questionSetId">;

export type LibraryStore = {
  version: 1;
  activeSetId: string | null;
  sets: LibrarySet[];
  /** Id in an old library → id here. Kept after a delete, so a set does not come back. */
  imported: Record<string, string>;
};
