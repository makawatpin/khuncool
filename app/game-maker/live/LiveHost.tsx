"use client";

import { useAccountSheet } from "@/components/AccountSheet";
import type { ActivitySet } from "@/lib/activitySets/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import GameShell from "../GameShell";
import base from "../GameMaker.module.css";
import LiveLobby from "./LiveLobby";
import LiveMatchingStage from "./LiveMatchingStage";
import LiveQuizStage from "./LiveQuizStage";
import LiveResults from "./LiveResults";
import LiveRoster from "./LiveRoster";
import LiveSetup from "./LiveSetup";
import styles from "./Live.module.css";
import { useHostRoom } from "./useHostRoom";

/** The teacher's side of ห้องเกมสด: set up, open, and run one room. */
export default function LiveHost({ set, onEdit }: { set: ActivitySet; onEdit(): void }) {
  const { user, ready } = useAuth();
  const { openAccountSheet } = useAccountSheet();
  const host = useHostRoom(!!user);
  const { room, existing, busy, error } = host;

  let body;
  if (!ready || host.loading) {
    body = (
      <p className={base.loading} role="status">
        กำลังเตรียมห้อง…
      </p>
    );
  } else if (!user) {
    body = (
      <div className={`${base.panel} ${styles.notice}`}>
        <h2 className={styles.setupTitle}>เข้าสู่ระบบก่อนเปิดห้องสด</h2>
        <p>ครูต้องเข้าสู่ระบบ ส่วนนักเรียนเข้าเล่นได้เลย ไม่ต้องสมัคร</p>
        <button type="button" className={base.btnPlay} onClick={openAccountSheet}>
          เข้าสู่ระบบ
        </button>
      </div>
    );
  } else if (room) {
    body = (
      <GameShell title={room.title || "ห้องเกมสด"} icon="📱" theme={room.game}>
        {room.phase === "lobby" && <LiveLobby room={room} names={host.names} busy={busy} onCommand={host.send} />}
        {room.game === "quiz" && (room.phase === "question" || room.phase === "reveal") && (
          <LiveQuizStage room={room} names={host.names} offset={host.offset} busy={busy} onCommand={host.send} />
        )}
        {room.phase === "playing" && (
          <LiveMatchingStage room={room} names={host.names} offset={host.offset} busy={busy} onCommand={host.send} />
        )}
        {room.phase === "finished" && <LiveResults room={room} names={host.names} busy={busy} onCommand={host.send} />}
      </GameShell>
    );
  } else if (existing) {
    body = (
      <div className={`${base.panel} ${styles.notice}`}>
        <h2 className={styles.setupTitle}>คุณมีห้องที่เปิดค้างอยู่</h2>
        <p>
          {existing.title} รหัส {existing.code} มีนักเรียนออนไลน์ {existing.players.filter((p) => p.online).length} เครื่อง
        </p>
        <div className={styles.actions}>
          <button type="button" className={base.btnPlay} onClick={host.resume}>
            กลับเข้าห้องเดิม
          </button>
          <button type="button" className={base.btnGhost} disabled={busy} onClick={() => void host.send("close")}>
            ปิดแล้วเปิดใหม่
          </button>
        </div>
      </div>
    );
  } else {
    body = <LiveSetup set={set} busy={busy} onOpen={(input) => void host.open(input)} />;
  }

  return (
    <div className={base.play}>
      <div className={styles.top}>
        <button type="button" className={base.btnBack} onClick={onEdit}>
          <span aria-hidden="true">‹</span> แก้ชุดนี้
        </button>
        {room && room.phase !== "lobby" && room.phase !== "finished" && (
          <button
            type="button"
            className={base.btnGhost}
            disabled={busy}
            onClick={() => {
              if (window.confirm("ปิดห้องตอนนี้เลยไหม เกมยังไม่จบ คะแนนจะหายไป")) void host.send("close");
            }}
          >
            ปิดห้อง
          </button>
        )}
        {room && room.phase !== "lobby" && <LiveRoster room={room} names={host.names} busy={busy} onCommand={host.send} />}
        {room && !host.live && <p className={styles.slow}>เชื่อมต่อแบบสำรอง หน้าจออัปเดตทุก 3 วินาที</p>}
      </div>
      {error && (
        <p className={base.errorBox} role="alert">
          {error}
        </p>
      )}
      {body}
    </div>
  );
}
