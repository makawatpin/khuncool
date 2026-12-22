"use client";

import { useMemo, useState } from "react";
import { useActivitySets } from "@/lib/activitySets/useActivitySets";
import { parsePaste } from "@/lib/activitySets/parsePaste";
import { createItemId } from "@/lib/activitySets/storage";
import type { ActivityItem } from "@/lib/activitySets/types";

export type SetSample = { key: string; name: string; items: Array<{ a: string; b: string; wrong?: string }> };

/** Where an AR game's questions come from: the teacher's sets, samples, or typed lines. */
export function useItemSource(samples: SetSample[], defaultName: string) {
  const { store, hydrated, createSet } = useActivitySets();
  const [tab, setTab] = useState<"sets" | "typed">("sets");
  const [choice, setChoice] = useState("");
  const [typed, setTypedText] = useState("");
  const [saveName, setSaveName] = useState(defaultName);
  const [savedNote, setSavedNote] = useState("");

  const parsed = useMemo(() => parsePaste(typed), [typed]);
  const typedItems = useMemo<ActivityItem[]>(
    () => parsed.items.map((item, i) => ({ id: `typed-${i}`, ...item })),
    [parsed],
  );

  // The list of samples can change under the choice (another way to play): fall back to the first.
  const known = store.sets.some((s) => `mine:${s.id}` === choice) || samples.some((s) => `sample:${s.key}` === choice);
  const picked = known ? choice : `sample:${samples[0].key}`;

  const items = useMemo<ActivityItem[]>(() => {
    if (tab === "typed") return typedItems;
    const mine = store.sets.find((s) => `mine:${s.id}` === picked);
    if (mine) return mine.items;
    const sample = samples.find((s) => `sample:${s.key}` === picked);
    return sample ? sample.items.map((item, i) => ({ id: `${sample.key}-${i}`, ...item })) : [];
  }, [tab, picked, store.sets, typedItems, samples]);

  const setTyped = (text: string) => {
    setTypedText(text);
    setSavedNote("");
  };

  const saveTyped = () => {
    const id = createSet({ name: saveName, items: typedItems.map((item) => ({ ...item, id: createItemId() })) });
    setSavedNote(id ? `บันทึก “${saveName}” ในชุดกิจกรรมแล้ว` : "บันทึกไม่ได้ ชุดกิจกรรมเต็มแล้ว");
  };

  return {
    samples, sets: store.sets, hydrated, items,
    tab, setTab, picked, pick: setChoice,
    typed, setTyped, parsed, saveName, setSaveName, saveTyped, savedNote,
  };
}

export type ItemSource = ReturnType<typeof useItemSource>;
