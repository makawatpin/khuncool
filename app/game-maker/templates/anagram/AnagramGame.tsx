"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, fireworks } from "@/app/gift-exchange/fx";
import { sparkle } from "../../sparkle";
import type { GameProps } from "../registry";
import {
  checkWord,
  graphemes,
  isDone,
  nextWord,
  placeTile,
  removeTile,
  reveal,
  showHint,
  solveWord,
  startAnagram,
  type AnagramState,
  type Side,
} from "./anagramModel";
import styles from "./Anagram.module.css";

const CORRECT_PAUSE_MS = 900;
const SHAKE_MS = 400;

/** "correct" and "revealed" wait for the next word; "play" takes input. */
type Phase = "play" | "correct" | "revealed";

export default function AnagramGame({ set, config, onConfigChange, onProgress, onFinish }: GameProps) {
  const [side, setSide] = useState<Side>(config.side === "b" ? "b" : "a");
  const [state, setStateRaw] = useState<AnagramState>(() =>
    startAnagram(set.items, config.side === "b" ? "b" : "a", Math.random),
  );
  const stateRef = useRef(state);
  const [phase, setPhaseRaw] = useState<Phase>("play");
  const phaseRef = useRef<Phase>("play");
  const [attempts, setAttemptsRaw] = useState(0);
  const attemptsRef = useRef(0);
  const [shaking, setShaking] = useState(false);
  const [status, setStatusRaw] = useState("");
  const tickRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const finishBtnRef = useRef<HTMLButtonElement>(null);
  const finishedRef = useRef(false);

  const setState = useCallback((s: AnagramState) => {
    stateRef.current = s;
    setStateRaw(s);
  }, []);
  const setAttempts = useCallback((n: number) => {
    attemptsRef.current = n;
    setAttemptsRaw(n);
  }, []);
  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseRaw(p);
  }, []);
  // A live region only speaks when its text changes, so a repeat of the same
  // message alternates an invisible character.
  const say = useCallback((text: string) => {
    tickRef.current = !tickRef.current;
    setStatusRaw(tickRef.current ? text : `${text}​`);
  }, []);

  const total = state.words.length;
  const done = isDone(state);
  const word = done ? "" : state.words[state.index];
  const parts = done ? [] : graphemes(word);
  const letterCount = state.tiles.length;
  const labelA = set.labelA || "A";
  const labelB = set.labelB || "B";

  useEffect(() => {
    onProgress(Math.min(state.index, total), total);
  }, [state.index, total, onProgress]);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  // A new word (or the summary) remounts the tiles; hand the keyboard back.
  useEffect(() => {
    if (done) {
      finishBtnRef.current?.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    if (!active || active === document.body) rootRef.current?.focus({ preventScroll: true });
  }, [state.index, done, side]);

  // Fireworks on the summary only; clean the layer up on unmount.
  useEffect(() => {
    const host = fxRef.current;
    if (done && total > 0 && state.solved > 0) fireworks(host);
    return () => clearFx(host);
  }, [done, total, state.solved]);

  useEffect(() => {
    if (!shaking) return;
    const t = window.setTimeout(() => setShaking(false), SHAKE_MS);
    return () => window.clearTimeout(t);
  }, [shaking]);

  const announceWord = useCallback(
    (s: AnagramState) => {
      if (isDone(s)) {
        say(`จบแล้ว เรียงถูก ${s.solved} จาก ${s.words.length} คำ`);
      } else {
        say(`คำที่ ${s.index + 1} จาก ${s.words.length} มี ${s.tiles.length} ตัวอักษร`);
      }
    },
    [say],
  );

  const advance = useCallback(
    (fromIndex: number) => {
      const cur = stateRef.current;
      if (cur.index !== fromIndex || isDone(cur)) return;
      const next = nextWord(cur, Math.random);
      setState(next);
      setPhase("play");
      setAttempts(0);
      setShaking(false);
      announceWord(next);
    },
    [announceWord, setAttempts, setPhase, setState],
  );

  // Right answer: wait 900 ms, then move on.
  useEffect(() => {
    if (phase !== "correct") return;
    const idx = stateRef.current.index;
    const t = window.setTimeout(() => advance(idx), CORRECT_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [phase, advance]);

  const place = useCallback(
    (tileKey: string) => {
      if (phaseRef.current !== "play") return;
      const before = stateRef.current;
      const next = placeTile(before, tileKey);
      if (next === before) return;
      setState(next);
      const g = next.tiles.find((t) => t.key === tileKey)?.g ?? "";
      const filled = next.placed.filter((k) => k !== null).length;
      const result = checkWord(next);
      if (result === true) {
        const solved = solveWord(next);
        setState(solved);
        setPhase("correct");
        KcSfx.play("correct");
        sparkle(fxRef.current, slotsRef.current, 22);
        say(`ถูกต้อง! คำที่ ${next.index + 1} คือ ${next.words[next.index]}`);
      } else if (result === false) {
        KcSfx.play("wrong");
        setShaking(true);
        const n = attemptsRef.current + 1;
        setAttempts(n);
        say(`คำที่ ${next.index + 1} ยังไม่ถูก ลองใหม่ ครั้งที่ ${n}`);
      } else {
        KcSfx.play("pop");
        say(`วาง ${g} ในช่องที่ ${before.placed.indexOf(null) + 1} (ใส่แล้ว ${filled} จาก ${next.tiles.length})`);
      }
    },
    [say, setAttempts, setPhase, setState],
  );

  const take = useCallback(
    (slot: number) => {
      if (phaseRef.current !== "play") return;
      const before = stateRef.current;
      const next = removeTile(before, slot);
      if (next === before) return;
      setState(next);
      const g = before.tiles.find((t) => t.key === before.placed[slot])?.g ?? "";
      const filled = next.placed.filter((k) => k !== null).length;
      KcSfx.play("click");
      say(`เอา ${g} ออกจากช่องที่ ${slot + 1} (ใส่แล้ว ${filled} จาก ${next.tiles.length})`);
    },
    [say, setState],
  );

  const doHint = () => {
    const cur = stateRef.current;
    if (phaseRef.current !== "play" || isDone(cur) || cur.hintShown) return;
    KcSfx.play("click");
    setState(showHint(cur));
    say(`คำใบ้ คำที่ ${cur.index + 1}: ${cur.hints[cur.index]}`);
  };

  const doReveal = () => {
    const cur = stateRef.current;
    if (phaseRef.current !== "play" || isDone(cur)) return;
    KcSfx.play("pop");
    setState(reveal(cur));
    setPhase("revealed");
    say(`เฉลย คำที่ ${cur.index + 1} คือ ${cur.words[cur.index]}`);
  };

  const doSkip = () => {
    const cur = stateRef.current;
    if (isDone(cur)) return;
    KcSfx.play("click");
    advance(cur.index);
  };

  const changeSide = (next: Side) => {
    if (next === side) return;
    KcSfx.play("click");
    const fresh = startAnagram(set.items, next, Math.random);
    setSide(next);
    setState(fresh);
    setPhase("play");
    setAttempts(0);
    setShaking(false);
    onConfigChange({ ...config, side: next });
    if (fresh.words.length) announceWord(fresh);
    else say("ฝั่งนี้ไม่มีคำที่เล่นได้ ลองสลับฝั่ง");
  };

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    KcSfx.play("click");
    onFinish();
  };

  // Keys are handled on the game's own root, never on window.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Holding a key must not repeat actions (Backspace may clear letter by letter).
    if (e.repeat && e.key !== "Backspace") {
      e.preventDefault();
      return;
    }
    const cur = stateRef.current;
    if (isDone(cur)) return;
    if (e.key === "Enter") {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      if (phaseRef.current !== "play") advance(cur.index);
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      let last = -1;
      cur.placed.forEach((k, i) => {
        if (k !== null) last = i;
      });
      if (last >= 0) take(last);
      return;
    }
    if ([...e.key].length !== 1 || e.key === " ") return;
    e.preventDefault();
    if (phaseRef.current !== "play") return;
    const typed = e.key.toLowerCase();
    const free = cur.tiles.filter((t) => !cur.placed.includes(t.key));
    const hit =
      free.find((t) => t.g.toLowerCase() === typed) ??
      free.find((t) => [...t.g][0]?.toLowerCase() === typed);
    if (hit) place(hit.key);
  };

  const sideToggle = (
    <div className={styles.sideRow} role="group" aria-label="เลือกฝั่งของคำที่ใช้เล่น">
      <span className={styles.sideLabel}>ใช้คำฝั่ง:</span>
      {(["a", "b"] as const).map((s) => (
        <button
          key={s}
          type="button"
          className={styles.sideBtn}
          aria-pressed={side === s}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            changeSide(s);
            rootRef.current?.focus({ preventScroll: true });
          }}
        >
          {s === "a" ? labelA : labelB}
        </button>
      ))}
    </div>
  );

  const statusEl = (
    <span className={styles.srOnly} role="status" aria-live="polite">
      {status}
    </span>
  );
  const fxEl = <div ref={fxRef} className={styles.fx} aria-hidden="true" />;

  if (total === 0) {
    return (
      <div className={styles.game} ref={rootRef} tabIndex={0} role="group" aria-label="เรียงตัวอักษร">
        {statusEl}
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>
            ชุดนี้ไม่มีคำที่เล่นเรียงตัวอักษรได้ในฝั่ง “{side === "a" ? labelA : labelB}”
          </p>
          <p className={styles.emptyHint}>คำต้องมี 2 ถึง 14 ตัวอักษร ลองสลับไปใช้คำอีกฝั่ง หรือแก้ชุดนี้</p>
          {sideToggle}
        </div>
        {fxEl}
      </div>
    );
  }

  if (done) {
    return (
      <div className={styles.game}>
        {statusEl}
        <div className={styles.summary}>
          <p className={styles.summaryTitle}>
            เรียงถูก <span className={styles.summaryNum}>{state.solved}</span> จาก {total} คำ
          </p>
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
        {fxEl}
      </div>
    );
  }

  // Build the slot row: letter slots are buttons, spaces are fixed gaps.
  const slotNodes = parts.map((g, i) => {
    if (state.slots.includes(i)) return <span key={`gap-${i}`} className={styles.gap} aria-hidden="true" />;
    const slot = i - state.slots.filter((x) => x < i).length;
    const key = state.placed[slot];
    const tile = key ? state.tiles.find((t) => t.key === key) : undefined;
    return (
      <button
        key={`slot-${slot}`}
        type="button"
        className={styles.slot}
        data-filled={tile ? "true" : "false"}
        data-state={phase === "correct" ? "right" : phase === "revealed" ? "shown" : shaking && tile ? "wrong" : "idle"}
        aria-disabled={!tile || phase !== "play" || undefined}
        aria-label={tile ? `ช่องที่ ${slot + 1}: ${tile.g}` : `ช่องที่ ${slot + 1} ว่าง`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          rootRef.current?.focus({ preventScroll: true });
          take(slot);
        }}
      >
        {tile && (
          <span key={tile.key} className={styles.glyph} aria-hidden="true">
            {tile.g}
          </span>
        )}
      </button>
    );
  });

  const lastWord = state.index >= total - 1;
  const hintLabel = side === "a" ? labelB : labelA;

  return (
    <div
      ref={rootRef}
      className={styles.game}
      tabIndex={0}
      role="group"
      aria-label="เรียงตัวอักษร พิมพ์ตัวอักษรเพื่อวาง กด Backspace เพื่อลบตัวล่าสุด กด Enter เพื่อไปคำต่อไป"
      onKeyDown={onKeyDown}
      style={{ ["--n" as string]: letterCount }}
    >
      {statusEl}

      <div className={styles.bar}>
        <span className={styles.chip}>
          คำที่ {state.index + 1}/{total}
        </span>
        {attempts > 0 && phase === "play" && (
          <span className={styles.chip} data-bad="true">
            ผิด {attempts} ครั้ง
          </span>
        )}
        {sideToggle}
      </div>

      <div className={styles.hint} data-shown={state.hintShown}>
        {state.hintShown && (
          <>
            <span className={styles.hintLabel}>คำใบ้ ({hintLabel}):</span> {state.hints[state.index]}
          </>
        )}
      </div>

      <div key={state.index} className={styles.board}>
        <div ref={slotsRef} className={styles.slots} data-shake={shaking} role="group" aria-label="ช่องเรียงคำ">
          {slotNodes}
        </div>
        <div className={styles.tiles} role="group" aria-label="ตัวอักษรที่สลับแล้ว">
          {state.tiles.map((t) => {
            const used = state.placed.includes(t.key);
            return (
              <button
                key={t.key}
                type="button"
                className={styles.tile}
                data-used={used}
                tabIndex={used ? -1 : 0}
                aria-label={`ตัวอักษร ${t.g}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  rootRef.current?.focus({ preventScroll: true });
                  place(t.key);
                }}
              >
                <span className={styles.glyph} aria-hidden="true">
                  {t.g}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.action}
          aria-disabled={state.hintShown || phase !== "play" || undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            rootRef.current?.focus({ preventScroll: true });
            doHint();
          }}
        >
          คำใบ้
        </button>
        <button
          type="button"
          className={styles.action}
          aria-disabled={phase !== "play" || undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            rootRef.current?.focus({ preventScroll: true });
            doReveal();
          }}
        >
          เฉลย
        </button>
        <button
          type="button"
          className={styles.action}
          data-primary={phase === "revealed"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            rootRef.current?.focus({ preventScroll: true });
            doSkip();
          }}
        >
          {phase === "revealed" ? (lastWord ? "ดูผล" : "คำต่อไป") : "ข้าม"}
        </button>
      </div>

      {fxEl}
    </div>
  );
}
