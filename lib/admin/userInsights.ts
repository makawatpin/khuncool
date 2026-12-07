/**
 * Shapes Supabase auth users (plus their tool_events) into the rows the admin
 * users tab shows, and counts them up for the breakdown cards. Pure, so the
 * API route and the client share it and the tests need no Supabase.
 */

import { isSiteTool } from "./isSiteTool";

export interface RawAuthUser {
  id: string;
  email?: string | null;
  created_at: string;
  last_sign_in_at?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}

export interface ToolEventRow {
  tool: string;
  user_id: string | null;
  created_at: string;
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  school: string;
  province: string;
  level: string;
  /** The chosen channel, e.g. "TikTok" or "อื่น ๆ". */
  source: string;
  /** What they typed when the channel is "อื่น ๆ". */
  sourceOther: string;
  /** "email", "google", … from app_metadata.provider. */
  provider: string;
  /** When they accepted the privacy policy; null = profile gate not passed. */
  consentAt: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  /** Tool uses in the events window (30 days). */
  events: number;
  lastEventAt: string | null;
  /** Most-used tools in the window, busiest first (at most 5). */
  topTools: { tool: string; count: number }[];
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function toAdminUserRows(
  users: RawAuthUser[],
  events: ToolEventRow[],
): AdminUserRow[] {
  const byUser = new Map<string, { count: number; last: string; tools: Map<string, number> }>();
  for (const e of events) {
    if (!e.user_id || !isSiteTool(e.tool)) continue;
    let entry = byUser.get(e.user_id);
    if (!entry) {
      entry = { count: 0, last: e.created_at, tools: new Map() };
      byUser.set(e.user_id, entry);
    }
    entry.count += 1;
    if (e.created_at > entry.last) entry.last = e.created_at;
    entry.tools.set(e.tool, (entry.tools.get(e.tool) || 0) + 1);
  }

  return users
    .map((u) => {
      const m = u.user_metadata || {};
      const activity = byUser.get(u.id);
      return {
        id: u.id,
        email: u.email ?? "",
        fullName: str(m.full_name) || str(m.name),
        school: str(m.school),
        province: str(m.province),
        level: str(m.level),
        source: str(m.source),
        sourceOther: str(m.source_other),
        provider: str(u.app_metadata?.provider) || "email",
        consentAt: str(m.consent_at) || null,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        events: activity?.count ?? 0,
        lastEventAt: activity?.last ?? null,
        topTools: activity
          ? [...activity.tools.entries()]
              .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
              .slice(0, 5)
              .map(([tool, count]) => ({ tool, count }))
          : [],
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Label used for users who have not answered a question. */
export const UNANSWERED = "ยังไม่ระบุ";

/**
 * Counts rows by one field, busiest first, with unanswered rows last under
 * UNANSWERED. With `limit`, the tail past it is folded into "อื่น ๆ (n)".
 */
export function countBy(
  rows: AdminUserRow[],
  pick: (r: AdminUserRow) => string,
  limit?: number,
): { label: string; count: number; key: string }[] {
  const counts = new Map<string, number>();
  let blank = 0;
  for (const r of rows) {
    const v = pick(r);
    if (!v) blank += 1;
    else counts.set(v, (counts.get(v) || 0) + 1);
  }
  let list = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th"))
    .map(([label, count]) => ({ label, count, key: label }));
  if (limit && list.length > limit) {
    const rest = list.slice(limit);
    list = list.slice(0, limit);
    list.push({
      label: `อื่น ๆ (${rest.length})`,
      count: rest.reduce((a, b) => a + b.count, 0),
      key: "",
    });
  }
  if (blank) list.push({ label: UNANSWERED, count: blank, key: UNANSWERED });
  return list;
}

export function toCsv(rows: AdminUserRow[]): string {
  const header = [
    "email", "ชื่อ", "โรงเรียน", "จังหวัด", "ระดับชั้น", "รู้จักจาก", "ระบุเพิ่ม",
    "สมัครด้วย", "ยอมรับนโยบาย", "สมัครเมื่อ", "ล็อกอินล่าสุด", "ใช้งาน 30 วัน",
  ];
  const cell = (v: string | number | null) => {
    const s = v === null ? "" : String(v);
    // Quote everything, and defuse spreadsheet formulas from user input.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = rows.map((r) =>
    [
      r.email, r.fullName, r.school, r.province, r.level, r.source, r.sourceOther,
      r.provider, r.consentAt, r.createdAt, r.lastSignInAt, r.events,
    ].map(cell).join(","),
  );
  // BOM so Excel opens the Thai text as UTF-8.
  return "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
}
