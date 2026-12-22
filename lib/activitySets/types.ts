export type TemplateId = "matching" | "quiz" | "flashcards" | "anagram";

/** `wrong`: optional teacher-chosen distractor for `b` (used by two-choice games). */
export type ActivityItem = { id: string; a: string; b: string; wrong?: string };

export type ActivitySet = {
  id: string;
  name: string;
  labelA: string;
  labelB: string;
  items: ActivityItem[];
  createdAt: number;
  updatedAt: number;
  lastTemplate?: TemplateId;
  templateConfig: Partial<Record<TemplateId, Record<string, unknown>>>;
  questionSetId?: string;
};

export type ActivitySetStore = { version: 1; sets: ActivitySet[] };
