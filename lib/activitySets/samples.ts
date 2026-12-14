import { createItemId } from "./storage";
import type { ActivityItem } from "./types";

export type SampleSet = {
  key: string;
  name: string;
  labelA: string;
  labelB: string;
  items: Array<{ a: string; b: string }>;
};

export const SAMPLE_SETS: SampleSet[] = [
  {
    key: "fruits-en",
    name: "ผลไม้ภาษาอังกฤษ",
    labelA: "English",
    labelB: "ไทย",
    items: [
      { a: "apple", b: "แอปเปิล" },
      { a: "banana", b: "กล้วย" },
      { a: "orange", b: "ส้ม" },
      { a: "mango", b: "มะม่วง" },
      { a: "grape", b: "องุ่น" },
      { a: "watermelon", b: "แตงโม" },
      { a: "pineapple", b: "สับปะรด" },
      { a: "strawberry", b: "สตรอว์เบอร์รี" },
      { a: "papaya", b: "มะละกอ" },
      { a: "coconut", b: "มะพร้าว" },
    ],
  },
  {
    key: "times-6",
    name: "สูตรคูณแม่ 6",
    labelA: "โจทย์",
    labelB: "คำตอบ",
    items: Array.from({ length: 12 }, (_, i) => ({
      a: `6 × ${i + 1}`,
      b: String(6 * (i + 1)),
    })),
  },
  {
    key: "animals-en",
    name: "สัตว์ภาษาอังกฤษ",
    labelA: "English",
    labelB: "ไทย",
    items: [
      { a: "dog", b: "สุนัข" },
      { a: "cat", b: "แมว" },
      { a: "elephant", b: "ช้าง" },
      { a: "tiger", b: "เสือ" },
      { a: "monkey", b: "ลิง" },
      { a: "rabbit", b: "กระต่าย" },
      { a: "bird", b: "นก" },
      { a: "fish", b: "ปลา" },
      { a: "horse", b: "ม้า" },
      { a: "duck", b: "เป็ด" },
    ],
  },
];

export function sampleToItems(sample: SampleSet): ActivityItem[] {
  return sample.items.map((pair) => ({ id: createItemId(), ...pair }));
}
