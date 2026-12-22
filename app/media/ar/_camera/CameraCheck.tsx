"use client";

import type { CameraStatus } from "./pose";
import type { PoseStore } from "./poseStore";
import { useCameraHint } from "./usePose";
import styles from "./camera.module.css";

export const PRIVACY_NOTE = "ภาพจากกล้องประมวลผลในเครื่องนี้เท่านั้น ไม่ถูกส่งหรือบันทึก";

const STATUS_COPY: Partial<Record<CameraStatus, string>> = {
  denied: "เบราว์เซอร์ไม่ได้รับอนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องในการตั้งค่าเบราว์เซอร์ หรือเล่นโดยไม่ใช้กล้อง",
  unavailable: "ไม่พบกล้องในเครื่องนี้ เล่นโดยให้ครูกดปุ่มแทนได้",
  insecure: "กล้องใช้ได้เฉพาะหน้าเว็บ https เท่านั้น",
};

const HINT_COPY = {
  nobody: "ไม่เห็นใครเลย ยืนหน้ากล้องให้เห็นถึงเอว",
  tooClose: "ถอยหลังอีกนิด ให้เห็นถึงเอว",
  ok: "พร้อมแล้ว!",
} as const;

type Props = {
  status: CameraStatus;
  poseReady: boolean;
  poseError: string | null;
  store: PoseStore;
  onStart: () => void;
  onReady: () => void;
  onSkip: () => void;
};

/** Overlay shown over the live camera before an AR game starts. */
export default function CameraCheck({ status, poseReady, poseError, store, onStart, onReady, onSkip }: Props) {
  const hint = useCameraHint(store);
  const problem = STATUS_COPY[status] ?? (poseError ? "โหลดตัวจับท่าไม่สำเร็จ เล่นโดยให้ครูกดปุ่มแทนได้" : null);

  return (
    <div className={styles.check}>
      {status === "ready" && !problem && <div className={styles.silhouette} data-hint={hint} aria-hidden="true" />}
      <div className={styles.panel}>
        <h2 className={styles.title}>เช็กกล้องก่อนเล่น</h2>
        {status === "idle" && (
          <button type="button" className={styles.primary} onClick={onStart}>📷 เปิดกล้อง</button>
        )}
        {status === "requesting" && <p className={styles.line}>กำลังขอใช้กล้อง… กด “อนุญาต” ในเบราว์เซอร์</p>}
        {problem && <p className={styles.problem}>{problem}</p>}
        {status === "ready" && !problem && (
          <>
            <p className={styles.hint} data-hint={hint} aria-live="polite">
              {poseReady ? HINT_COPY[hint] : "กำลังโหลดตัวจับท่า…"}
            </p>
            <button type="button" className={styles.primary} onClick={onReady} disabled={!poseReady}>
              เริ่มเล่น ▶
            </button>
          </>
        )}
        <button type="button" className={styles.secondary} onClick={onSkip}>เล่นโดยไม่ใช้กล้อง</button>
        <p className={styles.privacy}>🔒 {PRIVACY_NOTE}</p>
      </div>
    </div>
  );
}
