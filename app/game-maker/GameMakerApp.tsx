"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";
import { useActivitySets } from "@/lib/activitySets/useActivitySets";
import { MAX_SETS } from "@/lib/activitySets/storage";
import { useTrackToolUse } from "@/lib/trackToolEvent";
import HomeView from "./HomeView";
import PlayView from "./PlayView";
import SetEditor, { type CreateInput } from "./SetEditor";
import { parseView, viewToSearch, type View } from "./view";
import { PUBLIC_ROUTES, type GameMakerRoutes } from "./routes";
import styles from "./GameMaker.module.css";

// Loaded only when a teacher opens a live room.
const LiveHost = dynamic(() => import("./live/LiveHost"), { ssr: false });

const CREATE_FAILED = `สร้างชุดใหม่ไม่ได้ เพราะมีครบ ${MAX_SETS} ชุดแล้ว ลบชุดที่ไม่ใช้ในหน้าแรกก่อน แล้วลองอีกครั้ง`;

/** Home → editor → play, with the view in the query string so Back and
 *  reload both work. */
export default function GameMakerApp({ routes = PUBLIC_ROUTES }: { routes?: GameMakerRoutes } = {}) {
  useTrackToolUse("game-maker");
  const router = useRouter();
  const params = useSearchParams();
  const view = parseView(new URLSearchParams(params.toString()));
  const { store, hydrated, createSet, updateSet, updateTemplateConfig, removeSet, swapSides } =
    useActivitySets();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const linkQuestionSet = useCallback(
    (setId: string, questionSetId: string) => updateSet(setId, { questionSetId }),
    [updateSet],
  );

  const navigate = useCallback(
    (next: View, opts: { replace?: boolean } = {}) => {
      const href = `${routes.home}${viewToSearch(next)}`;
      if (opts.replace) router.replace(href, { scroll: false });
      else router.push(href);
    },
    [router, routes.home],
  );

  // A draft becomes ?set=<id> only once the new set is really in the store.
  // createSet batches with setPendingId, so this effect sees both together.
  useEffect(() => {
    if (!pendingId) return;
    const landed = store.sets.some((set) => set.id === pendingId);
    const timer = window.setTimeout(() => {
      setPendingId(null);
      if (landed) navigate({ kind: "edit", setId: pendingId }, { replace: true });
      else setCreateError(CREATE_FAILED);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pendingId, store.sets, navigate]);

  const create = useCallback(
    (input: CreateInput): string | null => {
      const { labelA, labelB, ...rest } = input;
      const id = createSet(rest);
      if (!id) {
        setCreateError(CREATE_FAILED);
        return null;
      }
      setCreateError(null);
      updateSet(id, { labelA, labelB });
      setPendingId(id);
      return id;
    },
    [createSet, updateSet],
  );

  const onStart = useCallback(
    (setId: string, template: TemplateId) => updateSet(setId, { lastTemplate: template }),
    [updateSet],
  );

  const deleteSet = (set: ActivitySet) => {
    if (window.confirm(`ลบชุด “${set.name}” ใช่ไหม ลบแล้วกู้คืนไม่ได้`)) removeSet(set.id);
  };

  const findSet = (id: string) => store.sets.find((set) => set.id === id);

  if (view.kind === "home") {
    return (
      <div className={styles.app}>
        <HomeView
          sets={store.sets}
          hydrated={hydrated}
          basePath={routes.home}
          onNavigate={navigate}
          onDelete={deleteSet}
        />
      </div>
    );
  }

  const set = view.kind === "new" ? undefined : findSet(view.setId);

  if (view.kind !== "new" && !set) {
    return (
      <div className={styles.app}>
        {hydrated ? (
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
        <LiveHost set={set} onEdit={() => navigate({ kind: "edit", setId: set.id })} />
      </div>
    );
  }

  if (view.kind === "play" && set) {
    return (
      <div className={styles.app}>
        <PlayView
          routes={routes}
          set={set}
          template={view.template}
          onStart={onStart}
          onConfigChange={updateTemplateConfig}
          onNavigate={navigate}
          onLinkQuestionSet={linkQuestionSet}
        />
      </div>
    );
  }

  return (
    <div className={styles.app}>
      {/* Same element for ?new= and ?set= so the draft's rows survive the URL change. */}
      <SetEditor
        set={set}
        template={view.kind === "new" ? view.template : (set?.lastTemplate ?? "matching")}
        createError={createError}
        onCreate={create}
        onUpdate={updateSet}
        onSwap={swapSides}
        onPlay={(setId, template) => {
          updateSet(setId, { lastTemplate: template });
          navigate({ kind: "play", setId, template });
        }}
        onLive={(setId) => navigate({ kind: "live", setId })}
        onHome={() => navigate({ kind: "home" })}
      />
    </div>
  );
}
