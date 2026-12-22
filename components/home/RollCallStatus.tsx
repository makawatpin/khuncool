"use client";

import { useEffect, useState } from "react";
import { ATTENDANCE_LS_KEY, rollCallToday } from "@/lib/attendanceToday";
import { toIsoDate } from "@/lib/dailyCheck/days";

/** One line under "เช็กชื่อ": whether today is done, for teachers who use it. */
export default function RollCallStatus({ fallback }: { fallback: string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const s = rollCallToday(window.localStorage.getItem(ATTENDANCE_LS_KEY), toIsoDate(new Date()));
        if (!s) return;
        const status = s.marked === 0 ? "วันนี้ยังไม่ได้เช็ก" : s.marked < s.total ? `เช็กแล้ว ${s.marked}/${s.total} คน` : "วันนี้เช็กครบแล้ว";
        setText(s.room ? `${s.room} ${status}` : status);
      } catch {
        /* storage blocked: keep the plain line */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  return <>{text ?? fallback}</>;
}
