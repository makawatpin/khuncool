import { isTemplateId } from "@/app/game-maker/templates/meta";
import type { TemplateId } from "@/lib/activitySets/types";

/** Which screen of the question-set page shows. In the query string, so Back
 *  and reload both work. `then`: the game the teacher is filling a set for. */
export type SetsView =
  | { kind: "list" }
  | { kind: "new"; then: TemplateId | null }
  | { kind: "edit"; setId: string; then: TemplateId | null };

export function parseSetsView(params: URLSearchParams): SetsView {
  const game = params.get("then");
  const then = isTemplateId(game) ? game : null;
  const setId = params.get("set");
  if (setId) return { kind: "edit", setId, then };
  return params.get("new") === "1" ? { kind: "new", then } : { kind: "list" };
}

export function setsViewToSearch(view: SetsView): string {
  if (view.kind === "list") return "";
  const params = new URLSearchParams(view.kind === "new" ? { new: "1" } : { set: view.setId });
  if (view.then) params.set("then", view.then);
  return `?${params.toString()}`;
}
