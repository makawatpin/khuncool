import { LETTERS } from "@/lib/live/types";
import type { PlayerView } from "@/lib/live/views";
import styles from "./Live.module.css";

export default function RevealCard({ view }: { view: PlayerView }) {
  const q = view.question;
  if (!q?.result) return null;
  const { correct, correctIndex, points } = q.result;
  return (
    <div className={styles.card} data-result={correct ? "right" : "wrong"} role="status">
      <p className={styles.big} aria-hidden="true">
        {correct ? "✅" : q.picked === null ? "⏰" : "❌"}
      </p>
      <h1 className={styles.title}>{correct ? "ถูกต้อง!" : q.picked === null ? "ไม่ได้ตอบข้อนี้" : "ยังไม่ถูก"}</h1>
      <p className={styles.lead}>{correct ? `+${points} คะแนน` : `คำตอบคือ ${LETTERS[correctIndex]}`}</p>
      <Standing view={view} />
    </div>
  );
}

export function Standing({ view }: { view: PlayerView }) {
  return (
    <p className={styles.standing}>
      รวม {view.me.score} คะแนน{view.me.rank !== null && ` · อันดับ\u00a0${view.me.rank}`}
    </p>
  );
}
