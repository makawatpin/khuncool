"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { REFERRAL_OTHER } from "@/lib/auth/signupOptions";
import {
  ConsentCheckbox,
  EMPTY_PROFILE,
  ProfileFields,
  validateProfile,
  type ProfileValues,
} from "@/components/ProfileFields";

/**
 * Blocks the app until a signed-in teacher has answered the sign-up
 * questions and accepted the privacy policy. Covers Google sign-ins (which
 * skip the sign-up form) and accounts made before those questions existed.
 * `consent_at` in user_metadata marks an account as done.
 */
export default function ProfileGate() {
  const { ready, user, signOut, updateProfile } = useAuth();
  const pathname = usePathname();
  const [draft, setDraft] = useState<Partial<ProfileValues>>({});
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!ready || !user) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  if (meta.consent_at) return null;
  // Let people read the policy they are asked to accept.
  if (pathname === "/privacy") return null;

  // Prefill from whatever the account already has (e.g. the Google name).
  const googleName =
    (meta.full_name as string) || (meta.name as string) || "";
  const values: ProfileValues = {
    ...EMPTY_PROFILE,
    name: googleName,
    school: (meta.school as string) || "",
    ...draft,
  };

  const submit = async () => {
    const problem = validateProfile(values);
    if (problem) return setErr(problem);
    if (!consent) return setErr("ติ๊กยอมรับนโยบายข้อมูลส่วนบุคคลก่อนนะ");
    setBusy(true);
    setErr("");
    const r = await updateProfile({
      fullName: values.name.trim(),
      school: values.school.trim(),
      province: values.province,
      level: values.level,
      source: values.source,
      sourceOther: values.source === REFERRAL_OTHER ? values.sourceOther.trim() : "",
      consent: true,
    });
    if (!r.ok) {
      setBusy(false);
      setErr(r.error || "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
    // On success the user object updates and this gate unmounts itself.
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ข้อมูลของคุณครู"
      className="fixed inset-0 z-[9700] flex items-start justify-center overflow-y-auto bg-ink/50 p-4 sm:items-center"
    >
      <div className="w-full max-w-[400px] rounded-card-lg border border-border bg-surface-card p-[22px] shadow-device-frame">
        <h2 className="mb-1.5 text-[20px] font-bold tracking-tight text-ink">
          ขอข้อมูลคุณครูอีกนิดนะ
        </h2>
        <p className="mb-[18px] text-[13.5px] leading-relaxed text-ink-secondary">
          กรอกครั้งเดียว ใช้เวลาไม่ถึงนาที แล้วใช้งานต่อได้เลย
        </p>

        <ProfileFields
          values={values}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
        <ConsentCheckbox checked={consent} onChange={setConsent} />

        {err && (
          <div className="mb-3 rounded-[10px] bg-error-bg px-3 py-2 text-[12.5px] font-medium text-error">
            {err}
          </div>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="w-full rounded-btn bg-primary py-3.5 text-[14.5px] font-semibold text-white shadow-cta transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {busy ? "กำลังบันทึก…" : "บันทึกและใช้งานต่อ"}
        </button>
        <button
          type="button"
          onClick={() => signOut()}
          className="mt-1.5 w-full rounded-[11px] py-2.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-surface-light"
        >
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}
