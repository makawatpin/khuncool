/** Pure helpers shared by every AR game. No React, no DOM, no MediaPipe import. */

/** One MediaPipe pose landmark, normalised to the camera image (0..1). */
export type Landmark = { x: number; y: number; visibility?: number };

export type CameraStatus = "idle" | "requesting" | "ready" | "denied" | "unavailable" | "insecure";

const TORSO = [11, 12, 23, 24]; // shoulders, hips
const MIN_VISIBILITY = 0.5;

/** Bounding box of the visible torso points, or null with fewer than two. */
export function torsoBox(landmarks: Landmark[]): { width: number; height: number; area: number } | null {
  const pts = TORSO.map((i) => landmarks[i]).filter((p) => p && (p.visibility ?? 1) >= MIN_VISIBILITY);
  if (pts.length < 2) return null;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return { width, height, area: width * height };
}

/** The person nearest the camera: the one with the largest torso. */
export function pickMainPose(poses: Landmark[][]): Landmark[] | null {
  let best: Landmark[] | null = null;
  let bestArea = -1;
  for (const p of poses) {
    const area = torsoBox(p)?.area ?? 0;
    if (area > bestArea) {
      best = p;
      bestArea = area;
    }
  }
  return best;
}

/** Maps a getUserMedia rejection to what the teacher is told. */
export function cameraErrorStatus(err: unknown): CameraStatus {
  const name = err && typeof err === "object" && "name" in err ? String((err as { name: unknown }).name) : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  return "unavailable";
}

export type CameraHint = "nobody" | "tooClose" | "ok";

/** Guidance for the camera check: is a student framed well enough to play? */
export function cameraHint(landmarks: Landmark[] | null): CameraHint {
  if (!landmarks) return "nobody";
  const box = torsoBox(landmarks);
  if (!box) return "nobody";
  const hipsVisible = [23, 24].some((i) => (landmarks[i]?.visibility ?? 1) >= MIN_VISIBILITY);
  if (!hipsVisible || box.height > 0.8) return "tooClose";
  return "ok";
}
