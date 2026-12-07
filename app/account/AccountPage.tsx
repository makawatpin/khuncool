"use client";

import Link from "@/components/SiteLink";
import { useEffect, useState } from "react";
import { PROVINCES, TEACHING_LEVELS } from "@/lib/auth/signupOptions";
import { useAuth } from "@/lib/auth/AuthProvider";
import { AccountForm } from "@/components/AccountSheet";
import ReportHeaderCard from "@/components/ReportHeaderCard";
import { getKhuncoolLocalStorageKeys } from "@/lib/khuncoolLocalKeys";
import { getPendingSyncApps } from "@/lib/useCloudSync";

const GUEST_PERKS = [
  { mark: "✓", color: "text-success", text: "ใช้ได้ครบทุกเครื่องมือ ไม่จำกัด" },
  { mark: "✓", color: "text-success", text: "ไม่ต้องกรอกอะไรเลย เปิดใช้ทันที" },
  { mark: "✗", color: "text-error", text: "เปลี่ยนเครื่องแล้วข้อมูลไม่ตามไป" },
  { mark: "✗", color: "text-error", text: "ล้างเบราว์เซอร์ = ข้อมูลหาย" },
];

const MEMBER_PERKS = [
  "ใช้ได้ครบเหมือนกัน ไม่มีอะไรถูกล็อก",
  "ข้อมูลตามตัวไปทุกเครื่อง ทุกเบราว์เซอร์",
  "ล้างเครื่อง/เปลี่ยนมือถือก็กู้คืนได้",
  "ใช้ได้ทั้งอีเมล+รหัสผ่าน หรือ Google",
];

const SYNC_ITEMS = [
  { icon: "🏫", title: "ห้องเรียน + รายชื่อ", sub: "ทะเบียนนักเรียนกลาง", bg: "bg-[#E1E3FD]" },
  { icon: "✅", title: "การเช็กชื่อ", sub: "สถานะรายวัน", bg: "bg-[#D0FBEF]" },
  { icon: "💰", title: "เงินออม/คะแนน", sub: "ยอดและรายการ", bg: "bg-[#FFEAD5]" },
  { icon: "🔀", title: "การแบ่งกลุ่ม", sub: "ค่าที่ตั้งไว้", bg: "bg-[#E1E3FD]" },
  { icon: "🎯", title: "คลังคำถาม", sub: "คำถามที่สร้างเอง", bg: "bg-[#FFEAD5]" },
  { icon: "⏱️", title: "ตั้งค่าเครื่องมือ", sub: "จับเวลา วงล้อ แข่งเป็ด", bg: "bg-[#D0FBEF]" },
];

// The daily records open in the teacher web app (/app), entered with a full
// page load so AdSense Auto ads do not follow (see components/SiteOnly.tsx).
const QUICK_LINK_APPS = [
  { icon: "🏠", title: "แอปครู (บันทึกวันนี้)", bg: "bg-[#E1E3FD]", href: "/app" },
  { icon: "📋", title: "บันทึกโฮมรูม", bg: "bg-[#E1E3FD]", href: "/app/homeroom" },
  { icon: "✅", title: "เช็กชื่อนักเรียน", bg: "bg-[#D0FBEF]", href: "/app/attendance" },
  { icon: "💰", title: "ออมเงินนักเรียน", bg: "bg-[#FFEAD5]", href: "/app/savings" },
  { icon: "🪥", title: "บันทึกการแปรงฟัน", bg: "bg-[#E0F7FA]", href: "/app/toothbrushing" },
  { icon: "🥛", title: "บันทึกการดื่มนม", bg: "bg-[#FFF4D6]", href: "/app/milk" },
  { icon: "🔀", title: "สุ่มแบ่งกลุ่ม", bg: "bg-[#E1E3FD]", href: "/group-maker" },
  { icon: "🎡", title: "วงล้อสุ่มชื่อ", bg: "bg-[#E1E3FD]", href: "/random-name-picker" },
  { icon: "🎯", title: "สุ่มคำถามหน้าชั้น", bg: "bg-[#FFEAD5]", href: "/random-question" },
  { icon: "⏱️", title: "จับเวลา / นับถอยหลัง", bg: "bg-[#D0FBEF]", href: "/timer" },
  { icon: "🦆", title: "เกมแข่งเป็ด", bg: "bg-[#D0FBEF]", href: "/duck-race" },
];

export default function AccountPage() {
  const { ready, user } = useAuth();

  if (!ready) {
    return <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white px-6 py-9 pb-16" />;
  }

  return user ? <MemberAccount /> : <GuestAccount />;
}

function GuestAccount() {
  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white px-6 py-9 pb-16">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-success-bg px-3.5 py-1.5 text-[12.5px] font-semibold text-success whitespace-nowrap">
            ✓ ฟรีถาวร ไม่มีแพ็กเกจเสียเงิน
          </span>
          <h1 className="mt-[18px] mb-3 text-[40px] font-bold leading-[1.16] tracking-tight text-ink text-pretty">
            ใช้ได้เลยไม่ต้องล็อกอิน
            <br />
            <span className="bg-gradient-to-br from-primary to-teal-600 bg-clip-text text-transparent">
              สมัครเมื่ออยากใช้ข้ามเครื่อง
            </span>
          </h1>
          <p className="mb-[26px] max-w-[520px] text-[16.5px] leading-[1.65] text-ink-secondary text-pretty">
            ทุกเครื่องมือของ khuncool เปิดใช้ได้ทันที ข้อมูลเก็บไว้ในเครื่องนี้ —
            ถ้าสมัครบัญชี (ฟรี) ห้องเรียน รายชื่อนักเรียน การเช็กชื่อ และเงินออม
            จะถูกเก็บในบัญชีคุณ เปิดจากเครื่องไหนก็เจอข้อมูลเดิม
          </p>

          <div className="mb-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="rounded-card border border-border bg-surface-card p-[18px]">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="text-[17px]">◔</span>
                <span className="text-[14.5px] font-bold text-ink">ไม่ล็อกอิน</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {GUEST_PERKS.map((g) => (
                  <div
                    key={g.text}
                    className="flex gap-2 text-[13px] leading-[1.5] text-ink-secondary"
                  >
                    <span className={`flex-none ${g.color}`}>{g.mark}</span>
                    <span>{g.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-card border border-[#C6C9FB] bg-gradient-to-br from-[#EFF0FE] to-white p-[18px]">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="text-[17px]">☁️</span>
                <span className="text-[14.5px] font-bold text-ink">สมัครฟรี</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {MEMBER_PERKS.map((m) => (
                  <div
                    key={m}
                    className="flex gap-2 text-[13px] leading-[1.5] text-ink-secondary"
                  >
                    <span className="flex-none text-success">✓</span>
                    <span>{m}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-card border border-border bg-surface-card p-5">
            <div className="mb-3 text-[14.5px] font-bold text-ink">
              ข้อมูลที่จะซิงก์ให้คุณ
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SYNC_ITEMS.map((s) => (
                <div
                  key={s.title}
                  className="flex items-center gap-2.5 rounded-card-sm border border-border px-3 py-2.5"
                >
                  <div
                    className={`flex h-8 w-8 flex-none items-center justify-center rounded-[9px] text-base ${s.bg}`}
                  >
                    {s.icon}
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-ink">{s.title}</div>
                    <div className="text-[11px] text-ink-faint">{s.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <ReportHeaderCard />
          </div>
        </div>

        <div className="sticky top-[92px] rounded-card-lg border border-border bg-surface-card p-7 shadow-cta">
          {/* onSkip intentionally omitted: this page renders its own
              "ยังไม่สมัคร" skip link below, so passing onSkip here would
              render a second, duplicate skip affordance inside the form. */}
          <AccountForm />
          <div className="mt-5 border-t border-border pt-4 text-[11.5px] leading-[1.6] text-ink-faint">
            การสมัครถือว่ายอมรับ <a href="#" className="text-primary hover:text-primary-hover">เงื่อนไขการใช้งาน</a>{" "}
            และ{" "}
            <a href="#" className="text-primary hover:text-primary-hover">
              นโยบายความเป็นส่วนตัว (PDPA)
            </a>{" "}
            · ข้อมูลของคุณเห็นได้เฉพาะบัญชีคุณเท่านั้น
          </div>
          <div className="mt-3 text-center">
            <Link href="/" className="text-[13px] font-semibold text-ink-secondary hover:text-ink">
              ยังไม่สมัคร — ใช้แบบเก็บในเครื่องต่อ →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function MemberAccount() {
  const { user, updateProfile, resetPassword, signOut, deleteAccount } = useAuth();
  const meta = (user?.user_metadata || {}) as {
    full_name?: string;
    school?: string;
    province?: string;
    level?: string;
    consent_at?: string;
    avatar_url?: string;
    picture?: string;
  };
  const email = user?.email || "";
  // Lazy-initialized from `user_metadata`/localStorage on first render
  // instead of synced via a `useEffect`+`setState` — this component only
  // mounts once `user` is already populated (see `AccountPage` above),
  // so there's no later async arrival to react to. `saveProfile` below
  // keeps these in sync with the server after a save.
  const [name, setName] = useState(() => meta.full_name || "");
  const [school, setSchool] = useState(() => meta.school || "");
  const [province, setProvince] = useState(() => meta.province || "");
  const [level, setLevel] = useState(() => meta.level || "");
  const [profileSaved, setProfileSaved] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [note, setNote] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [keyCount] = useState(() => getKhuncoolLocalStorageKeys().length);
  const [pendingSync] = useState(() => getPendingSyncApps());
  // Guard on `window`, not `navigator`: Node has a global `navigator` whose
  // `onLine` is undefined, which would read as offline.
  const [online, setOnline] = useState(() =>
    typeof window === "undefined" ? true : window.navigator.onLine !== false,
  );
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  // Which ways this account can sign in. A Google-only account has no
  // password, so offering a password-reset link would only confuse.
  const appMeta = (user?.app_metadata || {}) as { provider?: string; providers?: string[] };
  const providers = appMeta.providers ?? (appMeta.provider ? [appMeta.provider] : ["email"]);
  const hasPassword = providers.includes("email");
  const usesGoogle = providers.includes("google");

  const avatarUrl = meta.avatar_url || meta.picture || "";
  const [avatarFailed, setAvatarFailed] = useState(false);

  const displayName = meta.full_name || "ครูของ khuncool";
  const initial = ((meta.full_name || email || "?").trim().charAt(0) || "?").toUpperCase();
  const schoolLine =
    [meta.school, meta.province && `จ.${meta.province}`, meta.level].filter(Boolean).join(" · ") ||
    "ยังไม่ได้ระบุโรงเรียน";

  const saveProfile = async () => {
    if (!name.trim() || !school.trim() || !province || !level) {
      setProfileSaved("กรอกให้ครบทุกช่องก่อนนะ");
      setTimeout(() => setProfileSaved(""), 3000);
      return;
    }
    setSavingProfile(true);
    const r = await updateProfile({
      fullName: name.trim(),
      school: school.trim(),
      province,
      level,
    });
    setSavingProfile(false);
    setProfileSaved(r.ok ? "บันทึกแล้ว ✓" : r.error || "บันทึกไม่สำเร็จ");
    setTimeout(() => setProfileSaved(""), 3000);
  };

  const sendReset = async () => {
    if (!email) return;
    const r = await resetPassword(email);
    setNote(
      r.ok
        ? `ส่งลิงก์เปลี่ยนรหัสผ่านไปที่ ${email} แล้ว`
        : r.error || "ส่งลิงก์ไม่สำเร็จ"
    );
  };

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Typing the words (in our own dialog — in-app browsers such as LINE and
  // Facebook block window.prompt) guards against a stray tap: this cannot be
  // undone.
  const handleDeleteAccount = async () => {
    setConfirmingDelete(false);
    setDeleting(true);
    setDeleteError("");
    const r = await deleteAccount();
    if (!r.ok) {
      setDeleting(false);
      setDeleteError(r.error || "ลบบัญชีไม่สำเร็จ");
    }
  };

  const handleSignOut = async (keepLocal: boolean) => {
    setSigningOut(true);
    await signOut(keepLocal);
    // AuthProvider clears session/user via onAuthStateChange; no reload needed.
  };

  return (
    <main className="flex-1 w-full max-w-[1160px] mx-auto bg-white px-6 py-9 pb-16">
      <div className="mb-5 flex flex-wrap items-center gap-[18px] rounded-card-lg border border-border bg-surface-card p-6">
        {avatarUrl && !avatarFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- small remote Google photo
          <img
            src={avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="h-16 w-16 flex-none rounded-full border border-border object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-gradient-to-br from-primary to-teal-600 text-[26px] font-bold text-white">
            {initial}
          </div>
        )}
        <div className="min-w-[200px] flex-1">
          <div className="text-[22px] font-bold tracking-tight text-ink">{displayName}</div>
          <div className="text-[13.5px] text-ink-secondary">{email}</div>
          <div className="mt-0.5 text-[12.5px] text-ink-faint">{schoolLine}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-faint">
            {user?.created_at && (
              <>
                <span>สมาชิกตั้งแต่ {thaiMonthYear(user.created_at)}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>
              เข้าสู่ระบบด้วย{" "}
              {[usesGoogle && "Google", hasPassword && "อีเมล"].filter(Boolean).join(" และ ")}
            </span>
            {meta.consent_at && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  ยอมรับ{" "}
                  <Link href="/privacy" className="underline hover:text-primary">
                    นโยบายข้อมูลส่วนบุคคล
                  </Link>{" "}
                  เมื่อ {thaiDate(meta.consent_at)}
                </span>
              </>
            )}
          </div>
        </div>
        <SyncBadge online={online} pending={pendingSync} />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(340px,1fr))]">
        <div className="flex flex-col gap-5">
          <div className="rounded-card-lg border border-border bg-surface-card p-6">
            <div className="mb-1.5 flex items-baseline justify-between">
              <h2 className="m-0 flex-none whitespace-nowrap text-[18px] font-bold text-ink">
                ข้อมูลของคุณบนคลาวด์
              </h2>
            </div>
            <p className="mb-4 text-[13.5px] leading-[1.6] text-ink-secondary">
              ทุกครั้งที่คุณแก้ข้อมูลในแอป ระบบจะบันทึกขึ้นบัญชีนี้ให้อัตโนมัติ
              เปิดเครื่องอื่นแล้วล็อกอินก็เจอข้อมูลเดิม
            </p>
            <div className="mb-4 flex items-center gap-2.5 rounded-card-sm border border-border bg-surface-light px-3 py-2.5 text-[13px] text-ink-secondary">
              <span className="text-base">💾</span>
              <span>
                มีข้อมูล {keyCount} รายการที่เก็บไว้ในเครื่องนี้ — เปิดจากเครื่องอื่นแล้วล็อกอินด้วยบัญชีนี้เพื่อดึงข้อมูลกลับมา
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="whitespace-nowrap rounded-[11px] bg-primary px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                🔄 ซิงก์เดี๋ยวนี้
              </button>
            </div>
            <p className="mt-2.5 text-[12px] text-ink-faint">
              แต่ละแอปจะซิงก์ข้อมูลให้อัตโนมัติเมื่อคุณแก้ไข — กด &quot;ซิงก์เดี๋ยวนี้&quot; เพื่อโหลดข้อมูลล่าสุดจากทุกเครื่องมาที่เครื่องนี้
            </p>
            {note && (
              <div className="mt-3.5 rounded-card-sm border border-[#A7F0DF] bg-[#D0FBEF] px-[13px] py-[11px] text-[12.5px] text-[#0A6B5C]">
                {note}
              </div>
            )}
          </div>

          <div className="rounded-card-lg border border-border bg-surface-card p-6">
            <h2 className="m-0 mb-1 text-[18px] font-bold text-ink">โปรไฟล์ครู</h2>
            <p className="mb-[18px] text-[13.5px] leading-[1.6] text-ink-secondary">
              ชื่อ โรงเรียน จังหวัด และระดับชั้นที่สอน (หัวกระดาษรายงานตั้งได้ในการ์ดด้านล่าง)
            </p>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                  ชื่อ-นามสกุล
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ครูสมชาย ใจดี"
                  className="w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-3 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                  โรงเรียน
                </label>
                <input
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="โรงเรียนบ้านหนองคูล"
                  className="w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-3 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                  จังหวัดของโรงเรียน
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-3 focus:ring-primary/20"
                >
                  <option value="">เลือกจังหวัด</option>
                  {PROVINCES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                  ระดับชั้นที่สอน
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-3 focus:ring-primary/20"
                >
                  <option value="">เลือกระดับชั้น</option>
                  {TEACHING_LEVELS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3.5">
              <button
                type="button"
                onClick={saveProfile}
                disabled={savingProfile}
                className="whitespace-nowrap rounded-[11px] bg-ink px-[22px] py-3 text-sm font-semibold text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
              >
                {savingProfile ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
              </button>
              {profileSaved && (
                <span
                  className={`text-[12.5px] ${profileSaved.endsWith("✓") ? "text-success" : "text-error"}`}
                >
                  {profileSaved}
                </span>
              )}
            </div>
          </div>

          <ReportHeaderCard schoolHint={meta.school} />
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-card-lg bg-gradient-to-br from-[#2A2775] to-[#0A9380] p-6 text-white">
            <span className="whitespace-nowrap rounded-pill bg-white/[.18] px-3 py-1.5 text-[11.5px] font-semibold">
              🎁 ฟรีถาวร
            </span>
            <div className="my-3.5 text-[19px] font-bold">ทุกฟีเจอร์ไม่มีค่าใช้จ่าย</div>
            <p className="m-0 text-[13.5px] leading-[1.65] text-[#C6C9FB]">
              khuncool ไม่มีแพ็กเกจเสียเงิน ไม่มีการจำกัดจำนวนห้องหรือนักเรียน —
              สมัครแล้วใช้ได้ครบทุกอย่างตลอดไป
            </p>
          </div>

          <div className="rounded-card-lg border border-border bg-surface-card p-6">
            <h3 className="m-0 mb-3.5 text-base font-bold text-ink">เปิดใช้งานต่อ</h3>
            <div className="flex flex-col gap-2">
              {QUICK_LINK_APPS.map((ap) => {
                const LinkTag = ap.href.startsWith("/app") ? "a" : Link;
                return (
                <LinkTag
                  key={ap.title}
                  href={ap.href}
                  className="flex items-center gap-2.5 rounded-card-sm border border-border p-2.5 text-ink transition-colors hover:border-[#C6C9FB] hover:bg-surface-light"
                >
                  <div
                    className={`flex h-8 w-8 flex-none items-center justify-center rounded-[10px] text-base ${ap.bg}`}
                  >
                    {ap.icon}
                  </div>
                  <div className="flex-1 text-[13.5px] font-semibold">{ap.title}</div>
                  <span className="text-ink-faint">›</span>
                </LinkTag>
                );
              })}
            </div>
          </div>

          <div className="rounded-card-lg border border-border bg-surface-card p-6">
            <h3 className="m-0 mb-2.5 text-base font-bold text-ink">บัญชีและความปลอดภัย</h3>
            <div className="flex flex-col gap-0.5">
              {hasPassword ? (
                <button
                  type="button"
                  onClick={sendReset}
                  className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-[11px] text-left text-[13.5px] text-ink transition-colors hover:bg-surface-light"
                >
                  🔑 ส่งลิงก์เปลี่ยนรหัสผ่านไปที่อีเมล
                </button>
              ) : (
                <div className="flex items-start gap-2.5 rounded-[11px] px-2.5 py-[11px] text-[13.5px] text-ink-secondary">
                  <span aria-hidden="true">🔐</span>
                  <span>
                    บัญชีนี้เข้าสู่ระบบด้วย Google — ไม่มีรหัสผ่านแยก
                    จัดการความปลอดภัยได้ที่บัญชี Google ของคุณ
                  </span>
                </div>
              )}
              <button
                type="button"
                disabled={signingOut}
                onClick={() => handleSignOut(true)}
                className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-[11px] text-left text-[13.5px] text-ink transition-colors hover:bg-surface-light disabled:opacity-60"
              >
                ↩︎ ออกจากระบบ (เก็บข้อมูลไว้ในเครื่องนี้)
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => handleSignOut(false)}
                className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-[11px] text-left text-[13.5px] text-error transition-colors hover:bg-error-bg disabled:opacity-60"
              >
                🚪 ออกจากระบบและล้างข้อมูลในเครื่องนี้
              </button>
            </div>
            <p className="mt-3 text-[11.5px] leading-[1.6] text-ink-faint">
              ใช้เครื่องสาธารณะ (คอมห้องพักครู) ควรเลือกแบบล้างข้อมูล — ข้อมูลบนคลาวด์ยังอยู่ครบ
            </p>
            <div className="mt-4 border-t border-border pt-4">
              <button
                type="button"
                disabled={deleting || signingOut}
                onClick={() => {
                  setDeleteError("");
                  setConfirmingDelete(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-[11px] text-left text-[13.5px] font-semibold text-error transition-colors hover:bg-error-bg disabled:opacity-60"
              >
                🗑 {deleting ? "กำลังลบบัญชี…" : "ลบบัญชีและข้อมูลทั้งหมดถาวร"}
              </button>
              <p className="mt-1 px-2.5 text-[11.5px] leading-[1.6] text-ink-faint">
                ลบบัญชีและข้อมูลที่ซิงก์ไว้ทั้งหมด รวมถึงข้อมูลในเครื่องนี้ กู้คืนไม่ได้
              </p>
              {deleteError && (
                <p className="mt-1 px-2.5 text-[12px] font-semibold text-error">{deleteError}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {confirmingDelete && (
        <DeleteAccountDialog
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={handleDeleteAccount}
        />
      )}
    </main>
  );
}

function SyncBadge({ online, pending }: { online: boolean; pending: string[] }) {
  const warn = "bg-warning/15 text-warning";
  const [tone, dot, text, title] = !online
    ? [warn, "bg-warning", "ออฟไลน์อยู่", "จะซิงก์ให้อัตโนมัติเมื่อกลับมาออนไลน์"]
    : pending.length
      ? [
          warn,
          "bg-warning",
          `รอซิงก์ ${pending.length} แอป`,
          `ยังไม่ได้ส่งขึ้นบัญชี: ${pending.join(", ")} — เปิดแอปนั้นขณะออนไลน์เพื่อส่งขึ้น`,
        ]
      : [
          "bg-success-bg text-success",
          "bg-success",
          "ซิงก์อัตโนมัติเปิดอยู่",
          "ข้อมูลที่แก้ในเครื่องนี้ส่งขึ้นบัญชีครบแล้ว",
        ];
  return (
    <div
      title={title}
      className={`flex items-center gap-2 whitespace-nowrap rounded-pill px-[15px] py-[9px] text-[13px] font-semibold ${tone}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {text}
    </div>
  );
}

const DELETE_WORD = "ลบบัญชี";

function DeleteAccountDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const ok = typed.trim() === DELETE_WORD;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[9800] flex items-center justify-center bg-ink/50 p-4"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-card-lg border border-border bg-surface-card p-6 shadow-device-frame"
      >
        <h2 id="delete-account-title" className="mb-2 text-[18px] font-bold text-error">
          ลบบัญชีถาวร?
        </h2>
        <p className="mb-3 text-[13.5px] leading-[1.65] text-ink-secondary">
          ข้อมูลทั้งหมดจะถูกลบและกู้คืนไม่ได้ — รายชื่อ เช็กชื่อ แปรงฟัน ดื่มนม ออมเงิน
          โฮมรูม ห้องเรียน และคลังคำถาม ทั้งบนบัญชีและในเครื่องนี้
        </p>
        <p className="mb-4 rounded-card-sm bg-surface-light px-3 py-2 text-[12.5px] text-ink-secondary">
          💡 แนะนำให้ส่งออก Excel จากแต่ละแอปเก็บไว้ก่อน
        </p>
        <label
          htmlFor="delete-account-confirm"
          className="mb-1.5 block text-xs font-semibold text-ink-secondary"
        >
          พิมพ์คำว่า <b className="text-error">{DELETE_WORD}</b> เพื่อยืนยัน
        </label>
        <input
          id="delete-account-confirm"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoFocus
          autoComplete="off"
          className="mb-4 w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-error focus:ring-3 focus:ring-error/20"
        />
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-[11px] border border-border py-2.5 text-sm font-semibold text-ink hover:bg-surface-light"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!ok}
            className="flex-1 rounded-[11px] bg-error py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
          >
            ลบบัญชีถาวร
          </button>
        </div>
      </div>
    </div>
  );
}

function thaiMonthYear(iso: string) {
  return new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    month: "short",
    year: "numeric",
  });
}

function thaiDate(iso: string) {
  return new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
