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

/** Body size for "who is nearest": the larger torso side, so a student whose hips are cut off still counts. */
function torsoSize(p: Landmark[]): number {
  const box = torsoBox(p);
  return box ? Math.max(box.width, box.height) : 0;
}

function torsoCenterX(p: Landmark[]): number | null {
  const pts = TORSO.map((i) => p[i]).filter((q) => q && (q.visibility ?? 1) >= MIN_VISIBILITY);
  return pts.length ? pts.reduce((sum, q) => sum + q.x, 0) / pts.length : null;
}

/** Another body must be this much bigger to take over from the one being tracked. */
const SWITCH_RATIO = 1.5;

/**
 * The student playing. Without history: the biggest body. With last frame's
 * torso x (image space): stay with the body nearest it, unless another is
 * clearly bigger (a friend walking past behind does not steal the turn).
 */
export function pickMainPose(poses: Landmark[][], previousX: number | null = null): Landmark[] | null {
  if (poses.length === 0) return null;
  const biggest = poses.reduce((best, p) => (torsoSize(p) > torsoSize(best) ? p : best));
  if (previousX === null) return biggest;
  let nearest: Landmark[] | null = null;
  let nearestDist = Infinity;
  for (const p of poses) {
    const x = torsoCenterX(p);
    if (x === null) continue;
    const d = Math.abs(x - previousX);
    if (d < nearestDist) {
      nearest = p;
      nearestDist = d;
    }
  }
  if (!nearest) return biggest;
  return torsoSize(biggest) > torsoSize(nearest) * SWITCH_RATIO ? biggest : nearest;
}

/** Image-space torso centre of the chosen pose, fed back as `previousX`. */
export function poseCenterX(p: Landmark[] | null): number | null {
  return p ? torsoCenterX(p) : null;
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

type PolicyApi = { allowsFeature?: (feature: string) => boolean };

/**
 * True when this document's Permissions-Policy denies the camera. Chrome
 * fixes the policy when a document loads, so arriving at an AR game by an
 * in-site link from a page sent with camera=() keeps camera blocked.
 */
export function cameraBlockedByPolicy(doc: { permissionsPolicy?: PolicyApi; featurePolicy?: PolicyApi }): boolean {
  const api = doc.permissionsPolicy ?? doc.featurePolicy;
  return typeof api?.allowsFeature === "function" ? !api.allowsFeature("camera") : false;
}
