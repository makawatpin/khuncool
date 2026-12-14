export type TemplateId = "matching" | "quiz" | "flashcards" | "anagram";

export type ActivityItem = { id: string; a: string; b: string };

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
