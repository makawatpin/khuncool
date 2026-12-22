import styles from "./Live.module.css";

export default function WaitingRoom({ name }: { name: string }) {
  return (
    <div className={styles.card} role="status">
      <p className={styles.big} aria-hidden="true">
        🙌
      </p>
      <h1 className={styles.title}>{name}</h1>
      <p className={styles.lead}>เข้าห้องแล้ว รอครูเริ่ม</p>
    </div>
  );
}
