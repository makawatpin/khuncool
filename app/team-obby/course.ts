/*
 * The obstacle course: pure data, no three.js. A course is a row of blocks
 * running along +x (the game is played side-on, like a platformer seen in
 * 3D), split into segments by checkpoint pads. A team that answers right
 * gets one go at the next segment; reaching the next pad moves the team on.
 *
 * Every number here is checked against the jump in physics.ts: a gap or a
 * step the generator makes is always one a child can clear.
 */

export type Difficulty = "easy" | "normal" | "hard";

export type Move = { axis: "x" | "y"; amp: number; period: number; phase: number };

export type Plat = {
  id: number;
  kind: "solid" | "moving" | "bounce" | "pad" | "finish";
  /** Rest position: left edge, right edge and top surface. */
  x0: number;
  x1: number;
  top: number;
  /** Solid blocks reach down to the water; moving ones are thin slabs. */
  bottom: number;
  move?: Move;
  /** Index into the scene's palette, so neighbours differ. */
  tint: number;
};

export type Course = {
  plats: Plat[];
  /** Checkpoint pads in order: pads[0] is the start, pads[segments] the finish. */
  pads: Plat[];
  segments: number;
  difficulty: Difficulty;
  length: number;
};

export type PlatBox = { x0: number; x1: number; top: number; bottom: number };

const WATER = -30;
const SLAB = 0.55;
export const PAD_WIDTH = 3.4;

type Tuning = {
  gap: [number, number];
  step: number;
  width: [number, number];
  pillar: [number, number];
  amp: number;
  period: number;
  /** Space left at each end when a moving platform swings fully across. */
  edge: number;
};

const TUNING: Record<Difficulty, Tuning> = {
  easy: { gap: [1.1, 1.8], step: 0.6, width: [2.2, 3.0], pillar: [1.7, 2.2], amp: 1.0, period: 3.6, edge: 0.7 },
  normal: { gap: [1.5, 2.4], step: 0.9, width: [1.6, 2.3], pillar: [1.3, 1.7], amp: 1.5, period: 3.0, edge: 1.0 },
  hard: { gap: [2.0, 2.9], step: 1.1, width: [1.2, 1.7], pillar: [1.0, 1.3], amp: 2.0, period: 2.4, edge: 1.3 },
};

export const SEGMENT_CHOICES = [
  { id: 5, label: "สั้น", hint: "5 ด่าน ประมาณ 15 นาที" },
  { id: 8, label: "กลาง", hint: "8 ด่าน ประมาณ 25 นาที" },
  { id: 12, label: "ยาว", hint: "12 ด่าน เล่นได้ทั้งคาบ" },
] as const;

/** Small fast PRNG so the same seed builds the same course. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pattern = "hops" | "stairs" | "pillars" | "mover" | "lift" | "bounce";

const PATTERNS: Record<Difficulty, Pattern[]> = {
  easy: ["hops", "stairs", "pillars", "mover", "bounce"],
  normal: ["hops", "stairs", "pillars", "mover", "lift", "bounce"],
  hard: ["hops", "stairs", "pillars", "mover", "lift", "bounce"],
};

const MIN_Y = 0;
const MAX_Y = 4.5;

export function buildCourse(segments: number, difficulty: Difficulty, seed: number): Course {
  const rnd = seeded(seed);
  const T = TUNING[difficulty];
  const range = (r: [number, number]) => r[0] + rnd() * (r[1] - r[0]);
  const plats: Plat[] = [];
  const pads: Plat[] = [];
  let tint = 0;
  const add = (p: Omit<Plat, "id" | "tint" | "bottom"> & { bottom?: number }) => {
    const plat: Plat = { ...p, id: plats.length, tint: tint++ % 6, bottom: p.bottom ?? WATER };
    plats.push(plat);
    return plat;
  };
  const clampY = (y: number) => Math.max(MIN_Y, Math.min(MAX_Y, y));

  let x = 0;
  let y = 0;

  const pad = (kind: "pad" | "finish", width: number) => {
    const p = add({ kind, x0: x, x1: x + width, top: y });
    pads.push(p);
    x += width;
  };

  const builders: Record<Pattern, () => void> = {
    hops() {
      for (let i = 0; i < 3; i++) {
        x += range(T.gap);
        y = clampY(y + (rnd() * 2 - 1) * T.step);
        const w = range(T.width);
        add({ kind: "solid", x0: x, x1: x + w, top: y });
        x += w;
      }
    },
    stairs() {
      x += range(T.gap) * 0.8;
      const up = y + T.step * 3 <= MAX_Y || y < 1.5;
      for (let i = 0; i < 3; i++) {
        y = clampY(y + (up ? T.step : -T.step));
        const w = 1.9;
        add({ kind: "solid", x0: x, x1: x + w, top: y });
        x += w;
      }
    },
    pillars() {
      for (let i = 0; i < 3; i++) {
        x += range(T.gap) * 0.85;
        y = clampY(y + (rnd() * 2 - 1) * T.step * 1.2);
        const w = range(T.pillar);
        add({ kind: "solid", x0: x, x1: x + w, top: y });
        x += w;
      }
    },
    mover() {
      const w = 2.3;
      const gap = 2 * (T.amp + w / 2 + T.edge);
      add({
        kind: "moving",
        x0: x + gap / 2 - w / 2,
        x1: x + gap / 2 + w / 2,
        top: y,
        bottom: y - SLAB,
        move: { axis: "x", amp: T.amp, period: T.period, phase: rnd() * Math.PI * 2 },
      });
      x += gap;
      const land = 2.6;
      add({ kind: "solid", x0: x, x1: x + land, top: y });
      x += land;
    },
    lift() {
      // A lift rides from floor height up; the ledge sits a jump above its top.
      x += 0.9;
      const w = 2.2;
      const amp = 1.3;
      const mid = y + amp;
      add({
        kind: "moving",
        x0: x,
        x1: x + w,
        top: mid,
        bottom: mid - SLAB,
        move: { axis: "y", amp, period: T.period + 0.6, phase: rnd() * Math.PI * 2 },
      });
      x += w + 0.9;
      y = y + amp * 2 + 1.0;
      const ledge = 2.8;
      add({ kind: "solid", x0: x, x1: x + ledge, top: y });
      x += ledge;
      // and a hop back down
      x += range(T.gap) * 0.7;
      y = clampY(y - 2);
      const w2 = range(T.width);
      add({ kind: "solid", x0: x, x1: x + w2, top: y });
      x += w2;
    },
    bounce() {
      x += range(T.gap) * 0.7;
      const pw = 1.6;
      add({ kind: "bounce", x0: x, x1: x + pw, top: y });
      x += pw + 0.4;
      // A wall too tall to jump; only the bounce pad gets you on top.
      y = y + 3.4;
      const ledge = 3.0;
      add({ kind: "solid", x0: x, x1: x + ledge, top: y });
      x += ledge;
      x += range(T.gap) * 0.7;
      y = clampY(y - 2.6);
      const w2 = range(T.width) + 0.6;
      add({ kind: "solid", x0: x, x1: x + w2, top: y });
      x += w2;
    },
  };

  const pool = PATTERNS[difficulty];
  let last: Pattern | null = null;
  const pick = (allowed: Pattern[]) => {
    const options = allowed.filter((p) => p !== last);
    const p = options[Math.floor(rnd() * options.length)];
    last = p;
    return p;
  };

  pad("pad", PAD_WIDTH + 1.2);
  for (let s = 0; s < segments; s++) {
    const first = s === 0;
    const count = difficulty === "easy" || first ? 1 : 2;
    for (let k = 0; k < count; k++) builders[pick(first ? ["hops"] : pool)]();
    x += range(T.gap) * 0.8;
    y = clampY(y);
    if (s === segments - 1) pad("finish", 7);
    else pad("pad", PAD_WIDTH);
  }

  return { plats, pads, segments, difficulty, length: x };
}

/** Where a platform is at time `t` seconds. */
export function platAt(p: Plat, t: number): PlatBox {
  if (!p.move) return { x0: p.x0, x1: p.x1, top: p.top, bottom: p.bottom };
  const o = p.move.amp * Math.sin((t / p.move.period) * Math.PI * 2 + p.move.phase);
  if (p.move.axis === "x") return { x0: p.x0 + o, x1: p.x1 + o, top: p.top, bottom: p.bottom };
  return { x0: p.x0, x1: p.x1, top: p.top + o, bottom: p.bottom + o };
}

/** Spawn spot for a team standing on checkpoint `seg`, spread across the pad. */
export function spawnX(course: Course, seg: number, lane = 0, lanes = 1): number {
  const p = course.pads[Math.max(0, Math.min(seg, course.pads.length - 1))];
  const w = p.x1 - p.x0;
  const usable = Math.min(w - 1, 2.6);
  const start = p.x0 + (w - usable) / 2;
  return lanes <= 1 ? start + usable / 2 : start + (usable * (lane + 0.5)) / lanes;
}
