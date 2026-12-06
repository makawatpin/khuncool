import type { DailyCheckKind } from "./config";
import { shiftSchoolDay, type CheckState } from "./days";

/*
 * "Work to come back to": school days before the current one on which a
 * daily record the teacher actually uses was left blank or half done.
 *
 * Only looks back a short way (LOOKBACK school days), only at records used
 * recently (something saved within ACTIVE_WINDOW school days), never before
 * the first day a record was used, and skips a day any record marks as a
 * holiday (school was closed for everyone).
 */

export const LOOKBACK = 5;
const ACTIVE_WINDOW = 10;

export interface BacklogEntry {
  kind: DailyCheckKind;
  done: number;
  total: number;
}

export interface BacklogDay {
  date: string;
  entries: BacklogEntry[];
}

export function findBacklog(
  states: Partial<Record<DailyCheckKind, CheckState | null | undefined>>,
  kinds: readonly DailyCheckKind[],
  currentDay: string,
): BacklogDay[] {
  const holidays = new Set<string>();
  for (const k of kinds) for (const h of states[k]?.holidays ?? []) holidays.add(h);

  const earlier: string[] = [];
  let d = currentDay;
  for (let i = 0; i < ACTIVE_WINDOW; i++) {
    d = shiftSchoolDay(d, -1);
    earlier.push(d);
  }
  const activeFrom = earlier[earlier.length - 1];

  const active = kinds.filter((k) => {
    const s = states[k];
    if (!s || !s.students.length) return false;
    return Object.keys(s.days).some((day) => day >= activeFrom && day <= currentDay);
  });

  const out: BacklogDay[] = [];
  for (const date of earlier.slice(0, LOOKBACK)) {
    if (holidays.has(date)) continue;
    const entries: BacklogEntry[] = [];
    for (const k of active) {
      const s = states[k]!;
      const first = Object.keys(s.days).sort()[0];
      if (!first || date < first) continue;
      const day = s.days[date] ?? {};
      const done = s.students.filter((n) => day[n]).length;
      if (done === s.students.length) continue;
      // A half-done day only counts when someone missing from it was already
      // in the class before it: a student added later has no status on the
      // days before they joined, and those days are not unfinished.
      const missingKnown =
        done === 0 ||
        s.students.some((n) => !day[n] && Object.entries(s.days).some(([d, e]) => d < date && e[n]));
      if (missingKnown) entries.push({ kind: k, done, total: s.students.length });
    }
    if (entries.length) out.push({ date, entries });
  }
  return out;
}
