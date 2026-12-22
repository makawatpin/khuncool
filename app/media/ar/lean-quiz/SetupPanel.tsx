"use client";

import Link from "@/components/SiteLink";
import { useMemo, useState } from "react";
import { useActivitySets } from "@/lib/activitySets/useActivitySets";
import { SAMPLE_SETS } from "@/lib/activitySets/samples";
import { parsePaste } from "@/lib/activitySets/parsePaste";
import { createItemId } from "@/lib/activitySets/storage";
import type { ActivityItem } from "@/lib/activitySets/types";
import { buildLeanQuestions, canPlay, type QuestionCount } from "./questions";
import { DEFAULT_TEAMS, type Countdown, type LeanConfig, type Mode } from "./match";

export type LeanSource = { items: ActivityItem[]; count: QuestionCount };

type Props = {
  onStart: (config: LeanConfig, source: LeanSource) => void;
  /** Where to edit activity sets: /sets on the public site, the game maker inside /app. */
  setsHref: string;
};

const COUNTS: QuestionCount[] = [5, 10, 15, "all"];
const COUNTDOWNS: Countdown[] = [3, 5, 8];
const PLACEHOLDER = "6 × 7 | 42 | 48\nแมว | cat | dog\nน้ำเดือดที่ 100 องศาเซลเซียส | ถูก | ผิด";

const card = "rounded-2xl border border-border bg-white p-4 md:p-5";
const label = "mb-2 block text-[13px] font-bold text-ink-secondary";
const pill = (on: boolean) =>
  `rounded-pill border px-3.5 py-2 text-[14px] font-semibold ${on ? "border-primary bg-primary text-white" : "border-border bg-white text-ink"}`;

export default function SetupPanel({ onStart, setsHref }: Props) {
  const { store, hydrated, createSet } = useActivitySets();
  const [tab, setTab] = useState<"sets" | "typed">("sets");
  const [picked, setPicked] = useState<string>(`sample:${SAMPLE_SETS[0].key}`);
  const [typed, setTyped] = useState("");
  const [saveName, setSaveName] = useState("ชุดเอียงตอบ");
  const [savedNote, setSavedNote] = useState("");
  const [mode, setMode] = useState<Mode>("teams");
  const [teamCount, setTeamCount] = useState(2);
  const [teamNames, setTeamNames] = useState(DEFAULT_TEAMS.map((t) => t.name));
  const [count, setCount] = useState<QuestionCount>(10);
  const [countdown, setCountdown] = useState<Countdown>(5);

  const parsed = useMemo(() => parsePaste(typed), [typed]);
  const typedItems = useMemo<ActivityItem[]>(
    () => parsed.items.map((item, i) => ({ id: `typed-${i}`, ...item })),
    [parsed],
  );

  const items = useMemo<ActivityItem[]>(() => {
    if (tab === "typed") return typedItems;
    const [kind, id] = picked.split(":");
    if (kind === "mine") return store.sets.find((s) => s.id === id)?.items ?? [];
    const sample = SAMPLE_SETS.find((s) => s.key === id);
    return sample ? sample.items.map((item, i) => ({ id: `${sample.key}-${i}`, ...item })) : [];
  }, [tab, picked, store.sets, typedItems]);

  const playable = canPlay(items);
  const reason = items.length === 0
    ? "ยังไม่มีคำถาม"
    : !playable
      ? "ต้องมีตัวหลอก หรือมีคำตอบที่ต่างกันอย่างน้อย 2 ข้อ"
      : "";

  const saveTyped = () => {
    const id = createSet({ name: saveName, items: typedItems.map((item) => ({ ...item, id: createItemId() })) });
    setSavedNote(id ? `บันทึก “${saveName}” ในชุดกิจกรรมแล้ว` : "บันทึกไม่ได้ ชุดกิจกรรมเต็มแล้ว");
  };

  const start = () => {
    const teams = DEFAULT_TEAMS.slice(0, teamCount).map((t, i) => ({ ...t, name: teamNames[i].trim() || t.name }));
    const questions = buildLeanQuestions(items, count, Math.random);
    onStart({ questions, mode, teams, countdown }, { items, count });
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr] md:gap-4">
      <section className={card} aria-labelledby="lq-source">
        <h2 id="lq-source" className="m-0 mb-3 text-[17px]">1. คำถาม</h2>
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
            {hydrated && store.sets.length === 0 && (
              <p className="m-0 text-[13px] text-ink-muted">
                ยังไม่มีชุดของคุณ ลองใช้ชุดตัวอย่าง หรือ <Link href={setsHref}>สร้างชุดกิจกรรม</Link>
              </p>
            )}
            {store.sets.map((s) => (
              <SetOption key={s.id} value={`mine:${s.id}`} picked={picked} onPick={setPicked} name={s.name} count={s.items.length} />
            ))}
            <p className="m-0 mt-2 text-[12px] font-bold text-ink-faint">ชุดตัวอย่าง</p>
            {SAMPLE_SETS.map((s) => (
              <SetOption key={s.key} value={`sample:${s.key}`} picked={picked} onPick={setPicked} name={s.name} count={s.items.length} />
            ))}
            <Link href={setsHref} className="mt-1 text-[13px]">✏️ แก้ไข / สร้างชุดกิจกรรม</Link>
          </div>
        ) : (
          <div className="grid gap-2">
            <label className={label} htmlFor="lq-typed">
              บรรทัดละข้อ: <code>คำถาม | คำตอบที่ถูก | ตัวหลอก</code> (ตัวหลอกไม่ใส่ก็ได้)
            </label>
            <textarea
              id="lq-typed"
              rows={7}
              value={typed}
              placeholder={PLACEHOLDER}
              onChange={(e) => { setTyped(e.target.value); setSavedNote(""); }}
              className="w-full rounded-xl border border-border p-3 text-[15px] leading-[1.6]"
            />
            <p className="m-0 text-[13px] text-ink-muted">
              อ่านได้ {parsed.items.length} ข้อ
              {parsed.skipped.length > 0 && ` · ข้ามบรรทัดที่ ${parsed.skipped.join(", ")} (ไม่มีตัวคั่น | หรือช่องว่าง)`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="ชื่อชุด"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-[14px]"
              />
              <button type="button" className={pill(false)} onClick={saveTyped} disabled={typedItems.length === 0}>
                💾 บันทึกเป็นชุดกิจกรรม
              </button>
            </div>
            {savedNote && <p className="m-0 text-[13px] text-success" role="status">{savedNote}</p>}
          </div>
        )}
      </section>

      <section className={card} aria-labelledby="lq-rules">
        <h2 id="lq-rules" className="m-0 mb-3 text-[17px]">2. รูปแบบการเล่น</h2>
        <span className={label}>โหมด</span>
        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" className={pill(mode === "teams")} aria-pressed={mode === "teams"} onClick={() => setMode("teams")}>🏆 แข่งทีม</button>
          <button type="button" className={pill(mode === "free")} aria-pressed={mode === "free"} onClick={() => setMode("free")}>🎉 เล่นสนุก ไม่นับคะแนน</button>
        </div>

        {mode === "teams" && (
          <div className="mb-3">
            <span className={label}>จำนวนทีม</span>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[2, 3, 4, 5, 6].map((n) => (
                <button key={n} type="button" className={pill(teamCount === n)} aria-pressed={teamCount === n} onClick={() => setTeamCount(n)}>{n}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DEFAULT_TEAMS.slice(0, teamCount).map((t, i) => (
                <input
                  key={t.color}
                  aria-label={`ชื่อทีมที่ ${i + 1}`}
                  value={teamNames[i]}
                  onChange={(e) => setTeamNames((names) => names.map((n, j) => (j === i ? e.target.value : n)))}
                  className="rounded-xl border-2 px-2.5 py-1.5 text-[14px]"
                  style={{ borderColor: t.color }}
                />
              ))}
            </div>
          </div>
        )}

        <span className={label}>จำนวนข้อ</span>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {COUNTS.map((c) => (
            <button key={String(c)} type="button" className={pill(count === c)} aria-pressed={count === c} onClick={() => setCount(c)}>
              {c === "all" ? "ทั้งชุด" : c}
            </button>
          ))}
        </div>

        <span className={label}>เวลานับถอยหลัง</span>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {COUNTDOWNS.map((c) => (
            <button key={c} type="button" className={pill(countdown === c)} aria-pressed={countdown === c} onClick={() => setCountdown(c)}>{c} วินาที</button>
          ))}
        </div>

        <button
          type="button"
          onClick={start}
          disabled={!playable}
          className="w-full rounded-pill bg-primary px-4 py-3 text-[16px] font-bold text-white disabled:opacity-50"
        >
          เริ่มเกม ▶
        </button>
        {reason && <p className="m-0 mt-2 text-[13px] text-error">{reason}</p>}
      </section>
    </div>
  );
}

function SetOption({ value, picked, onPick, name, count }: {
  value: string; picked: string; onPick: (v: string) => void; name: string; count: number;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-[14px] ${picked === value ? "border-primary bg-[#F3F3FE]" : "border-border"}`}>
      <input type="radio" name="lq-set" value={value} checked={picked === value} onChange={() => onPick(value)} />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="text-[12px] text-ink-muted">{count} ข้อ</span>
    </label>
  );
}
