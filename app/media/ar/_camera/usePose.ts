"use client";

import { useEffect, useState } from "react";
import { pickMainPose, poseCenterX, type Landmark } from "./pose";

const WASM_BASE = "/mediapipe/wasm";
const MODEL = "/mediapipe/pose_landmarker_lite.task";
/** ~15 detections a second is plenty for "which side" and spares slow school PCs. */
const MIN_INTERVAL_MS = 66;

type PoseLandmarkerLike = {
  detectForVideo(video: HTMLVideoElement, timestamp: number): { landmarks: Landmark[][] };
  close(): void;
};

/**
 * Runs MediaPipe Pose Landmarker (lite) on the device against `video` and
 * returns the landmarks of the person nearest the camera. The wasm and model
 * are served by this site (see scripts/copy-mediapipe.mjs).
 */
export function usePose(video: HTMLVideoElement | null, enabled: boolean) {
  const [landmarks, setLandmarks] = useState<Landmark[] | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !video) return;
    let cancelled = false;
    let raf = 0;
    let last = 0;
    let previousX: number | null = null;
    let landmarker: PoseLandmarkerLike | null = null;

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
        setReady(true);
        const loop = (now: number) => {
          raf = requestAnimationFrame(loop);
          if (now - last < MIN_INTERVAL_MS || video.readyState < 2 || !landmarker) return;
          last = now;
          const result = landmarker.detectForVideo(video, now);
          const main = pickMainPose(result.landmarks, previousX);
          previousX = poseCenterX(main);
          setLandmarks(main);
        };
        raf = requestAnimationFrame(loop);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      landmarker?.close();
      setReady(false);
      setLandmarks(null);
    };
  }, [video, enabled]);

  return { landmarks, ready, error };
}
