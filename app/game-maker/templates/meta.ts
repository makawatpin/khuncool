import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";

/** Pure template facts, free of React so node tests and view.ts can use them. */
export type TemplateMeta = {
  id: TemplateId;
  name: string;
  blurb: string;
  icon: string;
  minItems: number;
};

export const TEMPLATE_META: readonly TemplateMeta[] = [
  {
    id: "matching",
    name: "จับคู่",
    blurb: "จับคำให้ตรงกับความหมาย ทั้งห้องช่วยกันหาคู่",
    icon: "🧩",
    minItems: 3,
  },
  {
    id: "quiz",
    name: "ตอบคำถาม",
    blurb: "ขึ้นโจทย์ทีละข้อ มีตัวเลือกให้แข่งกันตอบ",
    icon: "🙋",
    minItems: 2,
  },
  {
    id: "flashcards",
    name: "บัตรคำพลิก",
    blurb: "บัตรคำตัวใหญ่ แตะเพื่อพลิกดูคำตอบ",
    icon: "🃏",
    minItems: 1,
  },
  {
    id: "anagram",
    name: "เรียงตัวอักษร",
    blurb: "สลับตัวอักษรให้นักเรียนเรียงเป็นคำที่ถูก",
    icon: "🔤",
    minItems: 1,
  },
];

export const TEMPLATE_IDS: readonly TemplateId[] = TEMPLATE_META.map((t) => t.id);

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function templateMeta(id: TemplateId): TemplateMeta {
  return TEMPLATE_META.find((t) => t.id === id) ?? TEMPLATE_META[0];
}

/**
 * How many more items a set needs before it can be played as `template`;
 * 0 when playable. Quiz counts distinct answers, because its choices are
 * drawn from them and one answer leaves nothing to choose between.
 */
export function missingItems(template: TemplateId, set: ActivitySet): number {
  const have =
    template === "quiz"
      ? new Set(set.items.map((item) => item.b.trim()).filter(Boolean)).size
      : set.items.length;
  return Math.max(0, templateMeta(template).minItems - have);
}
