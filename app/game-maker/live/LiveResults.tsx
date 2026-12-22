"use client";

import { useEffect } from "react";
import { KcSfx } from "@/lib/kcSfx";
import type { HostView } from "@/lib/live/views";
import TopFive from "./TopFive";
import styles from "./Live.module.css";

type Props = {
  room: HostView;
  names: Map<string, string>;
  busy: boolean;
  onCommand(command: string): void;
};

export default function LiveResults({ room, names, busy, onCommand }: Props) {
  useEffect(() => {
    KcSfx.play("win");
  }, []);
  return (
    <div className={styles.results}>
      <h2 className={styles.crowdTitle}>🏆 จบเกมแล้ว เก่งมาก!</h2>
      <TopFive players={room.players} names={names} count={3} />
      {room.misses.length > 0 && (
        <div className={styles.misses}>
          <h3>{room.game === "quiz" ? "ข้อที่ห้องพลาดเยอะ" : "คู่ที่ห้องพลาดเยอะ"}</h3>
          <ul>
            {room.misses.map((m) => (
              <li key={m.label}>
                <span className={styles.nameText}>{m.label}</span> <span>พลาด {m.count} ครั้ง</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={() => onCommand("replay")}>
          เล่นอีกรอบ
        </button>
        <button type="button" className={styles.secondary} disabled={busy} onClick={() => onCommand("close")}>
          ปิดห้อง
        </button>
      </div>
    </div>
  );
}
