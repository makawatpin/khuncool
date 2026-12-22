"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, sideCannons } from "@/app/gift-exchange/fx";
import { fitFontSize } from "@/app/game-maker/fitText";
import { raisedHands, type StagePoint } from "../_camera/hands";
import type { PoseStore } from "../_camera/poseStore";
import base from "../lean-quiz/LeanQuiz.module.css";
import { HOLD_MS, newSpawner, pickBubbles, spawnCollect, stepBubbles, type Bubble } from "./bubbles";
import { beginRound, isRight, nextRound, startPlaying, timeUp, touchWord, type BubbleConfig, type MatchState } from "./match";
import { shuffled } from "./rounds";
import styles from "./BubblePop.module.css";

type Props = {
  config: BubbleConfig;
  match: MatchState;
  setMatch: (update: (s: MatchState) => MatchState) => void;
  store: PoseStore;
  video: HTMLVideoElement | null;
  cameraOn: boolean;
  /** The pose model stopped mid-game; play goes on by tapping. */
  poseFailed: boolean;
  /** False while hidden behind the camera check: no keys. */
  active: boolean;
};

/** Longest step per frame: after a hidden tab the round resumes instead of jumping ahead. */
const MAX_DT = 200;

const place = (el: HTMLElement, p: StagePoint, stage: { w: number; h: number }) => {
  el.style.transform = `translate(${p.x * stage.w}px, ${p.y * stage.h}px) translate(-50%, -50%)`;
};

export default function PlayStage({ config, match, setMatch, store, video, cameraOn, poseFailed, active }: Props) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [remaining, setRemaining] = useState(config.seconds);
  const [count, setCount] = useState(3);
  const live = useRef<Bubble[]>([]);
  const fieldRef = useRef<HTMLDivElement>(null);
  const bubbleEls = useRef(new Map<number, HTMLButtonElement>());
  const handEls = useRef<Array<HTMLSpanElement | null>>([]);
  const fxRef = useRef<HTMLDivElement>(null);

  const { phase, play } = match;
  const round = match.rounds[match.index];
  const team = match.mode === "teams" ? match.teams[match.turn] : null;

  /** Puts elements where the simulation says, without a React render. */
  const paint = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;
    const stage = { w: field.clientWidth, h: field.clientHeight };
    for (const b of live.current) {
      const el = bubbleEls.current.get(b.id);
      if (!el) continue;
      place(el, b, stage);
      el.style.setProperty("--hold", String(b.status === "float" ? Math.min(1, b.held / HOLD_MS[play]) : 0));
    }
  }, [play]);

  // New elements are placed before the browser shows them.
  useLayoutEffect(paint, [bubbles, paint]);

  /** One touch, by hand or by the teacher's tap. A popped bubble ignores the rest. */
  const touch = useCallback((id: number) => {
    const b = live.current.find((x) => x.id === id);
    if (!b || b.status !== "float") return;
    const right = round.correct.includes(b.text);
    live.current = live.current.map((x) => (x.id === id ? { ...x, status: right ? "right" : "wrong", age: 0 } : x));
    setBubbles(live.current);
    KcSfx.play(right ? "correct" : "wrong");
    setMatch((s) => touchWord(s, b.text));
  }, [round, setMatch]);

  // Countdown before a collect round.
  useEffect(() => {
    if (phase !== "countdown") return;
    let left = 3;
    setCount(left); // eslint-disable-line react-hooks/set-state-in-effect
    KcSfx.play("tick");
    const timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        setMatch(startPlaying);
        return;
      }
      setCount(left);
      KcSfx.play("tick");
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, setMatch]);

  // Between rounds the stage is empty and the clock is full.
  useEffect(() => {
    if (phase !== "ready") return;
    live.current = [];
    setBubbles([]); // eslint-disable-line react-hooks/set-state-in-effect
    setRemaining(config.seconds);
  }, [phase, match.index, config.seconds]);

  // The round itself: one loop moves bubbles, reads hands and runs the clock.
  useEffect(() => {
    if (phase !== "playing") return;
    let raf = 0;
    let last: number | null = null;
    let left = config.seconds * 1000;
    let spawner = newSpawner();
    live.current = play === "pick" ? pickBubbles(shuffled([...round.correct, ...round.wrong], Math.random)) : [];
    setBubbles(live.current);
    setRemaining(config.seconds);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last === null ? 0 : Math.min(MAX_DT, now - last);
      last = now;
      const field = fieldRef.current;
      if (!field) return;
      const stage = { w: field.clientWidth, h: field.clientHeight };
      const image = { w: video?.videoWidth ?? 0, h: video?.videoHeight ?? 0 };
      const hands = raisedHands(store.get(), image, stage);

      const before = live.current;
      const step = stepBubbles(before, dt, hands, stage, play);
      live.current = step.bubbles;
      if (play === "collect") {
        ({ bubbles: live.current, spawner } = spawnCollect(live.current, spawner, dt, round, config.speed, Math.random));
      }
      const same = live.current.length === before.length && live.current.every((b, i) => b.id === before[i].id);
      if (!same) setBubbles(live.current);
      paint();
      // In pick the first touch ends the question, so a second hand must not count.
      for (const id of play === "pick" ? step.hit.slice(0, 1) : step.hit) touch(id);

      const shown = Math.ceil(left / 1000);
      left -= dt;
      const next = Math.max(0, Math.ceil(left / 1000));
      if (next !== shown) {
        setRemaining(next);
        if (next > 0 && next <= 5) KcSfx.play("tick");
      }
      if (left <= 0) setMatch(timeUp);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, match.index, play, round, config.seconds, config.speed, store, video, paint, touch, setMatch]);

  // Hand markers, so students see what the camera sees even between rounds.
  useEffect(() => {
    const els = handEls.current;
    const update = () => {
      const field = fieldRef.current;
      if (!field) return;
      const stage = { w: field.clientWidth, h: field.clientHeight };
      const hands = cameraOn && video
        ? raisedHands(store.get(), { w: video.videoWidth, h: video.videoHeight }, stage)
        : [];
      els.forEach((el, i) => {
        if (!el) return;
        el.hidden = !hands[i];
        if (hands[i]) place(el, hands[i], stage);
      });
    };
    update();
    return store.subscribe(update);
  }, [store, video, cameraOn]);

  // Bubbles keep their place when the stage changes size after the round.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const observer = new ResizeObserver(paint);
    observer.observe(field);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const host = fxRef.current;
    if (match.roundScore > 0) sideCannons(host);
    if (play === "collect") KcSfx.play("win");
    else if (match.hits.length + match.misses.length === 0) KcSfx.play("wrong");
    return () => clearFx(host);
    // Once per reveal; the round's result is fixed by then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, match.index]);

  const primary = useCallback(() => {
    if (phase === "ready") setMatch(beginRound);
    else if (phase === "reveal") setMatch(nextRound);
  }, [phase, setMatch]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key !== " " && e.key !== "Enter") || (phase !== "ready" && phase !== "reveal")) return;
      e.preventDefault();
      if (!e.repeat) primary();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [primary, phase, active]);

  const revealed = phase === "reveal";
  const lastRound = match.index >= match.rounds.length - 1;
  const bubbleState = (b: Bubble) => {
    if (!revealed || play === "collect") return b.status;
    if (isRight(match, b.text)) return "right";
    return b.status === "wrong" ? "wrong" : "faded";
  };

  return (
    <div className={base.play} hidden={!active}>
      <div className={base.fx} ref={fxRef} aria-hidden="true" />
      <header className={`${base.topbar} ${styles.above}`}>
        {team ? (
          <span className={base.turn} style={{ background: team.color }}>ตา{team.name}</span>
        ) : (
          <span className={base.turn}>🎉 เล่นสนุก</span>
        )}
        <span className={base.progress}>{play === "collect" ? "ตาที่" : "ข้อ"} {match.index + 1}/{match.rounds.length}</span>
        <span className={styles.clock} data-low={phase === "playing" && remaining <= 5}>⏱ {remaining}</span>
        {play === "collect" && <span className={styles.points}>🫧 {match.roundScore}</span>}
        {match.mode === "teams" && (
          <span className={base.scores}>
            {match.teams.map((t) => (
              <span key={t.color} className={base.score} style={{ borderColor: t.color }}>{t.score}</span>
            ))}
          </span>
        )}
      </header>

      <h2 className={`${base.prompt} ${styles.above}`} style={{ fontSize: `${fitFontSize(round.prompt, { max: 5, min: 2.8 })}cqi` }}>
        {play === "collect" && <span className={styles.lead}>แตะฟอง: </span>}{round.prompt}
      </h2>

      <div className={styles.field} ref={fieldRef} data-phase={phase}>
        {(play === "pick" || !revealed) && bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            ref={(el) => {
              if (el) bubbleEls.current.set(b.id, el);
              else bubbleEls.current.delete(b.id);
            }}
            className={styles.bubble}
            data-state={bubbleState(b)}
            // Moving targets: count the press itself, not press-and-release on the same spot.
            onPointerDown={() => phase === "playing" && touch(b.id)}
            onClick={() => phase === "playing" && touch(b.id)}
          >
            <span className={styles.skin}>
              <span className={styles.word} style={{ fontSize: `${fitFontSize(b.text, { max: 6.4, min: 2.6 })}cqmin` }}>{b.text}</span>
            </span>
          </button>
        ))}
        {[0, 1].map((i) => (
          <span key={i} ref={(el) => { handEls.current[i] = el; }} className={styles.hand} hidden aria-hidden="true">✋</span>
        ))}
      </div>

      {phase === "countdown" && <div className={base.count} key={count}>{count}</div>}
      {revealed && play === "pick" && match.hits.length + match.misses.length === 0 && (
        <div className={base.grace}>หมดเวลา!</div>
      )}
      {revealed && play === "collect" && (
        <div className={styles.result} role="status">
          <p className={styles.resultScore}>{match.roundScore > 0 ? `ได้ ${match.roundScore} คะแนน 🎉` : "ยังไม่ได้คะแนน ตาหน้าเอาใหม่!"}</p>
          <WordRow title="คำที่ถูก" words={round.correct} touched={match.hits} tone="right" />
          {match.misses.length > 0 && <WordRow title="แตะผิด" words={[...new Set(match.misses)]} touched={match.misses} tone="wrong" />}
        </div>
      )}

      <footer className={`${base.footer} ${styles.bottom}`}>
        {poseFailed ? (
          <span className={base.poseFailed} role="status">⚠️ ตัวจับท่าหยุดทำงาน แตะฟองบนจอแทนได้</span>
        ) : (
          !cameraOn && !revealed && <span className={base.manualNote}>ไม่ใช้กล้อง: แตะฟองบนจอ</span>
        )}
        {phase === "ready" && (
          <button type="button" className={base.go} onClick={primary}>ปล่อยฟอง ▶ <kbd>Space</kbd></button>
        )}
        {revealed && (
          <button type="button" className={base.go} onClick={primary}>
            {lastRound ? "ดูผลสรุป 🏁" : play === "collect" ? "ตาต่อไป ▶" : "ข้อต่อไป ▶"} <kbd>Space</kbd>
          </button>
        )}
      </footer>
    </div>
  );
}

const MAX_WORDS = 10;

function WordRow({ title, words, touched, tone }: { title: string; words: string[]; touched: string[]; tone: "right" | "wrong" }) {
  // Touched words first, so a long category still shows what the student got.
  const sorted = [...words].sort((a, b) => Number(touched.includes(b)) - Number(touched.includes(a)));
  return (
    <p className={styles.words}>
      <span>{title}</span>
      {sorted.slice(0, MAX_WORDS).map((w) => (
        <span key={w} className={styles.chip} data-tone={touched.includes(w) ? tone : "missed"}>{w}</span>
      ))}
      {sorted.length > MAX_WORDS && <span>+{sorted.length - MAX_WORDS}</span>}
    </p>
  );
}
