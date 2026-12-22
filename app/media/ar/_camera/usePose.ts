"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cameraHint, pickMainPose, poseCenterX, type CameraHint, type Landmark } from "./pose";
import { createPoseStore, type PoseStore } from "./poseStore";

const WASM_BASE = "/mediapipe/wasm";
const MODEL = "/mediapipe/pose_landmarker_lite.task";
/** ~15 detections a second is plenty for "which side" and spares slow school PCs. */
const MIN_INTERVAL_MS = 66;

type PoseLandmarkerLike = {
  detectForVideo(video: HTMLVideoElement, timestamp: number): { landmarks: Landmark[][] };
  close(): void;
};

/**
 * Runs MediaPipe Pose Landmarker (lite) on the device against `video`. Frames
 * go into a store, not React state, so the game does not re-render 15 times
 * a second; components subscribe to what they need. The wasm and model are
 * served by this site (see scripts/copy-mediapipe.mjs).
 */
export function usePose(video: HTMLVideoElement | null, enabled: boolean) {
  const [store] = useState(createPoseStore);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !video) return;
    let cancelled = false;
    let raf = 0;
    let last = 0;
    let previousX: number | null = null;
    let landmarker: PoseLandmarkerLike | null = null;

    const fail = (err: unknown) => {
      cancelAnimationFrame(raf);
      store.set(null);
      if (!cancelled) setError(err instanceof Error ? err.message : String(err));
    };

    (async () => {
      try {
        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
        const create = (delegate: "GPU" | "CPU") =>
          PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL, delegate },
            runningMode: "VIDEO",
            numPoses: 2,
          });
        landmarker = (await create("GPU").catch(() => create("CPU"))) as unknown as PoseLandmarkerLike;
        if (cancelled) {
          landmarker.close();
          return;
        }
        setError(null);
        setReady(true);
        const loop = (now: number) => {
          raf = requestAnimationFrame(loop);
          if (now - last < MIN_INTERVAL_MS || video.readyState < 2 || !landmarker) return;
          last = now;
          // A lost GPU context or a bad frame throws here every frame; stop and say so.
          try {
            const result = landmarker.detectForVideo(video, now);
            const main = pickMainPose(result.landmarks, previousX);
            previousX = poseCenterX(main);
            store.set(main);
          } catch (err) {
            fail(err);
          }
        };
        raf = requestAnimationFrame(loop);
      } catch (err) {
        fail(err);
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      landmarker?.close();
      store.set(null);
      setReady(false);
    };
  }, [video, enabled, store]);

  return { store, ready, error };
}

/** "Is someone framed well?" for the camera check; re-renders only when the hint changes. */
export function useCameraHint(store: PoseStore): CameraHint {
  return useSyncExternalStore(
    store.subscribe,
    () => cameraHint(store.get()),
    () => "nobody",
  );
}
