"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import { useToolFullscreen } from "@/components/useToolFullscreen";
import { useReportRaceBusy } from "@/components/support/RaceStateProvider";
import { loadActivitySetStore } from "@/lib/activitySets/storage";
import { loadQuestionSetStore } from "@/lib/questionSets/storage";
import type { ActivityItem } from "@/lib/activitySets/types";
import type { Question } from "@/app/game-maker/templates/quiz/quizModel";
import { buildCourse, SEGMENT_CHOICES, type Course, type Difficulty } from "./course";
import { emptyInput, type Input } from "./physics";
import {
  TEAM_PRESETS,
  answer,
  endRun,
  newMatch,
  nextTurn,
  nudge,
  showQuestion,
  standings,
  startCountdown,
  startRun,
  type Match,
} from "./match";
import { DEMO_SETS, MIN_ITEMS, draw, drawPlain, type Deck } from "./questions";
import { sfx } from "./sound";
import type { ObbyScene } from "./scene";
import styles from "./TeamObby.module.css";

/*
 * Team obstacle race for one shared screen: the teacher's laptop, tablet or
 * phone on the projector. Teams take turns; the child whose turn it is comes
 * up, the class helps with the question, and a right answer earns one run at
 * the next stretch of the course, steered by that child.
 */

const SETTINGS_KEY = "khuncool.teamobby.settings";
const LETTERS = ["ก", "ข", "ค", "ง"];
const RUN_CHOICES = [15, 20, 30];

const DIFFS: { id: Difficulty; label: string; hint: string }[] = [
  { id: "easy", label: "ง่าย", hint: "อนุบาล–ป.2 แท่นกว้าง ช่องแคบ" },
  { id: "normal", label: "ปกติ", hint: "ป.3–ป.6 มีแท่นเลื่อนและลิฟต์" },
  { id: "hard", label: "ท้าทาย", hint: "มัธยม แท่นแคบ ช่องกว้าง ด่านยาวขึ้น" },
];

type Settings = {
  teamCount: number;
  names: string[];
  source: string;
  segments: number;
  difficulty: Difficulty;
  runSeconds: number;
  sound: boolean;
};

const DEFAULT_SETTINGS: Settings = {
  teamCount: 2,
  names: TEAM_PRESETS.map((t) => t.name),
  source: `demo:${DEMO_SETS[0].id}`,
  segments: 5,
  difficulty: "easy",
  runSeconds: 20,
  sound: true,
};

function readSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const s = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
    s.teamCount = Math.min(4, Math.max(2, Math.round(s.teamCount) || 2));
    if (!Array.isArray(s.names) || s.names.length !== 4) s.names = DEFAULT_SETTINGS.names;
    if (!SEGMENT_CHOICES.some((c) => c.id === s.segments)) s.segments = 5;
    if (!DIFFS.some((d) => d.id === s.difficulty)) s.difficulty = "easy";
    if (!RUN_CHOICES.includes(s.runSeconds)) s.runSeconds = 20;
    return s;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type Source =
  | { kind: "pairs"; name: string; items: ActivityItem[] }
  | { kind: "teacher"; name: string; questions: string[] };

type SourceOption = { value: string; label: string; group: string; source: Source };

function listSources(): SourceOption[] {
  const out: SourceOption[] = [];
  for (const s of loadActivitySetStore().sets) {
    const items = s.items.filter((i) => i.a.trim() && i.b.trim());
    if (items.length < MIN_ITEMS) continue;
    out.push({ value: `act:${s.id}`, label: `${s.name} (${items.length} คำ)`, group: "ชุดคำศัพท์ของฉัน", source: { kind: "pairs", name: s.name, items } });
  }
  for (const d of DEMO_SETS) {
    out.push({ value: `demo:${d.id}`, label: d.name, group: "ชุดตัวอย่าง", source: { kind: "pairs", name: d.name, items: d.items } });
  }
  out.push({ value: "teacher", label: "ครูถามเอง แล้วกดถูก/ผิด", group: "ครูเป็นคนถาม", source: { kind: "teacher", name: "ครูถามเอง", questions: [] } });
  for (const q of loadQuestionSetStore().sets) {
    if (!q.questions.length) continue;
    out.push({
      value: `qset:${q.id}`,
      label: `${q.name} (${q.questions.length} ข้อ, ครูกดถูก/ผิด)`,
      group: "ครูเป็นคนถาม",
      source: { kind: "teacher", name: q.name, questions: q.questions },
    });
  }
  return out;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const loadScene = () => import("./scene");

type PadKey = "left" | "right" | "jump";

/** A hold-to-move button: down on press, up on release, each finger tracked on its own. */
function PadButton({
  k,
  label,
  className,
  onPress,
  children,
}: {
  k: PadKey;
  label: string;
  className: string;
  onPress: (key: PadKey, down: boolean) => void;
  children: React.ReactNode;
}) {
  const [down, setDown] = useState(false);
  const up = () => {
    if (!down) return;
    setDown(false);
    onPress(k, false);
  };
  // Let go if the button disappears mid-press (end of the run).
  useEffect(() => () => onPress(k, false), [k, onPress]);
  return (
    <button
      type="button"
      aria-label={label}
      className={className}
      data-down={down ? "1" : undefined}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already gone */
        }
        setDown(true);
        onPress(k, true);
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export default function TeamObbyApp() {
  useTrackToolUse("team-obby");

  const frameRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ObbyScene | null>(null);
  const inputRef = useRef<Input>(emptyInput());

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [sources, setSources] = useState<SourceOption[]>([]);
  const [showSettings, setShowSettings] = useState(true);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "failed">("loading");
  const [match, setMatch] = useState<Match | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [plain, setPlain] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [falls, setFalls] = useState(0);

  const deckRef = useRef<Deck>({ order: [], pos: 0 });
  const matchRef = useRef<Match | null>(null);
  const settingsRef = useRef(settings);
  useEffect(() => {
    matchRef.current = match;
    settingsRef.current = settings;
  });

  // Restore settings and read the word sets after mount, so SSR markup matches.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setSettings(readSettings());
      setSources(listSources());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const update = (patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  };

  const source = useMemo<Source>(() => {
    const found = sources.find((o) => o.value === settings.source);
    return found?.source ?? { kind: "pairs", name: DEMO_SETS[0].name, items: DEMO_SETS[0].items };
  }, [sources, settings.source]);
  const sourceRef = useRef(source);
  useEffect(() => {
    sourceRef.current = source;
  });

  const play = useCallback((name: keyof typeof sfx) => {
    if (settingsRef.current.sound) sfx[name]();
  }, []);

  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1500);
  }, []);

  /* ---------------- the 3D scene ---------------- */

  useEffect(() => {
    let cancelled = false;
    let created: ObbyScene | null = null;
    let ro: ResizeObserver | null = null;
    loadScene()
      .then((m) => {
        if (cancelled || !hostRef.current) return;
        try {
          created = m.createObbyScene({ reducedMotion: prefersReducedMotion() });
        } catch {
          setSceneState("failed");
          return;
        }
        const host = hostRef.current;
        host.appendChild(created.canvas);
        ro = new ResizeObserver(([e]) => created?.setSize(e.contentRect.width, e.contentRect.height));
        ro.observe(host);
        sceneRef.current = created;
        // A preview course to fly over on the title screen.
        const preview = buildCourse(5, "normal", 7);
        created.setCourse(preview);
        created.setTeams(
          TEAM_PRESETS.slice(0, 2).map((t) => ({ name: t.name, color: t.color, seg: 0 })),
        );
        created.attract();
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
  }, []);

  // Keep the avatars in step with the match.
  const teamsKey = match ? match.teams.map((t) => `${t.name}|${t.color}|${t.seg}`).join(",") : "";
  useEffect(() => {
    const s = sceneRef.current;
    if (!s || !match) return;
    s.setTeams(match.teams.map((t) => ({ name: t.name, color: t.color, seg: t.seg })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamsKey, sceneState]);

  useEffect(() => {
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  /* ---------------- game flow ---------------- */

  const teamList = useMemo(
    () =>
      TEAM_PRESETS.slice(0, settings.teamCount).map((t, i) => ({
        name: (settings.names[i] || t.name).trim().slice(0, 16) || t.name,
        color: t.color,
      })),
    [settings.teamCount, settings.names],
  );

  const startGame = () => {
    const s = sceneRef.current;
    if (!s) return;
    if (settings.sound) sfx.unlock();
    const c = buildCourse(settings.segments, settings.difficulty, Math.floor(Math.random() * 1e9));
    const m = newMatch(teamList, settings.segments);
    deckRef.current = { order: [], pos: 0 };
    setCourse(c);
    s.setCourse(c);
    s.setTeams(m.teams.map((t) => ({ name: t.name, color: t.color, seg: t.seg })));
    s.focusTeam(0);
    setMatch(m);
    setQuestion(null);
    setPlain(null);
    setPicked(null);
    setPaused(false);
    setShowSettings(false);
  };

  const quitGame = () => {
    sceneRef.current?.stopRun();
    setMatch(null);
    setCount(null);
    setPaused(false);
    const s = sceneRef.current;
    if (s && course) s.attract();
    setShowSettings(true);
  };

  const revealQuestion = () => {
    const m = matchRef.current;
    if (!m || m.phase !== "turn") return;
    const src = sourceRef.current;
    if (src.kind === "pairs") {
      const r = draw(deckRef.current, src.items, Math.random);
      deckRef.current = r.deck;
      setQuestion(r.question);
      setPlain(null);
    } else {
      setQuestion(null);
      if (src.questions.length) {
        const r = drawPlain(deckRef.current, src.questions, Math.random);
        deckRef.current = r.deck;
        setPlain(r.text);
      } else setPlain(null);
    }
    setPicked(null);
    setMatch(showQuestion(m));
  };

  const judge = (correct: boolean) => {
    const m = matchRef.current;
    if (!m || m.phase !== "question") return;
    setMatch(answer(m, correct));
    play(correct ? "correct" : "wrong");
    if (correct) sceneRef.current?.cheer(m.current);
    else sceneRef.current?.sad(m.current);
  };

  const choose = (i: number) => {
    if (!question || picked !== null) return;
    setPicked(i);
    judge(i === question.correctIndex);
  };

  const countTimer = useRef<number | undefined>(undefined);
  const beginRun = () => {
    const m = matchRef.current;
    if (!m || m.phase !== "result" || !m.lastCorrect) return;
    setMatch(startCountdown(m));
    sceneRef.current?.focusTeam(m.current);
    let n = 3;
    setCount(n);
    play("beep");
    const tick = () => {
      n -= 1;
      if (n > 0) {
        setCount(n);
        play("beep");
        countTimer.current = window.setTimeout(tick, 750);
      } else {
        setCount(0);
        play("go");
        launch();
        countTimer.current = window.setTimeout(() => setCount(null), 650);
      }
    };
    countTimer.current = window.setTimeout(tick, 750);
  };
  useEffect(() => () => window.clearTimeout(countTimer.current), []);

  const runEndRef = useRef<{ start: number; pausedAt: number | null; total: number } | null>(null);
  const finishing = useRef(false);

  const finishRun = useCallback(
    (reached: boolean) => {
      if (finishing.current) return;
      finishing.current = true;
      runEndRef.current = null;
      const s = sceneRef.current;
      const got = s ? s.stopRun() || reached : reached;
      const m = matchRef.current;
      if (!m) return;
      const next = endRun(m, got);
      setMatch(next);
      if (next.phase === "won") {
        play("win");
        window.setTimeout(() => s?.cheer(m.current), 400);
      } else if (!got) {
        play("timeout");
        s?.sad(m.current);
      }
    },
    [play],
  );

  const launch = () => {
    const m = matchRef.current;
    const s = sceneRef.current;
    if (!m || !s) return;
    setMatch(startRun(m));
    finishing.current = false;
    setFalls(0);
    const input = inputRef.current;
    input.left = input.right = input.jumpHeld = false;
    const total = settingsRef.current.runSeconds;
    runEndRef.current = { start: performance.now(), pausedAt: null, total };
    setTimeLeft(total);
    s.startRun(m.current, input, {
      onJump: () => play("jump"),
      onLand: () => play("land"),
      onBounce: () => play("bounce"),
      onFall: () => {
        play("splash");
        setFalls((f) => f + 1);
        showToast("ตกน้ำ! กลับไปเริ่มที่ธง ลองใหม่");
      },
      onReach: () => {
        play("checkpoint");
        runEndRef.current = null;
        window.setTimeout(() => finishRun(true), 1300);
      },
    });
  };

  // The run clock: counts down while running, freezes while paused.
  useEffect(() => {
    if (match?.phase !== "run") return;
    let lastWhole = -1;
    const id = window.setInterval(() => {
      const r = runEndRef.current;
      if (!r) return;
      if (r.pausedAt !== null) return;
      const left = Math.max(0, r.total - (performance.now() - r.start) / 1000);
      setTimeLeft(left);
      const whole = Math.ceil(left);
      if (whole !== lastWhole && whole <= 3 && whole > 0) play("tick");
      lastWhole = whole;
      if (left <= 0) finishRun(false);
    }, 100);
    return () => window.clearInterval(id);
  }, [match?.phase, finishRun, play]);

  const togglePause = () => {
    setPaused((p) => {
      const r = runEndRef.current;
      if (r) {
        if (!p) r.pausedAt = performance.now();
        else if (r.pausedAt !== null) {
          r.start += performance.now() - r.pausedAt;
          r.pausedAt = null;
        }
      }
      return !p;
    });
  };

  const goNext = () => {
    const m = matchRef.current;
    if (!m) return;
    const n = nextTurn(m);
    setMatch(n);
    setQuestion(null);
    setPlain(null);
    setPicked(null);
    sceneRef.current?.focusTeam(n.current);
  };

  const teacherNudge = (team: number, delta: number) => {
    const m = matchRef.current;
    if (!m) return;
    const n = nudge(m, team, delta);
    if (n === m) return;
    setMatch(n);
    if (n.phase === "won") {
      play("win");
      sceneRef.current?.focusTeam(team);
      window.setTimeout(() => sceneRef.current?.cheer(team), 400);
    }
  };

  /* ---------------- controls: keyboard and touch ---------------- */

  const running = match?.phase === "run" && !paused;
  useEffect(() => {
    const input = inputRef.current;
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) return;
      const m = matchRef.current;
      if (m?.phase === "run") {
        const k = e.key.toLowerCase();
        if (k === "arrowleft" || k === "a") input.left = true;
        else if (k === "arrowright" || k === "d") input.right = true;
        else if (k === " " || k === "arrowup" || k === "w") {
          if (!e.repeat) input.presses++;
          input.jumpHeld = true;
        } else return;
        e.preventDefault();
        return;
      }
      if (m?.phase === "question" && sourceRef.current.kind === "pairs") {
        const i = ["1", "2", "3", "4"].indexOf(e.key);
        if (i >= 0) choose(i);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") input.left = false;
      if (k === "arrowright" || k === "d") input.right = false;
      if (k === " " || k === "arrowup" || k === "w") input.jumpHeld = false;
    };
    const onBlur = () => {
      input.left = input.right = input.jumpHeld = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  });

  const press = useCallback((key: PadKey, down: boolean) => {
    const input = inputRef.current;
    if (key === "jump") {
      if (down) input.presses++;
      input.jumpHeld = down;
    } else input[key] = down;
  }, []);

  /* ---------------- render ---------------- */

  const {
    isFull: isFullscreen,
    fullscreenClassName,
    toggle: toggleFull,
  } = useToolFullscreen(frameRef, "duck-race-fs");
  useReportRaceBusy(!!match && match.phase !== "won");

  const cur = match ? match.teams[match.current] : null;
  const segs = match?.segments ?? settings.segments;
  const sourceName = source.name;
  const answerText = question ? question.choices[question.correctIndex] : "";

  const linkBtn = "cursor-pointer border-none bg-transparent p-0 text-xs font-normal text-primary md:text-[12.5px]";
  const seg3 = (active: boolean) =>
    `rounded-[10px] border-[1.5px] px-2 py-2 font-sans text-[13.5px] font-semibold ${
      active ? "border-primary bg-primary text-white" : "border-[#D3D8E1] bg-white text-ink hover:border-primary"
    }`;

  return (
    <div ref={frameRef} className={`duck-race-shell ${fullscreenClassName}`}>
      <div className="duck-race-toolbar">
        <div>
          <span className="duck-race-eyebrow">TEAM OBSTACLE RACE</span>
          <strong>แข่งทีมผ่านด่าน</strong>
        </div>
        <div className="flex items-center gap-2">
          {match && match.phase !== "won" && (
            <button type="button" onClick={togglePause} className="duck-race-toolbtn">
              {paused ? "▶️" : "⏸️"} <span>{paused ? "เล่นต่อ" : "หยุดชั่วคราว"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="duck-race-toolbtn"
            aria-expanded={showSettings}
          >
            ⚙️ <span>{showSettings ? "ซ่อนตั้งค่า" : "ตั้งค่า"}</span>
          </button>
          <button
            type="button"
            onClick={() => update({ sound: !settings.sound })}
            className="duck-race-iconbtn"
            aria-label="เปิด/ปิดเสียง"
          >
            {settings.sound ? "🔊" : "🔇"}
          </button>
          <button type="button" onClick={toggleFull} className="duck-race-toolbtn" aria-label="เต็มจอ">
            ⛶ <span>{isFullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"}</span>
          </button>
        </div>
      </div>

      <div className="duck-race-stage">
        <div className={`${styles.stage} relative aspect-video w-full select-none overflow-hidden`}>
          <div ref={hostRef} className="absolute inset-0" aria-label="ด่านวิ่งแข่ง 3 มิติ" role="img" />

          {/* progress of every team */}
          {match && (
            <div className={styles.board} aria-label="ความคืบหน้าของแต่ละทีม">
              {match.teams.map((t, i) => (
                <div key={i} className={`${styles.row} ${i === match.current ? styles.rowOn : ""}`}>
                  <span className={styles.rowName} style={{ background: t.color }}>
                    {t.name}
                  </span>
                  <span className={styles.dots}>
                    {Array.from({ length: segs }, (_, k) => (
                      <i key={k} className={k < t.seg ? styles.dotOn : ""} style={k < t.seg ? { background: t.color } : undefined} />
                    ))}
                    <b aria-hidden="true">🏁</b>
                  </span>
                </div>
              ))}
            </div>
          )}

          {match?.phase === "run" && (
            <div className={`${styles.timer} ${timeLeft <= 5 ? styles.timerLow : ""}`} role="timer">
              ⏱ {Math.ceil(timeLeft)}
            </div>
          )}
          {match?.phase === "run" && falls === 0 && timeLeft > settings.runSeconds - 4 && (
            <div className={styles.goal}>วิ่งไปให้ถึงธงหมายเลข {(cur?.seg ?? 0) + 1}!</div>
          )}

          {toast && <div className={styles.toast}>{toast}</div>}

          {/* title screen */}
          {!match && sceneState === "ready" && (
            <div className={styles.cover}>
              <div className={styles.card}>
                <div className={styles.kicker}>เกมแข่งทีม · ตอบถูกได้วิ่ง</div>
                <h2 className={styles.title}>แข่งทีมผ่านด่าน</h2>
                <div className={styles.chips}>
                  {teamList.map((t, i) => (
                    <span key={i} className={styles.chip} style={{ background: t.color }}>
                      {t.name}
                    </span>
                  ))}
                </div>
                <p className={styles.sub}>
                  คำถาม: {sourceName} · {segs} ด่าน · วิ่งตาละ {settings.runSeconds} วินาที
                </p>
                <button type="button" className={styles.bigBtn} onClick={startGame}>
                  ▶ เริ่มเกม
                </button>
              </div>
            </div>
          )}

          {/* whose turn */}
          {match?.phase === "turn" && cur && (
            <div className={styles.cover}>
              <div className={styles.card} style={{ ["--team" as string]: cur.color }}>
                <div className={styles.kicker}>รอบที่ {match.round}</div>
                <h2 className={styles.title}>
                  ตาของ <span style={{ color: cur.color }}>{cur.name}</span>
                </h2>
                <p className={styles.sub}>ส่งตัวแทน 1 คนออกมาหน้าห้อง เพื่อนในทีมช่วยคิดคำตอบได้</p>
                <button type="button" className={styles.bigBtn} style={{ background: cur.color }} onClick={revealQuestion} autoFocus>
                  ดูคำถาม
                </button>
              </div>
            </div>
          )}

          {/* the question */}
          {(match?.phase === "question" || match?.phase === "result") && cur && (
            <div className={styles.cover}>
              <div className={`${styles.card} ${styles.qCard}`}>
                <div className={styles.kicker} style={{ color: cur.color }}>
                  คำถามของ {cur.name}
                </div>
                {question ? (
                  <>
                    <div className={`${styles.prompt} ${[...question.prompt].length <= 3 ? styles.promptBig : ""}`}>{question.prompt}</div>
                    <div className={styles.choices}>
                      {question.choices.map((c, i) => {
                        const state =
                          picked === null
                            ? ""
                            : i === question.correctIndex
                              ? styles.right
                              : i === picked
                                ? styles.wrong
                                : styles.dim;
                        return (
                          <button
                            key={i}
                            type="button"
                            className={`${styles.choice} ${styles[`c${i}`]} ${state}`}
                            onClick={() => choose(i)}
                            disabled={picked !== null}
                          >
                            <span className={styles.letter}>{LETTERS[i]}</span>
                            <span className={styles.choiceText}>{c}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.prompt}>{plain ?? "ครูถามคำถามได้เลย"}</div>
                    {match.phase === "question" && (
                      <div className={styles.judge}>
                        <button type="button" className={`${styles.bigBtn} ${styles.ok}`} onClick={() => judge(true)}>
                          ✓ ตอบถูก
                        </button>
                        <button type="button" className={`${styles.bigBtn} ${styles.no}`} onClick={() => judge(false)}>
                          ✗ ยังไม่ถูก
                        </button>
                      </div>
                    )}
                  </>
                )}

                {match.phase === "result" && (
                  <div className={styles.result}>
                    {match.lastCorrect ? (
                      <>
                        <div className={styles.yay}>🎉 ถูกต้อง! ได้วิ่ง 1 ด่าน</div>
                        <button type="button" className={styles.bigBtn} style={{ background: cur.color }} onClick={beginRun} autoFocus>
                          ▶ ออกมาวิ่งเลย
                        </button>
                      </>
                    ) : (
                      <>
                        <div className={styles.nay}>
                          {question ? (
                            <>
                              ยังไม่ถูก คำตอบคือ <b>{answerText}</b>
                            </>
                          ) : (
                            "ยังไม่ถูก รอบหน้าเอาใหม่นะ"
                          )}
                        </div>
                        <button type="button" className={styles.bigBtn} onClick={goNext} autoFocus>
                          ตาทีมต่อไป
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {count !== null && (
            <div className={styles.count} key={count} aria-live="assertive">
              {count > 0 ? count : "ไป!"}
            </div>
          )}

          {/* run over */}
          {match?.phase === "runEnd" && cur && (
            <div className={`${styles.cover} ${styles.soft}`}>
              <div className={styles.card}>
                <h2 className={styles.title}>{match.runOk ? "🚩 ผ่านด่านแล้ว!" : "⏰ หมดเวลา!"}</h2>
                <p className={styles.sub}>
                  {match.runOk
                    ? `${cur.name} อยู่ที่ธง ${cur.seg} จาก ${segs}`
                    : `${cur.name} ยังอยู่ที่เดิม รอบหน้าตอบถูกแล้วมาลองใหม่`}
                </p>
                <button type="button" className={styles.bigBtn} onClick={goNext} autoFocus>
                  ตาทีมต่อไป
                </button>
              </div>
            </div>
          )}

          {match?.phase === "won" && match.winner !== null && (
            <div className={`${styles.cover} ${styles.soft}`}>
              <div className={styles.card}>
                <div className={styles.kicker}>🏆 ถึงเส้นชัยแล้ว</div>
                <h2 className={styles.title} style={{ color: match.teams[match.winner].color }}>
                  {match.teams[match.winner].name} ชนะ!
                </h2>
                <ol className={styles.podium}>
                  {standings(match).map((i, n) => {
                    const t = match.teams[i];
                    return (
                      <li key={i}>
                        <span className={styles.place}>{n + 1}</span>
                        <span className={styles.chip} style={{ background: t.color }}>
                          {t.name}
                        </span>
                        <span className={styles.stat}>
                          ธง {t.seg}/{segs} · ตอบถูก {t.correct}/{t.asked}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <button type="button" className={styles.bigBtn} onClick={startGame}>
                  เล่นอีกรอบ ด่านใหม่
                </button>
              </div>
            </div>
          )}

          {paused && match && (
            <div className={styles.cover}>
              <div className={styles.card}>
                <h2 className={styles.title}>⏸ หยุดชั่วคราว</h2>
                <button type="button" className={styles.bigBtn} onClick={togglePause} autoFocus>
                  ▶ เล่นต่อ
                </button>
              </div>
            </div>
          )}

          {/* on-screen controls while running */}
          {running && (
            <>
              <div className={styles.pads}>
                <PadButton k="left" label="ไปซ้าย" className={styles.pad} onPress={press}>
                  ◀
                </PadButton>
                <PadButton k="right" label="ไปขวา" className={styles.pad} onPress={press}>
                  ▶
                </PadButton>
              </div>
              <PadButton k="jump" label="กระโดด" className={`${styles.pad} ${styles.jump}`} onPress={press}>
                กระโดด
              </PadButton>
              <div className={styles.keys}>คีย์บอร์ด: ← → เดิน · Space กระโดด</div>
            </>
          )}

          {sceneState === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white">กำลังสร้างด่าน…</div>
          )}
          {sceneState === "failed" && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#2a5d8a] p-6 text-center text-sm text-white">
              เครื่องนี้แสดงภาพ 3 มิติไม่ได้ ลองเปิดด้วย Chrome หรือ Edge รุ่นล่าสุด
            </div>
          )}
        </div>
      </div>

      <div className="duck-race-controls">
        <div className="duck-race-primary">
          {match ? (
            <div className="rounded-2xl border border-border bg-white p-[15px] md:p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold">คะแนนทีม (ครูปรับได้)</span>
                <span className="text-xs text-ink-muted">รอบที่ {match.round}</span>
              </div>
              <ul className="m-0 list-none space-y-1.5 p-0">
                {match.teams.map((t, i) => (
                  <li key={i} className="flex items-center gap-2 text-[13.5px]">
                    <span className="inline-block h-3 w-3 flex-none rounded-full" style={{ background: t.color }} />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {t.name}
                      {i === match.current && match.phase !== "won" && <span className="ml-1 text-xs font-normal text-ink-muted">(ตานี้)</span>}
                    </span>
                    <span className="text-ink-secondary">
                      ธง {t.seg}/{segs} · ถูก {t.correct}/{t.asked}
                    </span>
                    <button
                      type="button"
                      className="h-8 w-8 rounded-lg border border-[#D3D8E1] bg-white font-bold disabled:opacity-40"
                      onClick={() => teacherNudge(i, -1)}
                      disabled={t.seg === 0 || match.phase === "run" || match.phase === "countdown" || match.phase === "won"}
                      aria-label={`ถอย ${t.name} 1 ธง`}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className="h-8 w-8 rounded-lg border border-[#D3D8E1] bg-white font-bold disabled:opacity-40"
                      onClick={() => teacherNudge(i, 1)}
                      disabled={match.phase === "run" || match.phase === "countdown" || match.phase === "won"}
                      aria-label={`ให้ ${t.name} ไปต่อ 1 ธง`}
                    >
                      +
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                {match.phase === "run" && (
                  <button type="button" className={linkBtn} onClick={() => finishRun(false)}>
                    ⏹ จบการวิ่งตานี้
                  </button>
                )}
                {(match.phase === "turn" || match.phase === "question") && (
                  <button type="button" className={linkBtn} onClick={goNext}>
                    ⏭ ข้ามไปทีมถัดไป
                  </button>
                )}
                <button type="button" className={`${linkBtn} ml-auto text-error-strong`} onClick={quitGame}>
                  จบเกม กลับหน้าตั้งค่า
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={startGame}
              disabled={sceneState !== "ready"}
              className="mb-4 w-full rounded-[13px] border-none bg-[#1FB86B] px-[15px] py-[15px] font-sans text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(31,184,107,.55)] hover:brightness-105 active:translate-y-px disabled:opacity-60 md:mb-0 md:rounded-2xl md:py-[17px] md:text-lg"
            >
              ▶ เริ่มเกม {settings.teamCount} ทีม
            </button>
          )}
          <p className="mx-0.5 mb-0 mt-4 hidden text-xs leading-relaxed text-ink-faint md:block">
            ผลัดกันทีละทีม ตอบถูกได้ออกมาบังคับตัวละครวิ่ง 1 ด่าน ถึงธงถัดไปก่อนหมดเวลาถือว่าผ่าน
            ตกน้ำแล้วกลับไปเริ่มที่ธงเดิม ทีมแรกที่ถึงเส้นชัยชนะ บนแท็บเล็ตหรือมือถือใช้ปุ่มบนจอ บนโน้ตบุ๊กใช้ปุ่มลูกศรกับ Space
          </p>
        </div>

        <div className={showSettings ? "block" : "hidden"}>
          <div className="rounded-2xl border border-border bg-surface-light p-[15px] md:rounded-[18px] md:p-5">
            {match && (
              <p className="mb-3 mt-0 rounded-lg bg-[#FFF4D6] px-3 py-2 text-xs text-[#7a5200]">
                เปลี่ยนจำนวนทีม ชื่อทีม หรือความยาวด่าน จะมีผลเมื่อเริ่มเกมใหม่
              </p>
            )}
            <div className="mb-4">
              <span className="text-sm font-bold">จำนวนทีม</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="จำนวนทีม">
                {[2, 3, 4].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={settings.teamCount === n} onClick={() => update({ teamCount: n })} className={seg3(settings.teamCount === n)}>
                    {n} ทีม
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {TEAM_PRESETS.slice(0, settings.teamCount).map((t, i) => (
                  <label key={i} className="flex items-center gap-1.5 rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-2">
                    <span className="h-3 w-3 flex-none rounded-full" style={{ background: t.color }} />
                    <input
                      aria-label={`ชื่อทีมที่ ${i + 1}`}
                      value={settings.names[i] ?? ""}
                      maxLength={16}
                      onChange={(e) => {
                        const names = [...settings.names];
                        names[i] = e.target.value;
                        update({ names });
                      }}
                      className="w-full min-w-0 border-none bg-transparent py-2 font-sans text-[13.5px] outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between">
                <label htmlFor="obby-source" className="text-sm font-bold">
                  คำถาม
                </label>
                <button type="button" className={linkBtn} onClick={() => setSources(listSources())}>
                  ↻ โหลดชุดใหม่
                </button>
              </div>
              <select
                id="obby-source"
                value={sources.some((o) => o.value === settings.source) ? settings.source : `demo:${DEMO_SETS[0].id}`}
                onChange={(e) => {
                  update({ source: e.target.value });
                  deckRef.current = { order: [], pos: 0 };
                }}
                className="mt-2 w-full rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-2.5 py-2.5 font-sans text-[13.5px] outline-none focus:border-primary"
              >
                {["ชุดคำศัพท์ของฉัน", "ชุดตัวอย่าง", "ครูเป็นคนถาม"].map((g) => {
                  const opts = sources.filter((o) => o.group === g);
                  if (!opts.length) return null;
                  return (
                    <optgroup key={g} label={g}>
                      {opts.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              <p className="mb-0 mt-1.5 text-[11.5px] leading-relaxed text-ink-muted md:text-xs">
                {source.kind === "pairs"
                  ? "เกมสร้างคำถาม 4 ตัวเลือกจากชุดคำศัพท์ให้เอง ทำชุดคำศัพท์ของตัวเองได้ที่ \"สร้างเกมจากคำศัพท์\" (อย่างน้อย 4 คำ)"
                  : "ครูถามปากเปล่า หรือใช้ชุดคำถามของฉัน แล้วกดปุ่มถูก/ผิดเอง เหมาะกับคำถามปลายเปิด"}
              </p>
            </div>

            <div className="mb-4">
              <span className="text-sm font-bold">ความยาวด่าน</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="ความยาวด่าน">
                {SEGMENT_CHOICES.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={settings.segments === c.id} onClick={() => update({ segments: c.id })} className={seg3(settings.segments === c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
              <p className="mb-0 mt-1.5 text-[11.5px] text-ink-muted md:text-xs">
                {SEGMENT_CHOICES.find((c) => c.id === settings.segments)?.hint}
              </p>
            </div>

            <div className="mb-4">
              <span className="text-sm font-bold">ความยาก</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="ความยาก">
                {DIFFS.map((d) => (
                  <button key={d.id} type="button" role="radio" aria-checked={settings.difficulty === d.id} onClick={() => update({ difficulty: d.id })} className={seg3(settings.difficulty === d.id)}>
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="mb-0 mt-1.5 text-[11.5px] text-ink-muted md:text-xs">
                {DIFFS.find((d) => d.id === settings.difficulty)?.hint}
              </p>
            </div>

            <div>
              <span className="text-sm font-bold">เวลาวิ่งต่อตา</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="เวลาวิ่งต่อตา">
                {RUN_CHOICES.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={settings.runSeconds === s} onClick={() => update({ runSeconds: s })} className={seg3(settings.runSeconds === s)}>
                    {s} วินาที
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
