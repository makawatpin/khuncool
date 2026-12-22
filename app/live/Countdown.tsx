import styles from "./Live.module.css";

/** 3-2-1 by the server's clock, so every phone and the teacher's screen agree. */
export default function Countdown({ left }: { left: number }) {
  return (
    <div className={styles.card} role="status">
      <h1 className={styles.title}>เตรียมจับคู่</h1>
      <p className={styles.countdown}>{Math.min(3, left)}</p>
      <p className={styles.lead}>แตะคำ แล้วแตะความหมายที่คู่กัน</p>
    </div>
  );
}
