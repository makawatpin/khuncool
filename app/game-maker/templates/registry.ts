"use client";

import dynamic from "next/dynamic";
import { createElement, type ComponentType } from "react";
import type { ActivitySet } from "@/lib/activitySets/types";
import { TEMPLATE_META, type TemplateMeta } from "./meta";

export { TEMPLATE_IDS, isTemplateId, missingItems, templateMeta } from "./meta";
export type { TemplateMeta } from "./meta";

export type GameProps = {
  set: ActivitySet;
  config: Record<string, unknown>;
  onConfigChange(config: Record<string, unknown>): void;
  onFinish(): void;
};

export type TemplateDef = TemplateMeta & { Component: ComponentType<GameProps> };

function ComingSoon() {
  return createElement("p", null, "เร็ว ๆ นี้");
}

/* Each game is code-split so the home page and editor never download them.
   Tasks 4–7 replace these placeholders with import("./<game>/<Game>"). */
const COMPONENTS: Record<TemplateMeta["id"], ComponentType<GameProps>> = {
  matching: dynamic(async () => ComingSoon),
  quiz: dynamic(async () => ComingSoon),
  flashcards: dynamic(async () => ComingSoon),
  anagram: dynamic(async () => ComingSoon),
};

export const TEMPLATES: TemplateDef[] = TEMPLATE_META.map((meta) => ({
  ...meta,
  Component: COMPONENTS[meta.id],
}));

export function templateDef(id: TemplateMeta["id"]): TemplateDef {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
