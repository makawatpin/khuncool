/**
 * What the browsers remember about a live room. A phone keeps who it is, so
 * a reload or a dead battery does not lose the score. The teacher's browser
 * keeps the students' names, which are stored nowhere else.
 */
export type LiveIdentity = { code: string; playerId: string; token: string; name: string };

const PLAYER_KEY = "khuncool.live.player.";
const NAMES_KEY = "khuncool.live.names.";

function read(key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Storage can be full or blocked (private windows); the game goes on without it.
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function loadIdentity(code: string): LiveIdentity | null {
  const v = read(PLAYER_KEY + code);
  if (!v || typeof v.playerId !== "string" || typeof v.token !== "string" || typeof v.name !== "string") return null;
  return { code, playerId: v.playerId, token: v.token, name: v.name };
}
export function saveIdentity(value: LiveIdentity): void {
  write(PLAYER_KEY + value.code, value);
}
export function clearIdentity(code: string): void {
  remove(PLAYER_KEY + code);
}

export function loadNames(roomId: string): Record<string, string> {
  const names: Record<string, string> = {};
  for (const [id, name] of Object.entries(read(NAMES_KEY + roomId) ?? {})) if (typeof name === "string") names[id] = name;
  return names;
}
export function saveName(roomId: string, playerId: string, name: string): void {
  write(NAMES_KEY + roomId, { ...loadNames(roomId), [playerId]: name });
}
/** Forgets every room's names except `keepRoomId`'s. */
export function pruneNames(keepRoomId: string | null): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) if (key?.startsWith(NAMES_KEY) && key !== NAMES_KEY + keepRoomId) remove(key);
  } catch {}
}
