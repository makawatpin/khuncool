// แบบกระทงที่เลือกได้ — ทุกแบบใช้ขั้นตอนเดียวกัน ต่างกันที่วัสดุ จำนวนชั้นกลีบ และการกลัด
//
// แนวคิดจากกระทงสมัยนี้: กระทงกลีบซ้อนหลายชั้น, กระทงกลีบบัว, กระทงขนมปัง (เป็นอาหารปลา)
// ทั้งหมดยังเป็นวัสดุย่อยสลายได้ ตรงกับสาระของสื่อ

export type StyleId = "classic" | "layered" | "lotus" | "bread";

export type PetalRow = {
  count: number;
  /** ระยะเพิ่มจากรัศมีกลีบชั้นแรก (ลบ = เข้าด้านใน) */
  dr: number;
  /** ระยะสูงเพิ่มจากกลีบชั้นแรก */
  dy: number;
  /** มุมเอนออก (เรเดียน) มากขึ้น = กลีบบานกว่า */
  tilt: number;
  scale: number;
  /** เลื่อนช่องไปกี่ช่อง เทียบกับกลีบแรกของชั้นล่าง (0.5 = สลับฟันปลา) */
  offset: number;
};

export type StyleDef = {
  id: StyleId;
  name: string;
  blurb: string;
  /** สีจุดบนปุ่มเลือกแบบ */
  swatch: string;
  rows: PetalRow[];
  /** false = กลีบขึ้นรูปมาแล้ว ไม่ต้องพับ (เช่น ขนมปังกดพิมพ์) */
  fold: boolean;
  pins: boolean;
  petal: "banana" | "lotus" | "bread";
  base: "trunk" | "bread";
  pad: boolean;
  /** คำเรียกการวางกลีบในขั้นที่ 2 */
  attachVerb: string;
};

export const STYLES: Record<StyleId, StyleDef> = {
  classic: {
    id: "classic",
    name: "กลีบพนมมือ",
    blurb: "แบบดั้งเดิม ใบตองพับปลายแหลม กลัดรอบหยวกหนึ่งชั้น",
    swatch: "#3d8526",
    rows: [{ count: 10, dr: 0, dy: 0, tilt: 0.24, scale: 1, offset: 0 }],
    fold: true,
    pins: true,
    petal: "banana",
    base: "trunk",
    pad: false,
    attachVerb: "กลัด",
  },
  layered: {
    id: "layered",
    name: "กลีบซ้อนสองชั้น",
    blurb: "กลีบชั้นในสลับฟันปลากับชั้นนอก ดูพองฟูแบบกระทงประกวด",
    swatch: "#7fb24a",
    rows: [
      { count: 8, dr: 0, dy: 0, tilt: 0.34, scale: 1, offset: 0 },
      { count: 8, dr: -0.16, dy: 0.15, tilt: 0.12, scale: 0.86, offset: 0.5 },
    ],
    fold: true,
    pins: true,
    petal: "banana",
    base: "trunk",
    pad: false,
    attachVerb: "กลัด",
  },
  lotus: {
    id: "lotus",
    name: "กระทงดอกบัว",
    blurb: "พับกลีบบัวสีชมพูให้บานรอบฐาน วางบนใบบัว",
    swatch: "#e2669b",
    rows: [{ count: 10, dr: 0.02, dy: -0.02, tilt: 0.6, scale: 1.05, offset: 0 }],
    fold: true,
    pins: true,
    petal: "lotus",
    base: "trunk",
    pad: true,
    attachVerb: "กลัด",
  },
  bread: {
    id: "bread",
    name: "กระทงขนมปัง",
    blurb: "ฐานและกลีบทำจากขนมปัง ลอยแล้วเป็นอาหารปลา ไม่เหลือขยะ",
    swatch: "#d9973f",
    rows: [{ count: 12, dr: -0.02, dy: 0.02, tilt: 0.42, scale: 0.82, offset: 0 }],
    fold: false,
    pins: false,
    petal: "bread",
    base: "bread",
    pad: false,
    attachVerb: "แปะ",
  },
};

export const STYLE_LIST: StyleDef[] = [STYLES.classic, STYLES.layered, STYLES.lotus, STYLES.bread];
