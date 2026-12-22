"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabase } from "@/lib/supabase/client";
import { joinCopies } from "@/lib/cloudSyncJoin";
import { SYNCED_LOCAL_KEYS, UPDATED_AT_FIELD, cloudUpdatedAt, decidePull, hasOwnTime, sameJson } from "@/lib/cloudSyncPolicy";

export type CloudSyncStatus = "local-only" | "syncing" | "synced" | "error";

export interface CloudSyncResult {
  status: CloudSyncStatus;
  /**
   * Bumped (to `Date.now()`) once after a cloud pull has written newer data
   * into this key's own localStorage slot. Callers that hydrate their state
   * from localStorage on mount should add this value to that effect's
   * dependency array so a cloud pull that resolves *after* the initial,
   * synchronous localStorage read still gets picked up.
   */
  pulled: number;
  /**
   * When the teacher's latest change was saved on this device (epoch ms), or
   * null before any change this visit. Saving to the device is immediate;
   * `status` says whether it has reached the account too.
   */
  savedAt: number | null;
}

const TABLE = "kc_state";
const PUSH_DEBOUNCE_MS = 1200;

/** How each key is named to the teacher when sign-in needs a decision. */
const APP_NAME: Record<string, string> = {
  attendance: "เช็กชื่อ",
  savings: "ออมเงิน",
  toothbrushing: "บันทึกการแปรงฟัน",
  milk: "บันทึกการดื่มนม",
  homeroom: "บันทึกโฮมรูม",
  classrooms: "ห้องเรียนของฉัน",
  questionSets: "คลังคำถาม",
  activitySets: "คลังเกมของฉัน",
  library: "ชุดคำถาม",
  reportHeader: "หัวกระดาษรายงาน",
};

function stampKey(key: string) {
  return `khuncool.__syncedAt.${key}`;
}

/** Set while this device has changes for `key` that the cloud has not received. */
function dirtyKey(key: string) {
  return `khuncool.__dirty.${key}`;
}

/** Where the copy that was not picked is kept when the teacher has to choose. */
function backupKey(key: string) {
  return `khuncool.__backup.${key}`;
}

/**
 * Apps with changes on this device that have not reached the account yet
 * (their "dirty" flag is set), named for the teacher. Empty when everything
 * this device changed has been pushed, or when storage is unavailable.
 */
export function getPendingSyncApps(): string[] {
  if (typeof window === "undefined") return [];
  const prefix = "khuncool.__dirty.";
  const names: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(prefix)) {
        const key = k.slice(prefix.length);
        names.push(APP_NAME[key] ?? key);
      }
    }
  } catch {
    /* ignore */
  }
  return names;
}

function setDirty(key: string, dirty: boolean) {
  try {
    if (dirty) window.localStorage.setItem(dirtyKey(key), "1");
    else window.localStorage.removeItem(dirtyKey(key));
  } catch {
    /* ignore */
  }
}

/** This device's stored copy, or null when missing or unreadable. */
function readLocal(lsKey: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(lsKey) ?? "null");
  } catch {
    return null;
  }
}

/**
 * The account's copy this tab's state was built on, and when it was saved.
 * `value` is undefined when that copy is not known.
 */
interface Seen {
  at: number;
  value: unknown;
}

/** The stored copy without the time each app adds for its own use. */
function readRecord(key: string): unknown {
  const stored = readLocal(SYNCED_LOCAL_KEYS[key]);
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return stored;
  const { savedAt: _, ...record } = stored as Record<string, unknown>;
  void _;
  return record;
}

/** What this device last had in common with the account, before any edit in this tab. */
function readSeen(key: string): Seen {
  try {
    const at = parseInt(window.localStorage.getItem(stampKey(key)) || "0", 10);
    const clean = at > 0 && window.localStorage.getItem(dirtyKey(key)) !== "1";
    return { at, value: clean ? (readRecord(key) ?? undefined) : undefined };
  } catch {
    return { at: 0, value: undefined };
  }
}

/** Is the account's copy still the one this tab's state was built on? */
function isUnchanged(seen: Seen, value: unknown, at: number, hasOwnTime: boolean): boolean {
  // Any app's save moves the time of a row without per-app times forward.
  return sameJson(value, seen.value) || (hasOwnTime ? at === seen.at : at <= seen.at);
}

function askUseAccount(key: string): boolean {
  const name = APP_NAME[key] ?? key;
  return window.confirm(
    `ข้อมูล${name}ในเครื่องนี้มีการแก้ไขที่ยังไม่ได้ซิงก์ และบัญชีของคุณมีข้อมูล${name}ที่บันทึกจากเครื่องอื่นใหม่กว่า\n\n` +
      `กด “ตกลง” เพื่อใช้ข้อมูลในบัญชี (ข้อมูลในเครื่องนี้จะถูกสำรองไว้)\n` +
      `กด “ยกเลิก” เพื่อใช้ข้อมูลในเครื่องนี้และส่งขึ้นบัญชีแทน`,
  );
}

/**
 * Phase 2: mirrors the caller's own state into a per-key slot of the
 * shared `kc_state.data` JSONB column (one row per signed-in user), and
 * pulls that slot back down on sign-in.
 *
 * Changes made while signed out, offline or before a push finished are
 * marked "dirty" on this device. Before they are sent up, on sign-in and on
 * every push, the account's copy is compared with the one this tab started
 * from. When another device has changed it since, the two sets of changes are
 * joined (`joinCopies`); when they clash, the teacher is asked which copy to
 * keep, and the other one is backed up on this device.
 *
 * Signed-out (guest) users get `local-only` and this hook makes zero
 * network calls — Phase 1 behavior is preserved for guests.
 *
 * Pass `{ push: false }` until the user has actually changed something, so
 * merely opening a tool (and filling it from a saved roster) writes nothing
 * to the account.
 *
 * Pass a (module-level) `merge` for data that can be joined piece by piece:
 * then neither copy ever replaces the other, on pull or push, and the teacher
 * is never asked. `preferMine` settles pieces of the same age.
 */
export function useCloudSync<T>(
  key: string,
  state: T,
  {
    push = true,
    merge,
  }: { push?: boolean; merge?: (mine: unknown, theirs: unknown, preferMine: boolean) => unknown } = {},
): CloudSyncResult {
  const { user } = useAuth();
  // Tracks only the signed-in sync lifecycle (syncing/synced/error). The
  // signed-out case is derived below instead of being set from an effect,
  // so mounting/unmounting sign-in state never calls setState synchronously
  // inside an effect body (react-hooks/set-state-in-effect).
  const [asyncStatus, setStatus] = useState<CloudSyncStatus>("local-only");
  const [pulled, setPulled] = useState(0);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  // Bumped when the pull decides this device's unsynced copy should go up.
  const [forcePush, setForcePush] = useState(0);
  const status: CloudSyncStatus = user ? asyncStatus : "local-only";

  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Counts edits, so a push that finishes late does not mark a newer edit as sent.
  const edits = useRef(0);
  const pulledForUser = useRef<string | null>(null);
  const seen = useRef<Seen>({ at: 0, value: undefined });
  const seenForUser = useRef<string | null>(null);
  // While the first pull is on its way an edit waits for it: what the account
  // holds decides how that edit is sent.
  const pulling = useRef(false);
  const waiting = useRef(false);
  // One push at a time, so an older one cannot arrive last.
  const pushQueue = useRef<Promise<void>>(Promise.resolve());
  const latestJson = useRef("");
  // Skip the push that would otherwise fire immediately after mount (before
  // any real user edit) or right after a pull writes hydrated state back in.
  const skipNextPush = useRef(true);

  // Before the app loads or changes anything (effects run in order).
  useEffect(() => {
    seen.current = readSeen(key);
  }, [key]);

  // Pull once per sign-in.
  useEffect(() => {
    if (!user) {
      pulledForUser.current = null;
      return;
    }
    if (pulledForUser.current === user.id) return;
    pulledForUser.current = user.id;
    if (seenForUser.current && seenForUser.current !== user.id) seen.current = readSeen(key);
    seenForUser.current = user.id;
    let cancelled = false;
    pulling.current = true;

    (async () => {
      setStatus("syncing");
      try {
        const supabase = await getSupabase();
        const { data, error } = await supabase
          .from(TABLE)
          .select("data,updated_at")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) throw error;
        if (cancelled || typeof window === "undefined") return;

        const cloudData =
          data?.data && typeof data.data === "object"
            ? (data.data as Record<string, unknown>)
            : null;
        const cloudValue = cloudData ? cloudData[key] : undefined;
        const cloudAt = cloudUpdatedAt(cloudData, key, data?.updated_at);
        const dirty = window.localStorage.getItem(dirtyKey(key)) === "1";
        const lsKey = SYNCED_LOCAL_KEYS[key];

        if (merge && lsKey && cloudValue !== undefined) {
          const mine = readLocal(lsKey);
          const joined = merge(mine, cloudValue, dirty);
          if (!sameJson(joined, mine)) {
            window.localStorage.setItem(lsKey, JSON.stringify(joined));
            setPulled(Date.now());
          }
          window.localStorage.setItem(stampKey(key), String(cloudAt || Date.now()));
          if (dirty) setForcePush((n) => n + 1);
          setStatus("synced");
          return;
        }

        const inAccount: Seen = { at: cloudAt, value: cloudValue };
        const adopt = (value: unknown) => {
          window.localStorage.setItem(lsKey, JSON.stringify(value));
          setPulled(Date.now());
        };
        const settle = () => {
          window.localStorage.setItem(stampKey(key), String(cloudAt || Date.now()));
          seen.current = inAccount;
        };
        const decision = decidePull({ hasCloud: cloudValue !== undefined, cloudAt, localAt: seen.current.at, dirty });
        if (decision === "use-cloud") {
          adopt(cloudValue);
          settle();
        } else if (decision === "ask") {
          const mine = readRecord(key);
          const joined = joinCopies(seen.current.value, mine, cloudValue);
          if (joined) {
            adopt(joined);
          } else if (!sameJson(mine, cloudValue) && !sameJson(seen.current.value, cloudValue)) {
            const useAccount = askUseAccount(key);
            window.localStorage.setItem(backupKey(key), JSON.stringify(useAccount ? mine : cloudValue));
            if (useAccount) {
              adopt(cloudValue);
              setDirty(key, false);
              waiting.current = false;
            }
          }
          settle();
          if (window.localStorage.getItem(dirtyKey(key)) === "1") setForcePush((n) => n + 1);
        } else {
          if (isUnchanged(seen.current, cloudValue, cloudAt, hasOwnTime(cloudData, key))) seen.current = inAccount;
          if (decision === "push-local") setForcePush((n) => n + 1);
        }
        if (!cancelled) setStatus("synced");
      } catch {
        if (cancelled) return;
        setStatus("error");
        if (waiting.current) setForcePush((n) => n + 1);
      } finally {
        if (!cancelled) {
          pulling.current = false;
          waiting.current = false;
        }
      }
    })();

    return () => {
      cancelled = true;
      // Sign-in can be reported twice; a pull cut short has to run again.
      if (pulling.current) pulledForUser.current = null;
      pulling.current = false;
    };
  }, [user, key, merge]);

  // Debounced push of the caller's own state, signed-in only. Signed out,
  // a real edit only marks this device as holding unsynced changes.
  const stateJson = JSON.stringify(state);
  useEffect(() => {
    latestJson.current = stateJson;
    if (!push && !forcePush) {
      // Nothing to push yet. Drop any pending skip too, so the first real
      // edit is the one that gets pushed.
      skipNextPush.current = false;
      return;
    }
    if (skipNextPush.current) {
      skipNextPush.current = false;
      return;
    }
    if (typeof window !== "undefined") setDirty(key, true);
    if (!merge) {
      // This device's copy is now this tab's, whatever another tab synced since.
      try {
        window.localStorage.setItem(stampKey(key), String(seen.current.at));
      } catch {
        /* ignore */
      }
    }
    // A real change has just been written locally by the app; note when, for
    // the "saved" indicator. Deferred so no state is set inside the effect body.
    const at = Date.now();
    queueMicrotask(() => setSavedAt(at));
    if (!user) return;

    const edit = ++edits.current;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    if (pulling.current && !merge) {
      waiting.current = true;
      return;
    }
    pushTimer.current = setTimeout(() => {
      pushQueue.current = pushQueue.current.then(async () => {
        if (edits.current !== edit) return; // The newer edit has its own push.
        setStatus("syncing");
        try {
          const supabase = await getSupabase();
          // Read-modify-write merge of this key into the shared row's JSONB
          // `data` column, done client-side rather than via a single SQL
          // merge (e.g. `data = data || jsonb_build_object(...)`).
          // Phase 2 tradeoff: two round trips instead of one atomic update,
          // so a push for a *different* key from another tab racing between
          // this read and this upsert could be overwritten. Acceptable for
          // now since the tools are rarely edited simultaneously in two
          // tabs by the same signed-in user; a Postgres RPC doing the merge
          // atomically would remove the race if this becomes a problem.
          const { data: existing, error: readError } = await supabase
            .from(TABLE)
            .select("data,updated_at")
            .eq("user_id", user.id)
            .maybeSingle();
          // Without the row, writing would erase every other app's data.
          if (readError) throw readError;
          const existingData =
            existing?.data && typeof existing.data === "object"
              ? (existing.data as Record<string, unknown>)
              : {};
          const cloudValue = existingData[key];
          const lsKey = SYNCED_LOCAL_KEYS[key];
          const joining = merge && lsKey && cloudValue !== undefined;
          const mine: unknown = JSON.parse(stateJson);
          let value = joining ? merge(mine, cloudValue, true) : mine;
          if (!merge && cloudValue !== undefined && !sameJson(cloudValue, mine)) {
            const cloudAt = cloudUpdatedAt(existingData, key, existing?.updated_at);
            if (!isUnchanged(seen.current, cloudValue, cloudAt, hasOwnTime(existingData, key))) {
              // A copy that looks older may be a slow clock or one that lost
              // changes, so what is missing from it was not deleted on purpose.
              const joined = cloudAt > seen.current.at ? joinCopies(seen.current.value, mine, cloudValue) : null;
              if (joined) {
                value = joined;
              } else {
                const useAccount = askUseAccount(key);
                window.localStorage.setItem(backupKey(key), useAccount ? latestJson.current : JSON.stringify(cloudValue));
                window.localStorage.setItem(stampKey(key), String(cloudAt || Date.now()));
                seen.current = { at: cloudAt, value: cloudValue };
                if (useAccount) {
                  window.localStorage.setItem(lsKey, JSON.stringify(cloudValue));
                  setDirty(key, false);
                  setPulled(Date.now());
                  setStatus("synced");
                } else {
                  // Read the account again first: the question may have stood open for long.
                  setForcePush((n) => n + 1);
                }
                return;
              }
            }
          }
          const upToDate = cloudValue !== undefined && sameJson(value, cloudValue);
          const nowIso = new Date().toISOString();
          const times = existingData[UPDATED_AT_FIELD];
          const merged = {
            ...existingData,
            [key]: value,
            [UPDATED_AT_FIELD]: {
              ...(times && typeof times === "object" ? (times as Record<string, unknown>) : {}),
              [key]: nowIso,
            },
          };

          if (!upToDate) {
            const { error } = await supabase.from(TABLE).upsert(
              { user_id: user.id, data: merged, updated_at: nowIso },
              { onConflict: "user_id" },
            );
            if (error) throw error;
          }

          if (typeof window !== "undefined") {
            const at = (upToDate && cloudUpdatedAt(existingData, key, existing?.updated_at)) || Date.parse(nowIso);
            if (!merge) {
              if (value !== mine) {
                // Bring what was joined in back to this tab, with anything
                // typed while it was being sent. When that clashes, the next
                // push still compares with the older copy, and asks.
                const now: unknown = JSON.parse(latestJson.current);
                const joined = sameJson(now, mine) ? value : joinCopies(mine, now, value);
                if (!joined) {
                  setStatus("synced");
                  return;
                }
                window.localStorage.setItem(lsKey, JSON.stringify(joined));
                setPulled(Date.now());
              }
              seen.current = { at, value };
            }
            if (joining) {
              // What the account had and this device did not. Read again: the
              // teacher may have typed on while this was being sent.
              const mine = readLocal(lsKey);
              const joined = merge(mine, value, true);
              if (!sameJson(joined, mine)) {
                window.localStorage.setItem(lsKey, JSON.stringify(joined));
                setPulled(Date.now());
              }
            }
            window.localStorage.setItem(stampKey(key), String(at));
            if (edits.current === edit) setDirty(key, false);
          }
          setStatus("synced");
        } catch {
          setStatus("error");
        }
      });
    }, PUSH_DEBOUNCE_MS);

    return () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, [user, key, stateJson, push, forcePush, merge]);

  return { status, pulled, savedAt };
}
