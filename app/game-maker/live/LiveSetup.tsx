"use client";

import { useId, useState } from "react";
import type { ActivityItem, ActivitySet } from "@/lib/activitySets/types";
import { liveMissing } from "@/lib/live/content";
import {
  COUNT_LIMITS,
  DEFAULT_SEATS,
  MATCHING_MINUTES,
  QUIZ_SECONDS,
  ROOM_MAX,
  type LiveGame,
  type MatchingSettings,
  type OpenInput,
  type QuizSettings,
} from "@/lib/live/types";
import SeatBadge, { useSeatStatus } from "./SeatBadge";
import { clampCount, countPresets, defaultCount } from "./liveSetupModel";
import { gameItems } from "../templates/meta";
import base from "../GameMaker.module.css";
import styles from "./Live.module.css";

const GAMES: { id: LiveGame; icon: string; name: string; blurb: string; unit: string }[] = [
  { id: "quiz", icon: "🙋", name: "ตอบพร้อมกัน", blurb: "โจทย์ขึ้นจอครู นักเรียนกดตอบบนมือถือ", unit: "ข้อ" },
  { id: "matching", icon: "🧩", name: "แข่งจับคู่คำ", blurb: "จับคู่บนมือถือตัวเอง แข่งกับเวลา", unit: "คู่" },
];

type Props = {
  set: ActivitySet;
  busy: boolean;
  onOpen(input: OpenInput): void;
};

export default function LiveSetup({ set, busy, onOpen }: Props) {
  const uid = useId();
  // Each game's own usable items: questions without an answer cannot be checked.
  const usable: Record<LiveGame, ActivityItem[]> = {
    quiz: gameItems("quiz", set),
    matching: gameItems("matching", set),
  };
  const [game, setGame] = useState<LiveGame>("quiz");
  const items = usable[game];
  const [counts, setCounts] = useState<Record<LiveGame, number>>({
    quiz: defaultCount("quiz", usable.quiz.length),
    matching: defaultCount("matching", usable.matching.length),
  });
  const [seconds, setSeconds] = useState<QuizSettings["seconds"]>(20);
  const [minutes, setMinutes] = useState<MatchingSettings["minutes"]>(2);
  const [seatText, setSeatText] = useState(String(DEFAULT_SEATS));

  const seats = Number(seatText);
  const seatsValid = Number.isInteger(seats) && seats >= 1 && seats <= ROOM_MAX;
  const status = useSeatStatus(seats, seatsValid);
  const missing = liveMissing(game, items);
  const count = clampCount(game, counts[game], items.length);
  const { min, max } = COUNT_LIMITS[game];
  const unit = GAMES.find((g) => g.id === game)!.unit;
  const setCount = (value: number) => setCounts((c) => ({ ...c, [game]: clampCount(game, value, items.length) }));
  const blocked = busy || missing > 0 || !seatsValid || status?.level === "full";

  const open = () => {
    if (blocked) return;
    const shared = { title: set.name, items: items.map(({ a, b }) => ({ a, b })), seats, replace: false };
    onOpen(game === "quiz" ? { ...shared, game, settings: { count, seconds } } : { ...shared, game, settings: { count, minutes } });
  };

  return (
    <div className={`${base.panel} ${styles.setup}`}>
      <div>
        <h2 className={styles.setupTitle}>เล่นสด: {set.name}</h2>
        <p className={styles.setupLead}>นักเรียนสแกน QR เข้าเล่นด้วยมือถือหรือแท็บเล็ต ไม่ต้องสมัคร เครื่องไม่พอให้ใช้กลุ่มละเครื่องได้</p>
      </div>

      <fieldset className={styles.group}>
        <legend className={base.label}>เลือกเกม</legend>
        <div className={styles.games}>
          {GAMES.map((g) => {
            const need = liveMissing(g.id, usable[g.id]);
            const off = need > 0;
            return (
              <label key={g.id} className={styles.game} data-off={off || undefined}>
                <input type="radio" name={`${uid}-game`} checked={game === g.id} disabled={off} onChange={() => setGame(g.id)} />
                <span className={styles.gameIcon} aria-hidden="true">
                  {g.icon}
                </span>
                <span>
                  <span className={styles.gameName}>{g.name}</span>
                  <span className={styles.gameBlurb}>{need > 0 ? `ต้องมีอีก ${need} ข้อ` : g.blurb}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className={styles.options}>
        <div className={styles.group} role="group" aria-labelledby={`${uid}-count`}>
          <span id={`${uid}-count`} className={base.label}>
            จำนวน{unit}
          </span>
          <div className={styles.row}>
            <button type="button" className={base.btnGhost} aria-label={`ลดจำนวน${unit}`} disabled={count <= min} onClick={() => setCount(count - 1)}>
              −
            </button>
            <output className={styles.count} aria-live="polite">
              {count}
            </output>
            <button
              type="button"
              className={base.btnGhost}
              aria-label={`เพิ่มจำนวน${unit}`}
              disabled={count >= Math.min(max, items.length)}
              onClick={() => setCount(count + 1)}
            >
              +
            </button>
            {countPresets(game, items.length).map((p) => (
              <button key={p.label} type="button" className={base.chip} aria-pressed={count === p.value} onClick={() => setCount(p.value)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.group} role="group" aria-labelledby={`${uid}-time`}>
          <span id={`${uid}-time`} className={base.label}>
            {game === "quiz" ? "เวลาต่อข้อ (วินาที)" : "เวลาทั้งเกม (นาที)"}
          </span>
          <div className={styles.row}>
            {game === "quiz"
              ? QUIZ_SECONDS.map((s) => (
                  <button key={s} type="button" className={base.chip} aria-pressed={seconds === s} onClick={() => setSeconds(s)}>
                    {s}
                  </button>
                ))
              : MATCHING_MINUTES.map((m) => (
                  <button key={m} type="button" className={base.chip} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                    {m}
                  </button>
                ))}
          </div>
        </div>

        <div className={styles.group}>
          <label htmlFor={`${uid}-seats`} className={base.label}>
            จำนวนเครื่องที่จะเข้าเล่น
          </label>
          <div className={styles.row}>
            <input
              id={`${uid}-seats`}
              className={`${base.input} ${styles.seats}`}
              inputMode="numeric"
              value={seatText}
              aria-invalid={!seatsValid}
              aria-describedby={`${uid}-seats-hint`}
              onChange={(e) => setSeatText(e.target.value.replace(/\D/g, "").slice(0, 2))}
            />
            <p id={`${uid}-seats-hint`} className={base.hint}>
              ประมาณได้ 1 ถึง {ROOM_MAX} เครื่อง
            </p>
          </div>
        </div>
      </div>

      <div className={styles.openRow}>
        {seatsValid && <SeatBadge status={status} />}
        <button type="button" className={base.btnPlay} aria-disabled={blocked} onClick={open}>
          {busy ? "กำลังเปิดห้อง…" : "เปิดห้อง"}
        </button>
      </div>
    </div>
  );
}
