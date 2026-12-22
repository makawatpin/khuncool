/** Bubble movement, spawning and touch. Pure: no React, no DOM. Positions are 0..1 of the stage. */
import type { Size, StagePoint } from "../_camera/hands";
import type { Play, Round } from "./rounds";

export type BubbleStatus = "float" | "right" | "wrong";
export type Bubble = {
  id: number;
  text: string;
  x: number;
  y: number;
  /** Upward speed, stage heights per second. */
  speed: number;
  /** Where a pick bubble stops and waits; null keeps rising. */
  stopY: number | null;
  /** How long a hand has been on it, ms. */
  held: number;
  status: BubbleStatus;
  /** Time since it was touched, ms. */
  age: number;
};

export type Speed = "slow" | "normal" | "fast";
export const SPEEDS: Record<Speed, number> = { slow: 0.09, normal: 0.13, fast: 0.18 };

/** Radii as a share of the stage's shorter side; the CSS diameter (27cqmin) matches. */
export const BUBBLE_R = 0.135;
export const HAND_R = 0.03;
/** A sweeping arm must not pop everything on its way: a hand has to stay this long. */
export const HOLD_MS: Record<Play, number> = { collect: 130, pick: 450 };
const POP_MS = 600;
const START_Y = 1.15;
/** Above this a collect bubble is behind the prompt and gone. */
const EXIT_Y = 0.2;
const MAX_LIVE = 5;
const SPAWN_MS = 1300;
const LANES = [0.12, 0.31, 0.5, 0.69, 0.88];
/** Pick: within reach left and right of a student standing in the middle. */
const SLOTS: Record<number, Array<[number, number]>> = {
  2: [[0.27, 0.52], [0.73, 0.52]],
  3: [[0.17, 0.6], [0.5, 0.42], [0.83, 0.6]],
  4: [[0.14, 0.64], [0.36, 0.43], [0.64, 0.43], [0.86, 0.64]],
};

export function touches(b: Bubble, hand: StagePoint, stage: Size): boolean {
  const dx = (b.x - hand.x) * stage.w;
  const dy = (b.y - hand.y) * stage.h;
  return Math.hypot(dx, dy) <= (BUBBLE_R + HAND_R) * Math.min(stage.w, stage.h);
}

/** One frame: move, charge the hold under a hand, drop what left the stage. `hit` holds newly popped ids. */
export function stepBubbles(
  bubbles: Bubble[],
  dt: number,
  hands: StagePoint[],
  stage: Size,
  play: Play,
): { bubbles: Bubble[]; hit: number[] } {
  const hit: number[] = [];
  const out: Bubble[] = [];
  for (const b of bubbles) {
    if (b.status !== "float") {
      const age = b.age + dt;
      if (age < POP_MS) out.push({ ...b, age });
      continue;
    }
    const y = Math.max(b.y - (b.speed * dt) / 1000, b.stopY ?? -1);
    if (b.stopY === null && y < EXIT_Y) continue;
    const moved = { ...b, y };
    const on = hands.some((h) => touches(moved, h, stage));
    // A dropped camera frame only drains the hold, it does not restart it.
    moved.held = on ? b.held + dt : Math.max(0, b.held - 2 * dt);
    if (moved.held >= HOLD_MS[play]) hit.push(b.id);
    out.push(moved);
  }
  return { bubbles: out, hit };
}

const pickOne = <T>(list: T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

export type Spawner = { nextId: number; wait: number };
export const newSpawner = (): Spawner => ({ nextId: 1, wait: 0 });

/** Collect: a steady stream with at least one right word always on its way. */
export function spawnCollect(
  bubbles: Bubble[],
  spawner: Spawner,
  dt: number,
  round: Round,
  speed: Speed,
  rng: () => number,
): { bubbles: Bubble[]; spawner: Spawner } {
  const wait = spawner.wait - dt;
  const idle = { bubbles, spawner: { ...spawner, wait: Math.max(0, wait) } };
  const live = bubbles.filter((b) => b.status === "float");
  if (wait > 0 || live.length >= MAX_LIVE) return idle;

  const lanes = LANES.filter((x) => !bubbles.some((b) => b.x === x && b.y > 0.7));
  const showing = new Set(bubbles.map((b) => b.text));
  const right = round.correct.filter((t) => !showing.has(t));
  const wrong = round.wrong.filter((t) => !showing.has(t));
  const hasRight = live.some((b) => round.correct.includes(b.text));
  const pool = right.length && (!hasRight || !wrong.length || rng() < 0.5) ? right : wrong;
  if (!lanes.length || !pool.length) return idle;

  const bubble: Bubble = {
    id: spawner.nextId,
    text: pickOne(pool, rng),
    x: pickOne(lanes, rng),
    y: START_Y,
    speed: SPEEDS[speed] * (0.85 + rng() * 0.3),
    stopY: null,
    held: 0,
    status: "float",
    age: 0,
  };
  return { bubbles: [...bubbles, bubble], spawner: { nextId: spawner.nextId + 1, wait: SPAWN_MS } };
}

/** Pick: every choice at once, rising to its waiting place. `texts` is already shuffled. */
export function pickBubbles(texts: string[]): Bubble[] {
  const slots = SLOTS[texts.length] ?? SLOTS[4];
  return texts.slice(0, slots.length).map((text, i) => ({
    id: i + 1,
    text,
    x: slots[i][0],
    y: START_Y,
    speed: 0.55,
    stopY: slots[i][1],
    held: 0,
    status: "float",
    age: 0,
  }));
}
