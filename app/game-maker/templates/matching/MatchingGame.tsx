"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, fireworks, sideCannons } from "@/app/gift-exchange/fx";
import { sparkle } from "../../sparkle";
import { fitFontSize } from "../../fitText";
import type { GameProps } from "../registry";
import { isDone, isRoundDone, nextRound, select, startMatch, type MatchState } from "./matchingModel";
import styles from "./Matching.module.css";

const SIDE_NAME = { a: "คำ", b: "ความหมาย" } as const;
const ROUND_PAUSE_MS = 1100;
const SHAKE_MS = 400;

/** perRound is 3-6; anything else falls back to the default of 6. */
function clampPerRound(value: unknown): number {
  const n = typeof value === "number" ? Math.round(value) : NaN;
  return Number.isFinite(n) ? Math.min(6, Math.max(3, n)) : 6;
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m} นาที ${s} วินาที` : `${s} วินาที`;
}

export default function MatchingGame({ set, config, onProgress, onFinish }: GameProps) {
  const [state, setStateRaw] = useState<MatchState>(() =>
    startMatch(set.items, clampPerRound(config.perRound), Math.random, Date.now()),
  );
  const stateRef = useRef(state);
  const [missKeys, setMissKeys] = useState<string[]>([]);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const fxRef = useRef<HTMLDivElement>(null);
  const finishBtnRef = useRef<HTMLButtonElement>(null);
  const finishedRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const lastRound = useRef(0);

  const setState = useCallback((s: MatchState) => {
    stateRef.current = s;
    setStateRaw(s);
  }, []);

  const done = isDone(state);
  const roundTotal = state.rounds.length;
  const roundDone = !done && isRoundDone(state);
  const totalPairs = state.rounds.reduce((n, r) => n + r.length, 0);
  const donePairs =
    state.rounds.slice(0, Math.min(state.roundIndex, roundTotal)).reduce((n, r) => n + r.length, 0) +
    (done ? 0 : state.matched.size / 2);

  useEffect(() => {
    onProgress(donePairs, totalPairs);
  }, [donePairs, totalPairs, onProgress]);

  // Celebrate the end of every round, and the end of the game.
  useEffect(() => {
    const host = fxRef.current;
    if (!roundDone) return;
    if (state.roundIndex < roundTotal - 1) sideCannons(host, 40);
    const t = window.setTimeout(() => {
      const next = nextRound(stateRef.current);
      if (!isDone(next)) setStatus(`เริ่มรอบที่ ${next.roundIndex + 1} จาก ${next.rounds.length}`);
      setState(next);
    }, ROUND_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [roundDone, state.roundIndex, roundTotal, setState]);

  useEffect(() => {
    const host = fxRef.current;
    if (done) {
      fireworks(host);
      finishBtnRef.current?.focus({ preventScroll: true });
    }
    return () => clearFx(host);
  }, [done]);

  // The board remounts each round, so a focused card disappears; hand focus to
  // the first card of the new round so keyboard play carries on.
  useEffect(() => {
    if (lastRound.current === state.roundIndex) return;
    lastRound.current = state.roundIndex;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    boardRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [state.roundIndex]);

  useEffect(() => {
    if (!missKeys.length) return;
    const t = window.setTimeout(() => setMissKeys([]), SHAKE_MS);
    return () => window.clearTimeout(t);
  }, [missKeys]);

  const choose = useCallback(
    (key: string) => {
      const before = stateRef.current;
      if (isDone(before) || isRoundDone(before)) return;
      const prevKey = before.selected;
      const all = before.left.concat(before.right);
      const textOf = (k: string | null) => all.find((c) => c.key === k)?.text ?? "";
      const { state: next, result } = select(before, key);
      if (result === "ignored") return;
      setState(next);
      if (result === "selected") {
        if (next.selected) KcSfx.play("click");
      } else if (result === "match") {
        KcSfx.play("correct");
        sparkle(fxRef.current, boardRef.current?.querySelector(`[data-key="${CSS.escape(key)}"]`) ?? null);
        if (isRoundDone(next)) {
          const last = next.roundIndex >= next.rounds.length - 1;
          KcSfx.play(last ? "win" : "star");
          if (last) setEndedAt(Date.now());
          setStatus(last ? "จับคู่ครบทุกรอบแล้ว" : `จบรอบที่ ${next.roundIndex + 1} จาก ${next.rounds.length}`);
        } else {
          setStatus(`จับคู่ถูก: ${textOf(prevKey)} – ${textOf(key)} (${next.matched.size / 2} จาก ${next.left.length})`);
        }
      } else {
        KcSfx.play("wrong");
        setStatus(`ยังไม่ใช่: ${textOf(prevKey)} กับ ${textOf(key)} (ผิดแล้ว ${next.mistakes} ครั้ง)`);
        setMissKeys(prevKey ? [prevKey, key] : [key]);
      }
    },
    [setState],
  );

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    KcSfx.play("click");
    onFinish();
  };

  if (roundTotal === 0) return null;

  if (done) {
    const elapsed = (endedAt ?? state.startedAt) - state.startedAt;
    return (
      <div className={styles.game}>
        <span className={styles.srOnly} role="status" aria-live="polite">
          จบเกม ใช้เวลา {formatTime(elapsed)} ผิด {state.mistakes} ครั้ง
        </span>
        <div className={styles.summary}>
          <p className={styles.summaryTitle}>จับคู่ครบ {totalPairs} คู่!</p>
          <dl className={styles.stats}>
            <div className={styles.stat}>
              <dt>เวลา</dt>
              <dd>{formatTime(elapsed)}</dd>
            </div>
            <div className={styles.stat}>
              <dt>ผิด</dt>
              <dd>{state.mistakes} ครั้ง</dd>
            </div>
          </dl>
          <button
            ref={finishBtnRef}
            type="button"
            className={styles.finish}
            onKeyDown={(e) => {
              if (e.repeat) e.preventDefault();
            }}
            onClick={finish}
          >
            จบเกม
          </button>
        </div>
        <div ref={fxRef} className={styles.fx} aria-hidden="true" />
      </div>
    );
  }

  const rows = state.left.length;
  const renderCard = (card: (typeof state.left)[number]) => {
    const isMatched = state.matched.has(card.key);
    const isSel = state.selected === card.key;
    const isMiss = missKeys.includes(card.key);
    return (
      <button
        key={card.key}
        type="button"
        className={styles.card}
        data-state={isMatched ? "matched" : isMiss ? "miss" : isSel ? "selected" : "idle"}
        data-side={card.side}
        data-key={card.key}
        aria-pressed={isMatched ? undefined : isSel}
        aria-disabled={isMatched || undefined}
        aria-label={`${SIDE_NAME[card.side]}: ${card.text}${isMatched ? " จับคู่แล้ว" : ""}`}
        onClick={() => choose(card.key)}
      >
        <span
          className={styles.text}
          aria-hidden="true"
          style={{ ["--c-fs" as string]: fitFontSize(card.text, { max: 4.6, min: 2.2 }) }}
        >
          {card.text}
        </span>
        {isMatched && (
          <svg className={styles.tick} viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 10.5l4 4 8-9" />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div className={styles.game}>
      <span className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </span>
      <div className={styles.bar}>
        <span className={styles.chip}>
          รอบ {state.roundIndex + 1}/{roundTotal}
        </span>
        <span className={styles.chip} data-bad={state.mistakes > 0}>
          ผิด {state.mistakes}
        </span>
      </div>
      <div key={state.roundIndex} ref={boardRef} className={styles.board} style={{ ["--rows" as string]: rows }}>
        <div className={styles.col} role="group" aria-label="คำ">
          {state.left.map(renderCard)}
        </div>
        <div className={styles.col} role="group" aria-label="ความหมาย">
          {state.right.map(renderCard)}
        </div>
      </div>
      <div ref={fxRef} className={styles.fx} aria-hidden="true" />
    </div>
  );
}
