"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, sideCannons } from "@/app/gift-exchange/fx";
import { fitFontSize } from "@/app/game-maker/fitText";
import type { PoseStore } from "../_camera/poseStore";
import { bodyScreenX, effectiveSide, trackSide, type ManualPick, type Side, type SideTrack } from "./side";
import { beginCountdown, lockAnswer, nextQuestion, type LeanConfig, type MatchState } from "./match";
import styles from "./LeanQuiz.module.css";

const GRACE_MS = 2000;

type Props = {
  config: LeanConfig;
  match: MatchState;
  setMatch: (update: (s: MatchState) => MatchState) => void;
  store: PoseStore;
  cameraOn: boolean;
  /** The pose model stopped mid-game; play goes on with ←/→ and taps. */
  poseFailed: boolean;
  /** False while hidden behind the camera check: no keys, no timers. */
  active: boolean;
};

/**
 * Live side from the pose store: hysteresis plus a short hold through dropped
 * frames. Re-renders only when the side changes, not on every frame.
 */
function useLiveSide(store: PoseStore, cameraOn: boolean): Side {
  const [side, setSide] = useState<Side>("none");
  useEffect(() => {
    let track: SideTrack = { side: "none", lastSeen: 0 };
    const update = () => {
      track = trackSide(track, bodyScreenX(store.get()), performance.now());
      setSide(track.side);
    };
    return store.subscribe(update);
  }, [store]);
  return cameraOn ? side : "none";
}

export default function PlayStage({ config, match, setMatch, store, cameraOn, poseFailed, active }: Props) {
  const live = useLiveSide(store, cameraOn);
  const [manual, setManual] = useState<ManualPick | null>(null);
  const [remaining, setRemaining] = useState<number>(config.countdown);
  const fxRef = useRef<HTMLDivElement>(null);
  const chosen: Side = effectiveSide(manual, live);
  const chosenRef = useRef<Side>(chosen);
  useEffect(() => {
    chosenRef.current = chosen;
  }, [chosen]);

  const q = match.questions[match.index];
  const { phase } = match;
  const team = match.mode === "teams" ? match.teams[match.turn] : null;

  // A new question clears the teacher's manual pick and resets the clock.
  useEffect(() => {
    setManual(null); // eslint-disable-line react-hooks/set-state-in-effect
    setRemaining(config.countdown);
  }, [match.index, config.countdown]);

  // Countdown: one tick a second, lock whatever side is chosen at zero.
  useEffect(() => {
    if (phase !== "countdown") return;
    let left = config.countdown;
    setRemaining(left); // eslint-disable-line react-hooks/set-state-in-effect
    KcSfx.play("tick");
    const timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        setMatch((s) => lockAnswer(s, chosenRef.current));
        return;
      }
      setRemaining(left);
      KcSfx.play("tick");
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, config.countdown, setMatch]);

  useEffect(() => {
    if (phase !== "grace") return;
    const timer = window.setTimeout(() => setMatch((s) => lockAnswer(s, chosenRef.current)), GRACE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, setMatch]);

  // Reveal: sound and confetti once per question.
  useEffect(() => {
    if (phase !== "reveal") return;
    const right = match.answer !== null && match.answer === q.correct;
    KcSfx.play(right ? "correct" : "wrong");
    const host = fxRef.current;
    if (right) sideCannons(host);
    return () => clearFx(host);
    // Only the phase change triggers this; answer and question are fixed during reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, match.index]);

  const primary = useCallback(() => {
    if (phase === "ready") setMatch(beginCountdown);
    else if (phase === "reveal") setMatch(nextQuestion);
  }, [phase, setMatch]);

  const pick = useCallback(
    (side: "left" | "right") => {
      if (phase === "ready" || phase === "countdown" || phase === "grace") setManual({ side, liveAtPick: live });
    },
    [phase, live],
  );

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        primary();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        pick("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        pick("right");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [primary, pick, active]);

  const revealed = phase === "reveal";
  const halfState = (side: "left" | "right") => {
    if (revealed) {
      if (q.correct === side) return "correct";
      return match.answer === side ? "wrong" : "idle";
    }
    return chosen === side ? "active" : "idle";
  };

  return (
    <div className={styles.play} hidden={!active}>
      <div className={styles.fx} ref={fxRef} aria-hidden="true" />
      <header className={styles.topbar}>
        {team ? (
          <span className={styles.turn} style={{ background: team.color }}>ตา{team.name}</span>
        ) : (
          <span className={styles.turn}>🎉 เล่นสนุก</span>
        )}
        <span className={styles.progress}>ข้อ {match.index + 1}/{match.questions.length}</span>
        {match.mode === "teams" && (
          <span className={styles.scores}>
            {match.teams.map((t) => (
              <span key={t.color} className={styles.score} style={{ borderColor: t.color }}>{t.score}</span>
            ))}
          </span>
        )}
      </header>

      <h2 className={styles.prompt} style={{ fontSize: `${fitFontSize(q.prompt, { max: 6.5, min: 3.2 })}cqi` }}>
        {q.prompt}
      </h2>

      <div className={styles.halves}>
        {(["left", "right"] as const).map((side) => {
          const text = side === "left" ? q.left : q.right;
          return (
            <button
              key={side}
              type="button"
              className={styles.half}
              data-side={side}
              data-state={halfState(side)}
              onClick={() => pick(side)}
              aria-label={`ตัวเลือก ${side === "left" ? "A" : "B"}: ${text}`}
            >
              <span className={styles.letter}>{side === "left" ? "A" : "B"}</span>
              <span className={styles.answer} style={{ fontSize: `${fitFontSize(text, { max: 9, min: 3.6 })}cqi` }}>{text}</span>
              {revealed && q.correct === side && <span className={styles.badge}>✓ ถูกต้อง</span>}
            </button>
          );
        })}
      </div>

      {phase === "countdown" && <div className={styles.count} key={remaining}>{remaining}</div>}
      {phase === "grace" && <div className={styles.grace}>เลือกฝั่งก่อนนะ!</div>}
      {revealed && match.answer === null && <div className={styles.grace}>หมดเวลา ไม่ได้เลือกฝั่ง</div>}

      <footer className={styles.footer}>
        {poseFailed ? (
          <span className={styles.poseFailed} role="status">⚠️ ตัวจับท่าหยุดทำงาน ใช้ปุ่ม ← → หรือแตะฝั่งแทน</span>
        ) : (
          !cameraOn && <span className={styles.manualNote}>ไม่ใช้กล้อง: แตะฝั่ง หรือกด ← →</span>
        )}
        {phase === "ready" && (
          <button type="button" className={styles.go} onClick={primary}>เริ่มนับ ▶ <kbd>Space</kbd></button>
        )}
        {revealed && (
          <button type="button" className={styles.go} onClick={primary}>
            {match.index >= match.questions.length - 1 ? "ดูผลสรุป 🏁" : "ข้อต่อไป ▶"} <kbd>Space</kbd>
          </button>
        )}
      </footer>
    </div>
  );
}
