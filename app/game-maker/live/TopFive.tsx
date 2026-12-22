import type { HostPlayer } from "@/lib/live/views";
import styles from "./Live.module.css";

/** The best few so far, in rank order. */
export default function TopFive({ players, names, count = 5 }: { players: HostPlayer[]; names: Map<string, string>; count?: number }) {
  const top = [...players].sort((x, y) => x.rank - y.rank || x.seat - y.seat).slice(0, count);
  return (
    <ol className={styles.top5}>
      {top.map((p) => (
        <li key={p.id} data-rank={p.rank}>
          <span className={styles.rank}>{p.rank}</span>
          <span className={styles.nameText}>{names.get(p.id)}</span>
          <span className={styles.score}>{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
