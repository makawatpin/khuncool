"use client";

import { useServerNow } from "@/lib/live/client/useServerNow";
import { clockText } from "@/lib/live/clock";
import type { HostView } from "@/lib/live/views";
import TopFive from "./TopFive";
import styles from "./Live.module.css";
import { raceTotals } from "./liveSetupModel";
import { useAutoAdvance } from "./useAutoAdvance";

type Props = {
  room: HostView;
  names: Map<string, string>;
  offset: number;
  busy: boolean;
  onCommand(command: string): void;
};

/** The race on the teacher's screen: the leaders and the class as a whole, never who is behind. */
export default function LiveMatchingStage({ room, names, offset, busy, onCommand }: Props) {
  const now = useServerNow(offset, true);
  useAutoAdvance(room, now, busy, onCommand);
  if (!room.matching) return null;

  const before = room.startedAt !== null && now < room.startedAt;
  const left = (room.deadline ?? now) - now;
  const { found, total, done, playing } = raceTotals(room);

  return (
    <div className={styles.quiz}>
      <div className={`${styles.quizMain} ${styles.race}`}>
        {before ? (
          <p className={styles.countdown} role="status">
            {Math.min(3, Math.ceil((room.startedAt! - now) / 1000))}
          </p>
        ) : (
          <>
            <h2 className={styles.crowdTitle}>กำลังนำอยู่</h2>
            <TopFive players={room.players} names={names} pairs={room.matching.totalPairs} />
          </>
        )}
      </div>
      <div className={styles.side}>
        <p className={styles.clock} data-low={(!before && left <= 10_000) || undefined} role="timer">
          {clockText(before ? room.deadline! - room.startedAt! : left)}
        </p>
        <p className={styles.answered}>
          ทั้งห้องจับได้ {found}/{total} คู่
        </p>
        <p className={styles.answered}>
          ครบแล้ว {done}/{playing} เครื่อง
        </p>
        <button
          type="button"
          className={styles.primary}
          disabled={busy}
          onClick={() => {
            if (window.confirm("จบเกมตอนนี้เลยไหม")) onCommand("finish");
          }}
        >
          จบเกม
        </button>
      </div>
    </div>
  );
}
