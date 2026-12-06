"use client";

import { useCallback } from "react";
import { getXlsx } from "@/lib/excel/getXlsx";
import { fromIsoDate, isWeekend, monthDays, shiftMonth } from "@/lib/dailyCheck/days";
import { PRINT_BLOCKED_MESSAGE } from "@/lib/printBlocked";
import type { ReportHeaderSettings } from "@/lib/reportHeader";
import type { Txn } from "@/lib/savings";
import { cellText, monthLabel, monthSavings, printSavingsMonth } from "@/lib/savingsMonth";

const WEEKDAY = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

type Props = {
  students: string[];
  txns: Txn[];
  room: string;
  month: string;
  today: string;
  reportHeader: ReportHeaderSettings;
  onMonthChange: (month: string) => void;
  onNotify: (message: string) => void;
  /** Opens one day in the daily view, to deposit on that date. */
  onPickDay: (iso: string) => void;
  onHistory: () => void;
  onHelp: () => void;
  onFullscreen: () => void;
};

function baht(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export default function MonthView({
  students,
  txns,
  room,
  month,
  today,
  reportHeader,
  onMonthChange,
  onNotify,
  onPickDay,
  onHistory,
  onHelp,
  onFullscreen,
}: Props) {
  const allDays = monthDays(month);
  const { rows, dayTotals, total } = monthSavings(students, txns, month);
  const monthText = monthLabel(month);
  const canGoNext = shiftMonth(month, 1) <= today.slice(0, 7);
  const activeDays = Object.keys(dayTotals).length;

  const exportExcel = useCallback(async () => {
    let XLSX;
    try {
      XLSX = await getXlsx();
    } catch {
      onNotify("โหลดตัวสร้างไฟล์ Excel ไม่สำเร็จ — เช็กอินเทอร์เน็ต");
      return;
    }
    const head: (string | number)[] = ["เลขที่", "ชื่อ-สกุล", "ยกมา"];
    allDays.forEach((d) => head.push(Number(d.slice(8))));
    head.push("ฝาก", "ถอน", "คงเหลือ");
    const out: (string | number)[][] = [head];
    students.forEach((name, i) => {
      const r = rows[i];
      const line: (string | number)[] = [i + 1, name, Math.round(r.opening)];
      allDays.forEach((d) => {
        const v = r.daily[Number(d.slice(8))];
        line.push(v ? Math.round(v) : "");
      });
      line.push(Math.round(r.deposit), Math.round(r.withdraw), Math.round(r.closing));
      out.push(line);
    });
    const sum: (string | number)[] = ["", "รวมทั้งห้อง", Math.round(total.opening)];
    allDays.forEach((d) => {
      const v = dayTotals[Number(d.slice(8))];
      sum.push(v ? Math.round(v) : "");
    });
    sum.push(Math.round(total.deposit), Math.round(total.withdraw), Math.round(total.closing));
    out.push(sum);
    out.push([]);
    out.push(["ห้อง", room]);
    out.push(["เดือน", monthText]);
    out.push(["หมายเหตุ", "ช่องรายวัน = ยอดฝาก (ติดลบ = ถอน) · ยกมา + ฝาก − ถอน = คงเหลือ"]);
    const ws = XLSX.utils.aoa_to_sheet(out);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 8 },
      ...allDays.map(() => ({ wch: 5 })),
      { wch: 8 },
      { wch: 8 },
      { wch: 10 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ออมเงินรายเดือน");
    XLSX.writeFile(wb, `ออมเงินรายเดือน_${room || "ห้อง"}_${month.replace("-", "")}.xlsx`);
  }, [allDays, students, rows, total, dayTotals, room, month, monthText, onNotify]);

  const navBtn =
    "flex h-11 w-11 flex-none items-center justify-center rounded-[10px] border border-[#D3D8E1] bg-white text-xl font-semibold hover:bg-surface-light disabled:cursor-not-allowed disabled:opacity-35 md:h-10 md:w-10";
  const actionBtn =
    "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#D3D8E1] bg-white px-3.5 py-2.5 text-[13px] font-semibold hover:border-[#F2C079] hover:bg-surface-light";
  const deskBtn =
    "hidden items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E5E8EE] bg-white px-[11px] py-2 text-[13px] font-semibold hover:bg-surface-light md:flex";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div className="flex flex-1 items-center gap-1.5">
          <button type="button" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="เดือนก่อนหน้า" className={navBtn}>
            ‹
          </button>
          <div className="min-w-[124px] text-center">
            <div className="text-sm font-semibold md:text-[15px]">
              {monthText} · ห้อง {room || "-"}
            </div>
            <div className="text-[11px] text-[#7C8494]">มีรายการ {activeDays} วัน</div>
          </div>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            disabled={!canGoNext}
            aria-label="เดือนถัดไป"
            className={navBtn}
          >
            ›
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportExcel} className={actionBtn}>
            📊 Excel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!printSavingsMonth(room, students, txns, month, reportHeader)) onNotify(PRINT_BLOCKED_MESSAGE);
            }}
            className={actionBtn}
          >
            🖨️ พิมพ์
          </button>
          <button type="button" onClick={onHistory} className={deskBtn}>
            🕑 ประวัติ
          </button>
          <button type="button" onClick={onHelp} className={`${deskBtn} text-[#C2500B]`}>
            💡 วิธีใช้
          </button>
          <button type="button" onClick={onFullscreen} title="เต็มจอ" className={`${deskBtn} px-3`}>
            ⛶
          </button>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="rounded-2xl border-[1.5px] border-dashed border-[#D3D8E1] bg-surface-light p-8 text-center text-[13.5px] text-[#7C8494]">
          ยังไม่มีรายชื่อนักเรียน
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E8EE]">
          <table className="w-full border-collapse text-[12.5px] md:text-[13px]">
            <thead>
              <tr className="bg-surface-light">
                <th className="sticky left-0 z-10 min-w-[132px] border-b border-r border-[#E5E8EE] bg-surface-light px-2.5 py-2 text-left font-semibold md:min-w-[190px]">
                  ชื่อ-สกุล
                </th>
                <th className="border-b border-r border-[#E5E8EE] px-2 py-2 font-semibold">ยกมา</th>
                {allDays.map((d) => {
                  const weekend = isWeekend(d);
                  const hasEntry = dayTotals[Number(d.slice(8))] !== undefined;
                  return (
                    <th key={d} className={`border-b border-[#E5E8EE] p-0 font-normal ${weekend ? "bg-[#D9DDE4]" : ""}`}>
                      <button
                        type="button"
                        onClick={() => onPickDay(d)}
                        disabled={d > today}
                        title={`เปิดบันทึกวันที่ ${Number(d.slice(8))}`}
                        className={`flex h-11 w-10 flex-col items-center justify-center leading-tight hover:bg-[#FFF3E3] disabled:cursor-default disabled:hover:bg-transparent ${
                          d === today
                            ? "bg-[#FCE9CC] font-bold text-[#C2500B]"
                            : weekend
                              ? "text-[#7C8494]"
                              : hasEntry
                                ? "text-ink"
                                : "text-[#A9B0BE]"
                        }`}
                      >
                        <span className="text-[10px]">{WEEKDAY[fromIsoDate(d).getDay()]}</span>
                        <span>{Number(d.slice(8))}</span>
                      </button>
                    </th>
                  );
                })}
                <th className="border-b border-l border-[#E5E8EE] px-2 py-2 font-semibold">ฝาก</th>
                <th className="border-b border-[#E5E8EE] px-2 py-2 font-semibold">ถอน</th>
                <th className="border-b border-l border-[#E5E8EE] px-2 py-2 font-semibold">คงเหลือ</th>
              </tr>
            </thead>
            <tbody>
              {students.map((name, i) => {
                const r = rows[i];
                return (
                  <tr key={i} className="border-b border-[#F0F2F5]">
                    <td className="sticky left-0 z-10 max-w-[132px] truncate border-r border-[#E5E8EE] bg-white px-2.5 py-1.5 md:max-w-[190px]">
                      <span className="mr-1.5 font-mono text-[11px] text-[#A9B0BE]">{i + 1}</span>
                      {name}
                    </td>
                    <td className="border-r border-[#E5E8EE] px-2 text-right font-mono text-[#7C8494]">{baht(r.opening)}</td>
                    {allDays.map((d) => {
                      const v = r.daily[Number(d.slice(8))];
                      return (
                        <td
                          key={d}
                          className={`h-9 min-w-[40px] px-1 text-center font-mono text-[12px] font-semibold ${
                            isWeekend(d) ? "bg-[#D9DDE4]/60" : ""
                          } ${v !== undefined && v < 0 ? "text-[#DC2626]" : "text-[#0A7A66]"}`}
                        >
                          {cellText(v)}
                        </td>
                      );
                    })}
                    <td className="border-l border-[#E5E8EE] px-2 text-right font-mono">{baht(r.deposit)}</td>
                    <td className="px-2 text-right font-mono text-[#DC2626]">{r.withdraw ? baht(r.withdraw) : "0"}</td>
                    <td className="border-l border-[#E5E8EE] px-2 text-right font-mono font-bold">{baht(r.closing)}</td>
                  </tr>
                );
              })}
              <tr className="bg-surface-light font-semibold">
                <td className="sticky left-0 z-10 border-r border-t border-[#E5E8EE] bg-surface-light px-2.5 py-2">รวมทั้งห้อง</td>
                <td className="border-r border-t border-[#E5E8EE] px-2 text-right font-mono">{baht(total.opening)}</td>
                {allDays.map((d) => {
                  const v = dayTotals[Number(d.slice(8))];
                  return (
                    <td
                      key={d}
                      className={`border-t border-[#E5E8EE] px-1 text-center font-mono text-[12px] ${
                        v !== undefined && v < 0 ? "text-[#DC2626]" : "text-[#0A7A66]"
                      }`}
                    >
                      {cellText(v)}
                    </td>
                  );
                })}
                <td className="border-l border-t border-[#E5E8EE] px-2 text-right font-mono">{baht(total.deposit)}</td>
                <td className="border-t border-[#E5E8EE] px-2 text-right font-mono text-[#DC2626]">{baht(total.withdraw)}</td>
                <td className="border-l border-t border-[#E5E8EE] px-2 text-right font-mono font-bold">{baht(total.closing)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2.5 text-[11.5px] leading-[1.6] text-[#A9B0BE]">
        ช่องรายวัน = ยอดฝาก (แดง/ติดลบ = ถอน) · ช่องว่าง = ไม่มีรายการ · ยกมา + ฝาก − ถอน = คงเหลือ · แตะวันที่ด้านบนเพื่อเปิดบันทึกวันนั้น
      </p>
    </div>
  );
}
