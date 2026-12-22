"use client";

import { useEffect, useRef } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, fireworks } from "@/app/gift-exchange/fx";
import { ranking, type MatchState } from "./match";
import styles from "./LeanQuiz.module.css";

type Props = { match: MatchState; onReplay: () => void; onChangeSet: () => void };

const MEDALS = ["🥇", "🥈", "🥉"];

export default function Summary({ match, onReplay, onChangeSet }: Props) {
  const fxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = fxRef.current;
    KcSfx.play("win");
    fireworks(host);
    return () => clearFx(host);
  }, []);

  const total = match.questions.length;

  return (
    <div className={styles.summary}>
      <div className={styles.fx} ref={fxRef} aria-hidden="true" />
      <h2 className={styles.summaryTitle}>จบเกมแล้ว! 🏁</h2>
      {match.mode === "teams" ? (
        <ol className={styles.podium}>
          {ranking(match).map((t, i) => (
            <li key={t.color} className={styles.podiumRow} style={{ borderColor: t.color }}>
              <span className={styles.medal}>{MEDALS[i] ?? `${i + 1}.`}</span>
              <span className={styles.podiumName}>{t.name}</span>
              <span className={styles.podiumScore}>{t.score} คะแนน</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.freeResult}>ทั้งห้องตอบถูก {match.correctCount} จาก {total} ข้อ</p>
      )}
      <div className={styles.summaryActions}>
        <button type="button" className={styles.go} onClick={onReplay}>🔁 เล่นอีกครั้ง</button>
        <button type="button" className={styles.ghost} onClick={onChangeSet}>เปลี่ยนชุดคำถาม</button>
      </div>
    </div>
  );
}
