"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import { useToolFullscreen } from "@/components/useToolFullscreen";
import ClassroomRosterPicker from "@/components/ClassroomRosterPicker";
import QuestionSetPicker from "@/components/QuestionSetPicker";
import { useReportRaceBusy } from "@/components/support/RaceStateProvider";
import {
  DEFAULT_PRIZES,
  GOLD_MARK,
  MAX_BALLOONS,
  MIN_BALLOONS,
  buildBoard,
  parseItems,
  shuffle,
  rollNumberItems,
  type Balloon,
} from "./board";
import { swipeFromSamples, MIN_UP_SPEED } from "./throwModel";
import { sfx } from "./sound";
import type { BalloonScene, Difficulty } from "./scene";
import { BALLOON_AREA } from "./boardArea";

/*
 * Balloon darts, temple-fair style. The teacher hides prizes, names or roll
 * numbers in the balloons; a child comes up and flicks the dart at the board.
 * The flick is the game: how hard decides how high, the slant decides how
 * far sideways. A pop reveals what was inside on a fair ticket.
 *
 * Shares the duck race's studio shell (toolbar, 16:9 stage, fullscreen) so
 * it sits beside the other classroom games on a projector.
 */

const ITEMS_KEY = "khuncool.darts.items";
const DIFF_KEY = "khuncool.darts.difficulty";
const SOUND_KEY = "khuncool.darts.sound";

const loadScene = () => import("./scene");

const DIFFS: { id: Difficulty; label: string; hint: string }[] = [
  { id: "easy", label: "ง่าย", hint: "อนุบาล–ป.2 ปาใกล้ ๆ ลูกดอกจะช่วยเบนเข้าหาลูกโป่ง" },
  { id: "normal", label: "ปกติ", hint: "ป.3–ป.6 ต้องเล็งเอง ลูกโป่งลอยขึ้นลงเบา ๆ" },
  { id: "hard", label: "ท้าทาย", hint: "มัธยม ลูกโป่งเล็กลงและส่ายไปมา" },
];

const MISS_LINES = ["เกือบแล้ว! ลองอีกที", "ปักบอร์ดไปแล้ว ลองใหม่", "อีกนิดเดียว!"];
const OUT_LINES = ["ลูกดอกหลุดบอร์ด ลองปัดเบาลงหน่อย", "แรงไปนิด ลองใหม่"];

function readText(key: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

type Sample = { x: number; y: number; t: number };

export default function BalloonDartsApp() {
  useTrackToolUse("balloon-darts");

  const frameRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BalloonScene | null>(null);

  const [itemsText, setItemsText] = useState(DEFAULT_PRIZES.join("\n"));
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [soundOn, setSoundOn] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [board, setBoard] = useState<{ balloons: Balloon[]; radius: number } | null>(null);
  const [popped, setPopped] = useState<number[]>([]);
  const [reveal, setReveal] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [throws, setThrows] = useState(0);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "failed">("loading");
  const [rollFrom, setRollFrom] = useState("1");
  const [rollTo, setRollTo] = useState("30");
  const [trail, setTrail] = useState<Sample[]>([]);

  const items = useMemo(() => parseItems(itemsText), [itemsText]);
  const tooFew = items.length < MIN_BALLOONS;

  // Restore what the teacher set last time (after mount, so SSR markup matches).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setItemsText(readText(ITEMS_KEY, DEFAULT_PRIZES.join("\n")));
      const d = readText(DIFF_KEY, "normal");
      if (d === "easy" || d === "normal" || d === "hard") setDifficulty(d);
      setSoundOn(readText(SOUND_KEY, "1") !== "0");
      setBoardKey((k) => k + 1);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // A fresh board: items shuffled into balloons, every balloon whole again.
  useEffect(() => {
    if (boardKey === 0) return;
    const list = parseItems(readText(ITEMS_KEY, DEFAULT_PRIZES.join("\n")));
    const use = list.length >= MIN_BALLOONS ? list : parseItems(DEFAULT_PRIZES.join("\n"));
    const t = window.setTimeout(() => {
      setBoard(buildBoard(use, BALLOON_AREA.width, BALLOON_AREA.height, BALLOON_AREA.centerY));
      setPopped([]);
      setReveal(null);
      setThrows(0);
    }, 0);
    return () => window.clearTimeout(t);
  }, [boardKey]);

  // Callbacks the scene calls, kept in refs so the scene is created once.
  const soundRef = useRef(soundOn);
  const boardRef = useRef(board);
  useEffect(() => {
    soundRef.current = soundOn;
    boardRef.current = board;
  });

  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1600);
  }, []);

  // Create the 3D booth once.
  useEffect(() => {
    let cancelled = false;
    let created: BalloonScene | null = null;
    let ro: ResizeObserver | null = null;
    loadScene()
      .then((m) => {
        if (cancelled || !hostRef.current) return;
        try {
          created = m.createBalloonScene({
            reducedMotion: !!prefersReducedMotion(),
            onPop: (i) => {
              const b = boardRef.current?.balloons[i];
              if (soundRef.current) sfx.pop(!!b?.item.gold);
              setPopped((p) => (p.includes(i) ? p : [...p, i]));
              window.setTimeout(() => setReveal(i), b?.item.gold ? 1500 : 950);
            },
            onMiss: (kind) => {
              if (soundRef.current && kind === "out") sfx.miss();
              const lines = kind === "out" ? OUT_LINES : MISS_LINES;
              showToast(lines[Math.floor(Math.random() * lines.length)]);
            },
            onThrow: (power) => {
              if (soundRef.current) sfx.whoosh(power);
              setThrows((n) => n + 1);
            },
            onStick: () => {
              if (soundRef.current) sfx.thunk();
            },
          });
        } catch {
          setSceneState("failed");
          return;
        }
        const host = hostRef.current;
        host.appendChild(created.canvas);
        ro = new ResizeObserver(([e]) => created?.setSize(e.contentRect.width, e.contentRect.height));
        ro.observe(host);
        sceneRef.current = created;
        setSceneState("ready");
      })
      .catch(() => !cancelled && setSceneState("failed"));
    return () => {
      cancelled = true;
      ro?.disconnect();
      sceneRef.current = null;
      if (created) {
        created.canvas.remove();
        created.dispose();
      }
    };
  }, [showToast]);

  // Hand each new board to the scene.
  useEffect(() => {
    const s = sceneRef.current;
    if (!s || !board || sceneState !== "ready") return;
    s.clearDarts();
    s.setBoard(board.balloons, board.radius, difficulty, new Set());
    // difficulty changes are pushed separately, without rebuilding
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, sceneState]);

  useEffect(() => {
    sceneRef.current?.setDifficulty(difficulty);
  }, [difficulty]);

  /* ---------------- pointer: grab the dart and flick it ---------------- */

  const samples = useRef<Sample[]>([]);
  const dragging = useRef(false);

  const toNdc = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      nx: ((e.clientX - r.left) / r.width) * 2 - 1,
      ny: -(((e.clientY - r.top) / r.height) * 2 - 1),
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      h: r.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reveal !== null || !sceneRef.current) return;
    if (soundOn) sfx.unlock();
    const p = toNdc(e);
    if (!sceneRef.current.grab(p.nx, p.ny)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
    dragging.current = true;
    samples.current = [{ x: p.x, y: p.y, t: e.timeStamp }];
    setTrail(samples.current);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const p = toNdc(e);
    sceneRef.current?.drag(p.nx, p.ny);
    samples.current.push({ x: p.x, y: p.y, t: e.timeStamp });
    if (samples.current.length > 40) samples.current.shift();
    setTrail([...samples.current]);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    const p = toNdc(e);
    samples.current.push({ x: p.x, y: p.y, t: e.timeStamp });
    const swipe = swipeFromSamples(samples.current, p.h);
    const thrown = sceneRef.current?.release(swipe);
    if (!thrown) {
      const moved = Math.hypot(p.x - samples.current[0].x, p.y - samples.current[0].y);
      if (moved > 12) {
        showToast(swipe.vy < MIN_UP_SPEED ? "ปัดขึ้นให้เร็วอีกนิด แล้วปล่อยนิ้ว" : "ปัดขึ้นไปทางลูกโป่งนะ");
      }
    }
    window.setTimeout(() => setTrail([]), 160);
  };

  const onPointerCancel = () => {
    dragging.current = false;
    sceneRef.current?.cancel();
    setTrail([]);
  };

  /* ---------------- settings ---------------- */

  const applyItems = (text: string) => {
    setItemsText(text);
    save(ITEMS_KEY, text);
  };
  const newBoard = () => {
    if (tooFew) {
      setShowSettings(true);
      return;
    }
    save(ITEMS_KEY, itemsText);
    setBoardKey((k) => k + 1);
  };
  const chooseDiff = (d: Difficulty) => {
    setDifficulty(d);
    save(DIFF_KEY, d);
  };
  const toggleSound = () => {
    setSoundOn((v) => {
      save(SOUND_KEY, v ? "0" : "1");
      return !v;
    });
  };
  const pickRoster = (roster: { name: string; studentNames: string[] }) => {
    if (!roster.studentNames.length) return;
    const text = roster.studentNames.slice(0, MAX_BALLOONS).join("\n");
    applyItems(text);
    setBoardKey((k) => k + 1);
    showToast(`ใช้รายชื่อห้อง ${roster.name}`);
  };
  const pickQuestions = (set: { name: string; questions: string[] }) => {
    if (!set.questions.length) return;
    const fits = set.questions.length <= MAX_BALLOONS;
    // A set can hold more than the board: draw at random so later questions get a turn.
    const questions = fits ? set.questions : shuffle(set.questions).slice(0, MAX_BALLOONS);
    applyItems(questions.join("\n"));
    if (questions.length < MIN_BALLOONS) {
      showToast(`ชุดนี้มี ${questions.length} ข้อ ต้องมีอย่างน้อย ${MIN_BALLOONS} ข้อ`);
      return;
    }
    setBoardKey((k) => k + 1);
    showToast(fits ? `ใช้ชุดคำถาม ${set.name}` : `สุ่มมา ${MAX_BALLOONS} ข้อจากชุด ${set.name}`);
  };
  const fillRoll = () => {
    const from = parseInt(rollFrom, 10);
    const to = parseInt(rollTo, 10);
    if (!Number.isFinite(from) || !Number.isFinite(to)) return;
    applyItems(rollNumberItems(from, to).map((i) => i.text).join("\n"));
    setBoardKey((k) => k + 1);
  };
  const fillPrizes = () => {
    applyItems(DEFAULT_PRIZES.join("\n"));
    setBoardKey((k) => k + 1);
  };

  const {
    isFull: isFullscreen,
    fullscreenClassName,
    toggle: toggleFull,
  } = useToolFullscreen(frameRef, "duck-race-fs");

  const total = board?.balloons.length ?? 0;
  const left = total - popped.length;
  const allDone = total > 0 && left === 0;
  const revealed = reveal !== null ? board?.balloons[reveal] : null;
  useReportRaceBusy(throws > 0 && !allDone);

  const closeReveal = () => setReveal(null);
  useEffect(() => {
    if (reveal === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setReveal(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reveal]);

  const trailPath = trail.length > 1 ? trail.map((s) => `${s.x},${s.y}`).join(" ") : "";
  const linkBtn = "cursor-pointer border-none bg-transparent p-0 text-xs font-normal text-primary md:text-[12.5px]";
  const inputCls =
    "w-16 rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-2 py-2 font-sans text-[13.5px] outline-none focus:border-primary";

  return (
    <div ref={frameRef} className={`duck-race-shell ${fullscreenClassName}`}>
      <div className="duck-race-toolbar">
        <div>
          <span className="duck-race-eyebrow">BALLOON DARTS</span>
          <strong>ปาโป่งงานวัด</strong>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="duck-race-toolbtn"
            aria-expanded={showSettings}
          >
            ⚙️ <span>{showSettings ? "ซ่อนตั้งค่า" : "ตั้งค่า"}</span>
          </button>
          <button type="button" onClick={toggleSound} className="duck-race-iconbtn" aria-label="เปิด/ปิดเสียง">
            {soundOn ? "🔊" : "🔇"}
          </button>
          <button type="button" onClick={toggleFull} className="duck-race-toolbtn" aria-label="เต็มจอ">
            ⛶ <span>{isFullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"}</span>
          </button>
        </div>
      </div>

      <div className="duck-race-stage">
        <div
          className="darts-stage relative aspect-video w-full select-none overflow-hidden"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          style={{ touchAction: "none" }}
        >
          <div ref={hostRef} className="absolute inset-0" aria-label="บอร์ดปาโป่ง" role="img" />

          {trailPath && (
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <polyline
                points={trailPath}
                fill="none"
                stroke="rgba(255,236,190,.85)"
                strokeWidth={10}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ filter: "drop-shadow(0 0 8px rgba(255,190,90,.9))" }}
              />
            </svg>
          )}

          {sceneState === "ready" && total > 0 && (
            <div className="darts-chip pointer-events-none absolute left-3 top-3 md:left-4 md:top-4">
              🎈 เหลือ <b>{left}</b>/{total} ลูก
            </div>
          )}

          {sceneState === "ready" && throws === 0 && !allDone && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[3%] flex flex-col items-center gap-1">
              <span className="darts-hand" aria-hidden="true">👆</span>
              <span className="darts-hint hidden sm:block">แตะลูกดอกค้างไว้ แล้วปัดขึ้นไปที่ลูกโป่ง</span>
            </div>
          )}

          {toast && <div className="darts-toast pointer-events-none">{toast}</div>}

          {sceneState === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white/80">
              กำลังจัดซุ้ม…
            </div>
          )}
          {sceneState === "failed" && (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">
              เครื่องนี้แสดงภาพ 3 มิติไม่ได้ ลองเปิดด้วย Chrome หรือ Edge รุ่นล่าสุด
            </div>
          )}

          {revealed && (
            <div
              className="darts-reveal absolute inset-0 z-20 flex items-center justify-center p-4"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={closeReveal}
            >
              <div
                className="darts-ticket"
                role="dialog"
                aria-modal="true"
                aria-label="สิ่งที่อยู่ในลูกโป่ง"
                style={{ ["--balloon" as string]: revealed.color }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="darts-ticket-head">
                  {revealed.item.gold ? "🌟 ลูกโป่งทอง!" : "🎈 ปังแล้ว! ในลูกโป่งคือ"}
                </div>
                <div className="darts-ticket-body">
                  <div
                    className={`darts-ticket-text ${
                      revealed.item.text.length > 90 ? "is-xlong" : revealed.item.text.length > 32 ? "is-long" : ""
                    }`}
                  >
                    {revealed.item.text}
                  </div>
                  <button type="button" className="darts-ticket-btn" onClick={closeReveal} autoFocus>
                    {allDone ? "ดูสรุปผล" : "ปาลูกต่อไป"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {allDone && !revealed && (
            <div className="darts-reveal absolute inset-0 z-20 flex items-center justify-center p-4" onPointerDown={(e) => e.stopPropagation()}>
              <div className="darts-ticket" style={{ ["--balloon" as string]: "#F6B93B" }}>
                <div className="darts-ticket-head">🎉 ปาแตกครบทุกลูกแล้ว</div>
                <div className="darts-ticket-body">
                  <div className="text-[15px] text-[#6b4a2b] md:text-lg">
                    ใช้ลูกดอกไป {throws} ลูก กับลูกโป่ง {total} ลูก
                  </div>
                  <button type="button" className="darts-ticket-btn" onClick={newBoard}>
                    เติมลูกโป่งใหม่
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="duck-race-controls">
        <div className="duck-race-primary">
          <button
            type="button"
            onClick={newBoard}
            className="mb-4 w-full rounded-[13px] border-none bg-[#E3263F] px-[15px] py-[15px] font-sans text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(227,38,63,.55)] hover:brightness-105 active:translate-y-px md:mb-0 md:rounded-2xl md:py-[17px] md:text-lg"
          >
            🎈 เติมลูกโป่งใหม่ สลับตำแหน่ง
          </button>
          {popped.length > 0 && board && (
            <div className="mt-3 md:mt-4">
              <div className="mb-1.5 text-xs font-semibold text-ink-secondary md:text-[13px]">ปาแตกแล้ว</div>
              <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {popped.map((i, n) => (
                  <li
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-white py-1 pl-1.5 pr-2.5 text-xs font-medium md:text-[13px]"
                  >
                    <span
                      className="flex h-4 w-4 flex-none items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ background: board.balloons[i].color }}
                    >
                      {n + 1}
                    </span>
                    {board.balloons[i].item.text}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <p className="mx-0.5 mb-0 mt-4 hidden text-xs leading-relaxed text-ink-faint md:block">
            ปัดแรงลูกดอกไปสูง ปัดเบาลูกดอกตกต่ำ ปัดเอียงลูกดอกเบนไปทางนั้น
            บนกระดานอัจฉริยะใช้นิ้วปัดได้เลย บนคอมใช้เมาส์กดลากแล้วปล่อย
          </p>
        </div>

        <div className={showSettings ? "block" : "hidden"}>
          <div className="rounded-2xl border border-border bg-surface-light p-[15px] md:rounded-[18px] md:p-5">
            <div className="mb-4">
              <span className="text-sm font-bold">ความยาก</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="ความยาก">
                {DIFFS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={difficulty === d.id}
                    onClick={() => chooseDiff(d.id)}
                    className={`rounded-[10px] border-[1.5px] px-2 py-2 font-sans text-[13.5px] font-semibold ${
                      difficulty === d.id
                        ? "border-primary bg-primary text-white"
                        : "border-[#D3D8E1] bg-white text-ink hover:border-primary"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="mb-0 mt-1.5 text-[11.5px] leading-relaxed text-ink-muted md:text-xs">
                {DIFFS.find((d) => d.id === difficulty)?.hint}
              </p>
            </div>

            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="darts-items" className="text-sm font-bold">
                ของในลูกโป่ง ({items.length})
              </label>
              <div className="flex flex-wrap justify-end gap-x-2.5 gap-y-1">
                <button type="button" onClick={fillPrizes} className={linkBtn}>
                  🎁 ของรางวัลตัวอย่าง
                </button>
                <ClassroomRosterPicker onSelect={pickRoster} className={linkBtn} />
                <QuestionSetPicker
                  onSelect={pickQuestions}
                  currentQuestions={itemsText === DEFAULT_PRIZES.join("\n") ? [] : items.map((i) => i.text)}
                  className={linkBtn}
                />
              </div>
            </div>
            <textarea
              id="darts-items"
              value={itemsText}
              onChange={(e) => applyItems(e.target.value)}
              className="h-[170px] w-full resize-y rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-3 py-2.5 font-sans text-[13.5px] leading-relaxed outline-none focus:border-primary"
            />
            <p className="mb-3 mt-1 text-[11.5px] leading-relaxed text-ink-muted md:text-xs">
              บรรทัดละ 1 ลูกโป่ง ({MIN_BALLOONS}–{MAX_BALLOONS} ลูก) ใส่ {GOLD_MARK} หน้าบรรทัดไหน
              ของนั้นจะอยู่ในลูกโป่งสีทอง ใส่ชื่อนักเรียน คำถาม หรือภารกิจแทนของรางวัลก็ได้
              {tooFew && <span className="text-error-strong"> · ใส่อย่างน้อย {MIN_BALLOONS} บรรทัด</span>}
              {items.length > MAX_BALLOONS && (
                <span className="text-error-strong"> · ใช้แค่ {MAX_BALLOONS} บรรทัดแรก</span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-[13px]">
              <span className="font-semibold">🔢 ใช้เลขที่</span>
              <input aria-label="เลขที่แรก" inputMode="numeric" value={rollFrom} onChange={(e) => setRollFrom(e.target.value)} className={inputCls} />
              <span className="text-ink-secondary">ถึง</span>
              <input aria-label="เลขที่สุดท้าย" inputMode="numeric" value={rollTo} onChange={(e) => setRollTo(e.target.value)} className={inputCls} />
              <button
                type="button"
                onClick={fillRoll}
                className="rounded-[10px] border-none bg-primary px-3 py-2 font-sans text-[13px] font-semibold text-white hover:bg-primary-hover"
              >
                ใส่ในลูกโป่ง
              </button>
            </div>

            <button
              type="button"
              onClick={newBoard}
              disabled={tooFew}
              className="mt-4 w-full rounded-[10px] border-none bg-[#E3263F] py-2.5 font-sans text-sm font-semibold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              ใช้รายการนี้ เติมลูกโป่งใหม่
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
