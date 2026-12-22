import type { PlayerView } from "@/lib/live/views";
import styles from "./Live.module.css";
import { Standing } from "./RevealCard";

export default function FinalCard({ view, name }: { view: PlayerView; name: string }) {
  return (
    <div className={styles.card} role="status">
      <p className={styles.big} aria-hidden="true">
        🏆
      </p>
      <h1 className={styles.title}>จบเกมแล้ว {name}</h1>
      <Standing view={view} />
      <p className={styles.lead}>รอครูเริ่มรอบใหม่</p>
    </div>
  );
}
