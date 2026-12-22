"use client";

import { useState } from "react";
import { SAMPLE_SETS } from "@/lib/activitySets/samples";
import type { ActivityItem } from "@/lib/activitySets/types";
import SourcePicker from "../_setup/SourcePicker";
import TeamPicker, { useTeams } from "../_setup/TeamPicker";
import { useItemSource } from "../_setup/useItemSource";
import { card, label, pill } from "../_setup/ui";
import { buildLeanQuestions, canPlay, type QuestionCount } from "./questions";
import type { Countdown, LeanConfig } from "./match";

export type LeanSource = { items: ActivityItem[]; count: QuestionCount };

type Props = {
  onStart: (config: LeanConfig, source: LeanSource) => void;
  /** Where to edit activity sets: /sets on the public site, the game maker inside /app. */
  setsHref: string;
};

const COUNTS: QuestionCount[] = [5, 10, 15, "all"];
const COUNTDOWNS: Countdown[] = [3, 5, 8];
const PLACEHOLDER = "6 × 7 | 42 | 48\nแมว | cat | dog\nน้ำเดือดที่ 100 องศาเซลเซียส | ถูก | ผิด";

export default function SetupPanel({ onStart, setsHref }: Props) {
  const source = useItemSource(SAMPLE_SETS, "ชุดเอียงตอบ");
  const teamSetup = useTeams();
  const [count, setCount] = useState<QuestionCount>(10);
  const [countdown, setCountdown] = useState<Countdown>(5);
  const { items } = source;

  const playable = canPlay(items);
  const reason = items.length === 0
    ? "ยังไม่มีคำถาม"
    : !playable
      ? "ต้องมีตัวหลอก หรือมีคำตอบที่ต่างกันอย่างน้อย 2 ข้อ"
      : "";

  const start = () => {
    const questions = buildLeanQuestions(items, count, Math.random);
    onStart({ questions, mode: teamSetup.mode, teams: teamSetup.teams, countdown }, { items, count });
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr] md:gap-4">
      <SourcePicker
        source={source}
        setsHref={setsHref}
        title="1. คำถาม"
        help={<>บรรทัดละข้อ: <code>คำถาม | คำตอบที่ถูก | ตัวหลอก</code> (ตัวหลอกไม่ใส่ก็ได้)</>}
        placeholder={PLACEHOLDER}
      />

      <section className={card} aria-labelledby="lq-rules">
        <h2 id="lq-rules" className="m-0 mb-3 text-[17px]">2. รูปแบบการเล่น</h2>
        <TeamPicker value={teamSetup} />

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
