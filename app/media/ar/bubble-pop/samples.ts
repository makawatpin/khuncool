import type { SetSample } from "../_setup/useItemSource";

const words = (b: string, list: string) => list.split(" ").map((a) => ({ a, b }));
const pairs = (a: string, list: Array<[string, string]>) => list.map(([b, wrong]) => ({ a, b, wrong }));

/** Sets with several right words per prompt, for the collect game. */
export const COLLECT_SAMPLES: SetSample[] = [
  {
    key: "animal-classes",
    name: "ประเภทของสัตว์",
    items: [
      ...words("สัตว์เลี้ยงลูกด้วยนม", "แมว สุนัข ช้าง วัว ค้างคาว วาฬ โลมา ลิง"),
      ...words("สัตว์เลื้อยคลาน", "งู จระเข้ เต่า จิ้งจก ตุ๊กแก กิ้งก่า"),
      ...words("สัตว์ปีก", "ไก่ เป็ด นกยูง เพนกวิน นกฮูก นกแก้ว"),
      ...words("สัตว์สะเทินน้ำสะเทินบก", "กบ คางคก อึ่งอ่าง เขียด"),
    ],
  },
  {
    key: "spelling",
    name: "คำที่สะกดถูก",
    items: pairs("คำที่สะกดถูก", [
      ["สังเกต", "สังเกตุ"],
      ["อนุญาต", "อนุญาติ"],
      ["กะทิ", "กระทิ"],
      ["ปรากฏ", "ปรากฎ"],
      ["โอกาส", "โอกาศ"],
      ["ศีรษะ", "ศรีษะ"],
      ["กะเพรา", "กระเพรา"],
      ["ลายเซ็น", "ลายเซ็นต์"],
    ]),
  },
  {
    key: "even-odd",
    name: "จำนวนคู่ จำนวนคี่",
    items: [
      ...words("จำนวนคู่", "2 8 14 36 50 72 98 100"),
      ...words("จำนวนคี่", "3 7 15 29 41 63 85 101"),
    ],
  },
];
