import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE_SIZE = 1000;

/** PostgREST caps unpaginated selects at 1000 rows. tool_events has grown
 *  past that, which silently truncated admin stats (see incident 2026-08-18:
 *  30-day and 90-day tool counts came back identical and smaller than the
 *  7-day count because all three requests hit the same cap on different,
 *  arbitrarily-ordered slices). Page through the full result set instead.
 *
 *  Paging is keyset on the primary key (`id > last id seen`), not OFFSET.
 *  The only index besides the primary key is (tool, created_at), which a
 *  created_at-only filter cannot use, so every OFFSET page re-scanned the
 *  table from the start: a 30-day window cost one full scan per 1000 rows
 *  returned, which is what made the admin users tab slow to open. Walking
 *  the primary key from the last id makes each page a short index range. */
async function pageToolEvents<T extends { id: number }>(
  supabase: SupabaseClient,
  columns: string,
  sinceIso: string,
  opts: { signedInOnly?: boolean } = {},
): Promise<T[]> {
  const rows: T[] = [];
  let lastId = 0;
  for (;;) {
    let query = supabase
      .from("tool_events")
      .select(`id, ${columns}`)
      .gte("created_at", sinceIso)
      .gt("id", lastId);
    if (opts.signedInOnly) query = query.not("user_id", "is", null);
    const { data, error } = await query.order("id", { ascending: true }).limit(PAGE_SIZE);
    if (error) throw error;
    const page = (data ?? []) as unknown as T[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
    lastId = page[page.length - 1].id;
  }
  return rows;
}

export async function fetchAllToolEvents(
  supabase: SupabaseClient,
  sinceIso: string,
): Promise<{ tool: string; user_id: string | null }[]> {
  const rows = await pageToolEvents<{ id: number; tool: string; user_id: string | null }>(
    supabase,
    "tool, user_id",
    sinceIso,
  );
  return rows.map(({ tool, user_id }) => ({ tool, user_id }));
}

/** Same paging as fetchAllToolEvents, with the fields the live feed needs.
 *  `signedInOnly` skips guest rows (most of the table) for per-user views. */
export async function fetchToolEventsDetailed(
  supabase: SupabaseClient,
  sinceIso: string,
  opts: { signedInOnly?: boolean } = {},
): Promise<{ tool: string; event: string; user_id: string | null; created_at: string }[]> {
  const rows = await pageToolEvents<{
    id: number;
    tool: string;
    event: string;
    user_id: string | null;
    created_at: string;
  }>(supabase, "tool, event, user_id, created_at", sinceIso, opts);
  return rows.map(({ tool, event, user_id, created_at }) => ({ tool, event, user_id, created_at }));
}
