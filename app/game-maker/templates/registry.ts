"use client";

import dynamic from "next/dynamic";
import { createElement, type ComponentType } from "react";
import type { ActivitySet } from "@/lib/activitySets/types";
import { TEMPLATE_META, type TemplateMeta } from "./meta";

export { TEMPLATE_IDS, isTemplateId, missingItems, templateMeta } from "./meta";
export type { TemplateMeta } from "./meta";

/**
 * What every game receives. Games render inside GameShell's .kc-stage-body
 * (PlayView owns the shell); they never render GameShell or call useStage.
 * All callbacks are stable across renders, so games may list them as effect
 * dependencies. Restart remounts the game, so it needs no reset API.
 */
export type GameProps = {
  set: ActivitySet;
  config: Record<string, unknown>;
  onConfigChange(config: Record<string, unknown>): void;
  /** Shown as "done/total" in the shell bar. */
  onProgress(done: number, total: number): void;
  onFinish(): void;
};

export type TemplateDef = TemplateMeta & { Component: ComponentType<GameProps> };

function ComingSoon() {
  return createElement("p", null, "เร็ว ๆ นี้");
}

/* Each game is code-split so the home page and editor never download them.
   Tasks 4–7 replace these placeholders with import("./<game>/<Game>"). */
const COMPONENTS: Record<TemplateMeta["id"], ComponentType<GameProps>> = {
  matching: dynamic(() => import("./matching/MatchingGame")),
  quiz: dynamic(() => import("./quiz/QuizGame")),
  flashcards: dynamic(() => import("./flashcards/FlashcardsGame")),
  anagram: dynamic(async () => ComingSoon),
};

export const TEMPLATES: TemplateDef[] = TEMPLATE_META.map((meta) => ({
  ...meta,
  Component: COMPONENTS[meta.id],
}));

export function templateDef(id: TemplateMeta["id"]): TemplateDef {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
