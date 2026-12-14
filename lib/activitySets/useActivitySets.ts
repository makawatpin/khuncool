"use client";

import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { useCloudSync } from "@/lib/useCloudSync";
import {
  addSet,
  patchSet,
  removeSet as removeSetReducer,
  setTemplateConfig,
  swapSides as swapSidesReducer,
} from "./reducers";
import {
  EMPTY_ACTIVITY_SET_STORE,
  MAX_SETS,
  loadActivitySetStore,
  saveActivitySetStore,
} from "./storage";
import type { ActivitySetStore, TemplateId } from "./types";

type CreateInput = Parameters<typeof addSet>[1];
type Patch = Parameters<typeof patchSet>[2];

export function useActivitySets() {
  const [store, setStore] = useState<ActivitySetStore>(EMPTY_ACTIVITY_SET_STORE);
  const [hydrated, setHydrated] = useState(false);

  // Set on the first teacher edit; until then nothing is pushed to the cloud.
  const [edited, setEdited] = useState(false);
  const editStore = useCallback((next: React.SetStateAction<ActivitySetStore>) => {
    setEdited(true);
    setStore(next);
  }, []);

  const { pulled, status: cloudStatus } = useCloudSync("activitySets", store, {
    push: edited,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStore(loadActivitySetStore());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pulled]);

  useEffect(() => {
    if (!hydrated) return;
    saveActivitySetStore(store);
  }, [store, hydrated]);

  const createSet = useCallback(
    (input: CreateInput = {}): string | null => {
      // Compute from the current store so the returned id matches what is stored.
      const result = addSet(store, input, Date.now());
      if (result.id === null) return null;
      const added = result.store.sets[0];
      editStore((current) =>
        current.sets.length >= MAX_SETS || current.sets.some((set) => set.id === added.id)
          ? current
          : { ...current, sets: [added, ...current.sets] },
      );
      return result.id;
    },
    [store, editStore],
  );

  const updateSet = useCallback(
    (id: string, patch: Patch) => {
      editStore((current) => patchSet(current, id, patch, Date.now()));
    },
    [editStore],
  );

  const updateTemplateConfig = useCallback(
    (id: string, template: TemplateId, config: Record<string, unknown>) => {
      editStore((current) => setTemplateConfig(current, id, template, config));
    },
    [editStore],
  );

  const removeSet = useCallback(
    (id: string) => editStore((current) => removeSetReducer(current, id)),
    [editStore],
  );

  const swapSides = useCallback(
    (id: string) => editStore((current) => swapSidesReducer(current, id)),
    [editStore],
  );

  return {
    store,
    hydrated,
    cloudStatus,
    createSet,
    updateSet,
    updateTemplateConfig,
    removeSet,
    swapSides,
  };
}
