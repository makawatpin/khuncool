"use client";

import { useState } from "react";
import type { HostView } from "@/lib/live/views";
import base from "../GameMaker.module.css";
import styles from "./Live.module.css";

type Props = {
  room: HostView;
  names: Map<string, string>;
  busy: boolean;
  onCommand(command: string, playerId?: string): void;
};

/** Lock and remove once the lobby is gone. Names in seat order, no scores: the class can see this. */
export default function LiveRoster({ room, names, busy, onCommand }: Props) {
  const [open, setOpen] = useState(false);
  const players = [...room.players].sort((x, y) => x.seat - y.seat);
  return (
    <>
      <button type="button" className={base.btnGhost} aria-pressed={room.locked} disabled={busy} onClick={() => onCommand(room.locked ? "unlock" : "lock")}>
        {room.locked ? "🔒 ปลดล็อกห้อง" : "ล็อกห้อง"}
      </button>
      <button type="button" className={base.btnGhost} aria-expanded={open} onClick={() => setOpen(!open)}>
        นักเรียน {players.length} เครื่อง
      </button>
      {open && (
        <ul className={styles.roster}>
          {players.map((p) => (
            <li key={p.id} className={styles.name}>
              <span className={styles.nameText}>{names.get(p.id)}</span>
              <button
                type="button"
                className={styles.kick}
                aria-label={`เอา ${names.get(p.id)} ออกจากห้อง`}
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`เอา ${names.get(p.id)} ออกจากห้องไหม คะแนนของเครื่องนี้จะหายไป`)) onCommand("kick", p.id);
                }}
              >
                ×
              </button>
            </li>
          ))}
          {players.length === 0 && <li>ไม่มีนักเรียนในห้อง</li>}
        </ul>
      )}
    </>
  );
}
