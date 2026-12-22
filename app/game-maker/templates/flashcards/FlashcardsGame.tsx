"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { KcSfx, speakEnglish, speakThai } from "@/lib/kcSfx";
import { fitPromptSize } from "../../fitText";
import type { GameProps } from "../registry";
import { detectLang, flip, isLast, next, prev, startFlash, type FlashState } from "./flashcardsModel";
import styles from "./Flashcards.module.css";

type Side = "a" | "b";

function Icon({ name }: { name: "prev" | "next" | "speaker" | "swap" | "shuffle" }) {
  const paths = {
    prev: "M12 4 6 10l6 6",
    next: "M8 4l6 6-6 6",
    speaker: "M4 8v4h3l4 3V5L7 8H4zm10-1a4 4 0 0 1 0 6",
    swap: "M5 7h11m-3-3 3 3-3 3M15 13H4m3-3-3 3 3 3",
    shuffle: "M3 6h3l8 8h3m0-3 2.5 2.5L17 16M3 14h3l2-2m6-4 .5-.5H17m0-3 2.5 2.5L17 10",
  };
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 22 22"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default function FlashcardsGame({ set, config, onConfigChange, onProgress, onFinish }: GameProps) {
  const front: Side = config.front === "b" ? "b" : "a";
  const items = set.items;
  const byId = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const [state, setState] = useState<FlashState>(() =>
    startFlash(
      items.map((it) => it.id),
      Math.random,
    ),
  );
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const rootRef = useRef<HTMLDivElement>(null);

  // The keyboard works as soon as the game opens.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  // A new card remounts the card button; if it held focus, hand the keyboard back.
  const cardKey = `${state.order.join(",")}-${state.index}`;
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body) rootRef.current?.focus({ preventScroll: true });
  }, [cardKey]);

  const total = state.order.length;
  useEffect(() => {
    onProgress(state.index + 1, total);
  }, [state.index, total, onProgress]);

  const item = byId.get(state.order[state.index]);
  const back: Side = front === "a" ? "b" : "a";
  const frontText = item?.[front] ?? "";
  const backText = item?.[back] ?? "";
  const frontLabel = front === "a" ? set.labelA : set.labelB;
  const backLabel = back === "a" ? set.labelA : set.labelB;
  const shownText = state.flipped ? backText : frontText;
  const shownLabel = state.flipped ? backLabel : frontLabel;
  const last = isLast(state);

  const doFlip = useCallback(() => {
    KcSfx.play("pop");
    setState((s) => flip(s));
  }, []);
  const goNext = useCallback(() => {
    if (isLast(state)) {
      onFinish();
      return;
    }
    KcSfx.play("whoosh");
    setDir("fwd");
    setState((s) => next(s));
  }, [state, onFinish]);
  const goPrev = useCallback(() => {
    if (state.index === 0) return;
    KcSfx.play("whoosh");
    setDir("back");
    setState((s) => prev(s));
  }, [state.index]);

  const speak = () => {
    if (!shownText) return;
    if (detectLang(shownText) === "th") speakThai(shownText);
    else speakEnglish(shownText);
  };
  const swapFront = () => {
    KcSfx.play("click");
    setState((s) => (s.flipped ? { ...s, flipped: false } : s));
    onConfigChange({ ...config, front: front === "a" ? "b" : "a" });
  };
  const reshuffle = () => {
    KcSfx.play("whoosh");
    setDir("fwd");
    setState(
      startFlash(
        items.map((it) => it.id),
        Math.random,
      ),
    );
  };

  // Keys are handled on the game's own root, never on window.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === " " && e.target === e.currentTarget) {
      e.preventDefault();
      doFlip();
    }
  };

  if (!item) return null;

  const fs = (text: string) => ({ ["--fc-fs" as string]: fitPromptSize(text, { max: 13, min: 4.4 }) });

  return (
    <div
      ref={rootRef}
      className={styles.game}
      tabIndex={0}
      role="group"
      aria-label="บัตรคำพลิก ใช้ลูกศรซ้ายขวาเปลี่ยนใบ กด Space เพื่อพลิก"
      onKeyDown={onKeyDown}
    >
      <div className={styles.cardArea}>
        <button
          type="button"
          key={cardKey}
          className={styles.card}
          data-dir={dir}
          data-flipped={state.flipped}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            rootRef.current?.focus({ preventScroll: true });
            doFlip();
          }}
          aria-label={`${shownLabel}: ${shownText}. กดเพื่อพลิก`}
        >
          <span className={styles.flipper}>
            <span className={`${styles.face} ${styles.faceFront}`} aria-hidden={state.flipped} style={fs(frontText)}>
              <span className={styles.faceLabel}>{frontLabel}</span>
              <span className={styles.faceText}>{frontText}</span>
              <span className={styles.faceHint}>แตะการ์ดเพื่อพลิก</span>
            </span>
            <span className={`${styles.face} ${styles.faceBack}`} aria-hidden={!state.flipped} style={fs(backText)}>
              <span className={styles.faceLabel}>{backLabel}</span>
              <span className={styles.faceText}>{backText}</span>
              <span className={styles.faceHint}>แตะการ์ดเพื่อพลิก</span>
            </span>
          </span>
        </button>
      </div>

      <span className={styles.srOnly} aria-live="polite">
        {shownLabel}: {shownText}
      </span>

      <div className={styles.controls}>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnRound}`}
          onClick={goPrev}
          disabled={state.index === 0}
          aria-label="ใบก่อนหน้า"
        >
          <Icon name="prev" />
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnRound}`} onClick={speak} aria-label="อ่านออกเสียง">
          <Icon name="speaker" />
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnMain}`} onClick={goNext}>
          {last ? "จบ" : "ใบต่อไป"}
          {!last && <Icon name="next" />}
        </button>
      </div>

      <div className={styles.options}>
        <button type="button" className={`${styles.btn} ${styles.btnText}`} onClick={swapFront}>
          <Icon name="swap" />
          สลับหน้าแรก
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnText}`} onClick={reshuffle}>
          <Icon name="shuffle" />
          สุ่มลำดับ
        </button>
      </div>
    </div>
  );
}
