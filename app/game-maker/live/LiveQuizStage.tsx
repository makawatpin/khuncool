"use client";

import { useEffect, useState } from "react";
import { useServerNow } from "@/lib/live/client/useServerNow";
import { LETTERS } from "@/lib/live/types";
import type { HostView } from "@/lib/live/views";
import { fitFontSize, fitPromptSize, isLongPrompt } from "../fitText";
import TopFive from "./TopFive";
import styles from "./Live.module.css";
import { useAutoAdvance } from "./useAutoAdvance";

type Props = {
  room: HostView;
  names: Map<string, string>;
  offset: number;
  busy: boolean;
  onCommand(command: string): void;
};

/** How long the button ignores clicks after it changes, so one meant for "เฉลย" never lands on "ข้อต่อไป". */
const HOLD_MS = 1000;

export default function LiveQuizStage({ room, names, offset, busy, onCommand }: Props) {
  const open = room.phase === "question";
  const now = useServerNow(offset, open);
  useAutoAdvance(room, now, busy, onCommand);

  const step = `${room.playNo}:${room.question?.index}:${room.phase}`;
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(step), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [step]);
  const held = settled !== step;

  const q = room.question;
  if (!q) return null;
  const left = Math.max(0, Math.ceil(((room.deadline ?? now) - now) / 1000));
  const online = room.players.filter((p) => p.online).length;
  const last = q.index + 1 >= q.total;

  return (
    <div className={styles.quiz}>
      <div className={styles.quizMain}>
        <div className={styles.prompt} data-long={isLongPrompt(q.prompt) || undefined}>
          <p style={{ ["--q-fs" as string]: fitPromptSize(q.prompt, { max: 9, min: 3.4, line: 62 }) }}>{q.prompt}</p>
        </div>
        <ul className={styles.tiles}>
          {q.choices.map((choice, i) => (
            <li key={i} className={styles.tile} data-state={open ? undefined : i === q.correctIndex ? "right" : "dim"}>
              <span className={styles.letter}>{LETTERS[i]}</span>
              <span style={{ ["--q-fs" as string]: fitFontSize(choice, { max: 4.4, min: 2 }) }} className={styles.tileText}>
                {!open && i === q.correctIndex && <span aria-label="คำตอบที่ถูก">✓ </span>}
                {choice}
              </span>
              {q.counts && <span className={styles.tally}>{q.counts[i]} คน</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.side}>
        <p className={styles.step}>
          ข้อ {q.index + 1}/{q.total}
        </p>
        {open ? (
          <>
            <p className={styles.clock} data-low={left <= 5 || undefined} role="timer" aria-label={`เหลือ ${left} วินาที`}>
              {left}
            </p>
            <p className={styles.answered} role="status">
              ตอบแล้ว {q.answered}/{Math.max(online, q.answered)}
            </p>
          </>
        ) : (
          <TopFive players={room.players} names={names} />
        )}
        <button type="button" className={styles.primary} disabled={busy} aria-disabled={held || undefined} onClick={() => held || onCommand(open ? "reveal" : "next")}>
          {open ? "เฉลย" : last ? "ดูผล" : "ข้อต่อไป"}
        </button>
      </div>
    </div>
  );
}
