// Monthly view of the savings history: one row per student, one column per
// calendar day, in the shape of the paper form teachers hand in.
import { monthDays, isWeekend } from "@/lib/dailyCheck/days";
import {
  EMPTY_REPORT_HEADER,
  REPORT_HEADER_CSS,
  reportHeaderHtml,
  type ReportHeaderSettings,
} from "@/lib/reportHeader";
import { escapeHtml } from "@/lib/printSavings";
import { signedAmount, type Txn } from "@/lib/savings";

export type StudentMonth = {
  /** Balance at the start of the month (everything before the 1st). */
  opening: number;
  /** Net money for each day of the month, by day-of-month; absent = no entry. */
  daily: Record<number, number>;
  /** Money in this month: deposits plus any upward balance corrections. */
  deposit: number;
  /** Money out this month, as a positive number, including downward corrections. */
  withdraw: number;
  /** Balance at the end of the month. */
  closing: number;
};

export type MonthSavings = {
  rows: StudentMonth[];
  /** Net money per day-of-month across the whole room. */
  dayTotals: Record<number, number>;
  total: { opening: number; deposit: number; withdraw: number; closing: number };
};

/** First millisecond of `month` ("YYYY-MM") in local time. */
function monthStart(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).getTime();
}

/**
 * Sums each student's history by day for `month`. A balance correction
 * ("adjust") counts as money in or out by its sign, so
 * opening + deposit − withdraw always equals closing.
 */
export function monthSavings(students: string[], txns: readonly Txn[], month: string): MonthSavings {
  const start = monthStart(month);
  const [y, m] = month.split("-").map(Number);
  const end = new Date(y, m, 1).getTime();
  const byName = new Map<string, StudentMonth>();
  const blank = (): StudentMonth => ({ opening: 0, daily: {}, deposit: 0, withdraw: 0, closing: 0 });
  const dayTotals: Record<number, number> = {};
  for (const t of txns) {
    const row = byName.get(t.name) ?? blank();
    byName.set(t.name, row);
    const amt = signedAmount(t);
    if (t.ts < start) {
      row.opening += amt;
    } else if (t.ts < end) {
      const day = new Date(t.ts).getDate();
      row.daily[day] = (row.daily[day] ?? 0) + amt;
      if (amt >= 0) row.deposit += amt;
      else row.withdraw += -amt;
    }
  }
  const rows = students.map((n) => {
    const r = byName.get(n) ?? blank();
    return { ...r, closing: r.opening + r.deposit - r.withdraw };
  });
  const total = { opening: 0, deposit: 0, withdraw: 0, closing: 0 };
  for (const r of rows) {
    total.opening += r.opening;
    total.deposit += r.deposit;
    total.withdraw += r.withdraw;
    total.closing += r.closing;
    for (const [d, v] of Object.entries(r.daily)) dayTotals[Number(d)] = (dayTotals[Number(d)] ?? 0) + v;
  }
  return { rows, dayTotals, total };
}

function baht(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** A day cell: the net amount, or blank for a day with no entries. */
export function cellText(v: number | undefined): string {
  return v === undefined || v === 0 ? "" : (v < 0 ? "-" : "") + baht(Math.abs(v));
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("th-TH", { month: "long", year: "numeric" });
}

const PRINT_RUNNER =
  "<" + "script>window.onload=function(){setTimeout(function(){window.print();},350);};" + "<" + "/script>";

/** A4-landscape monthly savings sheet with totals and signature lines. */
export function buildSavingsMonthPrintHtml(
  room: string,
  students: string[],
  txns: readonly Txn[],
  month: string,
  header: ReportHeaderSettings = EMPTY_REPORT_HEADER,
): string {
  const days = monthDays(month);
  const { rows, dayTotals, total } = monthSavings(students, txns, month);
  const monthText = monthLabel(month);
  const dayClass = (d: string) => (isWeekend(d) ? "d we" : "d");
  const head =
    `<th class="n">ที่</th><th class="name">ชื่อ-สกุล</th><th class="t">ยกมา</th>` +
    days.map((d) => `<th class="${dayClass(d)}">${Number(d.slice(8))}</th>`).join("") +
    `<th class="t">ฝาก</th><th class="t">ถอน</th><th class="t">คงเหลือ</th>`;
  const body = students
    .map((name, i) => {
      const r = rows[i];
      const cells = days
        .map((d) => {
          const v = r.daily[Number(d.slice(8))];
          return `<td class="${dayClass(d)}${v !== undefined && v < 0 ? " neg" : ""}">${cellText(v)}</td>`;
        })
        .join("");
      return (
        `<tr><td class="n">${i + 1}</td><td class="name">${escapeHtml(name)}</td><td class="t">${baht(r.opening)}</td>${cells}` +
        `<td class="t">${baht(r.deposit)}</td><td class="t">${baht(r.withdraw)}</td><td class="t"><b>${baht(r.closing)}</b></td></tr>`
      );
    })
    .join("");
  const foot =
    `<tr><td colspan="2" class="name"><b>รวมทั้งห้อง (บาท)</b></td><td class="t">${baht(total.opening)}</td>` +
    days
      .map((d) => `<td class="${dayClass(d)}">${cellText(dayTotals[Number(d.slice(8))])}</td>`)
      .join("") +
    `<td class="t">${baht(total.deposit)}</td><td class="t">${baht(total.withdraw)}</td><td class="t"><b>${baht(total.closing)}</b></td></tr>`;
  return (
    `<!doctype html><html><head><meta charset="utf-8"><title>ออมเงิน ${escapeHtml(room)} ${monthText}</title>` +
    `<style>@page{size:A4 landscape;margin:10mm}*{font-family:'TH Sarabun New','Sarabun',sans-serif}` +
    REPORT_HEADER_CSS +
    `.rh{margin-bottom:8px}.rh-top{padding-bottom:6px}.rh-logo{width:48px;height:48px}.rh-title{font-size:20px}` +
    `table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #999;padding:3px 1px;text-align:center}` +
    `th{background:#eee}.n{width:22px}.name{text-align:left;padding-left:5px;white-space:nowrap}.d{width:17px}` +
    `.we{background:#e4e4e4;-webkit-print-color-adjust:exact;print-color-adjust:exact}.t{width:38px}.neg{color:#b91c1c}` +
    `.sum{margin-top:8px;font-size:13px}.sign{display:flex;justify-content:space-around;margin-top:28px;font-size:14px}` +
    `.sign div{text-align:center}</style></head><body>` +
    reportHeaderHtml(
      {
        title: "สมุดบัญชีเงินออมนักเรียนรายเดือน",
        meta: [`ห้อง ${room || "-"}`, `ประจำเดือน ${monthText}`, `นักเรียน ${students.length} คน`],
      },
      header,
    ) +
    `<table><thead><tr>${head}</tr></thead><tbody>${body}${foot}</tbody></table>` +
    `<div class="sum">ช่องรายวัน = ยอดฝาก (ตัวเลขติดลบ = ถอน) · ช่องว่าง = ไม่มีรายการ · ช่องสีเทา = เสาร์-อาทิตย์ · ยกมา + ฝาก − ถอน = คงเหลือ (บาท)</div>` +
    `<div class="sign"><div>ลงชื่อ ...................................... ครูประจำชั้น<br>(......................................)</div>` +
    `<div>ลงชื่อ ...................................... ผู้บริหารสถานศึกษา<br>(......................................)</div></div>` +
    PRINT_RUNNER +
    `</body></html>`
  );
}

/** Opens the print window; false when the browser blocked it. */
export function printSavingsMonth(
  room: string,
  students: string[],
  txns: readonly Txn[],
  month: string,
  header: ReportHeaderSettings = EMPTY_REPORT_HEADER,
): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(buildSavingsMonthPrintHtml(room, students, txns, month, header));
  w.document.close();
  return true;
}
