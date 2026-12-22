"use client";

import { useEffect, useState } from "react";
import { toIsoDate } from "@/lib/dailyCheck/days";

/**
 * Today's local date (YYYY-MM-DD), kept current while the page stays open:
 * checked every minute and whenever the tab comes back into view, so a tool
 * left open overnight (or a phone woken in the morning) moves to the new day.
 *
 * Pages built ahead of time carry the build day in their HTML. They pass it as
 * `builtOn` so the first render matches that HTML; the real date follows as
 * soon as the page is mounted.
 */
export function useToday(builtOn?: string): string {
  const [today, setToday] = useState(() => builtOn ?? toIsoDate(new Date()));
  useEffect(() => {
    const check = () => setToday(toIsoDate(new Date()));
    check();
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return today;
}

/**
 * The local hour (0–23), or null before hydration (the server has no clock
 * of the visitor's). Refreshed like useToday, so a page left open from the
 * afternoon into the evening follows the time of day.
 */
export function useHour(): number | null {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    const check = () => setHour(new Date().getHours());
    check();
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return hour;
}
