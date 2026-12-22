"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { shareRoom, sharedRoom } from "@/lib/sharedRoom";
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { isAppPath } from "@/components/SiteOnly";
import { loadActiveRosterNames } from "@/lib/classrooms/storage";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import { getXlsx } from "@/lib/excel/getXlsx";
import { isExportFooterRow } from "@/lib/excelImport";
import { useCloudSync } from "@/lib/useCloudSync";
import SyncStatus from "@/components/SyncStatus";
import SaveIndicator from "@/components/SaveIndicator";
import SaveScopeNote from "@/components/SaveScopeNote";
import { useToolFullscreen } from "@/components/useToolFullscreen";
import MonthView from "./MonthView";
import { ATTENDANCE_LS_KEY, notInClassOn } from "@/lib/attendanceToday";
import { cleanName, duplicateNames, reconcileRoster, uniqueNames } from "@/lib/roster";
import { PRINT_BLOCKED_MESSAGE } from "@/lib/printBlocked";
import { useToday } from "@/lib/useToday";
import { printCheckDay, statusCell } from "@/lib/dailyCheck/print";
import { useReportHeader } from "@/lib/useReportHeader";
import { DAILY_CHECKS, type DailyCheckConfig, type DailyCheckKind } from "@/lib/dailyCheck/config";
import {
  dayStatuses,
  fromIsoDate,
  parseCheckState,
  renameInDays,
  fillBlanks,
  latestSchoolDay,
  shiftSchoolDay,
  toIsoDate,
  withDayStatuses,
  type CheckDays,
  type CheckStatus,
} from "@/lib/dailyCheck/days";

// Excel status cells this app reads back: labels, cell text and marks.
function labelToKey(c: DailyCheckConfig): Record<string, CheckStatus> {
  const out: Record<string, CheckStatus> = {};
  for (const s of c.statuses) out[s.label] = out[s.cell] = out[s.mark] = s.key;
  return out;
}

const statusWords = (c: DailyCheckConfig) =>
  c.statuses.map((s) => (s.cell === s.label ? s.label : `${s.cell} (${s.label})`)).join(" / ");

const DEFAULT_STUDENTS = [
  "เด็กชายกิตติ ใจดี",
  "เด็กหญิงชนากานต์ สุขใจ",
  "เด็กชายณัฐพงษ์ ทองมา",
  "เด็กหญิงปาริชาต แก้วใส",
  "เด็กชายภูริ เจริญสุข",
  "เด็กหญิงมนัสนันท์ ศรีทอง",
  "เด็กชายวรเมธ พูนผล",
  "เด็กหญิงอริสา บุญมี",
];

function helpSteps(c: DailyCheckConfig): string[] {
  const all = c.statuses.find((s) => s.key === c.allDoneKey)?.label ?? "";
  return [
    "เลือกวันด้วยปุ่ม ‹ › ด้านบน · แต่ละวันบันทึกแยกกัน ย้อนไปแก้วันก่อนได้",
    `แตะ ${statusWords(c)} ให้แต่ละคน · แตะซ้ำเพื่อยกเลิก`,
    `ปุ่ม “${c.allDoneLabel}” ใส่ “${all}” ให้ทุกคนที่ยังว่าง (คนที่กดสถานะไว้แล้วไม่เปลี่ยน) · “ล้างสถานะ” ล้างทั้งหมด`,
    "วันที่ยังไม่บันทึก กด “วันนี้หยุดเรียน” เพื่อตั้งเป็นวันหยุด (ไม่นับใน % และเป็นช่องสีเทาในรายงาน)",
    ...(c.notInClassKey
      ? [`ถ้าเช็กชื่อในแอปเช็กชื่อของวันนั้นแล้ว คนที่ขาดหรือลาจะมีป้าย “ไม่มาเรียน” และได้ ✗ เมื่อกด “${c.allDoneLabel}”`]
      : ["แอปแปรงฟันและดื่มนมดึงรายชื่อคนที่ขาดหรือลาจากที่นี่ไปใช้ให้อัตโนมัติ"]),
    "กด “🗑 ลบรายชื่อ” เพื่อเปิดโหมดลบ แล้วแตะ ✕ ท้ายชื่อที่ต้องการลบออก",
    "“นำเข้า Excel” เพื่อดึงรายชื่อทั้งห้องจากไฟล์ หรือวางรายชื่อก็ได้ · แก้ตัวสะกดชื่อแล้วประวัติของคนนั้นตามไปด้วย — ครั้งแรกที่เปิด รายชื่อจะดึงมาจาก “ห้องเรียนของฉัน” · แก้รายชื่อที่นี่จะไม่เปลี่ยนในแอปอื่น ควรสะกดชื่อให้ตรงกันทุกแอปเพื่อให้ดึงข้อมูลข้ามแอปได้",
    `“ส่งออก” เป็น Excel (ทำสถิติต่อ) หรือ PDF (พิมพ์${c.title}ของวันนั้น)`,
    `ยอดสรุป ${c.statuses.map((s) => s.label).join("/")} อัปเดตให้อัตโนมัติด้านบน`,
    "แท็บ “ตารางรายเดือน” ดูทุกวันในเดือนเดียว พิมพ์แบบฟอร์ม A4 แนวนอนหรือส่งออก Excel ได้ · แตะวันที่เพื่อเปิดบันทึกวันนั้น",
  ];
}

const DEVICE_NOTE =
  "ผู้ใช้ที่ไม่ได้ล็อกอิน ข้อมูลจะถูกบันทึกในเครื่อง/เบราว์เซอร์นี้เท่านั้น ถ้าบันทึกในมือถือก็ต้องดูต่อในมือถือ หากต้องการใช้งานต่อบนเครื่องอื่นโดยไม่สมัครสมาชิก ให้กด “ส่งออก Excel” จากเครื่องเดิม แล้ว “นำเข้า Excel” ที่อีกเครื่อง — หรือสมัครสมาชิกฟรีเพื่อให้ข้อมูลซิงก์ขึ้นบัญชีอัตโนมัติและใช้ได้ทุกเครื่องที่ล็อกอิน";

function defaultStatus(): CheckStatus | null {
  return null;
}

/** `builtOn` is the day the page was built; see useToday. */
export default function DailyCheckApp({ kind, builtOn }: { kind: DailyCheckKind; builtOn: string }) {
  const config = DAILY_CHECKS[kind];
  // Inside the teacher web app, cross-links stay in the app.
  const inApp = isAppPath(usePathname());
  const LS_KEY = config.lsKey;
  const defs = config.statuses;
  useTrackToolUse(kind);
  const [students, setStudents] = useState<string[]>(DEFAULT_STUDENTS);
  const [days, setDays] = useState<CheckDays>({});
  const [holidays, setHolidays] = useState<string[]>([]);
  const [date, setDate] = useState(() => latestSchoolDay(builtOn));
  const [view, setView] = useState<"day" | "month">("day");
  const [month, setMonth] = useState(() => builtOn.slice(0, 7));
  // When the page stays open past midnight, a teacher looking at "today"
  // (or this month) moves on with the calendar; a day picked on purpose stays.
  const today = useToday(builtOn);
  const [seenToday, setSeenToday] = useState(today);
  if (seenToday !== today) {
    setSeenToday(today);
    if (date === latestSchoolDay(seenToday)) setDate(latestSchoolDay(today));
    if (month === seenToday.slice(0, 7)) setMonth(today.slice(0, 7));
  }
  const [room, setRoom] = useState("ป.5/2");
  const [newName, setNewName] = useState("");
  const [deleteMode, setDeleteMode] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const { printHeader: reportHeader } = useReportHeader();
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [toast, setToast] = useState("");
  const [offline, setOffline] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  // Set on the first change the teacher makes. Until then nothing is pushed
  // to the account, so opening the page alone stores nothing in the cloud.
  const [edited, setEdited] = useState(false);
  // The attendance app's saved data, to see who was absent on the chosen day.
  const [attendanceRaw, setAttendanceRaw] = useState<string | null>(null);
  const state = { students, room, days, holidays };
  const { pulled, savedAt, status: cloudStatus } = useCloudSync(kind, state, {
    push: edited,
  });
  const editStudents = useCallback((next: React.SetStateAction<string[]>) => {
    setEdited(true);
    setStudents(next);
  }, []);
  const editRoom = useCallback((next: string) => {
    setEdited(true);
    setRoom(next);
    shareRoom(next, kind);
  }, [kind]);

  const validKeys = useMemo(() => new Set(config.statuses.map((s) => s.key)), [config]);
  const statuses = dayStatuses(days, date, students);
  const notInClass = useMemo(
    () => (config.notInClassKey ? notInClassOn(attendanceRaw, date) : []),
    [config.notInClassKey, attendanceRaw, date],
  );
  // Rewrites the selected day from a list aligned to `names`.
  const writeDay = useCallback(
    (list: (CheckStatus | null)[], names: string[] = students) => {
      setEdited(true);
      setDays((current) => withDayStatuses(current, date, names, list));
    },
    [date, students],
  );

  // Load persisted state on mount, and re-run if a cloud pull (after
  // sign-in) writes newer data into LS_KEY.
  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      try {
        if (config.notInClassKey) setAttendanceRaw(window.localStorage.getItem(ATTENDANCE_LS_KEY));
        const raw = window.localStorage.getItem(LS_KEY);
        const d = raw ? parseCheckState(raw, toIsoDate(new Date()), validKeys) : null;
        if (d) {
          setStudents(d.students);
          setDays(d.days);
          setHolidays(d.holidays);
          if (d.room) setRoom(d.room);
          setHydrated(true);
          return;
        }
        const r = loadActiveRosterNames();
        if (r.length > 0) setStudents(r);
        const shared = sharedRoom(kind);
        if (shared) setRoom(shared);
      } catch {
        /* ignore */
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, [pulled, LS_KEY, config.notInClassKey, validKeys, kind]);

  // "?date=YYYY-MM-DD" (from the app's "work to come back to" list) opens that
  // school day instead of today. Read once, in the browser only.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const q = new URLSearchParams(window.location.search).get("date");
      if (!q || !/^\d{4}-\d{2}-\d{2}$/.test(q)) return;
      const weekday = fromIsoDate(q).getDay();
      if (weekday === 0 || weekday === 6 || q > latestSchoolDay(toIsoDate(new Date()))) return;
      setDate(q);
      setView("day");
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Online/offline banner + cleanup.
  useEffect(() => {
    const syncOnline = () =>
      setOffline(
        typeof navigator !== "undefined" && navigator.onLine === false,
      );
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flashToast = useCallback((msg = "บันทึกแล้ว ✓") => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 1600);
  }, []);

  // Persist + toast on change (after hydration).
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        LS_KEY,
        JSON.stringify({ students, room, days, holidays, savedAt: Date.now() }),
      );
    } catch {
      /* ignore */
    }
  }, [LS_KEY, students, room, days, holidays, hydrated]);

  const toggleHoliday = useCallback(() => {
    setEdited(true);
    setHolidays((current) =>
      current.includes(date)
        ? current.filter((d) => d !== date)
        : [...current, date].sort(),
    );
    flashToast();
  }, [date, flashToast]);

  const setStatus = useCallback(
    (i: number, key: CheckStatus) => {
      const next = [...statuses];
      next[i] = next[i] === key ? null : key;
      writeDay(next);
      flashToast();
    },
    [statuses, writeDay, flashToast],
  );

  const allPresent = useCallback(() => {
    writeDay(
      fillBlanks(statuses, students, config.allDoneKey, new Set(notInClass), config.notInClassKey),
    );
    flashToast();
  }, [config, statuses, students, notInClass, writeDay, flashToast]);

  const clearAll = useCallback(() => {
    writeDay(students.map(() => null));
    flashToast();
  }, [students, writeDay, flashToast]);

  const addName = useCallback(() => {
    const v = cleanName(newName);
    if (!v) return;
    if (students.includes(v)) {
      // Records are keyed by name; a second "สมชาย" would share the first one's.
      flashToast("มีชื่อนี้แล้ว — ถ้าเป็นคนละคน เติมเลขที่หรือชื่อเล่นต่อท้าย");
      return;
    }
    editStudents((current) => [...current, v]);
    setNewName("");
    flashToast();
  }, [newName, students, editStudents, flashToast]);

  const onKey = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") addName();
    },
    [addName],
  );

  const removeStudent = useCallback(
    (i: number) => {
      const name = students[i];
      const recorded = Object.values(days).filter((day) => day[name]).length;
      if (
        recorded > 0 &&
        !window.confirm(
          `ลบ “${name}” ออกจากรายชื่อ? มีบันทึก ${recorded} วัน จะหายจากตารางและใบพิมพ์ (ประวัติยังเก็บไว้ เพิ่มชื่อเดิมกลับมาจะเห็นอีกครั้ง)`,
        )
      )
        return;
      editStudents((current) => current.filter((_, idx) => idx !== i));
      flashToast("ลบแล้ว ✓");
    },
    [students, days, editStudents, flashToast],
  );

  const toggleBulk = useCallback(() => {
    setBulkMode((v) => {
      if (!v) setBulkText(students.join("\n"));
      return !v;
    });
  }, [students]);

  // Swaps in a new name list. Records are keyed by name, so a name corrected
  // in the same row carries its history across instead of leaving it behind.
  // Repeated names are numbered so each row keeps its own record; the
  // returned message (if any) tells the teacher which ones changed.
  const replaceRoster = useCallback(
    (list: string[]): { names: string[]; message?: string } => {
      const { names, renamed } = uniqueNames(list);
      const { renames } = reconcileRoster(students, students.map(() => 0), names);
      if (renames.length) {
        setEdited(true);
        setDays((current) => renameInDays(current, renames));
      }
      editStudents(names);
      return {
        names,
        message: renamed.length
          ? `ชื่อซ้ำ ${renamed.length} คน เติม (2) ต่อท้ายให้แล้ว — แก้เป็นเลขที่หรือชื่อเล่นได้`
          : undefined,
      };
    },
    [students, editStudents],
  );

  const applyBulk = useCallback(() => {
    const list = bulkText
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    const { message } = replaceRoster(list);
    setBulkMode(false);
    flashToast(message);
  }, [bulkText, replaceRoster, flashToast]);

  const importPaste = useCallback(() => {
    const list = importText
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!list.length) {
      setImportMsg("ยังไม่มีรายชื่อให้นำเข้า");
      return;
    }
    const { message } = replaceRoster(list);
    setShowImport(false);
    setImportText("");
    flashToast(message);
  }, [importText, replaceRoster, flashToast]);

  const onFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          // Read off the event before yielding: the result is not guaranteed
          // to still be reachable through `ev.target` after an await.
          const data = ev.target?.result;
          const XLSX = await getXlsx();
          const wb = XLSX.read(data, { type: "array" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const aoa: unknown[][] = XLSX.utils.sheet_to_json(ws, {
            header: 1,
            blankrows: false,
          });
          if (!aoa.length) {
            setImportMsg("ไฟล์ว่างเปล่า");
            return;
          }
          let header: string[] | null = null;
          let start = 0;
          const first = (aoa[0] as unknown[]).map((c) =>
            String(c == null ? "" : c).trim(),
          );
          if (
            first.some(
              (c) => c.includes("ชื่อ") || c.toLowerCase().includes("name"),
            )
          ) {
            header = first;
            start = 1;
          }
          let nameCol = 1;
          let statusCol = -1;
          if (header) {
            const ni = header.findIndex(
              (c) => c.includes("ชื่อ") || c.toLowerCase().includes("name"),
            );
            if (ni >= 0) nameCol = ni;
            const si = header.findIndex(
              (c) => c.includes("สถานะ") || c.toLowerCase().includes("status"),
            );
            if (si >= 0) statusCol = si;
          } else {
            nameCol = (aoa[0] as unknown[]).length >= 2 ? 1 : 0;
          }
          const newStudents: string[] = [];
          const newStatuses: (CheckStatus | null)[] = [];
          const labels = labelToKey(config);
          for (let i = start; i < aoa.length; i++) {
            const row = (aoa[i] || []) as unknown[];
            if (isExportFooterRow(header, row)) continue;
            let name = String(row[nameCol] == null ? "" : row[nameCol]).trim();
            if (!name && nameCol !== 0)
              name = String(row[0] == null ? "" : row[0]).trim();
            if (!name) continue;
            newStudents.push(name);
            let key = defaultStatus();
            if (statusCol >= 0) {
              const lab = String(
                row[statusCol] == null ? "" : row[statusCol],
              ).trim();
              key =
                labels[lab] !== undefined
                  ? labels[lab]
                  : lab === ""
                    ? defaultStatus()
                    : "done";
            }
            newStatuses.push(key);
          }
          if (!newStudents.length) {
            setImportMsg("ไม่พบรายชื่อในไฟล์ (ตรวจคอลัมน์ชื่อ)");
            return;
          }
          const { names, message } = replaceRoster(newStudents);
          if (statusCol >= 0) writeDay(newStatuses, names);
          setShowImport(false);
          setImportMsg("");
          flashToast(message);
        } catch {
          setImportMsg("อ่านไฟล์ไม่สำเร็จ — ต้องเป็น .xlsx/.xls");
        } finally {
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      reader.readAsArrayBuffer(file);
    },
    [config, replaceRoster, flashToast, writeDay],
  );

  const exportExcel = useCallback(async () => {
    let XLSX;
    try {
      XLSX = await getXlsx();
    } catch {
      flashToast("โหลดตัวสร้างไฟล์ Excel ไม่สำเร็จ — เช็กอินเทอร์เน็ต");
      return;
    }
    const rows: (string | number)[][] = [["เลขที่", "ชื่อ-สกุล", "สถานะ"]];
    students.forEach((n, i) => rows.push([i + 1, n, statusCell(config, statuses[i])]));
    rows.push([]);
    rows.push(["ห้อง", room]);
    rows.push(["วันที่", fromIsoDate(date).toLocaleDateString("th-TH")]);
    defs.forEach((d) =>
      rows.push([
        d.label,
        statuses.filter((x) => x === d.key).length,
      ]),
    );
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 8 }, { wch: 30 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, config.fileStem);
    XLSX.writeFile(
      wb,
      `${config.fileStem}_${room || "ห้อง"}_${date.replaceAll("-", "")}.xlsx`,
    );
    setShowExport(false);
  }, [config, defs, students, statuses, room, date, flashToast]);

  const exportPDF = useCallback(() => {
    if (!printCheckDay(config, room, students, statuses, fromIsoDate(date), reportHeader)) flashToast(PRINT_BLOCKED_MESSAGE);
    setShowExport(false);
  }, [config, room, students, statuses, date, reportHeader, flashToast]);

  const { fullscreenClassName, toggle: toggleFull } =
    useToolFullscreen(frameRef);

  const total = students.length;
  const checked = statuses.filter((x) => x !== null).length;
  // On a weekend, the day to record and come back to is the Friday before.
  const currentDay = latestSchoolDay(today);
  const dateTextShort = fromIsoDate(date).toLocaleDateString("th-TH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const exportSubtitle = `ห้อง ${room || "-"} · ${total} คน · บันทึกแล้ว ${checked} คน`;
  const showEmpty = total === 0;
  // Nothing is filled in for an unrecorded day, so a blank day stays distinct
  // from a day where everyone did it. This prompt makes the one-tap start obvious.
  const isHolidayDay = holidays.includes(date);
  // Saved before names were kept unique; such rows share one record.
  const repeated = duplicateNames(students);
  const dayUnrecorded = total > 0 && checked === 0 && !isHolidayDay;
  const absentShown = new Set(notInClass);
  const canGoNext = shiftSchoolDay(date, 1) <= today;
  const navBtn =
    "flex h-11 w-11 flex-none items-center justify-center rounded-[10px] border border-[#D3D8E1] bg-white text-xl font-semibold hover:bg-surface-light disabled:cursor-not-allowed disabled:opacity-35 md:h-10 md:w-10";
  const dateNav = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setDate((d) => shiftSchoolDay(d, -1))}
        aria-label="วันก่อนหน้า"
        className={navBtn}
      >
        ‹
      </button>
      <div className="min-w-[124px] text-center">
        <div className="text-sm font-semibold md:text-[15px]">
          {dateTextShort}
        </div>
        {date === currentDay ? (
          <div className="text-[11px] text-[#087A6A]">
            {date === today ? "วันนี้" : "วันเรียนล่าสุด"}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDate(currentDay)}
            className="text-[11px] font-semibold text-primary underline"
          >
            กลับไปวันนี้
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => setDate((d) => shiftSchoolDay(d, 1))}
        disabled={!canGoNext}
        aria-label="วันถัดไป"
        className={navBtn}
      >
        ›
      </button>
    </div>
  );

  const btnStyle = (active: boolean, color: string) =>
    active
      ? {
          borderColor: color,
          background: color,
          color: "#fff",
        }
      : {
          borderColor: "#E5E8EE",
          background: "#fff",
          color: "#5F6778",
        };

  return (
    <div
      ref={frameRef}
      className={`tool-stage bg-white ${fullscreenClassName}`}
    >
      <SyncStatus status={cloudStatus} />
      <div className="mb-2 flex justify-end">
        <SaveIndicator savedAt={savedAt} status={cloudStatus} />
      </div>
      {offline && (
        <div className="fixed left-1/2 top-3.5 z-[99] -translate-x-1/2 rounded-pill border border-[#FDE68A] bg-[#FFFBEB] px-[18px] py-[9px] text-[13px] font-semibold text-[#92600A] shadow-[0_12px_30px_-12px_rgba(26,29,38,.35)]">
          📶 ออฟไลน์อยู่ · บันทึกไว้ในเครื่องก่อน จะซิงก์ให้เมื่อกลับมาออนไลน์
        </div>
      )}

      {toast && (
        <div className="fixed bottom-7 left-1/2 z-[99] -translate-x-1/2 rounded-pill bg-[#1A1D26] px-[22px] py-[11px] text-[13.5px] font-semibold text-white shadow-[0_14px_34px_-12px_rgba(26,29,38,.6)]">
          {toast}
        </div>
      )}

      {/* HELP modal */}
      {showHelp && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(26,29,38,.55)] p-[22px] backdrop-blur-[3px]">
          <div className="max-h-[640px] w-full max-w-[520px] overflow-y-auto rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] md:rounded-3xl md:p-[34px_32px]">
            <div className="mb-4 flex items-center gap-2.5 md:mb-[22px] md:gap-3">
              <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-[11px] bg-[#E1E3FD] text-[19px] md:h-11 md:w-11 md:rounded-[13px] md:text-[23px]">
                💡
              </div>
              <div className="flex-1 text-[17px] font-bold md:text-[21px]">
                วิธีใช้{config.title}
              </div>
              <span
                onClick={() => setShowHelp(false)}
                className="cursor-pointer text-[22px] leading-none text-[#656D7E] hover:text-[#DC2626] md:text-[26px]"
              >
                ×
              </span>
            </div>
            <div className="flex flex-col gap-3 md:gap-3.5">
              {helpSteps(config).map((text, i) => (
                <div key={i} className="flex gap-[11px] md:gap-[13px]">
                  <div className="flex h-6 w-6 flex-none items-center justify-center whitespace-nowrap rounded-full bg-primary text-xs font-bold text-white md:h-7 md:w-7 md:text-[13px]">
                    {i + 1}
                  </div>
                  <div className="flex-1 text-[13px] leading-[1.5] text-[#434A58] md:pt-0.5 md:text-[14.5px] md:leading-[1.55]">
                    {text}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2.5 rounded-xl border border-[#FCD9B6] bg-[#FFF6ED] p-3 md:mt-5 md:rounded-[13px] md:p-[14px_16px]">
              <span className="flex-none text-base md:text-[19px]">🔒</span>
              <div className="text-xs leading-[1.55] text-[#8A5A1A] md:text-[13.5px]">
                {DEVICE_NOTE}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white hover:bg-primary-hover md:mt-[22px] md:rounded-[13px] md:py-[15px] md:text-[15px]"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}

      {/* IMPORT modal */}
      {showImport && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(26,29,38,.55)] p-[22px] backdrop-blur-[3px]">
          <div className="w-full max-w-[336px] rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] md:max-w-[480px] md:rounded-3xl md:p-[30px]">
            <div className="mb-2 flex items-center gap-2.5">
              <div className="flex-1 text-[17px] font-bold md:text-xl">
                นำเข้ารายชื่อ
              </div>
              <span
                onClick={() => setShowImport(false)}
                className="cursor-pointer text-[22px] leading-none text-[#656D7E] hover:text-[#DC2626] md:text-[26px]"
              >
                ×
              </span>
            </div>
            <p className="mb-4 text-xs leading-[1.55] text-[#5F6778] md:mb-[18px] md:text-[13.5px]">
              อัปโหลดไฟล์ Excel (.xlsx) หรือวางรายชื่อจาก Excel/Sheets ก็ได้ ·
              ถ้าไฟล์มีคอลัมน์ “สถานะ” ระบบจะกู้สถานะเดิมให้ด้วย
            </p>
            <label className="mb-3.5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#C6C9FB] bg-[#F4F5FF] p-[22px] hover:border-primary md:mb-4 md:gap-[9px] md:p-7">
              <span className="text-[26px] md:text-[30px]">📄</span>
              <span className="text-[13.5px] font-semibold text-[#3D38B4] md:text-[15px]">
                เลือกไฟล์ Excel
              </span>
              <span className="text-[11px] text-[#656D7E] md:text-xs">
                .xlsx / .xls
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={onFile}
                className="hidden"
              />
            </label>
            <div className="mb-1.5 text-xs font-semibold text-[#5F6778] md:mb-2 md:text-[13px]">
              หรือวางรายชื่อ (ทีละบรรทัด)
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={"สมชาย ใจดี\nสมหญิง รักเรียน…"}
              className="h-[110px] w-full resize-y rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-3 py-2.5 text-[13px] outline-none focus:border-primary md:h-[120px] md:text-[13.5px]"
            />
            <button
              type="button"
              onClick={importPaste}
              className="mt-3 w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white hover:bg-primary-hover md:mt-3.5 md:rounded-[13px] md:py-[14px] md:text-[15px]"
            >
              นำเข้ารายชื่อที่วาง
            </button>
            {importMsg && (
              <div className="mt-2.5 text-center text-xs text-[#087A6A] md:mt-3 md:text-[13px]">
                {importMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EXPORT modal */}
      {showExport && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(26,29,38,.55)] p-[22px] backdrop-blur-[3px]">
          <div className="w-full max-w-[336px] rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] md:max-w-[460px] md:rounded-3xl md:p-[30px]">
            <div className="mb-2 flex items-center gap-2.5">
              <div className="flex-1 text-[17px] font-bold md:text-xl">
                ส่งออกรายงาน
              </div>
              <span
                onClick={() => setShowExport(false)}
                className="cursor-pointer text-[22px] leading-none text-[#656D7E] hover:text-[#DC2626] md:text-[26px]"
              >
                ×
              </span>
            </div>
            <p className="mb-4 text-xs leading-[1.55] text-[#5F6778] md:mb-[18px] md:text-[13.5px]">
              {exportSubtitle}
            </p>
            <button
              type="button"
              onClick={exportExcel}
              className="mb-2.5 flex w-full items-center gap-3 rounded-[13px] border border-[#E5E8EE] bg-white p-3.5 text-left hover:border-[#0A9380] hover:bg-[#F2FBF8] md:mb-3 md:gap-3.5 md:rounded-2xl md:p-4"
            >
              <span className="text-[22px] md:text-[26px]">📊</span>
              <span className="flex-1">
                <span className="block text-sm font-semibold md:text-[15px]">
                  ไฟล์ Excel (.xlsx)
                </span>
                <span className="text-[11.5px] text-[#656D7E] md:text-[12.5px]">
                  ใช้ทำสถิติต่อ · นำเข้าเครื่องอื่นได้
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={exportPDF}
              className="flex w-full items-center gap-3 rounded-[13px] border border-[#E5E8EE] bg-white p-3.5 text-left hover:border-[#DC2626] hover:bg-[#FEF4F4] md:gap-3.5 md:rounded-2xl md:p-4"
            >
              <span className="text-[22px] md:text-[26px]">🖨️</span>
              <span className="flex-1">
                <span className="block text-sm font-semibold md:text-[15px]">
                  พิมพ์ / บันทึก PDF
                </span>
                <span className="text-[11.5px] text-[#656D7E] md:text-[12.5px]">
                  {config.title}ของวันนี้ สำหรับแนบรายงาน
                </span>
              </span>
            </button>
            <Link
              href="/account#report-header"
              className="mt-2.5 block w-full rounded-[10px] border border-dashed border-[#D3D8E1] bg-white px-3 py-2.5 text-center text-[13px] font-semibold text-[#5C5EE6] hover:bg-[#F8F9FB]"
            >
              🏫 {reportHeader.school || reportHeader.profileSchool ? "แก้หัวกระดาษ / โลโก้ในหน้าบัญชี" : "ยังไม่ได้ตั้งหัวกระดาษ — ตั้งค่าในหน้าบัญชี"}
            </Link>
          </div>
        </div>
      )}

      {/* Day / month tabs */}
      <div
        role="tablist"
        className="mb-3 flex gap-1 rounded-xl bg-surface-light p-1 md:mb-3.5 md:w-fit"
      >
        {(
          [
            ["day", "📅 รายวัน"],
            ["month", "🗓 ตารางรายเดือน"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={view === key}
            onClick={() => {
              if (key === "month") setMonth(date.slice(0, 7));
              setView(key);
            }}
            className={`flex-1 whitespace-nowrap rounded-[9px] px-4 py-2.5 text-[13.5px] font-semibold md:flex-none ${
              view === key
                ? "bg-white text-primary shadow-[0_2px_8px_-3px_rgba(26,29,38,.25)]"
                : "text-[#5F6778]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* date + room + toolbar */}
      <div className="mb-3 flex items-center gap-2.5 md:hidden">
        <div className="flex-1">{view === "day" && dateNav}</div>
        <input
          value={room}
          onChange={(e) => editRoom(e.target.value)}
          placeholder="ห้อง"
          className="w-[120px] rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-[11px] py-2.5 text-[13px] font-semibold outline-none focus:border-primary"
        />
      </div>

      <div className="mb-2.5 flex gap-2 md:hidden">
        <button
          type="button"
          onClick={() => {
            setShowImport(true);
            setImportMsg("");
            setImportText("");
          }}
          className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] border border-[#D3D8E1] bg-white px-2.5 py-2.5 text-[13px] font-semibold hover:border-[#C6C9FB] hover:bg-surface-light"
        >
          📥 นำเข้า Excel
        </button>
        {view === "day" && (
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] border border-[#D3D8E1] bg-white px-2.5 py-2.5 text-[13px] font-semibold hover:border-[#C6C9FB] hover:bg-surface-light"
          >
            📤 ส่งออก
          </button>
        )}
      </div>

      {/* Desktop header row */}
      <div className="mb-3.5 hidden items-center gap-3 md:flex">
        <div className="flex-1">{view === "day" && dateNav}</div>
        <input
          value={room}
          onChange={(e) => editRoom(e.target.value)}
          placeholder="ห้อง"
          className="w-[110px] rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-[11px] py-2.5 text-[13px] font-semibold outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={() => {
            setShowImport(true);
            setImportMsg("");
            setImportText("");
          }}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E5E8EE] bg-white px-[13px] py-2 text-[13px] font-semibold hover:border-[#C6C9FB] hover:bg-surface-light"
        >
          📥 นำเข้า
        </button>
        {view === "day" && (
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E5E8EE] bg-white px-[13px] py-2 text-[13px] font-semibold hover:border-[#C6C9FB] hover:bg-surface-light"
          >
            📤 ส่งออก
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#E5E8EE] bg-white px-[13px] py-2 text-[13px] font-semibold text-primary hover:bg-surface-light"
        >
          💡 วิธีใช้
        </button>
        <button
          type="button"
          onClick={toggleFull}
          title="เต็มจอ"
          aria-label="เต็มจอ"
          className="min-h-11 min-w-11 rounded-[10px] border border-[#E5E8EE] bg-white px-3 py-2 text-[13px] hover:bg-surface-light"
        >
          ⛶
        </button>
      </div>

      <div className="md:hidden">
        <SaveScopeNote variant="mobile" />
      </div>

      {view === "month" ? (
        <MonthView
          students={students}
          config={config}
          days={days}
          holidays={holidays}
          room={room}
          month={month}
          today={today}
          reportHeader={reportHeader}
          onMonthChange={setMonth}
          onNotify={flashToast}
          onPickDay={(iso) => {
            setDate(iso > currentDay ? currentDay : iso);
            setView("day");
          }}
        />
      ) : (
        <>
          {/* Mobile summary card */}
          <div
            className="mb-3.5 rounded-2xl p-[15px] text-white md:hidden"
            style={{ background: "linear-gradient(135deg,#2A2775,#0A9380)" }}
          >
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-[13px] text-[#C6C9FB]">บันทึกแล้ว</span>
              <span className="font-mono text-xl font-semibold">
                {checked}/{total}
              </span>
            </div>
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${defs.length}, minmax(0, 1fr))` }}
            >
              {defs.map((d) => (
                <div
                  key={d.key}
                  className="rounded-[10px] bg-white/10 px-1 py-2 text-center"
                >
                  <div className="font-mono text-lg font-semibold">
                    {statuses.filter((x) => x === d.key).length}
                  </div>
                  <div className="text-[11px] text-[#C6C9FB]">
                    {d.cell !== d.label && `${d.cell} `}
                    {d.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile quick actions */}
          <div className="mb-3.5 flex gap-2 md:hidden">
            <button
              type="button"
              onClick={allPresent}
              className="flex-1 whitespace-nowrap rounded-[11px] bg-[#087A6A] px-2.5 py-2.5 text-[13px] font-semibold text-white hover:brightness-105"
            >
              {config.emoji} {config.allDoneLabel}
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="flex-1 whitespace-nowrap rounded-[11px] border border-[#D3D8E1] bg-white px-2.5 py-2.5 text-[13px] font-semibold hover:bg-surface-light"
            >
              ล้างสถานะ
            </button>
            <button
              type="button"
              onClick={() => setDeleteMode((v) => !v)}
              className={`flex-none whitespace-nowrap rounded-[11px] border px-2.5 py-2.5 text-[13px] font-semibold ${
                deleteMode
                  ? "border-[#DC2626] bg-[#FEF4F4] text-[#DC2626]"
                  : "border-[#D3D8E1] bg-white hover:bg-surface-light"
              }`}
            >
              🗑 ลบรายชื่อ
            </button>
          </div>

          <div className="md:grid md:grid-cols-[minmax(0,1fr)_260px] md:items-start md:gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-7">
            <div>
              {/* Desktop quick actions row */}
              <div className="mb-1.5 hidden items-center justify-end gap-2.5 md:flex">
                <button
                  type="button"
                  onClick={allPresent}
                  className="whitespace-nowrap rounded-[10px] bg-[#087A6A] px-[15px] py-2.5 text-[13px] font-semibold text-white hover:brightness-105"
                >
                  {config.emoji} {config.allDoneLabel}
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="whitespace-nowrap rounded-[10px] border border-[#D3D8E1] bg-white px-[15px] py-2.5 text-[13px] font-semibold hover:bg-surface-light"
                >
                  ล้างสถานะ
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteMode((v) => !v)}
                  className={`whitespace-nowrap rounded-[10px] border px-[15px] py-2.5 text-[13px] font-semibold ${
                    deleteMode
                      ? "border-[#DC2626] bg-[#FEF4F4] text-[#DC2626]"
                      : "border-[#D3D8E1] bg-white hover:bg-surface-light"
                  }`}
                >
                  🗑 ลบรายชื่อ
                </button>
              </div>

              {config.kind === "attendance" && total > 0 && checked === total && !isHolidayDay && (
                <Link
                  href={inApp ? "/app/homeroom" : "/tools/homeroom"}
                  className="mb-3 flex items-center gap-3 rounded-2xl border border-[#C6C9FB] bg-[#F4F5FF] p-3.5 no-underline hover:border-primary md:p-4"
                >
                  <span className="text-[22px]">📋</span>
                  <span className="flex-1">
                    <span className="block text-[14px] font-bold text-ink md:text-[15px]">
                      เช็กชื่อครบแล้ว · ไปบันทึกโฮมรูม
                    </span>
                    <span className="block text-[12px] leading-[1.5] text-[#5A6273] md:text-[13px]">
                      จำนวนคนมา/ขาดของวันนี้จะเติมให้เองในบันทึกโฮมรูม
                    </span>
                  </span>
                  <span className="text-[18px] font-bold text-primary">→</span>
                </Link>
              )}

              {repeated.length > 0 && (
                <div className="mb-3 rounded-xl border border-[#F5D08A] bg-[#FFF8E6] px-3.5 py-2.5 text-[12.5px] leading-[1.6] text-[#8A5A1A] md:text-[13.5px]">
                  <b>มีชื่อซ้ำ:</b> {repeated.join(", ")} — บันทึกของคนชื่อเดียวกันจะรวมกัน
                  แก้ชื่อให้ต่างกันที่ “วางหลายชื่อ” เช่น เติมเลขที่ต่อท้าย
                </div>
              )}

              {dayUnrecorded && (
                <div className="mb-3 flex flex-col gap-3 rounded-2xl border-[1.5px] border-[#9FE3D3] bg-[#EEFBF7] p-4 md:flex-row md:items-center md:gap-4 md:p-[18px]">
                  <div className="flex-1">
                    <div className="text-[14.5px] font-bold text-[#0A6B5D] md:text-[15.5px]">
                      {date === today ? "วันนี้" : dateTextShort}{" "}
                      ยังไม่ได้บันทึก
                    </div>
                    <div className="mt-0.5 text-xs leading-[1.55] text-[#2F6B60] md:text-[13px]">
                      {config.startHint}
                    </div>
                    {absentShown.size > 0 && (
                      <div className="mt-1 text-xs font-semibold leading-[1.55] text-[#9B1C1C] md:text-[13px]">
                        จากเช็กชื่อ{date === today ? "วันนี้" : "วันนั้น"}: ไม่มาเรียน {absentShown.size} คน จะได้ ✗ ให้อัตโนมัติ
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 md:items-end">
                    <button
                      type="button"
                      onClick={allPresent}
                      className="min-h-[48px] whitespace-nowrap rounded-xl bg-[#087A6A] px-5 py-3 text-[15px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(10,147,128,.8)] hover:brightness-105"
                    >
                      {config.emoji} {config.allDoneLabel}
                    </button>
                    <button
                      type="button"
                      onClick={toggleHoliday}
                      className="min-h-[44px] text-[13px] font-semibold text-[#2F6B60] underline md:min-h-0"
                    >
                      {date === today ? "วันนี้หยุดเรียน" : "ตั้งเป็นวันหยุด"}
                    </button>
                  </div>
                </div>
              )}

              {isHolidayDay ? (
                <div className="rounded-2xl border-[1.5px] border-[#D3D8E1] bg-[#EEF0F3] p-[30px_20px] text-center md:rounded-[18px] md:p-[48px_24px]">
                  <div className="text-[28px]">🏖️</div>
                  <div className="mt-2 text-[15px] font-bold md:text-[16.5px]">วันหยุด</div>
                  <div className="mt-1 text-xs leading-[1.6] text-[#5F6778] md:text-[13.5px]">
                    ไม่นับวันนี้ใน % และเป็นช่องสีเทาในตารางรายเดือน
                  </div>
                  <button
                    type="button"
                    onClick={toggleHoliday}
                    className="mt-4 min-h-[44px] rounded-xl border border-[#D3D8E1] bg-white px-5 py-2.5 text-[13.5px] font-semibold hover:bg-surface-light"
                  >
                    ยกเลิกวันหยุด
                  </button>
                </div>
              ) : showEmpty ? (
                <div className="rounded-2xl border-[1.5px] border-dashed border-[#D3D8E1] bg-surface-light p-[30px_20px] text-center md:rounded-[18px] md:p-[56px_24px]">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF1FE] text-2xl md:mb-3.5 md:h-[58px] md:w-[58px] md:rounded-2xl md:text-[28px]">
                    🧑‍🏫
                  </div>
                  <div className="text-[14.5px] font-bold md:text-[16.5px]">
                    ยังไม่มีรายชื่อนักเรียน
                  </div>
                  <div className="mt-1.5 text-xs leading-[1.65] text-[#5F6778] md:mt-[7px] md:text-[13.5px]">
                    <span className="md:hidden">
                      เพิ่มชื่อทีละคน หรือวางรายชื่อทั้งห้องพร้อมกัน
                      <br />
                      ที่กล่อง “รายชื่อนักเรียน” ด้านล่าง
                    </span>
                    <span className="hidden md:inline">
                      เพิ่มชื่อทีละคน หรือวางรายชื่อทั้งห้องพร้อมกัน
                      <br />
                      ที่กล่อง “รายชื่อนักเรียน” ทางขวา
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {students.map((name, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 rounded-xl border border-[#E5E8EE] bg-white px-[11px] py-2.5 md:gap-3 md:rounded-[13px] md:px-3.5 md:py-[11px]"
                    >
                      <span className="w-[22px] flex-none font-mono text-[11px] text-[#656D7E] md:w-[26px] md:text-xs">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {/* The name wraps instead of truncating below md: the status
                      buttons take the width they need for a 44px touch target,
                      and a clipped student name would defeat the point. */}
                      <span className="min-w-0 flex-1 break-words text-[13px] font-medium md:overflow-hidden md:text-ellipsis md:whitespace-nowrap md:text-[14.5px]">
                        {name}
                        {absentShown.has(name) && (
                          <span className="ml-1.5 inline-block rounded-full bg-[#FEF0F0] px-2 py-0.5 align-middle text-[10.5px] font-semibold text-[#B42318] md:text-[11px]">
                            ไม่มาเรียน
                          </span>
                        )}
                      </span>
                      <div className="flex flex-none gap-1 md:gap-1.5">
                        {defs.map((d) => (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => setStatus(i, d.key)}
                            style={btnStyle(statuses[i] === d.key, d.color)}
                            aria-label={d.label}
                            aria-pressed={statuses[i] === d.key}
                            title={d.label}
                            className={
                              config.iconButtons
                                ? "flex h-11 w-11 items-center justify-center rounded-[10px] border text-xl font-bold leading-none md:h-10 md:w-10"
                                : "min-h-[44px] min-w-[44px] rounded-[9px] border px-[7px] py-[7px] text-[13px] font-semibold md:px-2.5 md:py-2 md:text-sm"
                            }
                          >
                            {config.iconButtons ? d.cell : d.label}
                          </button>
                        ))}
                      </div>
                      {deleteMode && (
                        <button
                          type="button"
                          onClick={() => removeStudent(i)}
                          aria-label={`ลบ ${name}`}
                          className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-[#F1C0C0] bg-[#FEF4F4] text-sm font-bold text-[#DC2626] hover:bg-[#FCE9E9] md:h-7 md:w-7"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar (desktop) */}
            <div className="hidden md:block">
              <div
                className="mb-3.5 rounded-[18px] p-[22px] text-white"
                style={{
                  background: "linear-gradient(135deg,#2A2775,#0A9380)",
                }}
              >
                <div className="mb-4 flex items-center gap-2.5">
                  <div className="flex-1">
                    <div className="text-xs text-[#C6C9FB]">บันทึกแล้ว</div>
                    <div className="font-mono text-[30px] font-semibold">
                      {checked}/{total}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {defs.map((d) => (
                    <div
                      key={d.key}
                      className="flex items-center justify-between rounded-[11px] bg-white/10 px-[13px] py-[11px]"
                    >
                      <span className="text-[13px] text-[#EAEBFF]">
                        {d.cell !== d.label && `${d.cell} `}
                        {d.label}
                      </span>
                      <span className="font-mono text-xl font-semibold">
                        {statuses.filter((x) => x === d.key).length}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <SaveScopeNote variant="sidebar" />

              <div className="rounded-[18px] border border-[#E5E8EE] bg-surface-light p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[15px] font-bold">
                    รายชื่อ ({total})
                  </span>
                  <span
                    onClick={toggleBulk}
                    className="cursor-pointer text-[12.5px] text-primary"
                  >
                    {bulkMode ? "✎ ทีละชื่อ" : "✎ วางหลายชื่อ"}
                  </span>
                </div>
                {bulkMode ? (
                  <div>
                    <textarea
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder="วางรายชื่อ ทีละบรรทัด…"
                      className="h-[180px] w-full resize-y rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-[13px] py-2.5 text-[13.5px] outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={applyBulk}
                      className="mt-2 w-full whitespace-nowrap rounded-[10px] bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                    >
                      ใช้รายชื่อนี้
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      onKeyDown={onKey}
                      placeholder="เพิ่มชื่อ… กด Enter"
                      className="min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-[13px] py-2.5 text-sm outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={addName}
                      className="flex-none whitespace-nowrap rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                    >
                      เพิ่ม
                    </button>
                  </div>
                )}
                <p className="mt-3 text-[11.5px] leading-[1.6] text-[#656D7E]">
                  แตะสถานะซ้ำเพื่อยกเลิก · บันทึกอัตโนมัติในเครื่องนี้ · ส่งออก
                  Excel เพื่อใช้งานต่อบนเครื่องอื่น
                </p>
              </div>
            </div>
          </div>

          {/* Manage names (mobile) */}
          <div className="mt-3.5 rounded-2xl border border-[#E5E8EE] bg-surface-light p-[15px] md:hidden">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-sm font-bold">
                รายชื่อนักเรียน ({total})
              </span>
              <span
                onClick={toggleBulk}
                className="cursor-pointer text-xs text-primary"
              >
                {bulkMode ? "✎ ทีละชื่อ" : "✎ วางหลายชื่อ"}
              </span>
            </div>
            {bulkMode ? (
              <div>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="วางรายชื่อ ทีละบรรทัด…"
                  className="h-[130px] w-full resize-y rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-3 py-2.5 text-[13px] outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={applyBulk}
                  className="mt-2 w-full whitespace-nowrap rounded-[10px] bg-primary py-2.5 text-[13.5px] font-semibold text-white hover:bg-primary-hover"
                >
                  ใช้รายชื่อนี้
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="เพิ่มชื่อ… กด Enter"
                  className="min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-3 py-2.5 text-[13.5px] outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={addName}
                  className="flex-none whitespace-nowrap rounded-[10px] bg-primary px-[15px] py-2.5 text-[13.5px] font-semibold text-white hover:bg-primary-hover"
                >
                  เพิ่ม
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Mobile help + fullscreen row */}
      <div className="tool-stage-actions flex justify-end gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          title="วิธีใช้"
          className="flex items-center gap-1.5 rounded-[10px] border border-border bg-white px-3 py-2 text-xs font-medium text-primary hover:bg-surface-light"
        >
          💡 วิธีใช้
        </button>
        <button
          type="button"
          onClick={toggleFull}
          title="เต็มจอ"
          className="flex items-center gap-1.5 rounded-[10px] border border-border bg-white px-3 py-2 text-xs font-medium text-ink hover:bg-surface-light"
        >
          ⛶ ฉายเต็มจอ
        </button>
      </div>
    </div>
  );
}
