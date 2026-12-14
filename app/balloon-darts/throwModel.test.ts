import { describe, expect, it } from "vitest";
import { assist, isThrow, launchFor, positionAt, swipeFromSamples } from "./throwModel";
import { buildBoard, layoutBoard, parseItems, rollNumberItems } from "./board";

const PLANE = 0.4;

describe("throw from a swipe", () => {
  it("lands where the swipe says, exactly on the plane at time t", () => {
    const l = launchFor({ vx: 0.4, vy: 1.6 }, PLANE);
    const p = positionAt(l, l.t);
    expect(p.z).toBeCloseTo(PLANE, 6);
    expect(p.x).toBeCloseTo(l.land.x, 6);
    expect(p.y).toBeCloseTo(l.land.y, 6);
  });

  it("a harder flick lands higher and arrives sooner", () => {
    const soft = launchFor({ vx: 0, vy: 1 }, PLANE);
    const hard = launchFor({ vx: 0, vy: 2.5 }, PLANE);
    expect(hard.land.y).toBeGreaterThan(soft.land.y);
    expect(hard.t).toBeLessThan(soft.t);
  });

  it("a slanted flick drifts the same way", () => {
    expect(launchFor({ vx: 0.6, vy: 1.5 }, PLANE).land.x).toBeGreaterThan(0);
    expect(launchFor({ vx: -0.6, vy: 1.5 }, PLANE).land.x).toBeLessThan(0);
  });

  it("the arc rises then falls (a lob, not a laser)", () => {
    const l = launchFor({ vx: 0, vy: 1.6 }, PLANE);
    expect(l.vel.y).toBeGreaterThan(0);
    const mid = positionAt(l, l.t / 2).y;
    const straight = (l.start.y + l.land.y) / 2;
    expect(mid).toBeGreaterThan(straight);
  });

  it("downward, slow or sideways swipes are not throws", () => {
    expect(isThrow({ vx: 0, vy: -2 })).toBe(false);
    expect(isThrow({ vx: 0, vy: 0.2 })).toBe(false);
    expect(isThrow({ vx: 3, vy: 0.8 })).toBe(false);
    expect(isThrow({ vx: 0.3, vy: 1.2 })).toBe(true);
  });
});

describe("easy-mode assist", () => {
  const targets = [
    { x: -2, y: 2 },
    { x: 0.5, y: 2.1 },
  ];
  it("bends a near miss onto the nearest balloon", () => {
    const l = launchFor({ vx: 0.05, vy: 1.3 }, PLANE);
    const { launch, target } = assist(l, targets, 1.2);
    expect(target).toBe(1);
    const p = positionAt(launch, launch.t);
    expect(p.x).toBeCloseTo(0.5, 6);
    expect(p.y).toBeCloseTo(2.1, 6);
    expect(launch.t).toBeCloseTo(l.t, 6);
  });
  it("leaves a wild throw alone", () => {
    const l = launchFor({ vx: 1.5, vy: 1 }, PLANE);
    expect(assist(l, targets, 1.2).target).toBe(-1);
  });
});

describe("swipe sampling", () => {
  it("measures upward speed in canvas heights per second", () => {
    const s = swipeFromSamples(
      [
        { x: 100, y: 500, t: 0 },
        { x: 110, y: 400, t: 50 },
        { x: 120, y: 300, t: 100 },
      ],
      500,
    );
    expect(s.vy).toBeCloseTo(4, 5);
    expect(s.vx).toBeCloseTo(0.4, 5);
  });
});

describe("board", () => {
  it("parses one item per line and spots the gold star", () => {
    const items = parseItems("ขนม\n\n⭐ รางวัลใหญ่\n  ดินสอ ");
    expect(items).toEqual([
      { text: "ขนม", gold: false },
      { text: "รางวัลใหญ่", gold: true },
      { text: "ดินสอ", gold: false },
    ]);
  });

  it("fits every balloon on the board without overlap", () => {
    for (const n of [4, 7, 12, 20, 31, 40]) {
      const w = 6.6;
      const h = 3.6;
      const { slots, radius } = layoutBoard(n, w, h, 2.4);
      expect(slots).toHaveLength(n);
      for (const s of slots) {
        expect(Math.abs(s.x) + radius).toBeLessThanOrEqual(w / 2 + 1e-6);
        expect(Math.abs(s.y - 2.4) + radius * 1.2).toBeLessThanOrEqual(h / 2 + 1e-6);
      }
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++)
          expect(Math.hypot(slots[i].x - slots[j].x, slots[i].y - slots[j].y)).toBeGreaterThan(radius * 1.9);
    }
  });

  it("puts only starred items in gold and every item in some balloon", () => {
    const items = parseItems("⭐ ใหญ่\nก\nข\nค\nง");
    const { balloons } = buildBoard(items, 6, 3.5, 2.4, () => 0.3);
    expect(balloons.map((b) => b.item.text).sort()).toEqual(["ก", "ข", "ค", "ง", "ใหญ่"].sort());
    for (const b of balloons) expect(b.color === "#FFC83A").toBe(b.item.gold);
  });

  it("builds roll numbers, capped at the board size", () => {
    expect(rollNumberItems(1, 5).map((i) => i.text)).toEqual(["เลขที่ 1", "เลขที่ 2", "เลขที่ 3", "เลขที่ 4", "เลขที่ 5"]);
    expect(rollNumberItems(1, 99)).toHaveLength(40);
  });
});
