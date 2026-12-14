/*
 * What hangs on the balloon board: which item hides in which balloon, what
 * colour each balloon is, and where it sits. Pure so it can be tested
 * without a WebGL context; the 3D scene only draws what this decides.
 */

export const MIN_BALLOONS = 4;
export const MAX_BALLOONS = 40;

/** A star at the start of a line marks the big prize: it goes in a gold balloon. */
export const GOLD_MARK = "⭐";

/** Candy colours that read on the warm plywood board and under tungsten light. */
export const BALLOON_COLORS = [
  "#FF3B4E", // cherry
  "#FFC21A", // lemon
  "#22C7A9", // mint
  "#3F7BFF", // sky
  "#FF6FB5", // bubblegum
  "#FF8A1F", // tangerine
  "#8F5BFF", // grape
  "#4CC94F", // apple
];
export const GOLD_COLOR = "#FFC83A";

export const DEFAULT_PRIZES = [
  `${GOLD_MARK} รางวัลใหญ่`,
  "ขนม 1 ชิ้น",
  "สติกเกอร์ 1 แผ่น",
  "ได้ปาอีกรอบ",
  "ลูกอม 2 เม็ด",
  "ดินสอสี 1 แท่ง",
  "ยางลบน่ารัก",
  "ได้เป็นหัวหน้าแถววันนี้",
  "เลือกเพลงฟังตอนพัก",
  "ขนม 1 ชิ้น",
  "สติกเกอร์ 1 แผ่น",
  "ปรบมือให้ 1 รอบ",
];

export type Item = { text: string; gold: boolean };

export type Balloon = {
  item: Item;
  color: string;
  /** Centre on the board, in world units (x right, y up). */
  x: number;
  y: number;
  /** Phase for the idle bob, so neighbours do not move in lockstep. */
  phase: number;
};

/** One item per non-empty line; a leading ⭐ makes it the gold balloon. */
export function parseItems(text: string): Item[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const gold = line.startsWith(GOLD_MARK);
      const clean = gold ? line.slice(GOLD_MARK.length).trim() : line;
      return { text: clean || line, gold };
    });
}

export type Layout = { cols: number; rows: number; radius: number; slots: { x: number; y: number }[] };

/**
 * Staggered rows (every other row shifted half a step) like balloons pinned
 * to a fair board. Picks the column count that gives the biggest balloons
 * for `n` on a board of the given size, then centres the rows.
 */
export function layoutBoard(n: number, width: number, height: number, centerY: number): Layout {
  const count = Math.max(1, n);
  let best: Layout | null = null;
  for (let cols = 2; cols <= 10; cols++) {
    const rows = Math.ceil(count / cols);
    // Staggered rows need half a step of spare width when there are two or more.
    const stepX = width / (cols + (rows > 1 ? 0.5 : 0));
    const stepY = height / rows;
    // A balloon is taller than wide (about 1.2×), so its height limits the row.
    const radius = Math.min(stepX / 2, stepY / 2 / 1.2) * 0.86;
    if (!best || radius > best.radius + 1e-9) best = { cols, rows, radius, slots: [] };
  }
  const { cols, rows } = best!;
  const stepX = width / (cols + (rows > 1 ? 0.5 : 0));
  const stepY = height / rows;
  const slots: { x: number; y: number }[] = [];
  for (let r = 0; r < rows && slots.length < count; r++) {
    const left = count - slots.length;
    const inRow = Math.min(cols, left);
    const shift = rows > 1 && r % 2 === 1 ? stepX / 2 : 0;
    // A short last row is centred rather than left-hanging.
    const rowWidth = (inRow - 1) * stepX;
    const startX = inRow < cols ? -rowWidth / 2 : -((cols - 1) * stepX) / 2 - (rows > 1 ? stepX / 4 : 0) + shift;
    const y = centerY + ((rows - 1) / 2 - r) * stepY;
    for (let c = 0; c < inRow; c++) slots.push({ x: startX + c * stepX, y });
  }
  return { ...best!, slots };
}

export function shuffle<T>(list: T[], rng: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Hide the items in balloons at random. Colours are dealt in order across
 * the board so neighbours never share one, and gold is kept for ⭐ items so
 * the gold balloon is always worth aiming for.
 */
export function buildBoard(
  items: Item[],
  width: number,
  height: number,
  centerY: number,
  rng: () => number = Math.random,
): { balloons: Balloon[]; radius: number } {
  const picked = items.slice(0, MAX_BALLOONS);
  const layout = layoutBoard(picked.length, width, height, centerY);
  const order = shuffle(picked, rng);
  const offset = Math.floor(rng() * BALLOON_COLORS.length);
  const balloons = order.map((item, i) => ({
    item,
    color: item.gold ? GOLD_COLOR : BALLOON_COLORS[(i + offset) % BALLOON_COLORS.length],
    x: layout.slots[i].x,
    y: layout.slots[i].y,
    phase: rng() * Math.PI * 2,
  }));
  return { balloons, radius: layout.radius };
}

export function rollNumberItems(from: number, to: number): Item[] {
  const a = Math.min(from, to);
  const b = Math.min(Math.max(from, to), a + MAX_BALLOONS - 1);
  const out: Item[] = [];
  for (let n = a; n <= b; n++) out.push({ text: `เลขที่ ${n}`, gold: false });
  return out;
}
