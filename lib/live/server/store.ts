import "server-only";
import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceClient";
import type { Broadcast, LiveDeps, LiveStore, Reply } from "./handlers";

/** The database functions of 20261222100000_create_kc_live.sql and 20261222110000_kc_live_fewer_calls.sql. */
function createLiveStore(): LiveStore {
  const supabase = createServiceRoleClient();
  const rpc = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw new Error(`${name}: ${error.message}`);
    return data as T;
  };
  return {
    usedSeats: () => rpc("kc_live_used_seats"),
    open: (a) =>
      rpc("kc_live_open", {
        p_owner: a.owner,
        p_code: a.code,
        p_game: a.game,
        p_title: a.title,
        p_content: a.content,
        p_settings: a.settings,
        p_reserved: a.seats,
        p_room_topic: a.roomTopic,
        p_host_topic: a.hostTopic,
        p_capacity: a.capacity,
        p_replace: a.replace,
      }),
    command: (a) =>
      rpc("kc_live_command", { p_owner: a.owner, p_room: a.room, p_version: a.version, p_command: a.command, p_player: a.player }),
    touchHost: (owner) => rpc("kc_live_touch_host", { p_owner: owner }),
    join: (a) => rpc("kc_live_join", { p_code: a.code, p_token_hash: a.tokenHash }),
    player: (a) => rpc("kc_live_player", { p_player: a.player, p_token_hash: a.tokenHash }),
    look: (a) => rpc("kc_live_look", { p_player: a.player, p_token_hash: a.tokenHash }),
    answer: (a) =>
      rpc("kc_live_answer", { p_player: a.player, p_token_hash: a.tokenHash, p_question: a.question, p_choice: a.choice }),
    match: (a) =>
      rpc("kc_live_tap", {
        p_player: a.player,
        p_token_hash: a.tokenHash,
        p_play_no: a.playNo,
        p_attempt: a.attempt,
        p_left: a.left,
        p_right: a.right,
      }),
    rows: (a) => rpc("kc_live_rows", { p_room: a.room, p_play_no: a.playNo, p_player: a.player }),
  };
}

/**
 * Sends through Realtime's REST endpoint, which passes the message on and
 * keeps nothing. realtime.send() in the database would store it for 3 days,
 * and some of these messages carry a student's name.
 */
const sendBroadcast: Broadcast = async (topic, event, payload) => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "" },
    body: JSON.stringify({ messages: [{ topic, event, payload, private: true }] }),
    signal: AbortSignal.timeout(2000),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);
};

function createLiveDeps(): LiveDeps {
  return {
    store: createLiveStore(),
    broadcast: sendBroadcast,
    async userIdFor(accessToken) {
      const { data, error } = await createServiceRoleClient().auth.getUser(accessToken);
      return error ? null : (data.user?.id ?? null);
    },
    now: Date.now,
    rng: () => randomInt(2 ** 32) / 2 ** 32,
  };
}

/** Wraps a handler as a route: real dependencies, JSON out, never cached. */
export function liveRoute(handler: (request: Request, deps: LiveDeps) => Promise<Reply>) {
  return async (request: Request): Promise<Response> => {
    let reply: Reply;
    try {
      reply = await handler(request, createLiveDeps());
    } catch (error) {
      console.error("live request failed:", handler.name, error instanceof Error ? error.message : "unknown");
      reply = { status: 500, body: { error: "failed" } };
    }
    return NextResponse.json(reply.body, { status: reply.status, headers: { "Cache-Control": "no-store" } });
  };
}
