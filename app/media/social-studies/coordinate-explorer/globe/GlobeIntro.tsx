"use client";

/*
 * Wraps the three.js intro. When it finishes it fades out over the SVG map
 * (already framed on the same bounds) and hands the turn to the first team.
 * With reduced motion, no WebGL, or a device too slow to animate smoothly,
 * it draws nothing and the mission card waits for a tap instead.
 */

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/app/gift-exchange/fx";
import type { Bounds, LonLat } from "../geo";
import { startIntro } from "./scene";
import styles from "./GlobeIntro.module.css";

const FADE_MS = 320;

export default function GlobeIntro({ land, view, onDone }: { land: LonLat[][]; view: Bounds; onDone(): void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Client-only (loaded with ssr:false), so reading the media query here is safe.
  const [state, setState] = useState<"run" | "fade" | "off">(() => (reducedMotion() ? "off" : "run"));

  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current;
    if (!box || !canvas || land.length === 0) return;
    let fadeTimer = 0;
    const handle = startIntro(canvas, {
      land,
      view,
      width: box.clientWidth,
      height: box.clientHeight,
      onEnd(ok) {
        setState(ok ? "fade" : "off");
        if (ok) fadeTimer = window.setTimeout(onDone, FADE_MS);
      },
    });
    const ro = new ResizeObserver(([e]) => handle.resize(e.contentRect.width, e.contentRect.height));
    ro.observe(box);
    return () => {
      window.clearTimeout(fadeTimer);
      ro.disconnect();
      handle.dispose();
    };
    // The intro runs once per round; the parent remounts it per round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land]);

  if (state === "off") return null;
  return (
    <div ref={boxRef} className={`${styles.box} ${state === "fade" ? styles.fade : ""}`} onClick={onDone} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
