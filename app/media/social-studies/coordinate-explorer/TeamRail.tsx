"use client";

/*
 * The teams, always on screen: whose turn it is, who has pinned, scores, the
 * satellite card for teams that are behind, and the turn timer. Tapping a
 * waiting team hands it the turn (the "1–6" keys do the same).
 */

import { useEffect, useState } from "react";
import type { Game } from "./match";
import styles from "./CoordinateExplorer.module.css";

type Props = {
  game: Game;
  canSatellite(team: number): boolean;
  onSelect(team: number): void;
  onSatellite(team: number): void;
  /** Seconds per turn, or null when the timer is off. */
  turnSeconds: number | null;
  /** Called on each of the last five seconds and at zero. */
  onTick(left: number): void;
};

/** Counts one turn down. Remounted (by key) for every turn, so it starts full. It never acts on zero. */
function TurnClock({ seconds, onTick }: { seconds: number; onTick(left: number): void }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => {
      const n = left - 1;
      setLeft(n);
      if (n <= 5) onTick(n);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [left, onTick]);
  return <span className={`${styles.timer} ${left <= 5 ? styles.timerLow : ""}`}>{left > 0 ? ` · ${left} วิ` : " · หมดเวลา"}</span>;
}

export default function TeamRail({ game, canSatellite, onSelect, onSatellite, turnSeconds, onTick }: Props) {
  const placing = game.phase === "placing";
  return (
    <ol className={styles.rail} aria-label="ทีม">
      {game.teams.map((t, i) => {
        const isCurrent = placing && game.current === i;
        const placed = game.pins[i] !== null;
        const status = !placing ? null : isCurrent ? "กำลังปัก" : placed ? "ปักแล้ว ✓" : "รอ";
        const result = game.results?.find((r) => r.team === i);
        return (
          <li key={i} className={styles.railItem} style={{ "--team": t.color } as React.CSSProperties}>
            <button
              type="button"
              className={`${styles.teamChip} ${isCurrent ? styles.teamChipCurrent : ""} kc-tap`}
              onClick={() => onSelect(i)}
              disabled={!placing || placed || isCurrent}
              aria-current={isCurrent ? "true" : undefined}
              aria-label={`${t.name} ${t.score} คะแนน${status ? ` ${status}` : ""}`}
            >
              <span className={styles.teamMark} aria-hidden="true">{t.mark}</span>
              <span className={styles.teamText}>
                <span className={styles.teamName}>{t.name}</span>
                <span className={styles.teamStatus}>
                  {status ?? (result ? `+${result.points + result.satelliteBonus}` : " ")}
                  {isCurrent && turnSeconds !== null && <TurnClock key={`${game.round}:${i}`} seconds={turnSeconds} onTick={onTick} />}
                </span>
              </span>
              <span className={styles.teamScore}>{t.score}</span>
            </button>
            {canSatellite(i) && (
              <button type="button" className={`${styles.satellite} kc-tap`} onClick={() => onSatellite(i)}>
                🛰️ ใช้ดาวเทียมช่วย
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
