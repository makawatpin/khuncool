import { getSupabase } from "@/lib/supabase/client";
import { type LegacySources, parseLegacy } from "./importLegacy";

/** The two older libraries inside this account's `kc_state.data`. */
export function legacyFromRow(data: unknown): LegacySources {
  const row = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  return parseLegacy(row.questionSets, row.activitySets);
}

/** Null when offline or refused: the device's own sets stay on screen, and the next visit asks again. */
export async function fetchLegacyCloud(userId: string): Promise<LegacySources | null> {
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from("kc_state").select("data").eq("user_id", userId).maybeSingle();
    return error ? null : legacyFromRow(data?.data);
  } catch {
    return null;
  }
}

/**
 * True when either old library held changes the account never received (made
 * signed out, say). The mark moves to the library, which now carries them up.
 */
export function takeLegacyDirty(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean {
  const marks = ["khuncool.__dirty.questionSets", "khuncool.__dirty.activitySets"];
  if (!marks.some((mark) => storage.getItem(mark) === "1")) return false;
  storage.setItem("khuncool.__dirty.library", "1");
  for (const mark of marks) storage.removeItem(mark);
  return true;
}
