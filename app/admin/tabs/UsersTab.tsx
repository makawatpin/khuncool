"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAdminFetch } from "../useAdminFetch";
import { ErrorCard, StatGridSkeleton } from "./ErrorCard";
import { bangkokDay } from "@/lib/admin/bangkokDay";
import {
  countBy,
  toCsv,
  UNANSWERED,
  type AdminUserRow,
} from "@/lib/admin/userInsights";
import { REFERRAL_SOURCES, TEACHING_LEVELS, PROVINCES } from "@/lib/auth/signupOptions";

interface UsersResponse {
  windowDays: number;
  users: AdminUserRow[];
}

const CARD =
  "rounded-[--radius-card] border border-border bg-surface-card p-4 shadow-[0_4px_14px_-8px_rgba(26,29,38,0.15)]";

/* ---------- filters ---------- */

interface Filters {
  q: string;
  source: string;
  level: string;
  province: string;
  status: "" | "complete" | "incomplete";
  provider: "" | "google" | "email";
}

const NO_FILTERS: Filters = { q: "", source: "", level: "", province: "", status: "", provider: "" };

type FieldKey = "source" | "level" | "province";

function matchField(value: string, wanted: string) {
  if (!wanted) return true;
  if (wanted === UNANSWERED) return !value;
  return value === wanted;
}

/** Applies every filter except `skip`, so each breakdown card can show how the
 *  other filters split across its own field (cross-filtering). */
function applyFilters(rows: AdminUserRow[], f: Filters, skip?: FieldKey) {
  const q = f.q.trim().toLowerCase();
  return rows.filter((u) => {
    if (q) {
      const hay = `${u.email} ${u.fullName} ${u.school} ${u.province} ${u.sourceOther}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (skip !== "source" && !matchField(u.source, f.source)) return false;
    if (skip !== "level" && !matchField(u.level, f.level)) return false;
    if (skip !== "province" && !matchField(u.province, f.province)) return false;
    if (f.status === "complete" && !u.consentAt) return false;
    if (f.status === "incomplete" && u.consentAt) return false;
    if (f.provider === "google" && u.provider !== "google") return false;
    if (f.provider === "email" && u.provider === "google") return false;
    return true;
  });
}

type SortKey = "createdAt" | "lastSignInAt" | "events";

/* ---------- tab ---------- */

export default function UsersTab() {
  const state = useAdminFetch<UsersResponse>("/api/admin/users");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "createdAt", desc: true });
  const [openId, setOpenId] = useState<string | null>(null);

  const data = state.status === "ok" ? state.data : null;
  const rows = useMemo(() => data?.users ?? [], [data]);
  const windowDays = state.status === "ok" ? state.data.windowDays : 30;

  const filtered = useMemo(() => {
    const list = applyFilters(rows, filters);
    const val = (u: AdminUserRow) =>
      sort.key === "events" ? u.events : (u[sort.key] ?? "");
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const c = x < y ? -1 : x > y ? 1 : 0;
      return sort.desc ? -c : c;
    });
  }, [rows, filters, sort]);

  const breakdowns = useMemo(
    () => ({
      source: countBy(applyFilters(rows, filters, "source"), (r) => r.source),
      level: countBy(applyFilters(rows, filters, "level"), (r) => r.level),
      province: countBy(applyFilters(rows, filters, "province"), (r) => r.province, 8),
    }),
    [rows, filters],
  );

  if (state.status === "loading") return <StatGridSkeleton />;
  if (state.status === "error") return <ErrorCard message={state.error} />;

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const toggleField = (field: FieldKey, key: string) => {
    if (!key) return; // the folded "อื่น ๆ (n)" bar has no single value
    set({ [field]: filters[field] === key ? "" : key });
  };

  const total = rows.length;
  const complete = rows.filter((u) => u.consentAt).length;
  const google = rows.filter((u) => u.provider === "google").length;
  const active = rows.filter((u) => u.events > 0).length;
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const open = openId ? rows.find((u) => u.id === openId) ?? null : null;

  const exportCsv = () => {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `khuncool-users-${bangkokDay()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="สมาชิกทั้งหมด" value={total} />
        <StatCard
          label="กรอกข้อมูลครบ"
          value={complete}
          hint={`${pct(complete, total)}% · ยังไม่ครบ ${total - complete} คน`}
          meter={total ? complete / total : 0}
        />
        <StatCard
          label="สมัครด้วย Google"
          value={google}
          hint={`${pct(google, total)}% · อีเมล ${total - google} คน`}
          meter={total ? google / total : 0}
        />
        <StatCard
          label={`ใช้งานใน ${windowDays} วัน`}
          value={active}
          hint={`${pct(active, total)}% ของสมาชิก`}
          meter={total ? active / total : 0}
        />
      </div>

      {/* Breakdowns — click a bar to filter */}
      <div className="grid gap-4 lg:grid-cols-3">
        <BreakdownCard
          title="รู้จัก khuncool จาก"
          items={breakdowns.source}
          active={filters.source}
          onPick={(k) => toggleField("source", k)}
        />
        <BreakdownCard
          title="ระดับชั้นที่สอน"
          items={breakdowns.level}
          active={filters.level}
          onPick={(k) => toggleField("level", k)}
        />
        <BreakdownCard
          title="จังหวัด"
          items={breakdowns.province}
          active={filters.province}
          onPick={(k) => toggleField("province", k)}
        />
      </div>

      {/* Filter bar */}
      <div className={`${CARD} space-y-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">
              <SearchIcon />
            </span>
            <input
              value={filters.q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="ค้นหาอีเมล ชื่อ โรงเรียน หรือจังหวัด"
              aria-label="ค้นหาสมาชิก"
              className="w-full rounded-lg border border-border bg-surface-card py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-card px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <DownloadIcon /> ส่งออก CSV
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="ช่องทาง"
            value={filters.source}
            options={[...REFERRAL_SOURCES, UNANSWERED]}
            onChange={(v) => set({ source: v })}
          />
          <FilterSelect
            label="ระดับชั้น"
            value={filters.level}
            options={[...TEACHING_LEVELS, UNANSWERED]}
            onChange={(v) => set({ level: v })}
          />
          <FilterSelect
            label="จังหวัด"
            value={filters.province}
            options={[...PROVINCES, UNANSWERED]}
            onChange={(v) => set({ province: v })}
          />
          <FilterSelect
            label="ข้อมูล"
            value={filters.status}
            options={[
              { value: "complete", label: "กรอกครบ" },
              { value: "incomplete", label: "ยังไม่ครบ" },
            ]}
            onChange={(v) => set({ status: v as Filters["status"] })}
          />
          <FilterSelect
            label="สมัครด้วย"
            value={filters.provider}
            options={[
              { value: "google", label: "Google" },
              { value: "email", label: "อีเมล" },
            ]}
            onChange={(v) => set({ provider: v as Filters["provider"] })}
          />
          <span className="ml-auto text-xs text-ink-muted">
            แสดง <b className="font-semibold text-ink">{filtered.length}</b> จาก {total} คน
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters(NO_FILTERS)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[--radius-card] border border-border bg-surface-card">
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="sticky top-0 z-[1] bg-surface-card text-xs">
              <tr className="border-b border-border text-left text-ink-muted">
                <th className="p-3 font-semibold">ครู</th>
                <th className="p-3 font-semibold">โรงเรียน</th>
                <th className="p-3 font-semibold">ระดับชั้น</th>
                <th className="p-3 font-semibold">รู้จักจาก</th>
                <SortTh label={`ใช้งาน ${windowDays} วัน`} k="events" sort={sort} onSort={setSort} />
                <SortTh label="สมัครเมื่อ" k="createdAt" sort={sort} onSort={setSort} />
                <SortTh label="ล็อกอินล่าสุด" k="lastSignInAt" sort={sort} onSort={setSort} />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-ink-muted">
                    ไม่พบสมาชิกตามตัวกรองนี้
                  </td>
                </tr>
              )}
              {filtered.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => setOpenId(u.id)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-panel"
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar user={u} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-semibold text-ink">
                            {u.fullName || "ไม่มีชื่อ"}
                          </span>
                          {!u.consentAt && (
                            <span
                              title="ยังไม่ได้กรอกข้อมูลชุดใหม่"
                              className="flex-none rounded-full bg-warning/15 px-1.5 py-px text-[10px] font-semibold text-warning"
                            >
                              ยังไม่ครบ
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 truncate text-xs text-ink-muted">
                          {u.provider === "google" && <GoogleDot />}
                          {u.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[220px] p-3">
                    <div className="truncate text-ink">{u.school || "-"}</div>
                    <div className="truncate text-xs text-ink-muted">{u.province || "-"}</div>
                  </td>
                  <td className="p-3">{u.level ? <Chip>{u.level}</Chip> : <Dash />}</td>
                  <td className="p-3">
                    {u.source ? (
                      <Chip title={u.sourceOther || undefined}>
                        {u.sourceOther ? `${u.source}: ${u.sourceOther}` : u.source}
                      </Chip>
                    ) : (
                      <Dash />
                    )}
                  </td>
                  <td className="p-3">
                    <ActivityCell events={u.events} last={u.lastEventAt} />
                  </td>
                  <td className="whitespace-nowrap p-3 text-ink-secondary">
                    {/* Thai calendar days, not the UTC half of the timestamp. */}
                    {formatDay(u.createdAt)}
                  </td>
                  <td className="whitespace-nowrap p-3 text-ink-secondary">
                    {u.lastSignInAt ? formatDay(u.lastSignInAt) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && <UserDrawer user={open} windowDays={windowDays} onClose={() => setOpenId(null)} />}
    </div>
  );
}

/* ---------- pieces ---------- */

function StatCard({
  label,
  value,
  hint,
  meter,
}: {
  label: string;
  value: number;
  hint?: string;
  meter?: number;
}) {
  return (
    <div className={CARD}>
      <p className="mb-1 text-xs text-ink-muted">{label}</p>
      <p className="font-anuphan text-2xl font-extrabold text-ink">{value.toLocaleString("th-TH")}</p>
      {meter !== undefined && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-panel">
          <div className="h-full rounded-full bg-primary" style={{ width: `${meter * 100}%` }} />
        </div>
      )}
      {hint && <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}

function BreakdownCard({
  title,
  items,
  active,
  onPick,
}: {
  title: string;
  items: { label: string; count: number; key: string }[];
  active: string;
  onPick: (key: string) => void;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  const total = items.reduce((a, b) => a + b.count, 0);
  return (
    <div className={CARD}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-anuphan text-sm font-bold text-ink">{title}</h3>
        {active && (
          <button
            type="button"
            onClick={() => onPick(active)}
            className="text-[11px] font-semibold text-primary hover:underline"
          >
            ล้าง
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">ไม่มีข้อมูล</p>
      ) : (
        <ul className="space-y-1">
          {items.map((it) => {
            const isActive = active && active === it.key;
            const dim = active && !isActive;
            const blank = it.key === UNANSWERED;
            return (
              <li key={it.label}>
                <button
                  type="button"
                  onClick={() => onPick(it.key)}
                  disabled={!it.key}
                  aria-pressed={!!isActive}
                  className={`group w-full rounded-lg px-2 py-1.5 text-left transition-colors enabled:hover:bg-surface-panel ${
                    isActive ? "bg-primary/10" : ""
                  } ${dim ? "opacity-50" : ""}`}
                >
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <span className={`truncate ${blank ? "text-ink-muted italic" : "font-medium text-ink"}`}>
                      {it.label}
                    </span>
                    <span className="flex-none tabular-nums text-ink-muted">
                      {it.count} · {pct(it.count, total)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-panel">
                    <div
                      className={`h-full rounded-full ${
                        blank ? "bg-ink-faint/40" : "bg-gradient-to-r from-primary to-accent"
                      }`}
                      style={{ width: `${(it.count / max) * 100}%` }}
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (string | { value: string; label: string })[];
  onChange: (v: string) => void;
}) {
  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
        value ? "border-primary bg-primary/5 text-primary" : "border-border text-ink-muted"
      }`}
    >
      <span className="font-semibold">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-[140px] bg-transparent text-xs font-medium text-ink outline-none"
      >
        <option value="">ทั้งหมด</option>
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function SortTh({
  label,
  k,
  sort,
  onSort,
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; desc: boolean };
  onSort: (s: { key: SortKey; desc: boolean }) => void;
}) {
  const active = sort.key === k;
  return (
    <th className="p-3 font-semibold" aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"}>
      <button
        type="button"
        onClick={() => onSort({ key: k, desc: active ? !sort.desc : true })}
        className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {label}
        <span className={`text-[10px] ${active ? "text-primary" : "text-ink-faint"}`}>
          {active ? (sort.desc ? "▼" : "▲") : "↕"}
        </span>
      </button>
    </th>
  );
}

function ActivityCell({ events, last }: { events: number; last: string | null }) {
  if (!events) return <span className="text-xs text-ink-faint">ไม่ได้ใช้</span>;
  return (
    <div>
      <span className="font-semibold tabular-nums text-ink">{events.toLocaleString("th-TH")}</span>
      <span className="text-xs text-ink-muted"> ครั้ง</span>
      {last && <div className="text-xs text-ink-muted">ล่าสุด {formatDay(last)}</div>}
    </div>
  );
}

function UserDrawer({
  user: u,
  windowDays,
  onClose,
}: {
  user: AdminUserRow;
  windowDays: number;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const maxTool = Math.max(1, ...u.topTools.map((t) => t.count));

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-ink/40" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`ข้อมูล ${u.fullName || u.email}`}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[420px] flex-col overflow-y-auto bg-surface-card shadow-device-frame"
      >
        <div className="flex items-start gap-3 border-b border-border p-5">
          <Avatar user={u} large />
          <div className="min-w-0 flex-1">
            <h2 className="font-anuphan truncate text-lg font-extrabold text-ink">
              {u.fullName || "ไม่มีชื่อ"}
            </h2>
            <p className="truncate text-sm text-ink-muted">{u.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip>{u.provider === "google" ? "Google" : "อีเมล"}</Chip>
              {u.consentAt ? (
                <span className="rounded-full bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success">
                  ✓ กรอกข้อมูลครบ
                </span>
              ) : (
                <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">
                  ยังไม่กรอกข้อมูลชุดใหม่
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-border text-sm text-ink-secondary hover:bg-surface-panel"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5 p-5">
          <Section title="ข้อมูลครู">
            <Field label="โรงเรียน" value={u.school} />
            <Field label="จังหวัด" value={u.province} />
            <Field label="ระดับชั้นที่สอน" value={u.level} />
            <Field
              label="รู้จักจาก"
              value={u.sourceOther ? `${u.source} — ${u.sourceOther}` : u.source}
            />
          </Section>

          <Section title="บัญชี">
            <Field label="สมัครเมื่อ" value={formatThai(u.createdAt)} />
            <Field label="ล็อกอินล่าสุด" value={u.lastSignInAt ? formatThai(u.lastSignInAt) : ""} />
            <Field label="ยอมรับนโยบาย" value={u.consentAt ? formatThai(u.consentAt) : ""} />
          </Section>

          <Section title={`การใช้งาน ${windowDays} วันล่าสุด`}>
            <div className="mb-2 flex items-baseline gap-2">
              <span className="font-anuphan text-2xl font-extrabold text-ink">{u.events}</span>
              <span className="text-xs text-ink-muted">
                ครั้ง{u.lastEventAt && ` · ล่าสุด ${formatThai(u.lastEventAt)}`}
              </span>
            </div>
            {u.topTools.length === 0 ? (
              <p className="text-sm text-ink-muted">ยังไม่ได้ใช้เครื่องมือในช่วงนี้</p>
            ) : (
              <ul className="space-y-2">
                {u.topTools.map((t) => (
                  <li key={t.tool}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-ink">{t.tool}</span>
                      <span className="tabular-nums text-ink-muted">{t.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-panel">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                        style={{ width: `${(t.count / maxTool) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-panel px-3 py-2">
            <code className="truncate text-[11px] text-ink-muted">{u.id}</code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(u.id).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
              className="flex-none text-[11px] font-semibold text-primary hover:underline"
            >
              {copied ? "คัดลอกแล้ว" : "คัดลอก ID"}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="flex-none text-ink-muted">{label}</span>
      <span className={`text-right ${value ? "font-medium text-ink" : "text-ink-faint"}`}>
        {value || UNANSWERED}
      </span>
    </div>
  );
}

function Avatar({ user, large = false }: { user: AdminUserRow; large?: boolean }) {
  const ch = (user.fullName || user.email || "?").trim().charAt(0).toUpperCase();
  return (
    <span
      className={`flex flex-none items-center justify-center rounded-full bg-primary/15 font-bold text-primary ${
        large ? "h-12 w-12 text-lg" : "h-8 w-8 text-xs"
      }`}
    >
      {ch}
    </span>
  );
}

function Chip({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className="inline-block max-w-[180px] truncate rounded-full bg-surface-panel px-2 py-0.5 text-xs font-medium text-ink-secondary"
    >
      {children}
    </span>
  );
}

function Dash() {
  return <span className="text-ink-faint">-</span>;
}

function GoogleDot() {
  return (
    <span title="สมัครด้วย Google" className="flex-none text-[10px] font-bold text-[#4285F4]">
      G
    </span>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="5" />
      <line x1="11.8" y1="11.8" x2="15.5" y2="15.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 2.5v9M5.5 8 9 11.5 12.5 8M3 14.5h12" />
    </svg>
  );
}

/* ---------- format ---------- */

function pct(n: number, total: number) {
  return total ? Math.round((n / total) * 100) : 0;
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "2-digit",
  });
}

function formatThai(iso: string): string {
  return new Date(iso).toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short",
  });
}
