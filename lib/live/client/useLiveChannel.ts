"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";

export type LiveEvents = {
  changed(): void;
  name?(payload: { playerId: string; name: string }): void;
  namesPlease?(): void;
};

/**
 * Listens to one private room channel. `live` is false while there is no
 * connection (or no free one left on the plan); the caller then polls faster.
 */
export function useLiveChannel(topic: string | null, events: LiveEvents): { live: boolean } {
  const [liveTopic, setLiveTopic] = useState<string | null>(null);
  const latest = useRef(events);
  useEffect(() => {
    latest.current = events;
  });

  useEffect(() => {
    if (!topic) return;
    let stopped = false;
    let client: SupabaseClient | null = null;
    let channel: RealtimeChannel | null = null;
    void (async () => {
      try {
        const supabase = await getSupabase();
        await supabase.realtime.setAuth();
        if (stopped) return;
        client = supabase;
        channel = supabase
          .channel(topic, { config: { private: true } })
          .on("broadcast", { event: "changed" }, () => latest.current.changed())
          .on("broadcast", { event: "names-please" }, () => latest.current.namesPlease?.())
          .on("broadcast", { event: "name" }, ({ payload }) => {
            const { playerId, name } = (payload ?? {}) as Record<string, unknown>;
            if (typeof playerId === "string" && typeof name === "string") latest.current.name?.({ playerId, name });
          })
          .subscribe((status) => {
            if (stopped) return;
            const joined = status === "SUBSCRIBED";
            setLiveTopic(joined ? topic : null);
            // Anything sent while we were away is gone; catch up.
            if (joined) latest.current.changed();
          });
      } catch {
        // Polling carries the game.
      }
    })();
    return () => {
      stopped = true;
      if (client && channel) void client.removeChannel(channel);
    };
  }, [topic]);

  return { live: topic !== null && liveTopic === topic };
}
