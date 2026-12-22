/** How often a screen asks for the room itself, in milliseconds. */
export function pollEvery({ live, trouble }: { live: boolean; trouble: boolean }): number {
  return live && !trouble ? 20_000 : 3000;
}

type Picture = { version: number; serverNow: number };

/** Replies can overtake each other. The room's version decides; the clock only settles a tie. */
export function isOlder(next: Picture, shown: Picture): boolean {
  return next.version !== shown.version ? next.version < shown.version : next.serverNow < shown.serverNow;
}
