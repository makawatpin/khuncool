"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveError, playApi, type Timed } from "@/lib/live/client/api";
import { attempts } from "@/lib/live/client/attempts";
import { clearIdentity, loadIdentity, saveIdentity, type LiveIdentity } from "@/lib/live/client/identity";
import { isOlder, pollEvery } from "@/lib/live/client/poll";
import { retrying } from "@/lib/live/client/retry";
import { useLiveChannel } from "@/lib/live/client/useLiveChannel";
import type { PlayerView } from "@/lib/live/views";
import { joinError } from "./playerModel";

const codeOf = (error: unknown) => (error instanceof LiveError ? error.code : "failed");

/** randomUUID is missing on older tablets and on plain-http pages. */
function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

type Sent = { playNo: number; question: number; choice: number };

export type PlayerRoom = {
  view: PlayerView | null;
  name: string;
  /** "closed" and "removed" end the game on this phone; anything else is a hiccup. */
  failure: string | null;
  /** A remembered player is being looked up. */
  loading: boolean;
  offset: number;
  /** Null when joined, else what to tell the student. */
  join(code: string, name: string): Promise<string | null>;
  /** False when the answer did not get through and may be tapped again. */
  answer(choice: number): Promise<boolean>;
  /** Whether the two cards are a pair; null when it could not be sent. */
  match(left: string, right: string): Promise<boolean | null>;
  /** Back to the join form. */
  leave(): void;
};

/** One student's side of a room. Must run in the browser only: it reads who this phone was. */
export function usePlayerRoom(initialCode: string): PlayerRoom {
  const [me, setMe] = useState<LiveIdentity | null>(() => loadIdentity(initialCode));
  const [state, setState] = useState<Timed<PlayerView> | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const over = failure === "closed" || failure === "removed";

  const apply = useCallback((next: Timed<PlayerView>) => {
    setState((prev) => (prev && prev.view.me.id === next.view.me.id && isOlder(next.view, prev.view) ? prev : next));
    setFailure(null);
  }, []);

  const read = useCallback(async () => {
    if (!me) return;
    try {
      apply(await playApi.state(me));
    } catch (error) {
      const code = codeOf(error);
      if (code === "closed" || code === "bad_token") clearIdentity(me.code);
      if (code === "bad_token") {
        setMe(null);
        setState(null);
      } else setFailure(code);
    }
  }, [me, apply]);

  // Spread out, so a class of phones does not ask in the same instant.
  const pending = useRef<number | null>(null);
  const refresh = useCallback(() => {
    if (pending.current !== null) return;
    pending.current = window.setTimeout(() => {
      pending.current = null;
      void read();
    }, Math.random() * 300);
  }, [read]);

  const nameTimer = useRef<number | null>(null);
  const { live } = useLiveChannel(me && !over ? (state?.view.roomTopic ?? null) : null, {
    changed: refresh,
    namesPlease: () => {
      if (!me || nameTimer.current !== null) return;
      nameTimer.current = window.setTimeout(() => {
        nameTimer.current = null;
        playApi.name(me).catch(() => {});
      }, Math.random() * 3000);
    },
  });

  const every = pollEvery({ live, trouble: failure !== null });
  useEffect(() => {
    if (!me || over) return;
    refresh();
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
      if (pending.current !== null) window.clearTimeout(pending.current);
      pending.current = null;
    };
  }, [me, over, every, refresh]);
  useEffect(
    () => () => {
      if (nameTimer.current !== null) window.clearTimeout(nameTimer.current);
      nameTimer.current = null;
    },
    [],
  );

  const join = useCallback(
    async (code: string, name: string) => {
      try {
        const joined = await playApi.join(code, name);
        const identity = { code, name, playerId: joined.raw.playerId, token: joined.raw.token };
        saveIdentity(identity);
        setSent(null);
        setMe(identity);
        apply(joined);
        return null;
      } catch (error) {
        return joinError(codeOf(error));
      }
    },
    [apply],
  );

  // The reply to an answer can arrive after a read that started before it, so
  // what was sent is kept beside the server's picture instead of inside it.
  const view = useMemo(() => {
    const v = state?.view ?? null;
    if (!v?.question || v.question.picked !== null || !sent) return v;
    if (v.phase !== "question" || v.playNo !== sent.playNo || v.question.index !== sent.question) return v;
    return { ...v, question: { ...v.question, picked: sent.choice } };
  }, [state, sent]);

  const answer = useCallback(
    async (choice: number) => {
      if (!me || !view?.question) return false;
      const question = view.question.index;
      try {
        await playApi.answer(me, { question, choice });
      } catch (error) {
        refresh();
        if (codeOf(error) !== "already") return false;
      }
      setSent({ playNo: view.playNo, question, choice });
      return true;
    },
    [me, view, refresh],
  );

  const playNo = view?.playNo ?? 0;
  const [taps] = useState(() => attempts(newId));
  const match = useCallback(
    async (left: string, right: string) => {
      if (!me) return null;
      const key = `${playNo}:${left}:${right}`;
      const body = { playNo, attempt: taps.idFor(key), left, right };
      try {
        // The same attempt id makes trying again safe, by itself or by hand: a miss is never counted twice.
        const result = await retrying(() => playApi.match(me, body));
        taps.heard(key);
        // The board keeps its own pairs. Reading the room after every tap, on
        // every phone, is more than the database can serve.
        if (result.done) refresh();
        return result.correct;
      } catch {
        refresh();
        return null;
      }
    },
    [me, playNo, refresh, taps],
  );

  const leave = useCallback(() => {
    if (me) clearIdentity(me.code);
    setMe(null);
    setState(null);
    setFailure(null);
    setSent(null);
  }, [me]);

  return {
    view: me ? view : null,
    name: me?.name ?? "",
    failure,
    loading: me !== null && state === null && !over,
    offset: state?.offset ?? 0,
    join,
    answer,
    match,
    leave,
  };
}
