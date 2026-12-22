"use client";

import { useId, type ReactNode } from "react";
import Link from "@/components/SiteLink";
import type { ItemSource } from "./useItemSource";
import { card, label, pill } from "./ui";

type Props = {
  source: ItemSource;
  /** Where to edit activity sets: /sets on the public site, the game maker inside /app. */
  setsHref: string;
  title: string;
  /** How to write one line, above the text box. */
  help: ReactNode;
  placeholder: string;
};

/** Setup card: choose an activity set, or type questions and optionally save them as one. */
export default function SourcePicker({ source, setsHref, title, help, placeholder }: Props) {
  const id = useId();
  const { tab, setTab, sets, samples, hydrated, picked, pick, typed, setTyped, parsed } = source;
  const option = (value: string, name: string, count: number) => (
    <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-[14px] ${picked === value ? "border-primary bg-[#F3F3FE]" : "border-border"}`}>
      <input type="radio" name={`${id}-set`} value={value} checked={picked === value} onChange={() => pick(value)} />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="text-[12px] text-ink-muted">{count} ข้อ</span>
    </label>
  );

  return (
    <section className={card} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="m-0 mb-3 text-[17px]">{title}</h2>
      <div className="mb-3 flex flex-wrap gap-2" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "sets"} className={pill(tab === "sets")} onClick={() => setTab("sets")}>
          ชุดกิจกรรมของฉัน
        </button>
        <button type="button" role="tab" aria-selected={tab === "typed"} className={pill(tab === "typed")} onClick={() => setTab("typed")}>
          พิมพ์คำถามเอง
        </button>
      </div>

      {tab === "sets" ? (
        <div className="grid max-h-[320px] gap-1.5 overflow-auto pr-1">
          {hydrated && sets.length === 0 && (
            <p className="m-0 text-[13px] text-ink-muted">
              ยังไม่มีชุดของคุณ ลองใช้ชุดตัวอย่าง หรือ <Link href={setsHref}>สร้างชุดกิจกรรม</Link>
            </p>
          )}
          {sets.map((s) => option(`mine:${s.id}`, s.name, s.items.length))}
          <p className="m-0 mt-2 text-[12px] font-bold text-ink-faint">ชุดตัวอย่าง</p>
          {samples.map((s) => option(`sample:${s.key}`, s.name, s.items.length))}
          <Link href={setsHref} className="mt-1 text-[13px]">✏️ แก้ไข / สร้างชุดกิจกรรม</Link>
        </div>
      ) : (
        <div className="grid gap-2">
          <label className={label} htmlFor={`${id}-typed`}>{help}</label>
          <textarea
            id={`${id}-typed`}
            rows={7}
            value={typed}
            placeholder={placeholder}
            onChange={(e) => setTyped(e.target.value)}
            className="w-full rounded-xl border border-border p-3 text-[15px] leading-[1.6]"
          />
          <p className="m-0 text-[13px] text-ink-muted">
            อ่านได้ {parsed.items.length} ข้อ
            {parsed.skipped.length > 0 && ` · ข้ามบรรทัดที่ ${parsed.skipped.join(", ")} (ไม่มีตัวคั่น | หรือช่องว่าง)`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="ชื่อชุด"
              value={source.saveName}
              onChange={(e) => source.setSaveName(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-[14px]"
            />
            <button type="button" className={pill(false)} onClick={source.saveTyped} disabled={parsed.items.length === 0}>
              💾 บันทึกเป็นชุดกิจกรรม
            </button>
          </div>
          {source.savedNote && <p className={`m-0 text-[13px] ${source.savedNote.ok ? "text-success" : "text-error"}`} role="status">{source.savedNote.text}</p>}
        </div>
      )}
    </section>
  );
}
