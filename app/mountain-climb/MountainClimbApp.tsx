"use client";

import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { isAppPath } from "@/components/SiteOnly";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import { useToolFullscreen } from "@/components/useToolFullscreen";
import ClassroomRosterPicker from "@/components/ClassroomRosterPicker";
import { loadActiveRosterNames } from "@/lib/classrooms/storage";
import { ROLL_MAX, ROLL_MIN, buildRollNumbers, clampRoll } from "@/app/duck-race/rollNumbers";
import { useReportRaceBusy } from "@/components/support/RaceStateProvider";
import { buildScene, drawBackdrop, drawCliff, drawGround, laneX, wallHalf, type Scene } from "./scene";
import { OUTLINE, drawChibi, limb, mitten, shade, type Mood } from "./climber";

/*
 * Mountain climb race: everyone starts at the foot of a cliff and climbs to
 * the summit. Along the way a climber who is just behind someone can reach
 * up, grab their ankle and yank them down to climb past. Who pulls whom is
 * picked at random from whoever happens to be close, so every name has the
 * same chance — the pulls are there for the cheering, not to tilt the odds.
 *
 * Drawn on a canvas rather than DOM nodes like the duck race: the stretchy
 * grabbing arm has to join two moving climbers every frame, which is a line
 * on a canvas and a fight with transforms in the DOM.
 *
 * The layout reuses the duck race's studio classes (toolbar, stage,
 * fullscreen overlay) so both games look and behave alike on a projector.
 */

const NAMES_KEY = "khuncool.climb.names";
const HEIGHT_KEY = "khuncool.climb.height";
const GRAPHICS_KEY = "khuncool.climb.graphics";

const WINNER_NEXT = [
  { label: "🔀 แบ่งกลุ่ม", href: "/group-maker", appHref: "/app/groups" },
  { label: "⏱️ จับเวลา", href: "/timer", appHref: "/app/timer" },
  { label: "🏆 ให้คะแนนกลุ่ม", href: "/group-scoreboard", appHref: "/app/scoreboard" },
];

const SAMPLE_NAMES = [
  "น้องปลา",
  "น้องบอล",
  "น้องมิ้นท์",
  "น้องเก่ง",
  "น้องแอน",
  "น้องต้น",
  "น้องพลอย",
  "น้องเจมส์",
];

const PALETTE = [
  "#F2B01E",
  "#F97316",
  "#E0567C",
  "#8B7BF0",
  "#5C5EE6",
  "#22A6D8",
  "#14B79A",
  "#2BA84A",
  "#C2500B",
  "#9B59B6",
  "#E0A400",
  "#0A9380",
];

const HEIGHT_LABELS = ["เนินเตี้ย", "เขาเล็ก", "กำลังดี", "เขาสูง", "สูงเสียดฟ้า"];
/** Pull timeline, as fractions of PULL_MS: reach, then yank, then let go. */
const PULL_MS = 1250;
const REACH_END = 0.32;
const YANK_END = 0.75;
const STUN_MS = 700;

function colorOf(i: number) {
  return PALETTE[i % PALETTE.length];
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 3);
}
function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function loadInitialNames(): string[] {
  if (typeof window === "undefined") return SAMPLE_NAMES;
  try {
    const own = JSON.parse(window.localStorage.getItem(NAMES_KEY) || "null");
    if (Array.isArray(own) && own.length) return own;
  } catch {
    /* ignore */
  }
  const roster = loadActiveRosterNames();
  if (roster.length) return roster;
  return [...SAMPLE_NAMES];
}

function loadInitialHeight(): number {
  if (typeof window === "undefined") return 3;
  const v = parseInt(window.localStorage.getItem(HEIGHT_KEY) || "3", 10);
  return v >= 1 && v <= 5 ? v : 3;
}

type Pull = {
  target: number;
  start: number;
  a0: number;
  a1: number;
  b0: number;
  b1: number;
  grabbed: boolean;
};

type Climber = {
  name: string;
  idx: number;
  color: string;
  /** Horizontal position across the cliff, 0..1. */
  lane: number;
  /** Small fixed up/down offset so a crowded start line reads as rows. */
  row: number;
  p: number;
  base: number;
  f1: number;
  f2: number;
  ph1: number;
  ph2: number;
  anim: number;
  finished: boolean;
  finishTime: number | null;
  pull: Pull | null;
  heldBy: number;
  stunUntil: number;
  cooldownUntil: number;
  pulls: number;
};

type Fx = {
  kind: "pop" | "rock";
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  text?: string;
  size: number;
};

type Podium = {
  name: string;
  color: string;
  time: string;
  medal: string;
  bg: string;
  pulls: number;
};

export default function MountainClimbApp() {
  useTrackToolUse("mountain-climb");
  const inApp = isAppPath(usePathname());
  const [names, setNames] = useState<string[]>(SAMPLE_NAMES);
  const [hydrated, setHydrated] = useState(false);
  const [newName, setNewName] = useState("");
  const [height, setHeight] = useState(3);
  const [racing, setRacing] = useState(false);
  const [countdown, setCountdown] = useState<string | null>(null);
  const [winner, setWinner] = useState("");
  const [winnerColor, setWinnerColor] = useState(PALETTE[0]);
  const [showResult, setShowResult] = useState(false);
  const [podium, setPodium] = useState<Podium[]>([]);
  const [removeWinner, setRemoveWinner] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [panelMode, setPanelMode] = useState<"single" | "bulk" | "roll">("single");
  const [bulkText, setBulkText] = useState("");
  const [rollFrom, setRollFrom] = useState("1");
  const [rollTo, setRollTo] = useState("40");
  const [importMsg, setImportMsg] = useState("");
  const [showSettings, setShowSettings] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [effectsOn, setEffectsOn] = useState(true);
  const [pullsOn, setPullsOn] = useState(true);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const vpRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const countRef = useRef<HTMLDivElement | null>(null);
  const countNumRef = useRef<HTMLSpanElement | null>(null);

  const climbersRef = useRef<Climber[]>([]);
  const sceneRef = useRef<Scene>(buildScene(3));
  const sizeRef = useRef({ W: 0, H: 0, dpr: 1 });
  const camRef = useRef(0);
  const fxRef = useRef<Fx[]>([]);
  const tickerRef = useRef<{ text: string; until: number } | null>(null);
  const finishOrderRef = useRef<Climber[]>([]);
  const flagColorRef = useRef<string | null>(null);
  const raceStartRef = useRef(0);
  const lastFrameRef = useRef(0);
  const nextPullRef = useRef(0);
  const winnerIdxRef = useRef(-1);
  const resultQueuedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const namesRef = useRef(names);
  const heightRef = useRef(height);
  const racingRef = useRef(racing);
  const soundOnRef = useRef(soundOn);
  const effectsOnRef = useRef(effectsOn);
  const labelsRef = useRef(showLabels);
  const pullsOnRef = useRef(pullsOn);
  useEffect(() => {
    namesRef.current = names;
  }, [names]);
  useEffect(() => {
    heightRef.current = height;
  }, [height]);
  useEffect(() => {
    racingRef.current = racing;
  }, [racing]);
  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);
  useEffect(() => {
    effectsOnRef.current = effectsOn;
  }, [effectsOn]);
  useEffect(() => {
    labelsRef.current = showLabels;
  }, [showLabels]);
  useEffect(() => {
    pullsOnRef.current = pullsOn;
  }, [pullsOn]);

  const acRef = useRef<AudioContext | null>(null);
  const ambRef = useRef<{ master: GainNode } | null>(null);
  const ambStepRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const importTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Every timeout the race flow schedules, so unmount can cancel them all
  // (same reason as the duck race: a stray tick must not restart music).
  const mountedRef = useRef(true);
  const pendingTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const trackedTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      pendingTimeoutsRef.current.delete(id);
      if (!mountedRef.current) return;
      fn();
    }, ms);
    pendingTimeoutsRef.current.add(id);
    return id;
  }, []);
  const clearAllTrackedTimeouts = useCallback(() => {
    pendingTimeoutsRef.current.forEach((id) => clearTimeout(id));
    pendingTimeoutsRef.current.clear();
  }, []);

  // ---- persistence ----
  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      setNames(loadInitialNames());
      setHeight(loadInitialHeight());
      try {
        const saved = JSON.parse(window.localStorage.getItem(GRAPHICS_KEY) || "null");
        if (saved) {
          setShowLabels(saved.showLabels ?? true);
          setEffectsOn(saved.effectsOn ?? true);
          setPullsOn(saved.pullsOn ?? true);
        }
      } catch {
        /* ignore */
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(NAMES_KEY, JSON.stringify(names));
      window.localStorage.setItem(HEIGHT_KEY, String(height));
      window.localStorage.setItem(
        GRAPHICS_KEY,
        JSON.stringify({ showLabels, effectsOn, pullsOn }),
      );
    } catch {
      /* ignore */
    }
  }, [names, height, showLabels, effectsOn, pullsOn, hydrated]);

  // ---- audio ----
  const ac = useCallback((): AudioContext | null => {
    if (!acRef.current) {
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        acRef.current = new Ctor();
      } catch {
        acRef.current = null;
      }
    }
    return acRef.current;
  }, []);

  const tone = useCallback(
    (
      freq: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      endFreq?: number,
      delay = 0,
    ) => {
      if (!soundOnRef.current) return;
      const context = ac();
      if (!context) return;
      const t = context.currentTime + delay;
      const o = context.createOscillator();
      const g = context.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(context.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    [ac],
  );

  const noise = useCallback(
    (dur: number, from: number, to: number, vol: number) => {
      if (!soundOnRef.current) return;
      const context = ac();
      if (!context) return;
      const len = Math.floor(context.sampleRate * dur);
      const buf = context.createBuffer(1, len, context.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = context.createBufferSource();
      src.buffer = buf;
      const bp = context.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 0.8;
      const t = context.currentTime;
      bp.frequency.setValueAtTime(from, t);
      bp.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = context.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(context.destination);
      src.start(t);
      src.stop(t + dur);
    },
    [ac],
  );

  const sfxPull = useCallback(() => {
    noise(0.35, 2400, 500, 0.12);
    tone(420, 0.32, "sine", 0.1, 110, 0.04);
  }, [noise, tone]);

  const sfxSummit = useCallback(() => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, "triangle", 0.14, undefined, i * 0.09));
  }, [tone]);

  const stopAmbience = useCallback(() => {
    if (ambStepRef.current) {
      clearInterval(ambStepRef.current);
      ambStepRef.current = null;
    }
    const amb = ambRef.current;
    if (!amb) return;
    ambRef.current = null;
    const context = acRef.current;
    try {
      if (context) {
        const now = context.currentTime;
        amb.master.gain.cancelScheduledValues(now);
        amb.master.gain.setValueAtTime(Math.max(0.0001, amb.master.gain.value), now);
        amb.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      }
      setTimeout(() => {
        try {
          amb.master.disconnect();
        } catch {
          /* ignore */
        }
      }, 420);
    } catch {
      /* ignore */
    }
  }, []);

  /* A bouncy pentatonic march: steadier than the duck race's skip, it is a
     climb, but still quick enough to feel like a race. */
  const startAmbience = useCallback(() => {
    if (!soundOnRef.current) return;
    const context = ac();
    if (!context || ambRef.current) return;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(0.8, context.currentTime + 0.5);
    master.connect(context.destination);
    const melody = [392, 440, 494, 587, 659, 587, 494, 440, 392, 494, 587, 784, 659, 587, 494, 587];
    const bass = [98, 98, 147, 131];
    const stepDur = 60000 / 132 / 2;
    let step = 0;
    ambStepRef.current = setInterval(() => {
      const t = context.currentTime;
      const note = (f: number, type: OscillatorType, vol: number, dur: number) => {
        const o = context.createOscillator();
        const g = context.createGain();
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g);
        g.connect(master);
        o.start(t);
        o.stop(t + dur + 0.02);
      };
      note(melody[step % melody.length], "square", 0.035, 0.2);
      if (step % 2 === 0) note(bass[(step / 2) % bass.length], "triangle", 0.12, 0.3);
      step++;
    }, stepDur);
    ambRef.current = { master };
  }, [ac]);

  const toggleSound = useCallback(() => {
    setSoundOn((s) => {
      const next = !s;
      soundOnRef.current = next;
      if (!next) stopAmbience();
      else if (racingRef.current) trackedTimeout(() => startAmbience(), 0);
      return next;
    });
  }, [stopAmbience, startAmbience, trackedTimeout]);

  // ---- confetti ----
  const burst = useCallback(() => {
    const vp = vpRef.current;
    if (!vp) return;
    const hh = vp.clientHeight;
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("div");
      const s = 5 + Math.random() * 6;
      c.style.cssText = `position:absolute;top:-14px;left:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${(s * 0.5).toFixed(1)}px;background:${PALETTE[i % PALETTE.length]};border-radius:2px;z-index:20;pointer-events:none`;
      vp.appendChild(c);
      const dur = 1800 + Math.random() * 1300;
      c.animate(
        [
          { transform: "translateY(0) rotate(0)", opacity: 1 },
          {
            transform: `translateY(${hh + 50}px) rotate(${Math.random() * 720}deg)`,
            opacity: 0.9,
          },
        ],
        { duration: dur, easing: "cubic-bezier(.2,.6,.4,1)" },
      );
      setTimeout(() => c.remove(), dur + 60);
    }
  }, []);

  // ---- build ----
  const makeClimbers = useCallback(() => {
    const list = namesRef.current;
    const n = list.length;
    const slots: number[] = [];
    for (let i = 0; i < n; i++) slots.push(i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    climbersRef.current = list.map((name, i) => ({
      name,
      idx: i,
      color: colorOf(i),
      lane: 0.1 + (0.8 * (slots[i] + 0.5)) / Math.max(1, n),
      row: n > 10 ? (slots[i] % 3) - 1 : 0,
      p: 0,
      base: 0,
      f1: 0.7 + Math.random() * 0.6,
      f2: 0.7 + Math.random() * 0.6,
      ph1: Math.random() * 6.28,
      ph2: Math.random() * 6.28,
      anim: Math.random() * 6.28,
      finished: false,
      finishTime: null,
      pull: null,
      heldBy: -1,
      stunUntil: 0,
      cooldownUntil: 0,
      pulls: 0,
    }));
    finishOrderRef.current = [];
    fxRef.current = [];
    tickerRef.current = null;
    flagColorRef.current = null;
    camRef.current = 0;
  }, []);

  const rebuild = useCallback(() => {
    sceneRef.current = buildScene(heightRef.current);
    makeClimbers();
  }, [makeClimbers]);

  useEffect(() => {
    if (!hydrated) return;
    if (racingRef.current || countdown !== null) return;
    rebuild();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names, height, hydrated]);

  // Canvas follows the stage's size; the scene is in stage-height units so
  // nothing needs rebuilding when it changes.
  useEffect(() => {
    const vp = vpRef.current;
    const canvas = canvasRef.current;
    if (!vp || !canvas) return;
    const fit = () => {
      const W = vp.clientWidth;
      const H = vp.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      sizeRef.current = { W, H, dpr };
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  const showCount = useCallback((val: string) => {
    const count = countRef.current;
    const countNum = countNumRef.current;
    if (count && countNum) {
      count.style.display = "flex";
      countNum.textContent = val;
      countNum.style.animation = "none";
      void countNum.offsetWidth;
      countNum.style.animation = "pop .7s ease-out";
    }
  }, []);

  const hideCount = useCallback(() => {
    if (countRef.current) countRef.current.style.display = "none";
  }, []);

  const finishRef = useRef<() => void>(() => {});
  const sfxPullRef = useRef(sfxPull);
  const sfxSummitRef = useRef(sfxSummit);
  const burstRef = useRef(burst);
  const toneRef = useRef(tone);
  useEffect(() => {
    sfxPullRef.current = sfxPull;
    sfxSummitRef.current = sfxSummit;
    burstRef.current = burst;
    toneRef.current = tone;
  }, [sfxPull, sfxSummit, burst, tone]);

  // ---- simulation ----
  // Plain functions, not hooks: they mutate refs every frame and are only
  // ever reached through requestAnimationFrame (see the duck race's loop).
  function startPull(a: Climber, b: Climber, now: number) {
    const a1 = Math.min(0.995, b.p + 0.012 + Math.random() * 0.012);
    const b1 = Math.max(0, a.p - 0.015 - Math.random() * 0.02);
    a.pull = { target: b.idx, start: now, a0: a.p, a1, b0: b.p, b1, grabbed: false };
    a.pulls += 1;
    b.heldBy = a.idx;
    a.cooldownUntil = now + 2600;
    b.cooldownUntil = now + 1800;
  }

  function schedulePulls(now: number, elapsed: number) {
    if (!pullsOnRef.current || elapsed < 1400 || elapsed < nextPullRef.current) return;
    const cs = climbersRef.current;
    const n = cs.length;
    nextPullRef.current =
      elapsed + (1000 + Math.random() * 1300) / Math.min(2.2, Math.max(1, Math.sqrt(n / 5)));
    const active = cs.filter((c) => c.pull === null && c.heldBy < 0).length;
    const busy = n - active;
    if (busy >= 2 * (1 + Math.floor(n / 10))) return;
    const W = sizeRef.current.W || 1;
    const ranked = [...cs].sort((x, y) => y.p - x.p);
    const top3 = new Set(ranked.slice(0, 3).map((c) => c.idx));
    const free = (c: Climber) =>
      !c.finished && c.pull === null && c.heldBy < 0 && now > c.stunUntil && now > c.cooldownUntil;
    const pairs: [Climber, Climber][] = [];
    for (const a of cs) {
      if (!free(a)) continue;
      for (const b of cs) {
        if (a === b || !free(b)) continue;
        const gap = b.p - a.p;
        if (gap < 0.006 || gap > 0.07 || b.p > 0.975) continue;
        if (Math.abs(a.lane - b.lane) * W > W * 0.42) continue;
        pairs.push([a, b]);
      }
    }
    if (!pairs.length) return;
    const hot = pairs.filter(([a, b]) => top3.has(a.idx) || top3.has(b.idx));
    const pool = hot.length && Math.random() < 0.6 ? hot : pairs;
    const [a, b] = pool[Math.floor(Math.random() * pool.length)];
    startPull(a, b, now);
  }

  function step(now: number, dt: number) {
    const cs = climbersRef.current;
    const scene = sceneRef.current;
    const elapsed = now - raceStartRef.current;
    const leaderP = cs.reduce((m, c) => Math.max(m, c.p), 0);
    const { W, H } = sizeRef.current;
    const span = scene.summit - scene.start;

    for (const c of cs) {
      if (c.finished) continue;
      if (c.pull) {
        const pl = c.pull;
        const b = cs[pl.target];
        const u = (now - pl.start) / PULL_MS;
        if (u < REACH_END) {
          c.p = pl.a0;
          if (b) b.p = pl.b0;
        } else if (u < YANK_END) {
          if (!pl.grabbed) {
            pl.grabbed = true;
            sfxPullRef.current();
            if (b && W && H) {
              const gy = scene.start + pl.b0 * span;
              const gx = laneX(scene, b.lane, gy, W);
              fxRef.current.push({
                kind: "pop",
                x: gx,
                y: gy,
                vx: 0,
                vy: 0,
                born: now,
                life: 900,
                text: "ดึง!",
                size: 1,
              });
              if (effectsOnRef.current) {
                for (let k = 0; k < 7; k++) {
                  fxRef.current.push({
                    kind: "rock",
                    x: gx + (Math.random() - 0.5) * 30,
                    y: gy,
                    vx: (Math.random() - 0.5) * 120,
                    vy: -Math.random() * 0.4,
                    born: now,
                    life: 900 + Math.random() * 400,
                    size: 2 + Math.random() * 4,
                  });
                }
              }
              tickerRef.current = {
                text: `${c.name} ดึงขา ${b.name} แซงขึ้นไป!`,
                until: now + 1900,
              };
            }
          }
          const v = easeInOut((u - REACH_END) / (YANK_END - REACH_END));
          c.p = lerp(pl.a0, pl.a1, v);
          if (b) b.p = lerp(pl.b0, pl.b1, v);
          c.anim += dt * 0.02;
        } else {
          c.p = pl.a1;
          if (b) {
            b.p = pl.b1;
            b.heldBy = -1;
            b.stunUntil = now + STUN_MS;
          }
          c.pull = null;
        }
        continue;
      }
      if (c.heldBy >= 0) continue;
      if (now < c.stunUntil) continue;
      const wave =
        0.55 * Math.sin((elapsed / 900) * c.f1 + c.ph1) +
        0.45 * Math.sin((elapsed / 2300) * c.f2 + c.ph2);
      const catchUp = 1 + Math.min(0.3, (leaderP - c.p) * 1.4);
      const v = c.base * (1 + 0.38 * wave) * catchUp;
      c.p = Math.min(1, c.p + v * dt);
      c.anim += dt * 0.011 * (1 + 0.38 * wave);
      if (c.p >= 1) {
        c.p = 1;
        c.finished = true;
        c.finishTime = elapsed;
        finishOrderRef.current.push(c);
        if (finishOrderRef.current.length === 1) {
          flagColorRef.current = c.color;
          sfxSummitRef.current();
          if (effectsOnRef.current) burstRef.current();
          tickerRef.current = { text: `🚩 ${c.name} ถึงยอดเขาเป็นคนแรก!`, until: now + 2600 };
        } else {
          toneRef.current(620, 0.14, "sine", 0.06);
        }
      }
    }

    schedulePulls(now, elapsed);

    const need = Math.min(3, cs.length);
    if (!resultQueuedRef.current && finishOrderRef.current.length >= need) {
      resultQueuedRef.current = true;
      finishRef.current();
    }
  }

  // ---- drawing ----
  function draw(now: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { W, H, dpr } = sizeRef.current;
    if (!W || !H) return;
    const scene = sceneRef.current;
    const cs = climbersRef.current;
    const span = scene.summit - scene.start;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // camera follows the leader, eased
    const leaderP = cs.reduce((m, c) => Math.max(m, c.p), 0);
    const leaderY = scene.start + leaderP * span;
    // Once someone is on top, rise far enough to show the whole peak and flag.
    const camTarget = finishOrderRef.current.length
      ? scene.summit - 0.5
      : Math.max(0, Math.min(scene.summit - 0.5, leaderY - 0.62));
    const dtCam = Math.min(0.05, (now - lastFrameRef.current) / 1000 || 0.016);
    camRef.current += (camTarget - camRef.current) * Math.min(1, dtCam * 3.2);
    const cam = camRef.current;
    const sy = (wy: number) => H - (wy - cam) * H;

    drawBackdrop(ctx, scene, W, H, cam, now);
    drawCliff(ctx, scene, W, H, cam);
    drawGround(ctx, scene, W, H, cam);

    // altitude tags on the left edge of the cliff
    ctx.font = `700 ${Math.max(10, Math.round(H * 0.022))}px Anuphan, Sarabun, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const tagStep = span / 5;
    for (let i = 1; i < 5; i++) {
      const wy = scene.start + i * tagStep;
      const y = sy(wy);
      if (y < -20 || y > H + 20) continue;
      const half = wallHalf(scene, wy, W);
      const label = `${Math.round((scene.meters * i) / 5)} ม.`;
      const tw = ctx.measureText(label).width + 16;
      const tx = Math.max(4, W / 2 - half - tw - 6);
      ctx.strokeStyle = "rgba(255,255,255,.4)";
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - half + 8, y);
      ctx.lineTo(W / 2 + half - 8, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tx, y - H * 0.021, tw, H * 0.042, H * 0.021);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.fillText(label, tx + 8, y + 1);
    }

    // start line
    const sl = sy(scene.start);
    if (sl > -20 && sl < H + 20) {
      const half = wallHalf(scene, scene.start, W);
      ctx.strokeStyle = "rgba(255,255,255,.95)";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2 - half + 14, sl);
      ctx.lineTo(W / 2 + half - 14, sl);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // summit: bunting across the top, flag on the peak
    const su = sy(scene.summit);
    if (su > -H * 0.5 && su < H + 20) {
      const half = wallHalf(scene, scene.summit, W);
      const x0 = W / 2 - half - 6;
      const x1 = W / 2 + half + 6;
      const ry = su - H * 0.06;
      const sag = H * 0.035;
      const ropeY = (t: number) => ry + Math.sin(t * Math.PI) * sag;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        if (i === 0) ctx.moveTo(lerp(x0, x1, t), ropeY(t));
        else ctx.lineTo(lerp(x0, x1, t), ropeY(t));
      }
      ctx.stroke();
      const nFlags = Math.max(8, Math.round((x1 - x0) / (H * 0.05)));
      for (let i = 0; i < nFlags; i++) {
        const t0 = (i + 0.15) / nFlags;
        const t1 = (i + 0.85) / nFlags;
        const tm = (t0 + t1) / 2;
        const flap = Math.sin(now / 180 + i) * H * 0.004;
        ctx.fillStyle = PALETTE[i % PALETTE.length];
        ctx.beginPath();
        ctx.moveTo(lerp(x0, x1, t0), ropeY(t0));
        ctx.lineTo(lerp(x0, x1, t1), ropeY(t1));
        ctx.lineTo(lerp(x0, x1, tm) + flap, ropeY(tm) + H * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      const px = W / 2;
      const py = sy(scene.summit + 0.32);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - H * 0.15);
      ctx.stroke();
      const wave = Math.sin(now / 200) * H * 0.01;
      ctx.fillStyle = flagColorRef.current ?? "#F25C7A";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px, py - H * 0.15);
      ctx.quadraticCurveTo(px + H * 0.06, py - H * 0.14 + wave, px + H * 0.11, py - H * 0.12);
      ctx.quadraticCurveTo(px + H * 0.06, py - H * 0.1 - wave, px, py - H * 0.085);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = `800 ${Math.max(12, Math.round(H * 0.032))}px Anuphan, Sarabun, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lbl = "🏁 ยอดเขา";
      const lw = ctx.measureText(lbl).width + 24;
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(px - lw / 2, py + H * 0.02, lw, H * 0.05, H * 0.025);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.fillText(lbl, px, py + H * 0.046);
    }

    // climbers
    const n = cs.length;
    const s = Math.max(H * 0.1, Math.min(H * 0.19, ((W * 0.7) / Math.max(1, n)) * 1.5));
    const pos = cs.map((c) => {
      const wy = scene.start + c.p * span;
      return { x: laneX(scene, c.lane, wy, W), y: sy(wy) + c.row * s * 0.22 };
    });
    const pullers = cs.filter((c) => c.pull);
    const order = cs
      .map((c, i) => i)
      .sort((a, b) => {
        const pa = cs[a].pull ? 1 : 0;
        const pb = cs[b].pull ? 1 : 0;
        return pa - pb || pos[a].y - pos[b].y;
      });
    const shoulders: Record<number, { shL: { x: number; y: number }; shR: { x: number; y: number } }> = {};
    for (const i of order) {
      const c = cs[i];
      const { x, y } = pos[i];
      if (y < -s * 1.5 || y > H + s) continue;
      let hide: "L" | "R" | null = null;
      if (c.pull) {
        const tgt = cs[c.pull.target];
        hide = tgt && pos[tgt.idx].x < x ? "L" : "R";
      }
      const held = c.heldBy >= 0;
      const mood: Mood = c.finished
        ? "happy"
        : held
          ? "shock"
          : now < c.stunUntil
            ? "dizzy"
            : c.pull
              ? "sly"
              : "focus";
      shoulders[i] = drawChibi(ctx, {
        x,
        fy: y,
        s,
        color: c.color,
        anim: c.anim,
        now,
        seed: c.ph1,
        mood,
        held,
        cheering: c.finished,
        hideArm: hide,
      });
    }

    // stretchy grabbing arms, drawn over everything
    for (const a of pullers) {
      const pl = a.pull;
      if (!pl) continue;
      const b = cs[pl.target];
      const sh = shoulders[a.idx];
      if (!b || !sh) continue;
      const u = (now - pl.start) / PULL_MS;
      const toLeft = pos[b.idx].x < pos[a.idx].x;
      const from = toLeft ? sh.shL : sh.shR;
      const foot = { x: pos[b.idx].x + (toLeft ? s * 0.12 : -s * 0.12), y: pos[b.idx].y };
      const k = u < REACH_END ? easeOut(u / REACH_END) : 1;
      const hx = lerp(from.x, foot.x, k);
      const hy = lerp(from.y, foot.y, k);
      const mid = {
        x: (from.x + hx) / 2,
        y: (from.y + hy) / 2 + s * 0.08 + Math.sin(now / 40) * s * 0.02,
      };
      const ol = Math.max(1.5, s * 0.03);
      limb(ctx, [from, mid, { x: hx, y: hy }], s * 0.085, shade(a.color, -0.06), ol);
      mitten(ctx, hx, hy, s * (u < REACH_END ? 0.06 : 0.075), ol);
    }

    // effects
    const fx = fxRef.current;
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      const age = now - f.born;
      if (age > f.life) {
        fx.splice(i, 1);
        continue;
      }
      const lifeT = age / f.life;
      if (f.kind === "rock") {
        const fxX = f.x + f.vx * (age / 1000);
        const fyW = f.y + f.vy * (age / 1000) - 0.9 * Math.pow(age / 1000, 2);
        ctx.fillStyle = `rgba(70,86,100,${1 - lifeT})`;
        ctx.beginPath();
        ctx.arc(fxX, sy(fyW), f.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const scale = lifeT < 0.2 ? easeOut(lifeT / 0.2) * 1.15 : 1.15 - (lifeT - 0.2) * 0.2;
        const fs = Math.max(16, H * 0.06) * scale;
        const px = f.x;
        const py = sy(f.y) - s * 0.2;
        ctx.save();
        ctx.globalAlpha = lifeT > 0.75 ? 1 - (lifeT - 0.75) / 0.25 : 1;
        ctx.translate(px, py);
        ctx.rotate(-0.12);
        ctx.font = `800 ${Math.round(fs)}px Anuphan, Sarabun, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tw = ctx.measureText(f.text ?? "").width;
        ctx.fillStyle = "#FFE36B";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        burstShape(ctx, 0, 0, tw * 0.75 + 14, fs * 0.95);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#E0367C";
        ctx.fillText(f.text ?? "", 0, 2);
        ctx.restore();
      }
    }

    // name labels and top-3 badges
    if (labelsRef.current || racingRef.current) {
      const ranked = cs
        .map((c, i) => ({ i, p: c.p, ft: c.finishTime ?? Infinity }))
        .sort((a, b) => (a.ft !== b.ft ? a.ft - b.ft : b.p - a.p));
      const rankOf: Record<number, number> = {};
      ranked.forEach((r, k) => (rankOf[r.i] = k));
      const fs = Math.max(10, Math.min(15, Math.round(s * 0.13)));
      ctx.font = `700 ${fs}px Anuphan, Sarabun, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      for (const i of order) {
        const c = cs[i];
        const { x, y } = pos[i];
        if (y < -s || y > H + s) continue;
        const rank = rankOf[i];
        const showName = labelsRef.current;
        const ly = y - s * 1.02 - (n > 10 ? (i % 2) * fs * 1.5 : 0);
        let left = x;
        if (showName) {
          const label = c.name.length > 14 ? c.name.slice(0, 13) + "…" : c.name;
          const tw = ctx.measureText(label).width + 14;
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(x - tw / 2, ly - fs * 0.85, tw, fs * 1.7, fs * 0.85);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = OUTLINE;
          ctx.fillText(label, x, ly + 1);
          left = x - tw / 2;
        }
        if (racingRef.current || finishOrderRef.current.length) {
          if (rank < 3) {
            const br = fs * 0.85;
            ctx.fillStyle = ["#F2B01E", "#C9D1DE", "#D58A4A"][rank];
            ctx.beginPath();
            ctx.arc(left - br * 0.3, ly, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = OUTLINE;
            ctx.fillText(String(rank + 1), left - br * 0.3, ly + 1);
          }
        }
      }
    }

    // ticker
    const tk = tickerRef.current;
    if (tk && now < tk.until) {
      const fs = Math.max(13, Math.round(H * 0.034));
      ctx.font = `700 ${fs}px Anuphan, Sarabun, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw = ctx.measureText(tk.text).width + fs * 1.6;
      const ty = H - fs * 1.9 - H * 0.045;
      const left = tk.until - now;
      const a = Math.min(1, left / 300);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(15,30,50,.25)";
      ctx.beginPath();
      ctx.roundRect(W / 2 - tw / 2 + 3, ty + 5, tw, fs * 1.9, fs);
      ctx.fill();
      ctx.fillStyle = "#FFE36B";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(W / 2 - tw / 2, ty, tw, fs * 1.9, fs);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.fillText(tk.text, W / 2, ty + fs * 0.98);
      ctx.globalAlpha = 1;
    }
  }

  function burstShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
    const spikes = 12;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 ? 0.78 : 1;
      const x = cx + Math.cos(ang) * rx * r;
      const y = cy + Math.sin(ang) * ry * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function loop(now: number) {
    rafRef.current = requestAnimationFrame(loop);
    const dt = Math.min(50, now - (lastFrameRef.current || now));
    if (racingRef.current) step(now, dt);
    else {
      // keep idle climbers and summit cheers moving
      for (const c of climbersRef.current) if (!c.finished) c.anim += dt * 0.002;
    }
    draw(now);
    lastFrameRef.current = now;
  }

  const finish = useCallback(() => {
    const order = finishOrderRef.current;
    const podiumList: Podium[] = order.slice(0, 3).map((c, i) => ({
      name: c.name,
      color: c.color,
      time: ((c.finishTime ?? 0) / 1000).toFixed(2),
      medal: ["🥇", "🥈", "🥉"][i],
      bg: i === 0 ? "linear-gradient(90deg,#FFF4D6,#FFEAB0)" : "#F1F3F7",
      pulls: c.pulls,
    }));
    winnerIdxRef.current = order[0].idx;
    trackedTimeout(() => {
      stopAmbience();
      tone(392, 0.25, "triangle", 0.1);
      tone(523, 0.25, "triangle", 0.1, undefined, 0.12);
      tone(784, 0.5, "triangle", 0.12, undefined, 0.24);
      setRacing(false);
      setShowResult(true);
      setWinner(order[0].name);
      setWinnerColor(order[0].color);
      setPodium(podiumList);
    }, 1400);
  }, [stopAmbience, tone, trackedTimeout]);

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  const startRace = useCallback(() => {
    if (racingRef.current || countdown !== null || namesRef.current.length < 2) return;
    const context = ac();
    if (context && context.state === "suspended") context.resume();
    rebuild();
    const dur = 9000 + (heightRef.current - 1) * 3200;
    climbersRef.current.forEach((c) => {
      c.base = (1 / dur) * (0.93 + Math.random() * 0.14);
    });
    resultQueuedRef.current = false;
    nextPullRef.current = 0;
    setShowResult(false);
    setWinner("");
    setPodium([]);
    setCountdown("3");
    showCount("3");
    tone(660, 0.18, "square", 0.08);
    const seq = ["2", "1", "ปีน!"];
    let i = 0;
    const tick = () => {
      if (i < seq.length) {
        const val = seq[i++];
        setCountdown(val);
        showCount(val);
        tone(val === "ปีน!" ? 990 : 660, 0.18, "square", 0.08);
        trackedTimeout(tick, 750);
      } else {
        hideCount();
        setCountdown(null);
        racingRef.current = true;
        setRacing(true);
        raceStartRef.current = performance.now();
        startAmbience();
      }
    };
    trackedTimeout(tick, 750);
  }, [countdown, ac, rebuild, tone, showCount, hideCount, startAmbience, trackedTimeout]);

  useEffect(() => {
    mountedRef.current = true;
    if (!climbersRef.current.length) makeClimbers();
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      mountedRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAmbience();
      if (importTimerRef.current) clearTimeout(importTimerRef.current);
      clearAllTrackedTimeouts();
      setTimeout(() => {
        if (acRef.current) {
          acRef.current.close().catch(() => {});
          acRef.current = null;
        }
      }, 450);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const raceAgain = useCallback(() => {
    setShowResult(false);
    trackedTimeout(startRace, 280);
  }, [startRace, trackedTimeout]);

  const removeAndRace = useCallback(() => {
    const idx = winnerIdxRef.current;
    const next = namesRef.current.filter((_, i) => i !== idx);
    namesRef.current = next;
    setNames(next);
    setShowResult(false);
    trackedTimeout(startRace, 340);
  }, [startRace, trackedTimeout]);

  const closeResult = useCallback(() => {
    if (removeWinner && winnerIdxRef.current >= 0) {
      const idx = winnerIdxRef.current;
      setNames((cur) => cur.filter((_, i) => i !== idx));
    }
    setShowResult(false);
  }, [removeWinner]);

  const addName = useCallback(() => {
    const v = newName.trim();
    if (!v) return;
    setNames((cur) => [...cur, v]);
    setNewName("");
  }, [newName]);

  const removeName = useCallback((i: number) => {
    setNames((cur) => cur.filter((_, idx) => idx !== i));
  }, []);

  const clearAll = useCallback(() => {
    setNames([]);
    setShowResult(false);
    setWinner("");
  }, []);

  const shuffle = useCallback(() => {
    setNames((cur) => {
      const a = [...cur];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    });
  }, []);

  const flash = useCallback((msg: string) => {
    setImportMsg(msg);
    if (importTimerRef.current) clearTimeout(importTimerRef.current);
    importTimerRef.current = setTimeout(() => setImportMsg(""), 2600);
  }, []);

  const applyClassroomRoster = useCallback(
    (roster: { name: string; studentNames: string[] }) => {
      if (roster.studentNames.length) {
        setNames(roster.studentNames);
        setShowResult(false);
        flash(`ใช้ห้อง ${roster.name} · ${roster.studentNames.length} คน`);
        tone(660, 0.14, "sine", 0.06);
      }
    },
    [flash, tone],
  );

  const toggleBulk = useCallback(() => {
    setPanelMode((m) => {
      if (m !== "bulk") setBulkText(namesRef.current.join("\n"));
      return m === "bulk" ? "single" : "bulk";
    });
  }, []);

  const applyBulk = useCallback(() => {
    const list = bulkText
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    setNames(list);
    setPanelMode("single");
  }, [bulkText]);

  const toggleRoll = useCallback(() => {
    setPanelMode((m) => (m === "roll" ? "single" : "roll"));
  }, []);

  const applyRoll = useCallback(() => {
    const roster = buildRollNumbers(Number(rollFrom), Number(rollTo));
    setNames(roster);
    setShowResult(false);
    setPanelMode("single");
    flash(`ใช้เลขที่ ${roster[0]}-${roster[roster.length - 1]} · ${roster.length} คน`);
    tone(660, 0.14, "sine", 0.06);
  }, [flash, tone, rollFrom, rollTo]);

  const {
    isFull: isFullscreen,
    fullscreenClassName,
    toggle: toggleFull,
  } = useToolFullscreen(frameRef, "duck-race-fs");

  const busy = racing || countdown !== null;
  useReportRaceBusy(busy);
  const disabled = busy || names.length < 2;
  const rollPreview = buildRollNumbers(Number(rollFrom), Number(rollTo));
  const startLabel =
    countdown !== null ? countdown : racing ? "กำลังปีน…" : "🧗 เริ่มปีนเขา!";

  const linkBtn =
    "cursor-pointer border-none bg-transparent p-0 text-xs font-normal text-primary md:text-[12.5px]";
  const inputCls =
    "min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-2.5 py-2.5 font-sans text-[13.5px] outline-none focus:border-primary md:text-sm";
  const applyBtn =
    "mt-2 w-full whitespace-nowrap rounded-[10px] border-none bg-primary px-2 py-2.5 font-sans text-[13.5px] font-semibold text-white hover:bg-primary-hover md:mt-[9px] md:text-sm";

  return (
    <div ref={frameRef} className={`duck-race-shell ${fullscreenClassName}`}>
      <div className="duck-race-toolbar">
        <div>
          <span className="duck-race-eyebrow">MOUNTAIN CLIMB</span>
          <strong>แข่งปีนเขา 16:9</strong>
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
          <button
            type="button"
            onClick={toggleSound}
            className="duck-race-iconbtn"
            aria-label="เปิด/ปิดเสียง"
          >
            {soundOn ? "🔊" : "🔇"}
          </button>
          <button
            type="button"
            onClick={toggleFull}
            className="duck-race-toolbtn"
            aria-label="เต็มจอ"
          >
            ⛶ <span>{isFullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"}</span>
          </button>
        </div>
      </div>

      <div className="duck-race-stage">
        <div
          ref={vpRef}
          onClick={startRace}
          className="relative aspect-video w-full cursor-pointer overflow-hidden bg-[#8fc4e8]"
        >
          <canvas
            ref={canvasRef}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            aria-label="สนามแข่งปีนเขา"
          />
          <div
            ref={countRef}
            style={{
              position: "absolute",
              inset: 0,
              display: "none",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(74,70,214,.4)",
              zIndex: 8,
            }}
          >
            <span
              ref={countNumRef}
              className="font-anuphan text-[110px] font-bold leading-none text-white [text-shadow:0_8px_30px_rgba(0,0,0,.35)] md:text-[150px]"
            >
              3
            </span>
          </div>
        </div>
      </div>

      <div className="duck-race-controls">
        <div className="duck-race-primary">
          <button
            type="button"
            onClick={startRace}
            disabled={disabled}
            className="mb-4 w-full rounded-[13px] border-none px-[15px] py-[15px] font-sans text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(20,183,154,.5)] hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed md:mb-0 md:rounded-2xl md:py-[17px] md:text-lg"
            style={{ background: disabled ? "#9DB3AE" : "#14B79A" }}
          >
            {startLabel}
          </button>
          <p className="mx-0.5 mb-0 mt-4 hidden text-xs leading-relaxed text-ink-faint md:block">
            ทุกคนเริ่มจากตีนเขาพร้อมกัน ระหว่างทางใครตามหลังอยู่ใกล้ ๆ
            อาจเอื้อมไปดึงขาคนข้างหน้าแล้วปีนแซงขึ้นไป
            ใครถึงยอดเขาก่อนคือผู้ชนะ ทุกคนมีโอกาสเท่ากัน ·
            ใช้ผ่านเว็บได้เลย ไม่ต้องติดตั้ง
          </p>
        </div>

        <div className={showSettings ? "block" : "hidden"}>
          <div className="rounded-2xl border border-border bg-surface-light p-[15px] md:rounded-[18px] md:p-5">
            <div className="mb-4 rounded-xl border border-[#dce2ff] bg-white p-3">
              <span className="text-sm font-bold">ตัวเลือกเกม</span>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="duck-race-toggle col-span-2">
                  <input
                    type="checkbox"
                    checked={pullsOn}
                    onChange={(e) => setPullsOn(e.target.checked)}
                  />{" "}
                  🤜 ดึงขาแซงกัน
                </label>
                <label className="duck-race-toggle">
                  <input
                    type="checkbox"
                    checked={showLabels}
                    onChange={(e) => setShowLabels(e.target.checked)}
                  />{" "}
                  ป้ายชื่อ
                </label>
                <label className="duck-race-toggle">
                  <input
                    type="checkbox"
                    checked={effectsOn}
                    onChange={(e) => setEffectsOn(e.target.checked)}
                  />{" "}
                  เอฟเฟกต์
                </label>
              </div>
            </div>
            <div className="mb-3 flex items-center gap-[11px] border-b border-border pb-3 md:mb-[15px] md:gap-3 md:pb-[15px]">
              <span className="whitespace-nowrap text-[13px] font-semibold md:text-[13.5px]">
                ความสูงภูเขา
              </span>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={height}
                onChange={(e) => setHeight(parseInt(e.target.value, 10) || 3)}
                className="min-w-0 flex-1 cursor-pointer accent-primary"
              />
              <span className="min-w-[70px] whitespace-nowrap text-right text-xs font-semibold text-primary md:text-[12.5px]">
                {HEIGHT_LABELS[height - 1]}
              </span>
            </div>

            <div className="mb-[11px] flex items-center justify-between md:mb-[13px]">
              <span className="text-sm font-bold md:text-[15px]">
                นักปีนเขา ({names.length})
              </span>
              <div className="flex flex-wrap justify-end gap-x-2.5 gap-y-1 md:gap-x-3">
                <ClassroomRosterPicker onSelect={applyClassroomRoster} className={linkBtn} />
                <button type="button" onClick={toggleRoll} className={linkBtn}>
                  {panelMode === "roll" ? "🔢 กลับไปทีละชื่อ" : "🔢 สุ่มเลขที่"}
                </button>
                <button type="button" onClick={shuffle} className={linkBtn}>
                  🔀 สลับตำแหน่ง
                </button>
                <button type="button" onClick={toggleBulk} className={linkBtn}>
                  {panelMode === "bulk" ? "✎ กลับไปทีละชื่อ" : "✎ วางหลายชื่อ"}
                </button>
              </div>
            </div>

            {importMsg && (
              <div className="mb-[11px] rounded-lg bg-success-bg px-2.5 py-[7px] text-[11.5px] text-success md:mb-[13px] md:text-xs">
                {importMsg}
              </div>
            )}

            {panelMode === "roll" ? (
              <div>
                <div className="mb-2 text-[11.5px] leading-[1.6] text-ink-secondary md:text-xs">
                  ใส่เลขที่แรกถึงเลขที่สุดท้ายของห้อง ระบบจะสร้างนักปีนให้ครบทุกเลขที่
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="flex-none text-[12.5px] text-ink-secondary">จาก</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={ROLL_MIN}
                      max={ROLL_MAX}
                      value={rollFrom}
                      onChange={(e) => setRollFrom(e.target.value)}
                      onBlur={() => setRollFrom(String(clampRoll(Number(rollFrom))))}
                      aria-label="เลขที่แรก"
                      className={inputCls}
                    />
                  </label>
                  <label className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="flex-none text-[12.5px] text-ink-secondary">ถึง</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={ROLL_MIN}
                      max={ROLL_MAX}
                      value={rollTo}
                      onChange={(e) => setRollTo(e.target.value)}
                      onBlur={() => setRollTo(String(clampRoll(Number(rollTo))))}
                      aria-label="เลขที่สุดท้าย"
                      className={inputCls}
                    />
                  </label>
                </div>
                <button type="button" onClick={applyRoll} className={applyBtn}>
                  ใช้เลขที่ {rollPreview[0]}-{rollPreview[rollPreview.length - 1]} (
                  {rollPreview.length} คน)
                </button>
              </div>
            ) : panelMode === "bulk" ? (
              <div>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="วางรายชื่อ ทีละบรรทัด…"
                  className="h-[120px] w-full resize-y rounded-[10px] border-[1.5px] border-[#D3D8E1] bg-white px-3 py-2.5 font-sans text-[13px] outline-none focus:border-primary md:h-[150px] md:text-[13.5px]"
                />
                <button type="button" onClick={applyBulk} className={applyBtn}>
                  ใช้รายชื่อนี้
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-3 flex gap-2 md:mb-3.5">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addName();
                    }}
                    placeholder="เพิ่มชื่อ… แล้วกด Enter"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={addName}
                    className="flex-none whitespace-nowrap rounded-[10px] border-none bg-primary px-[15px] py-2.5 font-sans text-[13.5px] font-semibold text-white hover:bg-primary-hover md:px-[18px] md:text-sm"
                  >
                    เพิ่ม
                  </button>
                </div>
                <div className="flex max-h-[230px] flex-wrap gap-[7px] overflow-y-auto md:gap-2">
                  {names.map((nm, i) => (
                    <span
                      key={`${nm}-${i}`}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill border border-border bg-white py-1 pl-1.5 pr-2 text-xs font-medium md:pl-2 md:pr-[9px] md:text-[13px]"
                    >
                      <span
                        aria-hidden
                        className="inline-block h-3.5 w-3.5 flex-none rounded-full"
                        style={{ background: colorOf(i) }}
                      />
                      {nm}
                      <button
                        type="button"
                        onClick={() => removeName(i)}
                        aria-label={`ลบ ${nm}`}
                        className="cursor-pointer border-none bg-transparent p-0 text-sm leading-none text-ink-faint hover:text-error-strong md:text-[15px]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-[14px] flex items-center justify-between border-t border-border pt-3 md:mt-4">
              <label className="flex cursor-pointer items-center gap-[9px] text-xs text-ink-secondary md:gap-2.5 md:text-[13.5px]">
                <input
                  type="checkbox"
                  checked={removeWinner}
                  onChange={(e) => setRemoveWinner(e.target.checked)}
                  className="h-[17px] w-[17px] cursor-pointer accent-primary"
                />
                เอาคนชนะออกจากรอบหน้า
              </label>
              <button
                type="button"
                onClick={clearAll}
                className="cursor-pointer border-none bg-transparent p-0 text-xs text-error-strong md:text-[12.5px]"
              >
                ล้างทั้งหมด
              </button>
            </div>
          </div>
        </div>
      </div>

      {showResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(26,29,38,.55)] p-6 backdrop-blur-sm">
          <div className="w-full max-w-[460px] rounded-[22px] bg-white p-[24px_20px] text-center shadow-[0_30px_60px_-20px_rgba(0,0,0,.4)] md:rounded-3xl md:p-[32px_30px]">
            <div className="mb-1 text-[42px] leading-none md:text-[54px]">🏔️</div>
            <div className="mb-1.5 text-[13px] font-semibold text-success md:mb-2 md:text-sm">
              ถึงยอดเขาคนแรกคือ…
            </div>
            <div
              className="mb-4 break-words text-[28px] font-bold leading-tight md:mb-[22px] md:text-[38px]"
              style={{ color: shade(winnerColor, -0.25) }}
            >
              {winner}
            </div>
            <div className="mb-[18px] flex flex-col gap-1.5 md:mb-6 md:gap-2">
              {podium.map((r, i) => (
                <div
                  key={`${r.name}-${i}`}
                  className="flex items-center gap-2.5 rounded-xl px-[11px] py-[7px] md:gap-3.5 md:rounded-2xl md:px-3.5 md:py-2.5"
                  style={{ background: r.bg }}
                >
                  <span className="w-6 text-center text-[17px] md:w-[30px] md:text-[22px]">
                    {r.medal}
                  </span>
                  <span
                    aria-hidden
                    className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-base md:h-10 md:w-10 md:text-xl"
                    style={{ background: r.color }}
                  >
                    🧗
                  </span>
                  <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-left text-[13.5px] font-semibold md:text-[15px]">
                    {r.name}
                    {r.pulls > 0 && (
                      <span className="ml-1.5 text-[11px] font-medium text-ink-faint md:text-xs">
                        ดึงแซง {r.pulls} ครั้ง
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs text-ink-muted md:text-[13px]">
                    {r.time} วิ
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-[9px] md:gap-2.5">
              <button
                type="button"
                onClick={raceAgain}
                className="rounded-xl border-none bg-accent py-[13px] font-sans text-[15px] font-bold text-white hover:brightness-105 md:rounded-[13px] md:py-3.5 md:text-base"
              >
                🧗 ปีนอีกรอบ
              </button>
              <button
                type="button"
                onClick={removeAndRace}
                className="whitespace-nowrap rounded-xl border border-[#D3D8E1] bg-white py-3 font-sans text-sm font-semibold text-ink hover:bg-surface-light md:rounded-[13px] md:py-[13px] md:text-[15px]"
              >
                เอาคนนี้ออก แล้วแข่งต่อ
              </button>
              <button
                type="button"
                onClick={closeResult}
                className="rounded-[10px] border-none bg-transparent py-2 font-sans text-[13.5px] font-medium text-ink-faint md:py-[9px] md:text-sm"
              >
                ปิด
              </button>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 border-t border-border pt-3 text-[12px] md:mt-2 md:text-[13px]">
              <span className="text-ink-faint">ทำต่อ:</span>
              {WINNER_NEXT.map((nx) => (
                <Link
                  key={nx.href}
                  href={inApp ? nx.appHref : nx.href}
                  className="rounded-pill border border-border px-2.5 py-1 font-semibold text-ink-secondary no-underline hover:border-primary/40 hover:text-primary"
                >
                  {nx.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
