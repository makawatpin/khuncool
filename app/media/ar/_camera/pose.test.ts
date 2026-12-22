import { describe, expect, it } from "vitest";
import { cameraErrorStatus, cameraHint, pickMainPose, torsoBox, type Landmark } from "./pose";

/** A pose whose torso spans x0..x1 and y0..y1. */
function pose(x0: number, x1: number, y0: number, y1: number): Landmark[] {
  const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  p[11] = { x: x0, y: y0, visibility: 1 };
  p[12] = { x: x1, y: y0, visibility: 1 };
  p[23] = { x: x0, y: y1, visibility: 1 };
  p[24] = { x: x1, y: y1, visibility: 1 };
  return p;
}

describe("pickMainPose", () => {
  it("picks largest torso", () => {
    const near = pose(0.4, 0.6, 0.3, 0.7);
    const far = pose(0.1, 0.15, 0.4, 0.5);
    expect(pickMainPose([far, near])).toBe(near);
  });
  it("null on empty", () => expect(pickMainPose([])).toBeNull());
});

describe("torsoBox", () => {
  it("measures the torso", () => {
    const box = torsoBox(pose(0.4, 0.6, 0.3, 0.7))!;
    expect(box.width).toBeCloseTo(0.2);
    expect(box.height).toBeCloseTo(0.4);
  });
  it("null without visible torso", () => expect(torsoBox(pose(0, 0, 0, 0).map((p) => ({ ...p, visibility: 0 })))).toBeNull());
});

describe("cameraErrorStatus", () => {
  const err = (name: string) => Object.assign(new Error(name), { name });
  it("permission errors are denied", () => {
    expect(cameraErrorStatus(err("NotAllowedError"))).toBe("denied");
    expect(cameraErrorStatus(err("SecurityError"))).toBe("denied");
  });
  it("missing device is unavailable", () => {
    expect(cameraErrorStatus(err("NotFoundError"))).toBe("unavailable");
    expect(cameraErrorStatus(err("OverconstrainedError"))).toBe("unavailable");
  });
  it("anything else is unavailable", () => expect(cameraErrorStatus("weird")).toBe("unavailable"));
});

describe("cameraHint", () => {
  it("nobody without landmarks", () => expect(cameraHint(null)).toBe("nobody"));
  it("ok for a torso in frame", () => expect(cameraHint(pose(0.4, 0.6, 0.3, 0.6))).toBe("ok"));
  it("tooClose when torso fills the frame", () => expect(cameraHint(pose(0.2, 0.8, 0.05, 0.9))).toBe("tooClose"));
  it("tooClose when hips are out of frame", () => {
    const p = pose(0.3, 0.7, 0.5, 0.95);
    p[23] = { ...p[23], visibility: 0.1 };
    p[24] = { ...p[24], visibility: 0.1 };
    expect(cameraHint(p)).toBe("tooClose");
  });
});
