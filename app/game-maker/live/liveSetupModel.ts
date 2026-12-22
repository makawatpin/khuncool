/** The choices on the "เล่นสด" setup screen, and names for the teacher's screen. Pure. */
import { COUNT_LIMITS, type LiveGame } from "@/lib/live/types";
import type { HostPlayer, HostView } from "@/lib/live/views";

export function clampCount(game: LiveGame, value: number, itemCount: number): number {
  const { min, max } = COUNT_LIMITS[game];
  return Math.max(min, Math.min(value, max, itemCount));
}

export function defaultCount(game: LiveGame, itemCount: number): number {
  return clampCount(game, COUNT_LIMITS[game].start, itemCount);
}

const SHORTCUTS: Record<LiveGame, number[]> = { quiz: [5, 10, 15], matching: [4, 8, 12] };

export function countPresets(game: LiveGame, itemCount: number): { label: string; value: number }[] {
  const most = clampCount(game, itemCount, itemCount);
  return [
    ...SHORTCUTS[game].filter((n) => n < most).map((n) => ({ label: String(n), value: n })),
    { label: most < itemCount ? "สูงสุด" : "ทั้งหมด", value: most },
  ];
}

/** Two students called ฟ้า become "ฟ้า" and "ฟ้า 2"; no name yet means "ผู้เล่น 7". */
export function displayNames(players: readonly HostPlayer[], names: Record<string, string>): Map<string, string> {
  const taken = new Set(Object.values(names));
  const given = new Set<string>();
  const out = new Map<string, string>();
  for (const p of [...players].sort((x, y) => x.seat - y.seat)) {
    const base = names[p.id] ?? `ผู้เล่น ${p.seat}`;
    let name = base;
    for (let n = 2; given.has(name) || (name !== base && taken.has(name)); n++) name = `${base} ${n}`;
    given.add(name);
    out.set(p.id, name);
  }
  return out;
}

/** The whole class in a race. Someone who left counts only when they found something. */
export function raceTotals(room: Pick<HostView, "players" | "matching">) {
  const pairs = room.matching?.totalPairs ?? 0;
  const taking = room.players.filter((p) => p.online || p.progress > 0);
  return {
    found: taking.reduce((sum, p) => sum + p.progress, 0),
    total: taking.length * pairs,
    done: taking.filter((p) => pairs > 0 && p.progress >= pairs).length,
    playing: taking.length,
  };
}

/** Who may be named as leading: only with points, and never more than the better half of the room. */
export function topPlayers(players: readonly HostPlayer[], count: number): HostPlayer[] {
  return [...players]
    .sort((x, y) => x.rank - y.rank || x.seat - y.seat)
    .slice(0, Math.min(count, Math.ceil(players.length / 2)))
    .filter((p) => p.score > 0);
}
