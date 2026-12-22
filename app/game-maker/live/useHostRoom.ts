"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hostApi, LiveError, type Timed } from "@/lib/live/client/api";
import { loadNames, pruneNames, saveName } from "@/lib/live/client/identity";
import { isOlder, pollEvery } from "@/lib/live/client/poll";
import { useLiveChannel } from "@/lib/live/client/useLiveChannel";
import type { OpenInput } from "@/lib/live/types";
import type { HostView } from "@/lib/live/views";
import { displayNames } from "./liveSetupModel";

/** Which room this browser tab is showing, so a reload goes straight back to it. */
const TAB_KEY = "khuncool.live.host";
const NAMES_EVERY_MS = 10_000;

const MESSAGES: Record<string, string> = {
  offline: "ต่ออินเทอร์เน็ตไม่ได้ กำลังลองใหม่",
  signed_out: "กรุณาเข้าสู่ระบบอีกครั้ง",
  no_space: "ตอนนี้ที่ไม่พอสำหรับห้องนี้ ลองใหม่อีกสักครู่ หรือลดจำนวนเครื่อง",
  too_few: "ชุดนี้มีข้อที่ใช้เล่นได้ไม่พอ เพิ่มข้อแล้วลองใหม่",
  empty: "ยังไม่มีนักเรียนออนไลน์ในห้อง รอสักครู่แล้วกดเริ่มอีกครั้ง",
  closed: "ห้องนี้ปิดแล้ว",
};
const messageFor = (error: unknown) =>
  (error instanceof LiveError && MESSAGES[error.code]) || "ทำรายการไม่สำเร็จ ลองอีกครั้ง";

function tabRoom(): string | null {
  try {
    return sessionStorage.getItem(TAB_KEY);
  } catch {
    return null;
  }
}
function setTabRoom(id: string): void {
  try {
    sessionStorage.setItem(TAB_KEY, id);
  } catch {}
}

export type HostRoom = {
  /** The room this tab is running, or null. */
  room: HostView | null;
  /** An open room started elsewhere; the teacher picks what to do with it. */
  existing: HostView | null;
  loading: boolean;
  live: boolean;
  /** A command is on its way. */
  busy: boolean;
  offset: number;
  names: Map<string, string>;
  error: string | null;
  open(input: OpenInput): Promise<void>;
  resume(): void;
  send(command: string, playerId?: string): Promise<void>;
};

export function useHostRoom(signedIn: boolean): HostRoom {
  const [state, setState] = useState<Timed<HostView | null> | null>(null);
  const [mine, setMine] = useState<string | null>(tabRoom);
  const [rawNames, setRawNames] = useState<{ roomId: string; names: Record<string, string> } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The last read of the room did not get through. */
  const [lost, setLost] = useState(false);

  const current = state?.view ?? null;
  const room = current && current.roomId === mine ? current : null;

  const apply = useCallback((next: Timed<HostView | null>) => {
    setState((prev) =>
      prev?.view && next.view && prev.view.roomId === next.view.roomId && isOlder(next.view, prev.view) ? prev : next,
    );
    setError(null);
    setLost(false);
  }, []);

  // At most one read a second, however many phones answer at once.
  const pending = useRef<number | null>(null);
  const lastRead = useRef(0);
  const read = useCallback(async () => {
    lastRead.current = Date.now();
    try {
      apply(await hostApi.room());
    } catch (e) {
      setLost(true);
      setError(messageFor(e));
    }
  }, [apply]);
  const refresh = useCallback(() => {
    if (pending.current !== null) return;
    pending.current = window.setTimeout(
      () => {
        pending.current = null;
        void read();
      },
      Math.max(0, lastRead.current + 1000 - Date.now()),
    );
  }, [read]);

  const roomId = room?.roomId ?? null;
  const { live } = useLiveChannel(room?.hostTopic ?? null, {
    changed: refresh,
    name: ({ playerId, name }) => {
      if (!roomId) return;
      saveName(roomId, playerId, name);
      setRawNames({ roomId, names: loadNames(roomId) });
      refresh();
    },
  });

  const phase = room?.phase;
  const every = phase === "playing" ? 1000 : pollEvery({ live, trouble: lost });
  const loaded = state !== null;
  useEffect(() => {
    if (!signedIn) return;
    refresh();
    // With no room there is nothing to follow, but the first read must get through.
    if (loaded && !roomId) return;
    const timer = window.setInterval(refresh, every);
    const onBack = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", onBack);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", onBack);
    };
  }, [signedIn, loaded, roomId, every, refresh]);
  useEffect(
    () => () => {
      if (pending.current !== null) window.clearTimeout(pending.current);
      pending.current = null;
    },
    [],
  );

  // Names live in this browser only, and only for the room that is open.
  const known = useMemo(
    () => (roomId === null ? {} : rawNames?.roomId === roomId ? rawNames.names : loadNames(roomId)),
    [roomId, rawNames],
  );
  const openId = current?.roomId ?? null;
  useEffect(() => {
    if (loaded) pruneNames(openId);
  }, [loaded, openId]);

  // A teacher who moved to another computer asks the phones to say their names again.
  const askedAt = useRef(0);
  const nameless = live && !!room?.players.some((p) => p.online && !known[p.id]);
  const version = room?.version ?? 0;
  useEffect(() => {
    if (!nameless || !roomId) return;
    let timer = 0;
    const ask = () => {
      askedAt.current = Date.now();
      hostApi.command({ roomId, version, command: "request-names" }).catch(() => {});
      timer = window.setTimeout(ask, NAMES_EVERY_MS);
    };
    timer = window.setTimeout(ask, Math.max(1500, askedAt.current + NAMES_EVERY_MS - Date.now()));
    return () => window.clearTimeout(timer);
  }, [nameless, roomId, version, rawNames]);

  const open = useCallback(
    async (input: OpenInput) => {
      setBusy(true);
      try {
        const result = await hostApi.open(input);
        if (result.view) {
          setTabRoom(result.view.roomId);
          setMine(result.view.roomId);
        }
        apply(result);
      } catch (e) {
        if (e instanceof LiveError && e.code === "has_open_room") await read();
        else setError(messageFor(e));
      } finally {
        setBusy(false);
      }
    },
    [apply, read],
  );

  const resume = useCallback(() => {
    if (!openId) return;
    setTabRoom(openId);
    setMine(openId);
  }, [openId]);

  const sending = useRef(false);
  const target = current;
  const send = useCallback(
    async (command: string, playerId?: string) => {
      if (!target || sending.current) return;
      sending.current = true;
      setBusy(true);
      try {
        apply(await hostApi.command({ roomId: target.roomId, version: target.version, command, playerId }));
      } catch (e) {
        // Another tab or a double click got there first: just show where the room is now.
        const outdated = e instanceof LiveError && (e.code === "stale" || e.code === "bad_phase" || e.code === "closed");
        await read();
        if (!outdated) setError(messageFor(e));
      } finally {
        sending.current = false;
        setBusy(false);
      }
    },
    [target, apply, read],
  );

  const names = useMemo(() => displayNames(room?.players ?? [], known), [room, known]);
  return {
    room,
    existing: current && !room ? current : null,
    loading: signedIn && !loaded,
    live,
    busy,
    offset: state?.offset ?? 0,
    names,
    error,
    open,
    resume,
    send,
  };
}
