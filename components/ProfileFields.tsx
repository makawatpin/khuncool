"use client";

import {
  PROVINCES,
  REFERRAL_OTHER,
  REFERRAL_SOURCES,
  TEACHING_LEVELS,
} from "@/lib/auth/signupOptions";

/** The profile questions shared by the sign-up form and the first-login gate. */

export const FIELD_CLASS =
  "w-full rounded-[11px] border border-border-strong bg-surface-card px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-3 focus:ring-primary/20";

export interface ProfileValues {
  name: string;
  school: string;
  province: string;
  level: string;
  source: string;
  sourceOther: string;
}

export const EMPTY_PROFILE: ProfileValues = {
  name: "",
  school: "",
  province: "",
  level: "",
  source: "",
  sourceOther: "",
};

/** Returns a Thai error message, or "" when every required answer is present. */
export function validateProfile(v: ProfileValues): string {
  if (!v.name.trim() || !v.school.trim() || !v.province || !v.level || !v.source) {
    return "กรอกชื่อ โรงเรียน จังหวัด ระดับชั้น และช่องทางที่รู้จักก่อนนะ";
  }
  if (v.source === REFERRAL_OTHER && !v.sourceOther.trim()) {
    return "ระบุช่องทางที่รู้จักด้วยนะ";
  }
  return "";
}

const LABEL = "mb-1.5 block text-xs font-semibold text-ink-secondary";

export function ProfileFields({
  values,
  onChange,
}: {
  values: ProfileValues;
  onChange: (patch: Partial<ProfileValues>) => void;
}) {
  return (
    <>
      <div className="mb-3.5">
        <label className={LABEL}>ชื่อ-นามสกุล</label>
        <input
          value={values.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="เช่น ครูสมชาย ใจดี"
          className={FIELD_CLASS}
        />
      </div>
      <div className="mb-3.5">
        <label className={LABEL}>โรงเรียน</label>
        <input
          value={values.school}
          onChange={(e) => onChange({ school: e.target.value })}
          placeholder="เช่น โรงเรียนบ้านหนองคูล"
          className={FIELD_CLASS}
        />
      </div>
      <div className="mb-3.5 grid grid-cols-2 gap-2.5">
        <div>
          <label className={LABEL}>จังหวัดของโรงเรียน</label>
          <select
            value={values.province}
            onChange={(e) => onChange({ province: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">เลือกจังหวัด</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL}>ระดับชั้นที่สอน</label>
          <select
            value={values.level}
            onChange={(e) => onChange({ level: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">เลือกระดับชั้น</option>
            {TEACHING_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mb-3.5">
        <label className={LABEL}>รู้จัก khuncool จากช่องทางไหน</label>
        <select
          value={values.source}
          onChange={(e) => onChange({ source: e.target.value })}
          className={FIELD_CLASS}
        >
          <option value="">เลือกช่องทาง</option>
          {REFERRAL_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {values.source === REFERRAL_OTHER && (
          <input
            value={values.sourceOther}
            onChange={(e) => onChange({ sourceOther: e.target.value })}
            placeholder="ระบุช่องทาง"
            maxLength={80}
            className={`${FIELD_CLASS} mt-2`}
          />
        )}
      </div>
    </>
  );
}

export function ConsentCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="mb-3.5 flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-secondary">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 flex-none accent-primary"
      />
      <span>
        ฉันยอมรับ{" "}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary underline"
        >
          นโยบายข้อมูลส่วนบุคคล
        </a>
      </span>
    </label>
  );
}
