"use client";

import { useState } from "react";
import { useServerNow } from "@/lib/live/client/useServerNow";
import { LETTERS } from "@/lib/live/types";
import type { PlayerView } from "@/lib/live/views";
import styles from "./Live.module.css";

type Props = {
  view: PlayerView;
  offset: number;
  onAnswer(choice: number): Promise<boolean>;
};

/** Colour and letter only: the question itself is on the teacher's screen. Remount it per question. */
export default function AnswerPad({ view, offset, onAnswer }: Props) {
  const q = view.question!;
  const now = useServerNow(offset, true);
  const [tapped, setTapped] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const picked = q.picked ?? tapped;
  const timeUp = view.deadline !== null && now >= view.deadline;
  const left = Math.max(0, Math.ceil(((view.deadline ?? now) - now) / 1000));

  const tap = async (choice: number) => {
    if (picked !== null || timeUp) return;
    setTapped(choice);
    setFailed(false);
    if (!(await onAnswer(choice))) {
      setTapped(null);
      setFailed(true);
    }
  };

  const status =
    q.picked !== null
      ? "ส่งแล้ว รอดูเฉลย"
      : tapped !== null
        ? "กำลังส่ง…"
        : timeUp
          ? "หมดเวลาแล้ว"
          : failed
            ? "ส่งไม่สำเร็จ แตะอีกครั้ง"
            : "ดูโจทย์บนจอครู แล้วแตะคำตอบ";

  return (
    <div className={styles.pad}>
      <div className={styles.padTop}>
        <span>
          ข้อ {q.index + 1}/{q.total}
        </span>
        <span className={styles.padClock}>{left}</span>
      </div>
      <p className={styles.padStatus} role="status">
        {status}
      </p>
      {Array.from({ length: q.choiceCount }, (_, i) => (
        <button
          key={i}
          type="button"
          className={styles.answer}
          aria-label={`ตอบ ${LETTERS[i]}`}
          aria-pressed={picked === i}
          disabled={picked !== null || timeUp}
          onClick={() => void tap(i)}
        >
          {LETTERS[i]}
        </button>
      ))}
    </div>
  );
}
