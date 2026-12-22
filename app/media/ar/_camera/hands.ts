/** Where the student's hands are on screen. Pure: no React, no DOM. */
import type { Landmark } from "./pose";

/** Pixel size of a box (the stage, or the camera image). */
export type Size = { w: number; h: number };
/** A point on the stage, 0..1 from its top left corner. */
export type StagePoint = { x: number; y: number };

const ARMS = [
  { elbow: 13, wrist: 15, index: 19 },
  { elbow: 14, wrist: 16, index: 20 },
];
const MIN_VISIBILITY = 0.5;
/** Forearm pointing down more steeply than this (dy / length) is an arm at rest. */
const RESTING_SLOPE = 0.75;

const seen = (p: Landmark | undefined): p is Landmark => Boolean(p && (p.visibility ?? 1) >= MIN_VISIBILITY);

/**
 * Camera image point → stage point. The video is mirrored and fills the stage
 * with object-fit: cover, so whichever dimension overflows is cropped evenly.
 */
export function imageToStage(p: { x: number; y: number }, image: Size, stage: Size): StagePoint {
  const scale = Math.max(stage.w / image.w, stage.h / image.h);
  const w = image.w * scale;
  const h = image.h * scale;
  return {
    x: 1 - (p.x * w - (w - stage.w) / 2) / stage.w,
    y: (p.y * h - (h - stage.h) / 2) / stage.h,
  };
}

/** Raised hands only: arms hanging at the sides must not touch things rising from below. */
export function raisedHands(landmarks: Landmark[] | null, image: Size, stage: Size): StagePoint[] {
  if (!landmarks || !image.w || !image.h || !stage.w || !stage.h) return [];
  const out: StagePoint[] = [];
  for (const arm of ARMS) {
    const wrist = landmarks[arm.wrist];
    if (!seen(wrist)) continue;
    const elbow = landmarks[arm.elbow];
    if (seen(elbow)) {
      const dx = (wrist.x - elbow.x) * image.w;
      const dy = (wrist.y - elbow.y) * image.h;
      if (dy > RESTING_SLOPE * Math.hypot(dx, dy)) continue;
    }
    const index = landmarks[arm.index];
    out.push(imageToStage(seen(index) ? index : wrist, image, stage));
  }
  return out;
}
