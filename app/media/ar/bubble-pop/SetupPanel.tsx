"use client";

import { useState } from "react";
import { SAMPLE_SETS } from "@/lib/activitySets/samples";
import SourcePicker from "../_setup/SourcePicker";
import TeamPicker, { useTeams } from "../_setup/TeamPicker";
import { useItemSource } from "../_setup/useItemSource";
import { card, label, pill } from "../_setup/ui";
import type { Speed } from "./bubbles";
import type { BubbleConfig } from "./match";
import { buildCollectRounds, buildPickRounds, canPlay, type Play, type QuestionCount, type Round } from "./rounds";
import { COLLECT_SAMPLES } from "./samples";

type Props = {
  /** `redraw` makes a new random set of rounds with the same settings. */
  onStart: (config: BubbleConfig, redraw: () => Round[]) => void;
  setsHref: string;
};

const PLAYS: Array<{ value: Play; title: string; text: string }> = [
  { value: "collect", title: "🫧 เก็บหลายฟอง", text: "โจทย์เดียว มีคำถูกหลายคำ แตะให้ได้มากที่สุดก่อนหมดเวลา ถูก +1 ผิด −1" },
  { value: "pick", title: "🎯 ข้อละฟอง", text: "แต่ละข้อมีฟองถูกฟองเดียว แตะฟองแรกคือคำตอบ" },
];
const COUNTS: QuestionCount[] = [5, 10, 15, "all"];
const TEAM_TURNS = [1, 2, 3];
const FREE_TURNS = [3, 5, 10];
const SECONDS: Record<Play, number[]> = { collect: [30, 45, 60], pick: [10, 15, 20] };
const SPEED_LABELS: Array<[Speed, string]> = [["slow", "ช้า"], ["normal", "ปกติ"], ["fast", "เร็ว"]];
const PLACEHOLDER: Record<Play, string> = {
  collect: "สัตว์เลี้ยงลูกด้วยนม | แมว | งู\nสัตว์เลี้ยงลูกด้วยนม | โลมา | ฉลาม\nสัตว์เลี้ยงลูกด้วยนม | ค้างคาว | นกฮูก",
  pick: "6 × 7 | 42 | 48\nแมว | cat | dog\nเมืองหลวงของไทย | กรุงเทพฯ | เชียงใหม่",
};

function Choices<T extends string | number>({ title, options, value, onChange, format }: {
  title: string; options: T[]; value: T; onChange: (v: T) => void; format: (v: T) => string;
}) {
  return (
    <div className="mb-3">
      <span className={label}>{title}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} type="button" className={pill(value === o)} aria-pressed={value === o} onClick={() => onChange(o)}>{format(o)}</button>
        ))}
      </div>
    </div>
  );
}

export default function SetupPanel({ onStart, setsHref }: Props) {
  const [play, setPlay] = useState<Play>("collect");
  const source = useItemSource(play === "collect" ? COLLECT_SAMPLES : SAMPLE_SETS, "ชุดจับฟอง");
  const teamSetup = useTeams();
  const [count, setCount] = useState<QuestionCount>(10);
  const [teamTurns, setTeamTurns] = useState(2);
  const [freeTurns, setFreeTurns] = useState(5);
  const [seconds, setSeconds] = useState<Record<Play, number>>({ collect: 30, pick: 15 });
  const [speed, setSpeed] = useState<Speed>("normal");
  const { items } = source;
  const { mode, teams } = teamSetup;

  const playable = canPlay(play, items);
  const reason = items.length === 0
    ? "ยังไม่มีคำถาม"
    : playable
      ? ""
      : play === "collect"
        ? "แบบเก็บหลายฟองต้องมีคำถูกอย่างน้อย 2 คำในโจทย์เดียวกัน และคำผิดอย่างน้อย 2 คำ ชุดคำศัพท์ทั่วไปให้ใช้แบบข้อละฟอง"
        : "ต้องมีตัวหลอก หรือมีคำตอบที่ต่างกันอย่างน้อย 2 ข้อ";

  const start = () => {
    const turns = mode === "teams" ? teamTurns * teams.length : freeTurns;
    const redraw = () => (play === "collect"
      ? buildCollectRounds(items, turns, Math.random)
      : buildPickRounds(items, count, Math.random));
    onStart({ play, rounds: redraw(), mode, teams, seconds: seconds[play], speed }, redraw);
  };

  return (
    <div className="grid gap-3 md:gap-4">
      <section className={card} aria-labelledby="bp-play">
        <h2 id="bp-play" className="m-0 mb-3 text-[17px]">1. วิธีเล่น</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {PLAYS.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={play === p.value}
              onClick={() => setPlay(p.value)}
              className={`rounded-xl border-2 p-3 text-left ${play === p.value ? "border-primary bg-[#F3F3FE]" : "border-border bg-white"}`}
            >
              <span className="block text-[15px] font-bold text-ink">{p.title}</span>
              <span className="block text-[13px] leading-[1.55] text-ink-secondary">{p.text}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr] md:gap-4">
        <SourcePicker
          source={source}
          setsHref={setsHref}
          title="2. คำถาม"
          help={play === "collect"
            ? <>บรรทัดละคำ: <code>โจทย์ | คำที่ถูก | คำที่ผิด</code> ใช้โจทย์เดียวกันหลายบรรทัด (คำที่ผิดไม่ใส่ก็ได้ถ้ามีหลายโจทย์)</>
            : <>บรรทัดละข้อ: <code>คำถาม | คำตอบที่ถูก | ตัวหลอก</code> (ตัวหลอกไม่ใส่ก็ได้)</>}
          placeholder={PLACEHOLDER[play]}
        />

        <section className={card} aria-labelledby="bp-rules">
          <h2 id="bp-rules" className="m-0 mb-3 text-[17px]">3. กติกา</h2>
          <TeamPicker value={teamSetup} />
          {play === "pick" ? (
            <Choices title="จำนวนข้อ" options={COUNTS} value={count} onChange={setCount} format={(c) => (c === "all" ? "ทั้งชุด" : String(c))} />
          ) : mode === "teams" ? (
            <Choices title="แต่ละทีมเล่นกี่ตา" options={TEAM_TURNS} value={teamTurns} onChange={setTeamTurns} format={String} />
          ) : (
            <Choices title="เล่นทั้งหมดกี่ตา" options={FREE_TURNS} value={freeTurns} onChange={setFreeTurns} format={String} />
          )}
          <Choices
            title={play === "collect" ? "เวลาต่อตา" : "เวลาต่อข้อ"}
            options={SECONDS[play]}
            value={seconds[play]}
            onChange={(v) => setSeconds((all) => ({ ...all, [play]: v }))}
            format={(s) => `${s} วินาที`}
          />
          {play === "collect" && (
            <Choices
              title="ความเร็วฟอง"
              options={SPEED_LABELS.map(([v]) => v)}
              value={speed}
              onChange={setSpeed}
              format={(v) => SPEED_LABELS.find(([s]) => s === v)![1]}
            />
          )}
          <button
            type="button"
            onClick={start}
            disabled={!playable}
            className="mt-1 w-full rounded-pill bg-primary px-4 py-3 text-[16px] font-bold text-white disabled:opacity-50"
          >
            เริ่มเกม ▶
          </button>
          {reason && <p className="m-0 mt-2 text-[13px] text-error">{reason}</p>}
        </section>
      </div>
    </div>
  );
}
