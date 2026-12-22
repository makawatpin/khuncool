"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, sideCannons } from "@/app/gift-exchange/fx";
import { fitFontSize, fitPromptSize, isLongPrompt } from "../../fitText";
import { sparkle } from "../../sparkle";
import type { GameProps } from "../registry";
import { isDone, nextQuestion, pick, startQuiz, type QuizState } from "./quizModel";
import styles from "./Quiz.module.css";

/** Thai choice letters, in the order tiles are shown. */
const LETTERS = ["ก", "ข", "ค", "ง"];
const KEY_INDEX: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };

function Mark({ right }: { right: boolean }) {
  return (
    <svg className={styles.markIcon} viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={right ? "M4 10.5l4 4 8-9" : "M5 5l10 10M15 5L5 15"} />
    </svg>
  );
}

export default function QuizGame({ set, onProgress, onFinish }: GameProps) {
  const [state, setState] = useState<QuizState>(() => startQuiz(set.items, Math.random));
  const rootRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLDivElement>(null);

  const total = state.questions.length;
  const done = isDone(state);
  const q = state.questions[state.index];
  const answered = state.picked !== null;
  const lastQuestion = state.index >= total - 1;

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  // A new question remounts the tiles; hand the keyboard back to the root.
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body) rootRef.current?.focus({ preventScroll: true });
  }, [state.index, done]);

  useEffect(() => {
    onProgress(Math.min(state.index + 1, total), total);
  }, [state.index, total, onProgress]);

  // Celebrate on the summary; clean up the confetti layer on unmount.
  useEffect(() => {
    const host = fxRef.current;
    if (done) sideCannons(host);
    return () => clearFx(host);
  }, [done]);

  const choose = useCallback(
    (i: number) => {
      if (state.picked !== null || !q || i >= q.choices.length) return;
      const right = i === q.correctIndex;
      KcSfx.play(right ? "correct" : "wrong");
      if (right) sparkle(fxRef.current, choicesRef.current?.children[i] ?? null, 18);
      setState((s) => pick(s, i));
    },
    [state.picked, q],
  );
  const advance = useCallback(() => {
    if (state.picked === null) return;
    KcSfx.play("click");
    setState((s) => nextQuestion(s));
  }, [state.picked]);

  // Keys are handled on the game's own root, never on window.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const idx = KEY_INDEX[e.key.toLowerCase()];
    if (idx !== undefined && !done) {
      e.preventDefault();
      choose(idx);
    } else if ((e.key === "Enter" && e.target === e.currentTarget) || e.key === "ArrowRight") {
      e.preventDefault();
      if (done) onFinish();
      else advance();
    }
  };

  let status = "";
  if (!done && q) {
    status = answered
      ? state.picked === q.correctIndex
        ? "ถูกต้อง!"
        : `ยังไม่ถูก คำตอบคือ ${q.choices[q.correctIndex]}`
      : `ข้อ ${state.index + 1} จาก ${total}: ${q.prompt}`;
  } else if (done) {
    status = `จบแล้ว ตอบถูก ${state.correctCount} จาก ${total} ข้อ`;
  }

  if (total === 0) return null;

  return (
    <div
      ref={rootRef}
      className={styles.game}
      tabIndex={0}
      role="group"
      aria-label="ตอบคำถาม กด 1 ถึง 4 เพื่อเลือกคำตอบ กด Enter เพื่อไปข้อต่อไป"
      onKeyDown={onKeyDown}
    >
      <span className={styles.srOnly} aria-live="polite" role="status">
        {status}
      </span>

      {done ? (
        <div className={styles.summary}>
          <p className={styles.stars} aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span key={n} className={styles.star} data-on={state.correctCount / total >= n / 3 - 0.01}>
                ⭐
              </span>
            ))}
          </p>
          <p className={styles.summaryScore}>
            ตอบถูก <span className={styles.summaryNum}>{state.correctCount}</span> จาก {total} ข้อ
          </p>
          <button
            type="button"
            className={styles.next}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              KcSfx.play("click");
              onFinish();
            }}
          >
            จบเกม
          </button>
        </div>
      ) : (
        q && (
          <div key={state.index} className={styles.question}>
            <div className={styles.promptArea} data-long={isLongPrompt(q.prompt) || undefined}>
              <p
                className={styles.prompt}
                style={{ ["--q-fs" as string]: fitPromptSize(q.prompt, { max: 11, min: 4.2, line: 85 }) }}
              >
                {q.prompt}
              </p>
            </div>
            <div ref={choicesRef} className={styles.choices}>
              {q.choices.map((choice, i) => {
                const isRight = answered && i === q.correctIndex;
                const isWrong = answered && i === state.picked && i !== q.correctIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    className={styles.choice}
                    data-state={isRight ? "right" : isWrong ? "wrong" : answered ? "dim" : "idle"}
                    aria-disabled={answered || undefined}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      rootRef.current?.focus({ preventScroll: true });
                      choose(i);
                    }}
                  >
                    <span className={styles.letter} aria-hidden="true">
                      {LETTERS[i]}
                    </span>
                    <span className={styles.srOnly}>ข้อ {LETTERS[i]} </span>
                    <span
                      className={styles.choiceText}
                      style={{ ["--c-fs" as string]: fitFontSize(choice, { max: 5.4, min: 2.6 }) }}
                    >
                      {choice}
                    </span>
                    {(isRight || isWrong) && (
                      <span className={styles.mark}>
                        <Mark right={isRight} />
                        {isRight ? "ถูก" : "ผิด"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )
      )}

      {!done && (
        <div className={styles.footer}>
          <button
            type="button"
            className={styles.next}
            data-ready={answered}
            aria-disabled={!answered || undefined}
            aria-hidden={!answered || undefined}
            tabIndex={answered ? 0 : -1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              rootRef.current?.focus({ preventScroll: true });
              advance();
            }}
          >
            {lastQuestion ? "ดูคะแนน" : "ต่อไป"}
          </button>
        </div>
      )}

      <div ref={fxRef} className={styles.fx} aria-hidden="true" />
    </div>
  );
}
