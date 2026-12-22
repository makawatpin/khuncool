"use client";

import { useEffect, useRef, useState } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { useServerNow } from "@/lib/live/client/useServerNow";
import { clockText } from "@/lib/live/clock";
import type { Card, PlayerView } from "@/lib/live/views";
import Countdown from "./Countdown";
import styles from "./Live.module.css";
import { boardFrom, settle, sync, tap } from "./matchBoardModel";

type Props = {
  view: PlayerView;
  offset: number;
  /** Null when the pair could not be sent. */
  onMatch(left: string, right: string): Promise<boolean | null>;
};

type Said = "" | "right" | "wrong" | "lost";
const WORDS: Record<Said, string> = {
  "": "แตะคำ แล้วแตะความหมายที่คู่กัน",
  right: "ถูกต้อง!",
  wrong: "ยังไม่ใช่คู่กัน",
  lost: "ส่งไม่สำเร็จ แตะอีกครั้ง",
};

/** The race on one phone. Remount it per play. */
export default function MatchBoard({ view, offset, onMatch }: Props) {
  const m = view.matching!;
  const now = useServerNow(offset, true);
  const [board, setBoard] = useState(() => boardFrom(m));
  const [seen, setSeen] = useState(m);
  const [said, setSaid] = useState<Said>("");
  const [shaking, setShaking] = useState<string[]>([]);
  if (seen !== m) {
    setSeen(m);
    setBoard(sync(board, m));
  }

  // The tapped button is gone in the next round, so the focus moves along.
  const heading = useRef<HTMLParagraphElement>(null);
  const round = useRef(board.round);
  useEffect(() => {
    if (round.current === board.round) return;
    round.current = board.round;
    heading.current?.focus();
  }, [board.round]);

  if (view.startedAt !== null && now < view.startedAt) return <Countdown left={Math.ceil((view.startedAt - now) / 1000)} />;

  const timeUp = view.deadline !== null && now >= view.deadline;
  const all = board.matched.length >= m.total;

  const press = async (id: string) => {
    if (timeUp) return;
    const next = tap(board, m, id);
    setBoard(next.board);
    setShaking([]);
    if (!next.send) return;
    const verdict = await onMatch(...next.send);
    setBoard((b) => settle(b, m, verdict === true));
    setSaid(verdict === null ? "lost" : verdict ? "right" : "wrong");
    if (verdict !== null) KcSfx.play(verdict ? "correct" : "wrong");
    if (verdict === false) setShaking(next.send);
  };

  const column = (cards: Card[], label: string) => (
    <div className={styles.column} role="group" aria-label={label}>
      {cards.map((c) => {
        const found = board.matched.some((pair) => pair.includes(c.id));
        const waiting = board.pending?.includes(c.id) ?? false;
        return (
          <button
            key={c.id}
            type="button"
            className={styles.matchCard}
            data-found={found || undefined}
            data-waiting={waiting || undefined}
            data-shake={shaking.includes(c.id) || undefined}
            aria-pressed={board.selected === c.id || waiting}
            aria-disabled={found || timeUp || undefined}
            onClick={() => void press(c.id)}
          >
            {found && <span aria-label="จับคู่แล้ว">✓ </span>}
            {c.text}
          </button>
        );
      })}
    </div>
  );

  const { left, right } = m.rounds[board.round];
  return (
    <div className={styles.pad}>
      <div className={styles.padTop}>
        <p className={styles.roundText} ref={heading} tabIndex={-1}>
          รอบ {board.round + 1}/{m.rounds.length} · {board.matched.length}/{m.total} คู่
        </p>
        <span className={styles.padClock}>{clockText((view.deadline ?? now) - now)}</span>
      </div>
      <p className={styles.padStatus} role="status">
        {all ? "ครบแล้ว!" : timeUp ? "หมดเวลาแล้ว" : WORDS[said]}
      </p>
      <div className={styles.board}>
        {column(left, "คำ")}
        {column(right, "ความหมาย")}
      </div>
    </div>
  );
}
