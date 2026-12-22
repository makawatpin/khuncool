"use client";

import { useEffect, useState } from "react";
import { hostApi } from "@/lib/live/client/api";
import type { SeatStatus } from "@/lib/live/capacity";
import styles from "./Live.module.css";

const EVERY_MS = 15_000;

/** Whether the shared system has room for this class right now. Null while unknown. */
export function useSeatStatus(seats: number, active: boolean): SeatStatus | null {
  const [result, setResult] = useState<{ seats: number; status: SeatStatus } | null>(null);
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    const load = async () => {
      try {
        const status = await hostApi.capacity(seats);
        if (!stopped) setResult({ seats, status });
      } catch {
        if (!stopped) setResult(null);
      }
    };
    // The short wait skips the numbers a teacher passes through while typing.
    const first = window.setTimeout(load, 300);
    const timer = window.setInterval(load, EVERY_MS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [seats, active]);
  return result?.seats === seats ? result.status : null;
}

const TEXT = {
  free: () => "🟢 ว่าง เปิดห้องได้",
  tight: (left: number) => `🟡 ใกล้เต็ม เหลือ ${left} เครื่อง ยังเปิดห้องนี้ได้`,
  full: (left: number) => `🔴 ที่ไม่พอ เหลือ ${left} เครื่อง ลองใหม่อีกสักครู่`,
};

export default function SeatBadge({ status }: { status: SeatStatus | null }) {
  return (
    <p className={styles.seatBadge} data-level={status?.level} role="status">
      {status ? TEXT[status.level](status.left) : "กำลังดูว่าระบบว่างไหม…"}
    </p>
  );
}
