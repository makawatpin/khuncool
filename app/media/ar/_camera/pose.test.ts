import { describe, expect, it } from "vitest";
import { cameraBlockedByPolicy, cameraErrorStatus, cameraHint, pickMainPose, torsoBox, type Landmark } from "./pose";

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

describe("pickMainPose tracking", () => {
  it("sticks with the student near last frame's x when sizes are similar", () => {
    const student = pose(0.6, 0.75, 0.3, 0.65);
    const friend = pose(0.2, 0.36, 0.3, 0.66); // slightly bigger
    expect(pickMainPose([friend, student], 0.67)).toBe(student);
  });
  it("switches when another body is clearly bigger", () => {
    const small = pose(0.6, 0.65, 0.4, 0.5);
    const big = pose(0.2, 0.45, 0.2, 0.8);
    expect(pickMainPose([small, big], 0.62)).toBe(big);
  });
  it("a close student with hips out of frame still beats a small friend behind", () => {
    const close = pose(0.3, 0.7, 0.6, 0.95);
    close[23] = { ...close[23], visibility: 0.1 };
    close[24] = { ...close[24], visibility: 0.1 };
    const behind = pose(0.8, 0.85, 0.4, 0.5);
    expect(pickMainPose([behind, close])).toBe(close);
  });
});

describe("cameraBlockedByPolicy", () => {
  it("true when the document policy denies camera", () =>
    expect(cameraBlockedByPolicy({ featurePolicy: { allowsFeature: () => false } })).toBe(true));
  it("false when allowed", () =>
    expect(cameraBlockedByPolicy({ permissionsPolicy: { allowsFeature: () => true } })).toBe(false));
  it("false when the browser has no policy API", () => expect(cameraBlockedByPolicy({})).toBe(false));
});
