"use client";

import QrCode from "@/components/QrCode";
import type { HostView } from "@/lib/live/views";
import styles from "./Live.module.css";

type Props = {
  room: HostView;
  names: Map<string, string>;
  busy: boolean;
  onCommand(command: string, playerId?: string): void;
};

export default function LiveLobby({ room, names, busy, onCommand }: Props) {
  const url = `${window.location.origin}/live/${room.code}`;
  const online = room.players.filter((p) => p.online);
  return (
    <div className={styles.lobby}>
      <div className={styles.door}>
        <div className={styles.qr}>
          <QrCode value={url} label={`QR code เข้าห้อง ${room.code}`} />
        </div>
        <p className={styles.doorText}>
          สแกน หรือเปิด <strong>{window.location.host.replace(/^www\./, "")}/live</strong> แล้วใส่รหัส
        </p>
        <p className={styles.code} aria-label={`รหัสห้อง ${room.code.split("").join(" ")}`}>
          {room.code.slice(0, 3)} {room.code.slice(3)}
        </p>
      </div>

      <div className={styles.crowd}>
        <p className={styles.crowdTitle} role="status">
          เข้ามาแล้ว {online.length} เครื่อง{room.locked && " · 🔒 ล็อกแล้ว"}
        </p>
        <ul className={styles.names}>
          {online.map((p) => (
            <li key={p.id} className={styles.name}>
              <span className={styles.nameText}>{names.get(p.id)}</span>
              <button type="button" className={styles.kick} aria-label={`เอา ${names.get(p.id)} ออกจากห้อง`} disabled={busy} onClick={() => onCommand("kick", p.id)}>
                ×
              </button>
            </li>
          ))}
          {online.length === 0 && <li className={styles.nobody}>รอนักเรียนเข้าห้อง…</li>}
        </ul>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={busy || online.length === 0} onClick={() => onCommand("start")}>
            เริ่มเกม
          </button>
          <button type="button" className={styles.secondary} aria-pressed={room.locked} disabled={busy} onClick={() => onCommand(room.locked ? "unlock" : "lock")}>
            {room.locked ? "ปลดล็อกห้อง" : "ล็อกห้อง"}
          </button>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => onCommand("close")}>
            ปิดห้อง
          </button>
        </div>
      </div>
    </div>
  );
}
