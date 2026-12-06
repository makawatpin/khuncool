// คณิตของการพับกลีบใบตองและการกลัดรอบฐาน: ไม่มี three.js ในไฟล์นี้ เพื่อให้ทดสอบได้ใน node
//
// แถบใบตองวางในระนาบ xy ของตัวเอง: x ∈ [-W/2, W/2] คือความกว้าง, y ∈ [0, H] คือความสูง
// ด้านหน้า (มันวาว) หันไปทาง +z. การพับมุมบนแต่ละมุมคือการม้วนส่วนที่อยู่เลยแนวพับ
// ไปทาง -z (ไปด้านหลังใบ) รอบแนวพับ 45° ที่ลากจากกลางขอบบนลงไปหาขอบข้าง
// พับครบทั้งสองมุมจะได้รูป "บ้าน": ปลายแหลมด้านบน, ส่วนสี่เหลี่ยมด้านล่างไว้กลัดกับฐาน

export const STRIP_W = 0.7;
export const STRIP_H = 1.06;
/** รัศมีรอยพับ: ใบตองมีความหนา จึงพับเป็นโค้งเล็ก ๆ ไม่ใช่สันคม */
export const BEND_R = 0.014;
export const PETAL_COUNT = 10;

export type Vec3 = [number, number, number];
export type Corner = "left" | "right";

type Crease = { px: number; py: number; nx: number; ny: number; r: number };

const INV_SQRT2 = Math.SQRT1_2;

/** แนวพับเริ่มที่กลางขอบบน (0, H); n คือทิศในระนาบที่ชี้จากแนวพับไปหามุมที่ถูกพับ */
export function crease(corner: Corner): Crease {
  return corner === "left"
    ? { px: 0, py: STRIP_H, nx: -INV_SQRT2, ny: INV_SQRT2, r: BEND_R }
    : // มุมขวาพับทีหลังและวางทับ จึงใช้รัศมีใหญ่ขึ้นนิดให้ไม่จมเข้าไปในมุมซ้าย
      { px: 0, py: STRIP_H, nx: INV_SQRT2, ny: INV_SQRT2, r: BEND_R * 1.6 };
}

/**
 * ตำแหน่งของจุด (x, y) บนแถบใบตองหลังพับมุมหนึ่งไป t ∈ [0, 1] (1 = พับราบไปด้านหลังสุด)
 * จุดที่ไม่อยู่ฝั่งมุมนั้นไม่ขยับ จุดในช่วงโค้งพับวิ่งตามส่วนโค้งรัศมี r แล้วต่อด้วยเส้นตรง
 * — แบบเดียวกับการม้วนหน้ากระดาษ ทำให้ความยาวผิวคงเดิม (ใบไม่ยืด)
 */
export function foldPoint(x: number, y: number, corner: Corner, t: number): Vec3 | null {
  const c = crease(corner);
  const s = (x - c.px) * c.nx + (y - c.py) * c.ny;
  if (s <= 0 || t <= 0) return null;
  const theta = Math.PI * Math.min(1, t);
  const bx = x - s * c.nx;
  const by = y - s * c.ny;
  const arc = c.r * theta;
  let along: number;
  let depth: number;
  if (s <= arc) {
    const phi = s / c.r;
    along = c.r * Math.sin(phi);
    depth = c.r * (1 - Math.cos(phi));
  } else {
    const rest = s - arc;
    along = c.r * Math.sin(theta) + rest * Math.cos(theta);
    depth = c.r * (1 - Math.cos(theta)) + rest * Math.sin(theta);
  }
  return [bx + c.nx * along, by + c.ny * along, -depth];
}

/** ความโค้งแบบถ้วยหลังพลิกกลีบ: กลางกลีบนูนออกมาข้างหน้าเล็กน้อยให้ดูมีปริมาตร */
export function cupOffset(x: number, y: number, amount: number): number {
  const u = (2 * x) / STRIP_W;
  const v = y / STRIP_H;
  return amount * 0.05 * (1 - u * u) * (0.35 + 0.65 * v);
}

/**
 * ตำแหน่งสุดท้ายของจุดหนึ่ง เมื่อมุมซ้ายพับไป tl มุมขวาพับไป tr และโค้งถ้วย cup
 * สองมุมไม่ทับกัน (แต่ละมุมเป็นสามเหลี่ยมคนละฝั่งของเส้นกลาง) จึงใช้แค่การพับเดียวต่อจุด
 */
export function petalPoint(x: number, y: number, tl: number, tr: number, cup: number): Vec3 {
  const p = foldPoint(x, y, "left", tl) ?? foldPoint(x, y, "right", tr) ?? [x, y, 0];
  return [p[0], p[1], p[2] + cupOffset(x, y, cup)];
}

// ── การกลัดรอบฐาน ─────────────────────────────────────────────────────────────

const TAU = Math.PI * 2;

/** มุมใน [0, 2π) */
export function wrapAngle(a: number): number {
  return ((a % TAU) + TAU) % TAU;
}

/** ระยะเชิงมุมที่สั้นที่สุดระหว่างสองมุม ใน [0, π] */
export function angleGap(a: number, b: number): number {
  const d = Math.abs(wrapAngle(a) - wrapAngle(b));
  return Math.min(d, TAU - d);
}

/** ช่องที่ควรวางทั้งหมด โดยยึดกลีบแรกเป็นจุดเริ่ม (ยังไม่มีกลีบ = ยังไม่มีช่อง) */
export function idealSlots(placed: readonly number[], count = PETAL_COUNT): number[] {
  if (placed.length === 0) return [];
  const step = TAU / count;
  return Array.from({ length: count }, (_, i) => wrapAngle(placed[0] + i * step));
}

/** ช่องว่างที่ใกล้มุม a ที่สุด หรือ null ถ้าทุกช่องมีกลีบแล้ว */
export function nearestFreeSlot(a: number, placed: readonly number[], count = PETAL_COUNT): number | null {
  const slots = idealSlots(placed, count);
  const half = Math.PI / count;
  let best: number | null = null;
  for (const s of slots) {
    if (placed.some((p) => angleGap(p, s) < half * 0.5)) continue;
    if (best === null || angleGap(a, s) < angleGap(a, best)) best = s;
  }
  return best;
}

/** ระยะดูดเข้าช่อง: ถ้าแตะห่างจากช่องว่างไม่เกินนี้ กลีบจะเข้าที่พอดี */
export const SNAP_RAD = (8 * Math.PI) / 180;

/** มุมที่จะกลัดจริงเมื่อเด็กแตะที่มุม a: ดูดเข้าช่องถ้าใกล้พอ ไม่อย่างนั้นวางตามที่แตะ */
export function placementAngle(a: number, placed: readonly number[], count = PETAL_COUNT): number {
  const slot = nearestFreeSlot(a, placed, count);
  return slot !== null && angleGap(a, slot) <= SNAP_RAD ? slot : wrapAngle(a);
}

/**
 * ความสมมาตร 0–100: วัดว่าแต่ละกลีบคลาดจากช่องอุดมคติ (นับจากกลีบแรก) เท่าไร
 * คลาดครึ่งช่องคือแย่สุด (0) ตรงทุกกลีบคือ 100 · มีกลีบเดียวถือว่า 100
 */
export function symmetryScore(placed: readonly number[], count = PETAL_COUNT): number {
  if (placed.length <= 1) return 100;
  const step = TAU / count;
  const half = step / 2;
  let err = 0;
  for (const p of placed.slice(1)) {
    const rel = wrapAngle(p - placed[0]);
    const k = Math.round(rel / step);
    err += Math.min(half, Math.abs(rel - k * step));
  }
  const mean = err / (placed.length - 1);
  return Math.round(100 * (1 - mean / half));
}

// ── หลายชั้นกลีบ ────────────────────────────────────────────────────────────
// ทุกชั้นยึดกลีบแรกของชั้นล่างสุดเป็นหลัก ชั้นบนเลื่อนช่องได้ (offset 0.5 = สลับฟันปลา)

/** ช่องทั้งหมดของชั้นหนึ่ง นับจากมุมหลัก anchor */
export function ringSlots(anchor: number, count: number, offset = 0): number[] {
  const step = TAU / count;
  return Array.from({ length: count }, (_, i) => wrapAngle(anchor + (i + offset) * step));
}

/** ดูดมุม a เข้าช่องว่างที่ใกล้ที่สุดในชั้น ถ้าใกล้พอ (slots ว่าง = ยังไม่มีหลัก วางตามที่แตะ) */
export function snapTo(a: number, slots: readonly number[], taken: readonly number[]): number {
  if (slots.length === 0) return wrapAngle(a);
  const half = Math.PI / slots.length;
  let best: number | null = null;
  for (const s of slots) {
    if (taken.some((p) => angleGap(p, s) < half * 0.5)) continue;
    if (best === null || angleGap(a, s) < angleGap(a, best)) best = s;
  }
  return best !== null && angleGap(a, best) <= SNAP_RAD ? best : wrapAngle(a);
}

/** ผลรวมความคลาด (เรเดียน, เพดานครึ่งช่อง) ของกลีบในชั้นเทียบกับช่องที่ใกล้ที่สุด */
export function ringError(placed: readonly number[], slots: readonly number[]): number {
  if (slots.length === 0) return 0;
  const half = Math.PI / slots.length;
  return placed.reduce((sum, p) => sum + Math.min(half, Math.min(...slots.map((s) => angleGap(p, s)))), 0);
}
