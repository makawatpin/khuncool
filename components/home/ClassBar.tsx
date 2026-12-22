"use client";

import { useState } from "react";
import ClassroomRosterPicker from "@/components/ClassroomRosterPicker";
import { setAllToolNames } from "@/lib/classrooms/toolNames";
import type { ClassroomRoster } from "@/lib/classrooms/types";

/** The teacher's class, for those who saved one; new visitors see nothing.
 *  Choosing a class here hands it to every name tool. */
export default function ClassBar() {
  const [active, setActive] = useState<ClassroomRoster | null>(null);

  return (
    <div
      className={
        active
          ? "mb-3 flex min-h-14 items-center gap-3 rounded-card-sm border border-[#C6C9FB] bg-white py-1.5 pl-3.5 pr-1.5 text-ink md:mb-3.5 md:pl-[18px]"
          : "hidden"
      }
    >
      <p className="m-0 flex min-w-0 flex-1 items-baseline gap-x-3">
        <span className="hidden flex-none text-[15px] text-ink-secondary md:inline">ห้องที่เลือก</span>
        <b className="min-w-0 truncate text-[18px] font-bold leading-tight">{active?.name}</b>
        <span className="flex-none text-[15px] text-ink-secondary">{active?.studentNames.length} คน</span>
      </p>
      {/* Mounted even while hidden: it is what reads the saved classes. */}
      <ClassroomRosterPicker
        onActive={setActive}
        onSelect={(roster) => setAllToolNames(roster.studentNames)}
        buttonLabel="เปลี่ยนห้อง"
        note="เกมเป็ด วงล้อ ปีนเขา และแบ่งกลุ่ม จะเปิดมาพร้อมรายชื่อห้องที่เลือก แทนรายชื่อที่ค้างอยู่"
        className="flex min-h-11 flex-none items-center rounded-[10px] border border-[#C6C9FB] bg-[#EFF0FE] px-3.5 text-[15px] font-semibold text-primary-hover hover:border-primary md:px-[18px]"
      />
    </div>
  );
}
