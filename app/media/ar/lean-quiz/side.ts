/** Which half of the screen a student stands in. Pure: no React, no DOM. */
import type { Landmark } from "../_camera/pose";

export type Side = "left" | "right" | "center" | "none";

/** The middle 10% of the screen belongs to neither answer. */
const CENTER_LOW = 0.45;
const CENTER_HIGH = 0.55;
/** Once on a side, the student must cross this far into the band to leave it. */
const HYSTERESIS = 0.03;
const TORSO = [11, 12, 23, 24]; // shoulders, hips
const MIN_VISIBILITY = 0.5;

/**
 * Horizontal centre of the torso in screen space. The video is shown as a
 * mirror, so image x is flipped: left on screen is the student's left as they
 * face the projector.
 */
export function bodyScreenX(landmarks: Landmark[] | null): number | null {
  if (!landmarks) return null;
  const xs = TORSO.map((i) => landmarks[i])
    .filter((p) => p && (p.visibility ?? 1) >= MIN_VISIBILITY)
    .map((p) => p.x);
  if (xs.length < 2) return null;
  return 1 - xs.reduce((sum, x) => sum + x, 0) / xs.length;
}

export function classifySide(screenX: number | null, previous: Side): Side {
  if (screenX === null) return "none";
  const leftEdge = previous === "left" ? CENTER_LOW + HYSTERESIS : CENTER_LOW;
  const rightEdge = previous === "right" ? CENTER_HIGH - HYSTERESIS : CENTER_HIGH;
  if (screenX < leftEdge) return "left";
  if (screenX > rightEdge) return "right";
  return "center";
}

/** A lost frame or two (visibility dip) must not drop a student off their side. */
const DROPOUT_HOLD_MS = 300;

export type SideTrack = { side: Side; lastSeen: number };

/** Per-frame side tracking: hysteresis plus a short hold through dropouts. */
export function trackSide(prev: SideTrack, screenX: number | null, now: number): SideTrack {
  if (screenX === null) {
    return now - prev.lastSeen <= DROPOUT_HOLD_MS ? prev : { side: "none", lastSeen: prev.lastSeen };
  }
  return { side: classifySide(screenX, prev.side), lastSeen: now };
}

/** The teacher's ←/→ pick, and what the camera saw when it was made. */
export type ManualPick = { side: "left" | "right"; liveAtPick: Side };

/**
 * The side that counts. A manual pick overrides the camera until the student
 * visibly moves (the camera's side changes), then the camera decides again.
 */
export function effectiveSide(manual: ManualPick | null, live: Side): Side {
  if (manual && live === manual.liveAtPick) return manual.side;
  return live;
}
