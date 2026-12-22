import { SAMPLE_SETS } from "@/lib/activitySets/samples";
import type { TemplateId } from "@/lib/activitySets/types";
import type { LibrarySet } from "@/lib/library/types";

const PREFIX = "sample:";

/** Made once: a game starts over when its items are new objects. */
const ITEMS = new Map(
  SAMPLE_SETS.map((s) => [s.key, s.items.map((item, i) => ({ id: `${s.key}-${i}`, ...item }))]),
);

/** The sample behind "ลองเล่นด้วยชุดตัวอย่าง". */
export const SAMPLE_ID = `${PREFIX}${SAMPLE_SETS[0].key}`;

export const isSampleId = (id: string) => id.startsWith(PREFIX);

/** A sample as a set to play right away. It never enters the teacher's library. */
export function sampleSet(id: string, template: TemplateId): LibrarySet | null {
  const sample = isSampleId(id) ? SAMPLE_SETS.find((s) => s.key === id.slice(PREFIX.length)) : undefined;
  if (!sample) return null;
  return {
    id,
    name: sample.name,
    labelA: sample.labelA,
    labelB: sample.labelB,
    items: ITEMS.get(sample.key) ?? [],
    createdAt: 0,
    updatedAt: 0,
    templateConfig: {},
    lastTemplate: template,
  };
}
