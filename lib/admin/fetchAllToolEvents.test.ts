import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllToolEvents, fetchToolEventsDetailed } from "./fetchAllToolEvents";

interface Row {
  id: number;
  tool: string;
  event: string;
  user_id: string | null;
  created_at: string;
}

/** Just enough of the PostgREST builder for keyset paging over `rows`. */
function fakeSupabase(rows: Row[]) {
  const calls: { gtId: number; notNullUser: boolean }[] = [];
  const client = {
    from() {
      const f = { since: "", gtId: 0, notNullUser: false, limit: Infinity };
      const builder = {
        select: () => builder,
        gte: (_c: string, v: string) => ((f.since = v), builder),
        gt: (_c: string, v: number) => ((f.gtId = v), builder),
        not: () => ((f.notNullUser = true), builder),
        order: () => builder,
        limit(n: number) {
          f.limit = n;
          calls.push({ gtId: f.gtId, notNullUser: f.notNullUser });
          const data = rows
            .filter((r) => r.created_at >= f.since && r.id > f.gtId)
            .filter((r) => !f.notNullUser || r.user_id !== null)
            .sort((a, b) => a.id - b.id)
            .slice(0, f.limit);
          return Promise.resolve({ data, error: null });
        },
      };
      return builder;
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

const rows: Row[] = Array.from({ length: 2500 }, (_, i) => ({
  id: i + 1,
  tool: i % 2 ? "timer" : "duck-race",
  event: "use",
  user_id: i % 3 === 0 ? `u${i}` : null,
  created_at: new Date(Date.UTC(2026, 11, 1) + i * 60_000).toISOString(),
}));

describe("fetchAllToolEvents", () => {
  it("returns every row in the window across keyset pages", async () => {
    const { client, calls } = fakeSupabase(rows);
    const since = rows[100].created_at;
    const out = await fetchAllToolEvents(client, since);
    expect(out).toHaveLength(2400);
    expect(out[0]).toEqual({ tool: rows[100].tool, user_id: rows[100].user_id });
    // Pages continue from the last id seen, not by offset.
    expect(calls.map((c) => c.gtId)).toEqual([0, 1100, 2100]);
  });
});

describe("fetchToolEventsDetailed", () => {
  it("can skip guest rows", async () => {
    const { client, calls } = fakeSupabase(rows);
    const out = await fetchToolEventsDetailed(client, rows[0].created_at, { signedInOnly: true });
    expect(out).toHaveLength(834);
    expect(out.every((r) => r.user_id)).toBe(true);
    expect(calls.every((c) => c.notNullUser)).toBe(true);
    expect(Object.keys(out[0]).sort()).toEqual(["created_at", "event", "tool", "user_id"]);
  });
});
