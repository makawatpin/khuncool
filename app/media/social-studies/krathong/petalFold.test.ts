import { describe, expect, it } from "vitest";
import {
  PETAL_COUNT,
  STRIP_H,
  STRIP_W,
  angleGap,
  foldPoint,
  petalPoint,
  placementAngle,
  symmetryScore,
} from "./petalFold";

const STEP = (Math.PI * 2) / PETAL_COUNT;

describe("foldPoint", () => {
  it("leaves points on the other side of the crease alone", () => {
    expect(foldPoint(0.1, 0.2, "left", 1)).toBeNull();
    expect(foldPoint(-0.1, 0.2, "right", 1)).toBeNull();
  });

  it("flattens the corner behind the leaf, mirrored across the 45° crease", () => {
    // มุมซ้ายบน (-W/2, H) พับราบแล้วควรไปอยู่บนเส้นกลาง ต่ำลงมา W/2
    const p = foldPoint(-STRIP_W / 2, STRIP_H, "left", 1)!;
    expect(p[0]).toBeCloseTo(0, 1);
    expect(p[1]).toBeCloseTo(STRIP_H - STRIP_W / 2, 1);
    expect(p[2]).toBeLessThan(0);
  });

  it("does not stretch the leaf: crease-to-corner distance survives the fold", () => {
    const flat = Math.hypot(-STRIP_W / 2 - 0, STRIP_H - STRIP_H) * Math.SQRT1_2;
    const p = foldPoint(-STRIP_W / 2, STRIP_H, "left", 0.5)!;
    // ครึ่งทาง: มุมตั้งฉากกับใบ ระยะจากแนวพับยังเท่าเดิม (บวกส่วนโค้งเล็กน้อย)
    expect(Math.abs(p[2])).toBeGreaterThan(flat * 0.9);
  });

  it("gives a petal whose tip is the top of the strip", () => {
    const tip = petalPoint(0, STRIP_H, 1, 1, 0);
    expect(tip).toEqual([0, STRIP_H, 0]);
  });
});

describe("placement", () => {
  it("snaps a near tap into the ideal slot", () => {
    const a = placementAngle(STEP + 0.05, [0]);
    expect(a).toBeCloseTo(STEP);
  });

  it("keeps a far tap where it was put", () => {
    const a = placementAngle(STEP + 0.3, [0]);
    expect(a).toBeCloseTo(STEP + 0.3);
  });

  it("does not snap into a slot that already has a petal", () => {
    const a = placementAngle(STEP + 0.02, [0, STEP]);
    expect(angleGap(a, STEP)).toBeGreaterThan(0.01);
  });
});

describe("symmetryScore", () => {
  it("is perfect for evenly spaced petals", () => {
    expect(symmetryScore([0, STEP, 2 * STEP, 5 * STEP])).toBe(100);
  });

  it("drops when petals drift off their slots", () => {
    expect(symmetryScore([0, STEP + STEP / 4])).toBe(50);
    expect(symmetryScore([0, STEP + STEP / 2])).toBe(0);
  });
});

describe("multi-row rings", () => {
  it("staggers an offset row half a slot from the anchor", async () => {
    const { ringSlots } = await import("./petalFold");
    const slots = ringSlots(0, 8, 0.5);
    expect(slots[0]).toBeCloseTo(Math.PI / 8);
  });

  it("snaps only into free slots, and leaves the first petal free", async () => {
    const { ringSlots, snapTo } = await import("./petalFold");
    expect(snapTo(1.234, [], [])).toBeCloseTo(1.234);
    const slots = ringSlots(0, 8, 0.5);
    expect(snapTo(Math.PI / 8 + 0.05, slots, [])).toBeCloseTo(Math.PI / 8);
    expect(snapTo(Math.PI / 8 + 0.05, slots, [Math.PI / 8])).toBeCloseTo(Math.PI / 8 + 0.05);
  });

  it("measures drift against the nearest slot", async () => {
    const { ringSlots, ringError } = await import("./petalFold");
    const slots = ringSlots(0, 8);
    expect(ringError([0, Math.PI / 4], slots)).toBeCloseTo(0);
    expect(ringError([0.1], slots)).toBeCloseTo(0.1);
  });
});
