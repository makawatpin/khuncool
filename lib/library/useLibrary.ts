"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { TemplateId } from "@/lib/activitySets/types";
import { useCloudSync } from "@/lib/useCloudSync";
import { type LegacySources, importLegacy } from "./importLegacy";
import { fetchLegacyCloud, takeLegacyDirty } from "./legacyCloud";
import { loadLibrary } from "./load";
import * as reducers from "./reducers";
import { mergeLibraries } from "./merge";
import { EMPTY_LIBRARY, LIBRARY_STORAGE_KEY, sanitizeLibrary, saveLibrary } from "./storage";
import type { LibraryStore } from "./types";

/** For the sync: this device's copy and the account's, as stored. An unreadable one adds nothing. */
const mergeCopies = (mine: unknown, theirs: unknown, preferMine: boolean) =>
  mergeLibraries(sanitizeLibrary(mine) ?? EMPTY_LIBRARY, sanitizeLibrary(theirs) ?? EMPTY_LIBRARY, preferMine);

/**
 * The teacher's question library. Bringing in sets from the older libraries
 * and choosing a set are not edits, so neither writes to the account.
 */
export function useLibrary() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [store, setStore] = useState<LibraryStore>(EMPTY_LIBRARY);
  const [hydrated, setHydrated] = useState(false);
  const [edited, setEdited] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // The newest store, so two edits in one tick build on each other. Null until read.
  const latest = useRef<LibraryStore | null>(null);
  // Old sets found in the account, applied again after each read from this device.
  const cloudSources = useRef<LegacySources | null>(null);

  const { pulled, status: cloudStatus } = useCloudSync("library", store, { push: edited, merge: mergeCopies });

  const read = useCallback((): LibraryStore => {
    const local = loadLibrary();
    const next = cloudSources.current ? importLegacy(local, cloudSources.current) : local;
    if (next !== local) saveLibrary(next);
    setHydrated(true);
    // Unchanged: keep the same objects, so a game being played does not start over.
    if (latest.current && JSON.stringify(latest.current) === JSON.stringify(next)) return latest.current;
    latest.current = next;
    setStore(next);
    return next;
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(read, 0);
    return () => window.clearTimeout(timer);
  }, [read, pulled]);

  // Another tab saved, or this page came back from the browser's back cache.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === LIBRARY_STORAGE_KEY || event.key === null) read();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) read();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onShow);
    };
  }, [read]);

  useEffect(() => {
    cloudSources.current = null;
    if (!userId) return;
    let cancelled = false;
    void fetchLegacyCloud(userId).then((sources) => {
      if (cancelled || !sources) return;
      cloudSources.current = sources;
      read();
    });
    return () => {
      cancelled = true;
    };
  }, [userId, read]);

  // Old sets that never reached the account go up with the library. Only after
  // the pull, so they join what the account holds instead of replacing it.
  useEffect(() => {
    if (!hydrated || cloudStatus !== "synced") return;
    const timer = window.setTimeout(() => {
      try {
        if (takeLegacyDirty(window.localStorage)) setEdited(true);
      } catch {
        /* Storage blocked: nothing was left unsynced either. */
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hydrated, cloudStatus]);

  const apply = useCallback(
    (change: (current: LibraryStore) => LibraryStore, isEdit = true) => {
      const current = latest.current ?? read();
      const next = change(current);
      if (next === current) return;
      latest.current = next;
      setStore(next);
      setSaveFailed(!saveLibrary(next));
      if (isEdit) setEdited(true);
    },
    [read],
  );

  const createSet = useCallback(
    (input: reducers.CreateInput = {}): string | null => {
      let id: string | null = null;
      apply((current) => {
        const result = reducers.addSet(current, input, Date.now());
        id = result.id;
        return result.store;
      });
      return id;
    },
    [apply],
  );
  const updateSet = useCallback(
    (id: string, patch: reducers.SetPatch) => apply((s) => reducers.patchSet(s, id, patch, Date.now())),
    [apply],
  );
  const updateTemplateConfig = useCallback(
    (id: string, template: TemplateId, config: Record<string, unknown>) =>
      apply((s) => reducers.setTemplateConfig(s, id, template, config)),
    [apply],
  );
  const removeSet = useCallback((id: string) => apply((s) => reducers.removeSet(s, id, Date.now())), [apply]);
  const swapSides = useCallback((id: string) => apply((s) => reducers.swapSides(s, id, Date.now())), [apply]);
  const setActiveSet = useCallback((id: string) => apply((s) => reducers.setActive(s, id), false), [apply]);

  return {
    store,
    hydrated,
    saveFailed,
    cloudStatus,
    createSet,
    updateSet,
    updateTemplateConfig,
    removeSet,
    swapSides,
    setActiveSet,
  };
}
