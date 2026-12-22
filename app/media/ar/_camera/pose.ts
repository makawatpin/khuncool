/** Pure helpers shared by every AR game. No React, no DOM, no MediaPipe import. */

/** One MediaPipe pose landmark, normalised to the camera image (0..1). */
export type Landmark = { x: number; y: number; visibility?: number };
