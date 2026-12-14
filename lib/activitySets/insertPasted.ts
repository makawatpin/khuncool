import { MAX_ITEMS, MAX_SIDE_LENGTH } from "./storage";
import type { ActivityItem } from "./types";

const isBlank = (row: ActivityItem) => !row.a.trim() && !row.b.trim();

/**
 * Inserts pasted rows at `index` (or at the end when index < 0), dropping the
 * blank filler rows. Existing rows are never removed to make room: pasted rows
 * past MAX_ITEMS are dropped instead. Pasted sides are cut to MAX_SIDE_LENGTH.
 */
export function insertPasted(
  rows: ActivityItem[],
  index: number,
  pasted: ActivityItem[],
): { rows: ActivityItem[]; added: number; dropped: number } {
  const at = index >= 0 ? index : rows.length;
  const before = rows.slice(0, at).filter((row) => !isBlank(row));
  const after = rows.slice(at).filter((row) => !isBlank(row));
  const room = Math.max(0, MAX_ITEMS - before.length - after.length);
  const fit = pasted
    .slice(0, room)
    .map((row) => ({ ...row, a: row.a.slice(0, MAX_SIDE_LENGTH), b: row.b.slice(0, MAX_SIDE_LENGTH) }));
  return { rows: [...before, ...fit, ...after], added: fit.length, dropped: pasted.length - fit.length };
}
