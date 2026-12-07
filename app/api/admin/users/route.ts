import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/requireAdmin";
import { createServiceRoleClient } from "@/lib/supabase/serviceClient";
import { fetchAllUsers, type UserLister } from "@/lib/admin/fetchAllUsers";
import { fetchToolEventsDetailed } from "@/lib/admin/fetchAllToolEvents";
import { toAdminUserRows } from "@/lib/admin/userInsights";

const EVENTS_WINDOW_DAYS = 30;

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceRoleClient();
  const since = new Date(Date.now() - EVENTS_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

  try {
    const [users, events] = await Promise.all([
      fetchAllUsers(supabase as unknown as UserLister),
      // Per-user activity only needs signed-in rows; guests are most of the table.
      fetchToolEventsDetailed(supabase, since, { signedInOnly: true }),
    ]);
    return NextResponse.json({
      windowDays: EVENTS_WINDOW_DAYS,
      users: toAdminUserRows(users, events),
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === "object" && error && "message" in error
          ? String((error as { message: unknown }).message)
          : "query failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
