"use client";

import { useEffect, useRef } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, fireworks } from "@/app/gift-exchange/fx";
import { ranking } from "../lean-quiz/match";
import base from "../lean-quiz/LeanQuiz.module.css";
import type { MatchState } from "./match";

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

  return (
    <div className={base.summary}>
      <div className={base.fx} ref={fxRef} aria-hidden="true" />
      <h2 className={base.summaryTitle}>จบเกมแล้ว! 🏁</h2>
      {match.mode === "teams" ? (
        <ol className={base.podium}>
          {ranking(match).map((t, i) => (
            <li key={t.color} className={base.podiumRow} style={{ borderColor: t.color }}>
              <span className={base.medal}>{MEDALS[i] ?? `${i + 1}.`}</span>
              <span className={base.podiumName}>{t.name}</span>
              <span className={base.podiumScore}>{t.score} คะแนน</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={base.freeResult}>
          {match.play === "pick"
            ? `ทั้งห้องตอบถูก ${match.total} จาก ${match.rounds.length} ข้อ`
            : `ทั้งห้องช่วยกันได้ ${match.total} คะแนน 🫧`}
        </p>
      )}
      <div className={base.summaryActions}>
        <button type="button" className={base.go} onClick={onReplay}>🔁 เล่นอีกครั้ง</button>
        <button type="button" className={base.ghost} onClick={onChangeSet}>เปลี่ยนชุดคำถาม</button>
      </div>
    </div>
  );
}
