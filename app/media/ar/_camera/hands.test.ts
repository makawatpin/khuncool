import { describe, expect, it } from "vitest";
import { imageToStage, raisedHands } from "./hands";
import type { Landmark } from "./pose";

const image = { w: 640, h: 480 };
const wide = { w: 1280, h: 720 };

function body(points: Record<number, [number, number, number?]>): Landmark[] {
  const out: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const [i, [x, y, visibility = 1]] of Object.entries(points)) out[Number(i)] = { x, y, visibility };
  return out;
}

describe("imageToStage", () => {
  it("mirrors x and keeps the centre", () => {
    expect(imageToStage({ x: 0.5, y: 0.5 }, image, wide)).toEqual({ x: 0.5, y: 0.5 });
    expect(imageToStage({ x: 0.25, y: 0.5 }, image, wide).x).toBeCloseTo(0.75);
  });
  it("accounts for the top and bottom cropped off a 4:3 image on a 16:9 stage", () => {
    // 640x480 covers 1280x720 as 1280x960: 120px cut at the top, so y=0.125 is the top edge.
    expect(imageToStage({ x: 0.5, y: 0.125 }, image, wide).y).toBeCloseTo(0);
    expect(imageToStage({ x: 0.5, y: 0.875 }, image, wide).y).toBeCloseTo(1);
  });
  it("accounts for cropped sides on a portrait stage", () => {
    const tall = { w: 360, h: 640 };
    // Shown 853px wide: the left stage edge is (853-360)/2 px into the image, mirrored.
    expect(imageToStage({ x: 246.667 / 853.333, y: 0.5 }, image, tall).x).toBeCloseTo(1, 2);
  });
});

describe("raisedHands", () => {
  it("uses the index finger when seen, else the wrist", () => {
    const raised = body({ 13: [0.6, 0.6], 15: [0.7, 0.4], 19: [0.72, 0.35], 14: [0.4, 0.6], 16: [0.3, 0.4] });
    const hands = raisedHands(raised, image, wide);
    expect(hands).toHaveLength(2);
    expect(hands[0].x).toBeCloseTo(0.28);
    expect(hands[1].x).toBeCloseTo(0.7);
  });
  it("ignores an arm hanging down but keeps one held out sideways", () => {
    expect(raisedHands(body({ 13: [0.6, 0.5], 15: [0.61, 0.7] }), image, wide)).toEqual([]);
    expect(raisedHands(body({ 13: [0.6, 0.5], 15: [0.75, 0.52] }), image, wide)).toHaveLength(1);
  });
  it("is empty with no body, unseen hands or an unsized video", () => {
    expect(raisedHands(null, image, wide)).toEqual([]);
    expect(raisedHands(body({}), image, wide)).toEqual([]);
    expect(raisedHands(body({ 15: [0.5, 0.2] }), { w: 0, h: 0 }, wide)).toEqual([]);
  });
});
