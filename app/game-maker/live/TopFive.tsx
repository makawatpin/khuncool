import type { HostPlayer } from "@/lib/live/views";
import styles from "./Live.module.css";
import { topPlayers } from "./liveSetupModel";

type Props = {
  players: HostPlayer[];
  names: Map<string, string>;
  count?: number;
  /** In a race: how many pairs there are, to show how far each one is. */
  pairs?: number;
};

/** The best few so far, in rank order. */
export default function TopFive({ players, names, count = 5, pairs }: Props) {
  const top = topPlayers(players, count);
  if (top.length === 0) return <p className={styles.noScores}>ยังไม่มีใครได้คะแนน</p>;
  return (
    <ol className={styles.top5}>
      {top.map((p) => (
        <li key={p.id} data-rank={p.rank}>
          <span className={styles.rank}>{p.rank}</span>
          <span className={styles.nameText}>{names.get(p.id)}</span>
          {pairs !== undefined && (
            <span className={styles.bar} role="img" aria-label={`จับได้ ${p.progress} จาก ${pairs} คู่`}>
              <span style={{ width: `${(100 * p.progress) / pairs}%` }} />
            </span>
          )}
          <span className={styles.score}>{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
