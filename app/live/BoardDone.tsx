import type { PlayerView } from "@/lib/live/views";
import styles from "./Live.module.css";
import { Standing } from "./RevealCard";

export default function BoardDone({ view }: { view: PlayerView }) {
  return (
    <div className={styles.card} data-result="right" role="status">
      <p className={styles.big} aria-hidden="true">
        🎉
      </p>
      <h1 className={styles.title}>ครบแล้ว รอเพื่อน</h1>
      <Standing view={view} />
    </div>
  );
}
