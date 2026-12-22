import { loadActiveRosterNames } from "./storage";

/**
 * Where the name tools keep the list they are working with. Each remembers
 * its own, so a teacher can drop an absent student from the wheel without
 * touching the class.
 */
export const TOOL_NAMES_KEYS = {
  duckRace: "khuncool.duckrace.names",
  wheel: "khuncool.wheel.names",
  mountainClimb: "khuncool.climb.names",
  groupMaker: "khuncool.groupmaker.names",
} as const;

const sameList = (a: readonly unknown[], b: readonly string[]) =>
  a.length === b.length && a.every((name, i) => name === b[i]);

/**
 * The list a tool opens with: its own last list, else the active class, else
 * the sample. The tools also save the untouched sample, so a stored sample
 * does not count as a list of its own; it would hide the teacher's class.
 */
export function loadToolNames(key: string, sample: readonly string[]): string[] {
  if (typeof window === "undefined") return [...sample];
  try {
    const own = JSON.parse(window.localStorage.getItem(key) || "null");
    if (Array.isArray(own) && own.length && !sameList(own, sample)) return own;
  } catch {
    /* ignore */
  }
  const roster = loadActiveRosterNames();
  return roster.length ? roster : [...sample];
}

/** The teacher chose a class for everything: every name tool opens with it. */
export function setAllToolNames(names: readonly string[]): void {
  if (typeof window === "undefined" || !names.length) return;
  try {
    for (const key of Object.values(TOOL_NAMES_KEYS)) {
      window.localStorage.setItem(key, JSON.stringify(names));
    }
  } catch {
    /* ignore */
  }
}
