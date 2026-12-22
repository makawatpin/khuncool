"use client";

import { useId, useState, type FormEvent } from "react";
import { NAME_MAX } from "@/lib/live/types";
import { joinError } from "./playerModel";
import styles from "./Live.module.css";

type Props = {
  initialCode: string;
  onJoin(code: string, name: string): Promise<string | null>;
};

export default function JoinForm({ initialCode, onJoin }: Props) {
  const uid = useId();
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6 || !name.trim()) {
      setError(joinError("invalid"));
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await onJoin(code, name.trim());
    setBusy(false);
    setError(problem);
  };

  return (
    <form className={styles.card} onSubmit={submit} noValidate>
      <h1 className={styles.title}>เข้าห้องเกม</h1>
      <label className={styles.field} htmlFor={`${uid}-code`}>
        รหัสห้อง
        <input
          id={`${uid}-code`}
          className={`${styles.input} ${styles.codeInput}`}
          inputMode="numeric"
          autoComplete="off"
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </label>
      <label className={styles.field} htmlFor={`${uid}-name`}>
        ชื่อเล่นหรือเลขที่
        <input
          id={`${uid}-name`}
          className={styles.input}
          autoComplete="off"
          maxLength={NAME_MAX}
          aria-describedby={`${uid}-hint`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <p id={`${uid}-hint`} className={styles.hint}>
        ใช้ชื่อเล่น ไม่ต้องใส่ชื่อจริง
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={styles.button} disabled={busy}>
        {busy ? "กำลังเข้าห้อง…" : "เข้าห้อง"}
      </button>
    </form>
  );
}
