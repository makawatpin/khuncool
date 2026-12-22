"use client";

import { useEffect, useState } from "react";

/**
 * The server's time in ms, ticking while `active`. `offset` comes from
 * clockOffset; the device's own clock is never shown to anyone.
 */
export function useServerNow(offset: number, active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 200);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active]);
  return now + offset;
}
