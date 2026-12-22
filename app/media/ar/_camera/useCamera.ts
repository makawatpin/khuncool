"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cameraBlockedByPolicy, cameraErrorStatus, type CameraStatus } from "./pose";

const RELOAD_FLAG = "kc-ar-camera-policy-reload";

/**
 * Front camera for AR games. Frames go only to the <video> element and the
 * on-device pose model; nothing is uploaded or recorded. Every track is
 * stopped when the game unmounts or calls stop().
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(false);
  const [status, setStatus] = useState<CameraStatus>("idle");

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("idle");
  }, []);

  const start = useCallback(async () => {
    if (!window.isSecureContext) {
      setStatus("insecure");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      return;
    }
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      // The teacher may have left while the permission prompt was open.
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      setStatus("ready");
    } catch (err) {
      setStatus(cameraErrorStatus(err));
    }
  }, []);

  /** Callback ref for the game's <video>; re-attaches a running stream after a remount. */
  const attachVideo = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    setVideo(el);
    if (el && streamRef.current && el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Chrome fixes Permissions-Policy per loaded document: arriving by an in-site
  // link from a page with camera=() keeps the camera blocked. Reload once so
  // this page's own camera=(self) header applies. The flag prevents a loop if
  // the header is ever missing.
  useEffect(() => {
    if (!cameraBlockedByPolicy(document as Parameters<typeof cameraBlockedByPolicy>[0])) {
      sessionStorage.removeItem(RELOAD_FLAG);
      return;
    }
    if (sessionStorage.getItem(RELOAD_FLAG)) return;
    sessionStorage.setItem(RELOAD_FLAG, "1");
    window.location.reload();
  }, []);

  return { video, attachVideo, status, start, stop };
}
