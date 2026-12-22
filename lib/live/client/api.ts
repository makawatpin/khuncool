"use client";

import { getSupabase } from "@/lib/supabase/client";
import type { SeatStatus } from "../capacity";
import { clockOffset } from "../clock";
import type { OpenInput } from "../types";
import type { HostView, PlayerView } from "../views";
import type { LiveIdentity } from "./identity";

/** `code` is the server's error code, or "offline" when no answer came back. */
export class LiveError extends Error {
  constructor(
    readonly code: string,
    readonly left?: number,
  ) {
    super(code);
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/live/${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new LiveError("offline");
  }
  const body = (await response.json().catch(() => ({ error: "failed" }))) as T & { error?: string; left?: number };
  if (!response.ok) throw new LiveError(body.error ?? "failed", body.left);
  return body;
}

const json = (body: unknown, headers: Record<string, string>): RequestInit => ({
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify(body),
});

/** A view plus how far this device's clock is from the server's. */
export type Timed<T> = { view: T; offset: number };
async function timed<R, T extends { serverNow: number } | null>(load: () => Promise<R>, pick: (r: R) => T): Promise<Timed<T> & { raw: R }> {
  const sentAt = Date.now();
  const raw = await load();
  const view = pick(raw);
  return { raw, view, offset: view ? clockOffset(view.serverNow, sentAt, Date.now()) : 0 };
}

async function teacherHeaders(): Promise<Record<string, string>> {
  const { data } = await (await getSupabase()).auth.getSession();
  if (!data.session) throw new LiveError("signed_out");
  return { authorization: `Bearer ${data.session.access_token}` };
}
type RoomReply = { room: HostView | null };

export const hostApi = {
  capacity: async (seats: number) => request<SeatStatus>(`capacity?seats=${seats}`, { headers: await teacherHeaders() }),
  room: async () => {
    const headers = await teacherHeaders();
    return timed(() => request<RoomReply>("room", { headers }), (r) => r.room);
  },
  open: async (input: OpenInput) => {
    const init = json(input, await teacherHeaders());
    return timed(() => request<RoomReply>("room", init), (r) => r.room);
  },
  command: async (body: { roomId: string; version: number; command: string; playerId?: string }) => {
    const init = json(body, await teacherHeaders());
    return timed(() => request<RoomReply>("room/command", init), (r) => r.room);
  },
};

const phoneHeaders = (me: LiveIdentity) => ({ "x-live-player": me.playerId, "x-live-token": me.token });

export const playApi = {
  join: (code: string, name: string) =>
    timed(() => request<{ playerId: string; token: string; state: PlayerView }>("play/join", json({ code, name }, {})), (r) => r.state),
  state: (me: LiveIdentity) => timed(() => request<PlayerView>("play/state", { headers: phoneHeaders(me) }), (r) => r),
  answer: (me: LiveIdentity, body: { question: number; choice: number }) =>
    request<{ ok: true }>("play/answer", json(body, phoneHeaders(me))),
  match: (me: LiveIdentity, body: { playNo: number; attempt: string; left: string; right: string }) =>
    request<{ correct: boolean; score: number; done: boolean }>("play/match", json(body, phoneHeaders(me))),
  name: (me: LiveIdentity) => request<{ ok: true }>("play/name", json({ name: me.name }, phoneHeaders(me))),
};
