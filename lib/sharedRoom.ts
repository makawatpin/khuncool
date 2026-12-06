import { SYNCED_LOCAL_KEYS } from "@/lib/cloudSyncPolicy";

/*
 * One room for every class record. Attendance, toothbrushing, milk and
 * savings each keep a `room` field in their own saved state (and their own
 * cloud slot); typing a room in one of them writes it into the others too,
 * and a record opened for the first time starts with the room already used.
 *
 * A record that is changed this way is marked as holding unsynced changes,
 * the same flag a signed-out edit sets, so it goes up to the account the
 * next time that record is opened while signed in.
 */

export const ROOM_RECORDS = ["attendance", "toothbrushing", "milk", "savings"] as const;
export type RoomRecord = (typeof ROOM_RECORDS)[number];

type Store = Pick<Storage, "getItem" | "setItem">;

function read(store: Store, key: RoomRecord): Record<string, unknown> | null {
  try {
    const raw = store.getItem(SYNCED_LOCAL_KEYS[key]);
    const d = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" && !Array.isArray(d) ? d : null;
  } catch {
    return null;
  }
}

/** Writes `room` into every other record that has saved data. */
export function shareRoom(room: string, from: RoomRecord, store: Store = window.localStorage): void {
  const name = room.trim();
  if (!name) return;
  for (const key of ROOM_RECORDS) {
    if (key === from) continue;
    const d = read(store, key);
    if (!d || d.room === name) continue;
    try {
      store.setItem(SYNCED_LOCAL_KEYS[key], JSON.stringify({ ...d, room: name }));
      store.setItem(`khuncool.__dirty.${key}`, "1");
    } catch {
      /* Storage full or blocked: this record keeps its own room. */
    }
  }
}

/** The room the other records use, the most recently saved first; null if none. */
export function sharedRoom(exclude: RoomRecord, store: Store = window.localStorage): string | null {
  let best: { room: string; at: number } | null = null;
  for (const key of ROOM_RECORDS) {
    if (key === exclude) continue;
    const d = read(store, key);
    const room = typeof d?.room === "string" ? d.room.trim() : "";
    if (!room) continue;
    const at = typeof d?.savedAt === "number" ? d.savedAt : 0;
    if (!best || at > best.at) best = { room, at };
  }
  return best?.room ?? null;
}
