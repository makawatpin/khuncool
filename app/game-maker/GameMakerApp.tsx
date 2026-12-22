"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { TemplateId } from "@/lib/activitySets/types";
import { resolveSet } from "@/lib/library/storage";
import { useLibrary } from "@/lib/library/useLibrary";
import { setsViewToSearch } from "@/app/question-sets/setsView";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import HomeView from "./HomeView";
import PickView from "./PickView";
import PlayView from "./PlayView";
import { isSampleId, sampleSet } from "./sampleSet";
import { parseView, viewToSearch, type View } from "./view";
import { PUBLIC_ROUTES, isAppRoutes, type GameMakerRoutes } from "./routes";
import styles from "./GameMaker.module.css";

// Loaded only when a teacher opens a live room.
const LiveHost = dynamic(() => import("./live/LiveHost"), { ssr: false });

/** Pick a game → pick a question set → play. Sets are written on the
 *  question-set page. The view is in the query string so Back and reload
 *  both work. */
export default function GameMakerApp({ routes = PUBLIC_ROUTES }: { routes?: GameMakerRoutes } = {}) {
  useTrackToolUse("game-maker");
  const router = useRouter();
  const params = useSearchParams();
  const view = parseView(new URLSearchParams(params.toString()));
  const { store, hydrated, checking, updateSet, updateTemplateConfig } = useLibrary();

  /** Settings changed while playing a sample. Gone with the page, like the sample. */
  const [sampleConfig, setSampleConfig] = useState<Record<string, Record<string, unknown>>>({});

  const editHref = useCallback(
    (setId: string, then: TemplateId | null = null) => `${routes.questionSets}${setsViewToSearch({ kind: "edit", setId, then })}`,
    [routes.questionSets],
  );
  const newHref = useCallback(
    (then: TemplateId) => `${routes.questionSets}${setsViewToSearch({ kind: "new", then })}`,
    [routes.questionSets],
  );

  const navigate = useCallback((next: View) => router.push(`${routes.home}${viewToSearch(next)}`), [router, routes.home]);

  // Writing happens on the question-set page: old editor links go there, and so
  // does picking a game with no set to play yet.
  const elsewhere =
    view.kind === "new"
      ? newHref(view.template)
      : view.kind === "edit"
        ? editHref(view.setId)
        : view.kind === "pick" && hydrated && store.sets.length === 0
          ? newHref(view.template)
          : null;
  useEffect(() => {
    if (elsewhere) router.replace(elsewhere);
  }, [elsewhere, router]);

  const onStart = useCallback(
    (setId: string, template: TemplateId) => updateSet(setId, { lastTemplate: template }),
    [updateSet],
  );
  const onSampleConfig = useCallback(
    (_setId: string, template: TemplateId, config: Record<string, unknown>) =>
      setSampleConfig((all) => ({ ...all, [template]: { ...all[template], ...config } })),
    [],
  );

  const setId = view.kind === "play" || view.kind === "live" ? view.setId : null;
  const template = view.kind === "play" ? view.template : null;
  const found = setId && template ? sampleSet(setId, template) : null;
  const sample = found && { ...found, templateConfig: sampleConfig };
  const set = sample ?? (setId ? resolveSet(store, setId) : null);

  if (elsewhere || (view.kind === "pick" && !hydrated)) {
    return (
      <div className={styles.app}>
        <p className={styles.loading} role="status">
          กำลังเปิดชุดคำถาม…
        </p>
      </div>
    );
  }

  if (view.kind === "pick") {
    return (
      <div className={styles.app}>
        <PickView
          sets={store.sets}
          template={view.template}
          inApp={isAppRoutes(routes)}
          homeHref={routes.home}
          newHref={newHref(view.template)}
          editHref={(id) => editHref(id, view.template)}
        />
      </div>
    );
  }

  if (setId && !set) {
    return (
      <div className={styles.app}>
        {(hydrated && !checking) || isSampleId(setId) ? (
          <div className={styles.notFound} role="alert">
            <p>ไม่พบชุดนี้ในเครื่องนี้ อาจถูกลบไปแล้ว หรือบันทึกไว้ในเครื่องอื่น</p>
            <button type="button" className={styles.btnPlay} onClick={() => navigate({ kind: "home" })}>
              กลับไปหน้าเกมทั้งหมด
            </button>
          </div>
        ) : (
          <p className={styles.loading} role="status">
            กำลังเปิดชุด…
          </p>
        )}
      </div>
    );
  }

  if (view.kind === "live" && set) {
    return (
      <div className={styles.app}>
        <LiveHost set={set} onEdit={() => router.push(editHref(set.id))} />
      </div>
    );
  }

  if (view.kind === "play" && set) {
    return (
      <div className={styles.app}>
        <PlayView
          inApp={isAppRoutes(routes)}
          set={set}
          sample={sample !== null}
          template={view.template}
          onStart={onStart}
          onConfigChange={sample ? onSampleConfig : updateTemplateConfig}
          onNavigate={navigate}
          onEdit={() => router.push(sample ? newHref(view.template) : editHref(set.id, view.template))}
        />
      </div>
    );
  }

  return (
    <div className={styles.app}>
      <HomeView
        sets={store.sets}
        hydrated={hydrated}
        basePath={routes.home}
        editHref={editHref}
        onNavigate={navigate}
      />
    </div>
  );
}
