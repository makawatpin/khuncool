"use client";

import Link from "@/components/SiteLink";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useAccountSheet } from "@/components/AccountSheet";
import { getSupabase } from "@/lib/supabase/client";
import { cloudUpdatedAt, decidePull } from "@/lib/cloudSyncPolicy";
import { DAILY_CHECKS, type DailyCheckKind } from "@/lib/dailyCheck/config";
import { fromIsoDate, latestSchoolDay, parseCheckState, type CheckState } from "@/lib/dailyCheck/days";
import { findBacklog, type BacklogDay } from "@/lib/dailyCheck/backlog";
import { useHour, useToday } from "@/lib/useToday";
import { CLASS_TOOLS, DAILY, RECORDS } from "./nav";
import { Icon } from "./AppShell";
import { InstallCard } from "./InstallApp";
import SkyOrb, { skyPhase } from "./SkyOrb";

/*
 * Home of the teacher web app: today's daily records in the order a morning
 * runs (attendance first, because toothbrushing and milk take absentees from
 * it), each with one cell per student coloured by today's status.
 *
 * Reads only. The device copy is the source; when signed in, a newer copy in
 * the account is shown instead (same rule the apps use on open), but nothing
 * is written here: opening the app does the real pull.
 */

const noop = () => () => {};

const KINDS: DailyCheckKind[] = ["attendance", "toothbrushing", "milk"];
const BLANK = "#E5E8EE";

type Loaded = Partial<Record<DailyCheckKind, CheckState | null>>;

function validKeys(kind: DailyCheckKind) {
  return new Set(DAILY_CHECKS[kind].statuses.map((s) => s.key));
}

function readLocal(kind: DailyCheckKind, date: string): CheckState | null {
  const raw = window.localStorage.getItem(DAILY_CHECKS[kind].lsKey);
  return raw ? parseCheckState(raw, date, validKeys(kind)) : null;
}

function useTodayStates(date: string | null): Loaded | null {
  const { user, ready } = useAuth();
  // `date` is null until after hydration, so localStorage is only read in the browser.
  const local = useMemo<Loaded | null>(() => {
    if (!date) return null;
    const out: Loaded = {};
    for (const k of KINDS) out[k] = readLocal(k, date);
    return out;
  }, [date]);
  const [cloud, setCloud] = useState<{ userId: string; date: string; states: Loaded } | null>(null);

  useEffect(() => {
    if (!date || !ready || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const supabase = await getSupabase();
        const { data } = await supabase
          .from("kc_state")
          .select("data,updated_at")
          .eq("user_id", user.id)
          .maybeSingle();
        const row =
          data?.data && typeof data.data === "object" ? (data.data as Record<string, unknown>) : null;
        if (!row || cancelled) return;
        const newer: Loaded = {};
        for (const k of KINDS) {
          if (row[k] === undefined) continue;
          const decision = decidePull({
            hasCloud: true,
            cloudAt: cloudUpdatedAt(row, k, data?.updated_at),
            localAt: parseInt(window.localStorage.getItem(`khuncool.__syncedAt.${k}`) || "0", 10),
            dirty: window.localStorage.getItem(`khuncool.__dirty.${k}`) === "1",
          });
          if (decision === "use-cloud") {
            newer[k] = parseCheckState(JSON.stringify(row[k]), date, validKeys(k));
          }
        }
        if (!cancelled) setCloud({ userId: user.id, date, states: newer });
      } catch {
        /* Offline or signed out mid-request: the device copy stays on screen. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, ready, user]);

  if (!local || !ready) return null;
  if (cloud && user && cloud.userId === user.id && cloud.date === date) {
    return { ...local, ...cloud.states };
  }
  return local;
}

function thaiDate(iso: string, opts: Intl.DateTimeFormatOptions) {
  return fromIsoDate(iso).toLocaleDateString("th-TH", opts);
}

interface RowSummary {
  total: number;
  done: number;
  holiday: boolean;
  cells: { name: string; color: string; label: string }[];
  counts: { label: string; color: string; n: number }[];
}

function summarize(kind: DailyCheckKind, state: CheckState | null | undefined, date: string): RowSummary | null {
  if (!state) return null;
  const config = DAILY_CHECKS[kind];
  const day = state.days[date] ?? {};
  const byKey = new Map(config.statuses.map((s) => [s.key, s]));
  const cells = state.students.map((name) => {
    const s = day[name] ? byKey.get(day[name]) : undefined;
    return { name, color: s?.color ?? BLANK, label: s?.label ?? "ยังไม่บันทึก" };
  });
  const counts = config.statuses
    .map((s) => ({ label: s.label, color: s.color, n: state.students.filter((n) => day[n] === s.key).length }))
    .filter((c) => c.n > 0);
  return {
    total: state.students.length,
    done: cells.filter((c) => c.color !== BLANK).length,
    holiday: state.holidays.includes(date),
    cells,
    counts,
  };
}

function checkStatus(summary: RowSummary | null, loading: boolean) {
  const finished = !!summary && summary.total > 0 && summary.done === summary.total;
  const started = !!summary && summary.done > 0;
  if (loading) return { done: false, needsAction: false, status: "กำลังโหลด…", action: "เปิด" };
  if (summary?.holiday) return { done: true, needsAction: false, status: "ตั้งเป็นวันหยุดแล้ว", action: "เปิดดู" };
  if (finished) return { done: true, needsAction: false, status: `ครบ ${summary.total} คนแล้ว`, action: "เปิดดู" };
  if (started)
    return { done: false, needsAction: true, status: `บันทึกแล้ว ${summary.done} จาก ${summary.total} คน`, action: "ทำต่อ" };
  if (summary) return { done: false, needsAction: true, status: `ยังไม่ได้บันทึก · ${summary.total} คน`, action: "เริ่มบันทึก" };
  return { done: false, needsAction: false, status: "ยังไม่ได้เริ่มใช้", action: "เริ่มใช้งาน" };
}

/*
 * One morning step. Phones get a compact row (icon, title and status, a small
 * button on the right, the class strip underneath) so the three steps fit
 * with little scrolling; the whole card is the link there. From md up it is
 * the tall card laid out three across.
 */
function CheckCard({ step, summary, loading }: { step: number; summary: RowSummary | null; loading: boolean }) {
  const nav = DAILY[step - 1];
  const s = checkStatus(summary, loading);
  const doneText = "text-[#08776B]";

  return (
    <li className="kc-clay relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 p-4 md:flex md:flex-col md:items-stretch md:p-5">
      <div className="row-span-2 md:flex md:items-start md:justify-between md:gap-3">
        <span className="relative block md:hidden">
          <Icon item={nav} size={40} />
          <span
            aria-hidden="true"
            className={`absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold ring-2 ring-white ${
              s.done ? "bg-[#08776B] text-white" : "bg-surface-panel text-ink-secondary"
            }`}
          >
            {s.done ? "✓" : step}
          </span>
        </span>
        <span className="hidden md:block">
          <Icon item={nav} size={48} />
        </span>
        <span
          className={`hidden h-7 min-w-7 items-center justify-center rounded-full px-2 text-[13px] font-bold md:flex ${
            s.done ? `bg-success-bg ${doneText}` : "bg-surface-panel text-ink-secondary"
          }`}
        >
          {s.done ? "✓ เสร็จ" : `ขั้นที่ ${step}`}
        </span>
      </div>
      <h3 className="col-start-2 row-start-1 m-0 self-end truncate md:self-auto font-anuphan md:whitespace-normal text-[16px] font-bold leading-snug text-ink md:mt-3.5 md:text-[18px]">
        {nav.title}
      </h3>
      <p
        className={`col-start-2 row-start-2 m-0 self-start truncate md:self-auto text-[13px] md:whitespace-normal md:mt-0.5 md:text-[14px] ${
          s.done ? `font-semibold ${doneText}` : "text-ink-secondary"
        }`}
      >
        {s.status}
      </p>

      {summary && summary.total > 0 && !summary.holiday && (
        <div className="col-span-2 col-start-2 mt-2.5 md:mt-3.5">
          <div
            className="flex flex-wrap gap-[3px]"
            role="img"
            aria-label={`บันทึกแล้ว ${summary.done} จาก ${summary.total} คน`}
          >
            {summary.cells.map((c, i) => (
              <span
                key={i}
                title={`${c.name}: ${c.label}`}
                className="h-[14px] w-[10px] rounded-[3px] md:h-[20px] md:w-[13px] md:rounded-[4px]"
                style={{ background: c.color }}
              />
            ))}
          </div>
          {summary.counts.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-secondary md:mt-2 md:text-[12.5px]">
              {summary.counts.map((c) => (
                <span key={c.label} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                  {c.label} {c.n}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* On phones the link's ::after covers the card, so a tap anywhere opens it. */}
      <div className="col-start-3 row-span-2 row-start-1 md:mt-auto md:pt-4">
        <Link
          href={nav.href}
          className={`kc-btn min-h-[44px] px-4 py-2 text-[13.5px] after:absolute after:inset-0 after:rounded-[22px] after:content-[''] md:w-full md:px-[18px] md:py-[11px] md:text-[14px] md:after:hidden ${
            s.needsAction ? "kc-btn-primary" : "kc-btn-soft"
          }`}
        >
          {s.action}
        </Link>
      </div>
    </li>
  );
}

/** Earlier school days left blank or half done, each kind a link that opens that day. */
function Backlog({ days }: { days: BacklogDay[] }) {
  return (
    <section aria-labelledby="backlog" className="mt-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="backlog" className="m-0 font-anuphan text-[20px] font-bold text-ink">
          งานที่ต้องกลับมาทำ
        </h2>
        <p className="m-0 text-[13px] text-ink-secondary">วันเรียนที่ผ่านมายังบันทึกไม่ครบ กดเพื่อเปิดวันนั้น</p>
      </div>
      <ul className="kc-clay m-0 list-none divide-y divide-[#EEF0F5] p-0">
        {days.map((d) => (
          <li key={d.date} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3.5 md:px-5">
            <span className="min-w-[150px] flex-1 text-[15px] font-semibold text-ink">
              {thaiDate(d.date, { weekday: "long", day: "numeric", month: "short" })}
            </span>
            <span className="flex flex-wrap gap-2">
              {d.entries.map((e) => {
                const nav = DAILY[KINDS.indexOf(e.kind)];
                const label = e.done ? `บันทึกแล้ว ${e.done}/${e.total}` : "ยังไม่ได้บันทึก";
                return (
                  <Link
                    key={e.kind}
                    href={`${nav.href}?date=${d.date}`}
                    aria-label={`${nav.title} ${label}`}
                    className="kc-press inline-flex items-center gap-1.5 rounded-[12px] bg-[#F4F4FE] px-3 py-2 text-[13.5px] font-bold text-[#3F41C9] no-underline shadow-[0_3px_0_#DCDCFB] hover:bg-[#ECECFD]"
                  >
                    <span aria-hidden="true">{nav.icon}</span>
                    {nav.short}
                    <span className="font-normal text-ink-secondary">· {e.done ? `${e.done}/${e.total}` : "ว่าง"}</span>
                  </Link>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[84px] w-[84px] flex-none" role="img" aria-label={`งานเช้าเสร็จ ${done} จาก ${total}`}>
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="8" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="#fff"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - (total ? done / total : 0))}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-anuphan text-[22px] font-bold">
          {done}/{total}
        </span>
        <span className="mt-1 text-[11px] text-white/85">เสร็จแล้ว</span>
      </span>
    </div>
  );
}

/** Same buckets as the sun / moon (skyPhase), so the words match the picture. */
function greeting(hour: number) {
  if (hour < 5) return "สวัสดีตอนดึก";
  if (hour < 12) return "สวัสดีตอนเช้า";
  if (hour < 17) return "สวัสดีตอนบ่าย";
  return "สวัสดีตอนเย็น";
}

/** First word of the profile name ("สมชาย ใจดี" → "สมชาย"), or nothing for an e-mail. */
function firstName(name: string | undefined) {
  if (!name || name.includes("@")) return "";
  return name.trim().split(/\s+/)[0] ?? "";
}

export default function TodayBoard() {
  const today = useToday();
  // Dates depend on the device clock, so they render after hydration only.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const date = mounted ? latestSchoolDay(today) : null;
  const states = useTodayStates(date);
  const { user, ready } = useAuth();
  const { openAccountSheet } = useAccountSheet();

  const weekend = mounted && date !== today;
  const room = states?.attendance?.room || states?.toothbrushing?.room || states?.milk?.room || "";
  const summaries = KINDS.map((k) => (states && date ? summarize(k, states[k], date) : null));
  const backlog = states && date ? findBacklog(states, KINDS, date) : [];
  const doneCount = summaries.filter((s) => checkStatus(s, !states).done).length;
  const name = firstName(user?.user_metadata?.full_name as string | undefined);
  const hour = useHour();
  const phase = hour === null ? null : skyPhase(hour);

  return (
    <div className="w-full px-4 py-4 md:px-6 md:py-6 xl:px-8 xl:py-8">
      {/* Hero: greeting, date and how much of the morning is done */}
      <header
        className={`relative overflow-hidden rounded-[28px] ${
          phase === "evening"
            ? "bg-[linear-gradient(135deg,#2B2A7A_0%,#3B37B8_50%,#0E5E63_100%)]"
            : "bg-[linear-gradient(135deg,#5C5EE6_0%,#4A46D6_45%,#0B7F6C_100%)]"
        } p-6 text-white shadow-[0_18px_36px_-22px_rgba(63,65,201,0.75)] md:p-8`}
      >
        <span aria-hidden="true" className="absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -bottom-20 right-28 h-40 w-40 rounded-full bg-white/[0.07]" />
        <div className="relative flex items-center gap-5">
          <div className="min-w-0 flex-1">
            {/* Sun or moon in front of the greeting and the date, as tall as the two lines */}
            <div className="flex items-center gap-3 md:gap-4">
              {phase && <SkyOrb phase={phase} />}
              <div className="min-w-0">
                <p className="m-0 text-[14.5px] text-white/90 md:text-[15.5px]">
                  {hour !== null ? `${greeting(hour)} ${name ? `ครู${name}` : "คุณครู"}` : "\u00a0"}
                </p>
                <h1 className="m-0 mt-1 font-anuphan text-[25px] text-white font-bold leading-[1.2] tracking-tight sm:text-[30px] md:text-[38px]">
                  {mounted ? thaiDate(today, { weekday: "long", day: "numeric", month: "long" }) : "\u00a0"}
                </h1>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
              {room && <span className="rounded-full bg-white/20 px-3 py-1 font-semibold">ห้อง {room}</span>}
              {mounted && (
                <span className="rounded-full bg-white/20 px-3 py-1">
                  {thaiDate(today, { year: "numeric" })}
                </span>
              )}
            </div>
          </div>
          {states && <ProgressRing done={doneCount} total={KINDS.length} />}
        </div>
        {weekend && date && (
          <p className="relative m-0 mt-4 rounded-[14px] bg-white/15 px-3.5 py-2 text-[13.5px]">
            วันนี้เป็นวันหยุดสุดสัปดาห์ ด้านล่างเป็นบันทึกของ{thaiDate(date, { weekday: "long", day: "numeric", month: "short" })}
          </p>
        )}
      </header>

      <InstallCard />

      {ready && !user && (
        <div className="kc-clay mt-4 flex flex-wrap items-center gap-3 px-5 py-4">
          <span aria-hidden="true" className="text-[22px]">
            ☁️
          </span>
          <p className="m-0 min-w-[200px] flex-1 text-[14px] leading-[1.6] text-ink-secondary">
            ตอนนี้ข้อมูลเก็บไว้ในเครื่องนี้เท่านั้น เข้าสู่ระบบ (ฟรี) เพื่อเปิดใช้ต่อจากมือถือหรือคอมเครื่องอื่นได้
          </p>
          <button type="button" onClick={openAccountSheet} className="kc-btn kc-btn-primary text-[13.5px]">
            เข้าสู่ระบบ
          </button>
        </div>
      )}

      <section aria-labelledby="today-checks" className="mt-7">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="today-checks" className="m-0 font-anuphan text-[20px] font-bold text-ink">
            งานเช้านี้
          </h2>
          <p className="m-0 text-[13px] text-ink-secondary">
            เช็กชื่อก่อน คนที่ขาดหรือลาจะได้ ✗ ในแปรงฟันและดื่มนมอัตโนมัติ
          </p>
        </div>
        <ol className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3">
          {KINDS.map((kind, i) => (
            <CheckCard key={kind} step={i + 1} loading={!states} summary={summaries[i]} />
          ))}
        </ol>
      </section>

      {backlog.length > 0 && <Backlog days={backlog} />}

      <section aria-labelledby="other-records" className="mt-8">
        <h2 id="other-records" className="m-0 mb-3 font-anuphan text-[20px] font-bold text-ink">
          บันทึกอื่น
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {RECORDS.map((r) => (
            <Link key={r.href} href={r.href} className="kc-clay kc-press flex items-center gap-3 p-3.5 text-ink no-underline">
              <Icon item={r} size={42} />
              <span className="flex-1 text-[15px] font-semibold">{r.title}</span>
              <span aria-hidden="true" className="text-[18px] text-ink-secondary">
                ›
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="class-tools" className="mt-8">
        <h2 id="class-tools" className="m-0 mb-3 font-anuphan text-[20px] font-bold text-ink">
          ใช้หน้าชั้นเรียน
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CLASS_TOOLS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="kc-clay kc-press flex flex-col items-center gap-2 px-3 py-4 text-center text-[14px] font-semibold text-ink no-underline"
            >
              <Icon item={t} size={50} />
              {t.title}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
