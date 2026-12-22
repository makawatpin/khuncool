import type { TemplateId } from "@/lib/activitySets/types";
import { isTemplateId } from "./templates/meta";

/** Which screen of /game-maker is showing. Lives in the query string so the
 *  browser's Back button and a reload both land where the teacher was. */
export type View =
  | { kind: "home" }
  /** Which set to play this game with. */
  | { kind: "pick"; template: TemplateId }
  /** Old links to the editor, which now lives on the question-set page. */
  | { kind: "new"; template: TemplateId }
  | { kind: "edit"; setId: string }
  | { kind: "play"; setId: string; template: TemplateId }
  /** ห้องเกมสด: students join from their own phones. */
  | { kind: "live"; setId: string };

export function parseView(params: URLSearchParams): View {
  const setId = params.get("set");
  if (setId) {
    if (params.get("live") === "1") return { kind: "live", setId };
    const play = params.get("play");
    return isTemplateId(play) ? { kind: "play", setId, template: play } : { kind: "edit", setId };
  }
  const fresh = params.get("new");
  if (isTemplateId(fresh)) return { kind: "new", template: fresh };
  const pick = params.get("pick");
  if (isTemplateId(pick)) return { kind: "pick", template: pick };
  return { kind: "home" };
}

/** Query string for a view, "" for home. Append to the page path. */
export function viewToSearch(view: View): string {
  const params = new URLSearchParams();
  switch (view.kind) {
    case "home":
      return "";
    case "pick":
      params.set("pick", view.template);
      break;
    case "new":
      params.set("new", view.template);
      break;
    case "edit":
      params.set("set", view.setId);
      break;
    case "play":
      params.set("set", view.setId);
      params.set("play", view.template);
      break;
    case "live":
      params.set("set", view.setId);
      params.set("live", "1");
      break;
  }
  return `?${params.toString()}`;
}
