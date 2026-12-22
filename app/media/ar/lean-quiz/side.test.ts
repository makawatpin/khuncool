import { describe, expect, it } from "vitest";
import { bodyScreenX, classifySide, effectiveSide, trackSide } from "./side";

const lm = (x: number, visibility = 0.9) => Array.from({ length: 33 }, () => ({ x, y: 0.5, visibility }));

describe("bodyScreenX", () => {
  it("mirrors image x", () => expect(bodyScreenX(lm(0.2))).toBeCloseTo(0.8));
  it("null when torso not visible", () => expect(bodyScreenX(lm(0.2, 0.1))).toBeNull());
  it("null without landmarks", () => expect(bodyScreenX(null)).toBeNull());
  it("uses only visible torso points", () => {
    const points = lm(0.9, 0.1);
    points[11] = { x: 0.2, y: 0.4, visibility: 0.9 };
    points[23] = { x: 0.4, y: 0.6, visibility: 0.9 };
    expect(bodyScreenX(points)).toBeCloseTo(0.7);
  });
});

describe("classifySide", () => {
  it("null x is none", () => expect(classifySide(null, "left")).toBe("none"));
  it("left of band", () => expect(classifySide(0.3, "center")).toBe("left"));
  it("right of band", () => expect(classifySide(0.7, "center")).toBe("right"));
  it("inside band from center", () => expect(classifySide(0.5, "center")).toBe("center"));
  it("stays left inside hysteresis margin", () => expect(classifySide(0.47, "left")).toBe("left"));
  it("leaves left past margin", () => expect(classifySide(0.49, "left")).toBe("center"));
  it("stays right inside margin", () => expect(classifySide(0.53, "right")).toBe("right"));
  it("jumps straight across from left to right", () => expect(classifySide(0.8, "left")).toBe("right"));
});

describe("trackSide", () => {
  const start = { side: "none" as const, lastSeen: 0 };
  it("classifies when the body is seen", () => {
    expect(trackSide(start, 0.3, 100)).toEqual({ side: "left", lastSeen: 100 });
  });
  it("holds the side through a short dropout", () => {
    const seen = trackSide(start, 0.3, 100);
    expect(trackSide(seen, null, 350).side).toBe("left");
  });
  it("keeps hysteresis after a dropout", () => {
    let s = trackSide(start, 0.3, 100);
    s = trackSide(s, null, 200);
    expect(trackSide(s, 0.46, 300).side).toBe("left");
  });
  it("gives up after the hold window", () => {
    const seen = trackSide(start, 0.3, 100);
    expect(trackSide(seen, null, 100 + 301).side).toBe("none");
  });
});

describe("effectiveSide", () => {
  it("camera decides without a manual pick", () => expect(effectiveSide(null, "left")).toBe("left"));
  it("manual pick wins while the student stays where they were", () =>
    expect(effectiveSide({ side: "right", liveAtPick: "left" }, "left")).toBe("right"));
  it("manual pick wins without a camera", () =>
    expect(effectiveSide({ side: "left", liveAtPick: "none" }, "none")).toBe("left"));
  it("camera takes over again once the student moves", () =>
    expect(effectiveSide({ side: "right", liveAtPick: "left" }, "center")).toBe("center"));
});
