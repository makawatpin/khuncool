"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import gm from "@/app/game-maker/GameMaker.module.css";
import { APP_ROUTES, PUBLIC_ROUTES } from "@/app/game-maker/routes";
import { templateMeta } from "@/app/game-maker/templates/meta";
import SaveScopeNote from "@/components/SaveScopeNote";
import ShareQuestionSetButton from "@/components/ShareQuestionSetButton";
import Link from "@/components/SiteLink";
import SyncStatus from "@/components/SyncStatus";
import { useAuth } from "@/lib/auth/AuthProvider";
import { gameHref, readiness } from "@/lib/library/games";
import type { CreateInput } from "@/lib/library/reducers";
import { MAX_LIBRARY_SETS, answeredOf, questionsOf, resolveSet } from "@/lib/library/storage";
import { useLibrary } from "@/lib/library/useLibrary";
import type { LibrarySet } from "@/lib/library/types";
import PlayWith from "./PlayWith";
import SetEditor from "./SetEditor";
import { parseSetsView, setsViewToSearch, type SetsView } from "./setsView";

const FULL = `มีครบ ${MAX_LIBRARY_SETS} ชุดแล้ว ลบชุดที่ไม่ใช้ก่อน แล้วลองอีกครั้ง`;

/** These choose the set inside the game. */
const PICK_INSIDE = [
  { label: "🎈 ปาโป่งงานวัด", path: "/balloon-darts", app: "/app/balloon-darts" },
  { label: "🏃 แข่งทีมผ่านด่าน", path: "/team-obby", app: "/app/team-obby" },
  { label: "🫧 AR แตะฟองคำตอบ", path: "/media/ar/bubble-pop", app: "/app/bubble-pop" },
  { label: "↔️ AR เอียงตัวตอบ", path: "/media/ar/lean-quiz", app: "/app/lean-quiz" },
];

/** `embedded`: inside the teacher web app (/app), which has its own navigation. */
export default function QuestionSetsApp({ embedded = false }: { embedded?: boolean } = {}) {
  const router = useRouter();
  const params = useSearchParams();
  const view = parseSetsView(new URLSearchParams(params.toString()));
  const { user, ready } = useAuth();
  const library = useLibrary();
  const { store, hydrated, checking, saveFailed } = library;
  // Until the address says ?set=, this is what keeps a new set on screen.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  // The set beside the list. Kept, so choosing one in another tab does not switch this page.
  const [shownId, setShownId] = useState<string | null>(null);

  const routes = embedded ? APP_ROUTES : PUBLIC_ROUTES;
  const then = view.kind === "list" ? null : view.then;
  const go = (next: SetsView, replace = false) => {
    const href = `${routes.questionSets}${setsViewToSearch(next)}`;
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: next.kind !== "edit" });
  };

  const set: LibrarySet | null =
    view.kind === "edit"
      ? resolveSet(store, view.setId)
      : view.kind === "new"
        ? createdId
          ? resolveSet(store, createdId)
          : null
        : // On a wide screen the list shows with the last set used beside it.
          ((shownId ? resolveSet(store, shownId) : null) ??
          (store.activeSetId ? resolveSet(store, store.activeSetId) : null) ?? store.sets[0] ?? null);
  if (hydrated && set && set.id !== shownId) setShownId(set.id);
  const missing = view.kind === "edit" && hydrated && !set;

  const startNew = () => {
    setCreatedId(null);
    setCreateError(null);
    go({ kind: "new", then: null });
  };
  const open = (id: string) => {
    library.setActiveSet(id);
    setCreateError(null);
    go({ kind: "edit", setId: id, then: null }, view.kind !== "list");
  };
  const create = (input: CreateInput): string | null => {
    const id = library.createSet(input);
    if (!id) {
      setCreateError(FULL);
      return null;
    }
    setCreateError(null);
    setCreatedId(id);
    go({ kind: "edit", setId: id, then }, true);
    return id;
  };
  const remove = (target: LibrarySet) => {
    if (!window.confirm(`ลบชุด “${target.name}” ใช่ไหม ลบแล้วกู้คืนไม่ได้`)) return;
    library.removeSet(target.id);
    setCreatedId(null);
    go({ kind: "list" }, true);
  };

  const game = then ? templateMeta(then) : null;
  const gameReady = then ? readiness(then, set ?? { items: [] }) : null;
  const need = game && gameReady && (gameReady.total === 0 ? `ใส่คำถามพร้อมคำตอบอย่างน้อย ${game.minItems} ข้อ` : gameReady.note);
  const showsList = !then && store.sets.length > 0;
  const listOnly = view.kind === "list";

  return (
    <div className={`${gm.app} ${embedded ? "w-full" : "mx-auto w-[min(1120px,calc(100%-32px))]"}`}>
      {game && then && gameReady ? (
        <header className="mb-5">
          <Link href={routes.home} className="inline-flex min-h-11 items-center font-semibold text-ink-secondary no-underline hover:text-primary">
            ‹ เลือกเกมอื่น
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <h1 className="m-0 text-[26px] font-bold tracking-tight text-ink md:text-[34px]">ใส่คำสำหรับเกม{game.name}</h1>
              {ready && !user && (
                <p className="mb-0 mt-1 text-[15px] text-ink-secondary">ไม่ต้องสมัครก็เล่นได้ ชุดนี้เก็บไว้ในเครื่องนี้</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={gameHref(then, "sample:fruits-en", embedded)} className={`${gm.btnGhost} no-underline`}>
                ลองเล่นด้วยชุดตัวอย่าง
              </Link>
              {set && gameReady.ready ? (
                <Link href={gameHref(then, set.id, embedded)} className={`${gm.btnPlay} no-underline`}>
                  เล่น{game.name} <span aria-hidden="true">▸</span>
                </Link>
              ) : (
                <button type="button" aria-disabled="true" aria-describedby="then-need" className={gm.btnPlay}>
                  เล่น{game.name} <span aria-hidden="true">▸</span>
                </button>
              )}
            </div>
          </div>
          {need && (
            <p id="then-need" className="mb-0 mt-2 text-sm font-semibold text-ink-secondary">
              {need}
            </p>
          )}
        </header>
      ) : (
        <header className={`mb-6 flex-col justify-between gap-4 md:flex-row md:items-end ${listOnly ? "flex" : "hidden lg:flex"}`}>
          <div>
            <h1 className="m-0 text-[26px] font-bold tracking-tight text-ink md:text-[34px]">ชุดคำถามของฉัน</h1>
            <p className="mb-0 mt-1 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
              ใส่คำถามที่นี่ที่เดียว มีคำตอบด้วยก็ได้ แล้วเลือกเกมที่จะเล่น
            </p>
          </div>
          {showsList && (
            <button type="button" onClick={startNew} className={gm.btnPlay}>
              + สร้างชุดใหม่
            </button>
          )}
        </header>
      )}

      <SyncStatus status={library.cloudStatus} />

      {!hydrated || (missing && checking) ? (
        <p className={gm.loading} role="status">
          กำลังเปิดชุดคำถาม…
        </p>
      ) : missing ? (
        <div className={gm.notFound} role="alert">
          <p>ไม่พบชุดนี้ในเครื่องนี้ อาจถูกลบไปแล้ว หรือบันทึกไว้ในเครื่องอื่น</p>
          <button type="button" className={gm.btnPlay} onClick={() => go({ kind: "list" }, true)}>
            ดูชุดทั้งหมด
          </button>
        </div>
      ) : listOnly && store.sets.length === 0 ? (
        <div className="rounded-card-lg border border-dashed border-border-strong bg-white px-6 py-10 text-center">
          <div aria-hidden="true" className="text-5xl">
            📝
          </div>
          <h2 className="mb-0 mt-3 text-xl font-bold text-ink">เริ่มจากชุดแรก</h2>
          <p className="mx-auto mb-0 mt-2 max-w-md text-[15px] leading-relaxed text-ink-secondary">
            พิมพ์ทีละข้อ วางหลายข้อพร้อมกัน หรือนำเข้าจาก Excel ก็ได้
          </p>
          <button type="button" onClick={startNew} className={`${gm.btnPlay} mt-5`}>
            สร้างชุดคำถามแรก
          </button>
        </div>
      ) : (
        <div className={showsList ? "grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]" : undefined}>
          {showsList && (
            <nav
              aria-label="ชุดคำถามทั้งหมด"
              className={`rounded-card-lg border border-border bg-white p-3 lg:sticky lg:top-24 lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto ${listOnly ? "" : "hidden lg:block"}`}
            >
              <p className="m-0 px-2 py-1 text-sm font-semibold text-ink-secondary">{store.sets.length} ชุด</p>
              <ul className="m-0 mt-1 list-none space-y-1 p-0">
                {store.sets.map((item) => {
                  const current = item.id === set?.id;
                  const answers = answeredOf(item).length;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => open(item.id)}
                        aria-current={current && !listOnly ? "true" : undefined}
                        className={`flex min-h-14 w-full items-center justify-between gap-2 rounded-card px-3 py-2 text-left transition hover:bg-surface-light ${
                          current ? "lg:bg-[#eeeeff] lg:text-primary" : "text-ink"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-semibold">{item.name}</span>
                          <span className="block text-[13px] text-ink-secondary">
                            {item.items.length} ข้อ{answers > 0 && ` · มีคำตอบ ${answers}`}
                          </span>
                        </span>
                        <span aria-hidden="true">›</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}

          <div className={`min-w-0 ${listOnly ? "hidden lg:block" : ""}`}>
            {!then && (
              <button type="button" onClick={() => go({ kind: "list" })} className={`${gm.btnBack} mb-2 lg:!hidden`}>
                <span aria-hidden="true">‹</span> ชุดทั้งหมด
              </button>
            )}
            {/* One element for a new set and a stored one, so typed rows survive the address change. */}
            <SetEditor
              set={set ?? undefined}
              forGame={then}
              saveState={saveFailed ? "failed" : set ? "saved" : "draft"}
              createError={createError}
              onCreate={create}
              onUpdate={library.updateSet}
              onSwap={library.swapSides}
              actions={
                set && (
                  <>
                    <ShareQuestionSetButton title={set.name} questions={questionsOf(set)} className={gm.btnGhost} />
                    <button type="button" onClick={() => remove(set)} className={`${gm.btnBack} hover:!text-error`}>
                      ลบชุด
                    </button>
                  </>
                )
              }
            >
              <PlayWith set={set ?? undefined} inApp={embedded} />
            </SetEditor>
          </div>
        </div>
      )}

      {hydrated && !then && store.sets.length > 0 && (
        <section className="mt-6 rounded-card-lg border border-border bg-white p-5" aria-labelledby="pick-inside">
          <h2 id="pick-inside" className="m-0 text-base font-bold text-ink">
            เกมที่เลือกชุดคำถามข้างในเกม
          </h2>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
            {PICK_INSIDE.map((item) => (
              <li key={item.path}>
                <Link href={embedded ? item.app : item.path} className={`${gm.btnGhost} no-underline`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6">
        <SaveScopeNote variant="sidebar" />
        <p className="m-0 text-sm">
          {embedded ? (
            // Leaves the app for a public page: a full load, see components/SiteOnly.tsx.
            <a href="/sets" className="font-semibold text-primary">
              ดูลิงก์ที่เคยแชร์ →
            </a>
          ) : (
            <Link href="/sets" className="font-semibold text-primary">
              ดูลิงก์ที่เคยแชร์ →
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
