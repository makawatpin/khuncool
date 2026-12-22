"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/SiteLink";
import type { TemplateId } from "@/lib/activitySets/types";
import { KcSfx } from "@/lib/kcSfx";
import { gameHref } from "@/lib/library/games";
import type { LibrarySet } from "@/lib/library/types";
import { clearFx, fireworks } from "@/app/gift-exchange/fx";
import GameShell from "./GameShell";
import { gameItems } from "./templates/meta";
import { TEMPLATES, missingItems, templateDef } from "./templates/registry";
import type { View } from "./view";
import styles from "./GameMaker.module.css";

type Props = {
  /** Inside /app, links stay there. */
  inApp: boolean;
  set: LibrarySet;
  /** A sample: nothing is saved, and "edit" means writing a set of one's own. */
  sample: boolean;
  template: TemplateId;
  onStart(setId: string, template: TemplateId): void;
  /** Must be stable (it feeds the game's stable onConfigChange). */
  onConfigChange(setId: string, template: TemplateId, config: Record<string, unknown>): void;
  onNavigate(view: View): void;
  onEdit(): void;
};

/** Games the teacher judges, which open with the same set. */
const TEACHER_GAMES = [
  { id: "random-question", label: "สุ่มคำถาม" },
  { id: "mystery-board", label: "ป้ายปริศนา" },
] as const;

export default function PlayView({ inApp, set, sample, template, onStart, onConfigChange, onNavigate, onEdit }: Props) {
  const def = templateDef(template);
  const need = missingItems(template, set);
  const [run, setRun] = useState(0);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | undefined>();
  const [shownTemplate, setShownTemplate] = useState(template);
  // The game sees only the items it can use; the rest of this page sees the whole set.
  const items = useMemo(() => gameItems(template, { items: set.items }), [template, set.items]);
  const playSet = useMemo(() => ({ ...set, items }), [set, items]);

  // A new game from the bar or the end screen starts fresh.
  if (shownTemplate !== template) {
    setShownTemplate(template);
    setFinished(false);
    setProgress(undefined);
  }

  // Stable callbacks: games may put them in effect deps without looping.
  const setId = set.id;
  const handleConfigChange = useCallback(
    (config: Record<string, unknown>) => onConfigChange(setId, template, config),
    [onConfigChange, setId, template],
  );
  const handleProgress = useCallback((done: number, total: number) => {
    setProgress((current) =>
      current && current.done === done && current.total === total ? current : { done, total },
    );
  }, []);
  const handleFinish = useCallback(() => {
    KcSfx.play("win");
    setFinished(true);
  }, []);

  // The end screen opens with fireworks over the stage.
  const endFxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = endFxRef.current;
    if (finished) fireworks(host, 7);
    return () => clearFx(host);
  }, [finished]);

  // Starting a game remembers it as the set's lastTemplate for "เล่นต่อ".
  useEffect(() => {
    if (need === 0 && set.lastTemplate !== template) onStart(set.id, template);
  }, [need, set.id, set.lastTemplate, template, onStart]);

  // Restart remounts the game through its key.
  const restart = () => {
    setFinished(false);
    setProgress(undefined);
    setRun((n) => n + 1);
  };
  const switchTo = (id: TemplateId) => {
    KcSfx.play("click");
    onNavigate({ kind: "play", setId: set.id, template: id });
  };
  const editLabel = sample ? "ใส่คำของฉันเอง" : "แก้ชุดนี้";
  const others = TEMPLATES.filter((t) => t.id !== template && missingItems(t.id, set) === 0);
  const Game = def.Component;

  return (
    <div className={styles.play}>
      <nav className={styles.playBar} aria-label="เปลี่ยนเกม">
        <button type="button" className={styles.btnBack} onClick={onEdit}>
          <span aria-hidden="true">‹</span> {editLabel}
        </button>
        <span className={styles.playSetName}>{set.name}</span>
        <div className={styles.switcher}>
          <span className={styles.switcherLabel}>เปลี่ยนเกม</span>
          {TEMPLATES.map((t) => {
            const short = missingItems(t.id, set);
            return (
              <button
                key={t.id}
                type="button"
                className={styles.chip}
                aria-current={t.id === template ? "true" : undefined}
                aria-disabled={short > 0 || undefined}
                title={short > 0 ? `ต้องมีอีก ${short} ข้อ` : undefined}
                onClick={() => {
                  if (t.id !== template && short === 0) switchTo(t.id);
                }}
              >
                <span aria-hidden="true">{t.icon}</span> {t.name}
                {short > 0 && <span className={styles.srOnly}> ต้องมีอีก {short} ข้อ</span>}
              </button>
            );
          })}
        </div>
        {!sample && (
          <div className={styles.switcher}>
            <span className={styles.switcherLabel}>ครูถามเอง</span>
            {TEACHER_GAMES.map((game) => (
              <Link key={game.id} href={gameHref(game.id, set.id, inApp)} className={styles.chip}>
                {game.label}
              </Link>
            ))}
          </div>
        )}
      </nav>
      <GameShell title={def.name} theme={template} icon={def.icon} progress={progress} onRestart={restart}>
        {need > 0 ? (
          <div className={styles.endScreen}>
            <p className={styles.endTitle}>
              ชุดนี้ต้องมีอีก {need} ข้อ ถึงจะเล่น{def.name}ได้
            </p>
            <button type="button" className={`${styles.btnPlay} ${styles.stageBtn}`} onClick={onEdit}>
              {editLabel}
            </button>
          </div>
        ) : finished ? (
          <div className={styles.endScreen} role="status">
            <p className={styles.endTrophy} aria-hidden="true">
              🏆
            </p>
            <p className={styles.endTitle}>จบเกมแล้ว เก่งมาก!</p>
            <div className={styles.endActions}>
              <button type="button" className={`${styles.btnPlay} ${styles.stageBtn}`} onClick={restart}>
                เล่นอีกครั้ง
              </button>
              <button type="button" className={`${styles.btnGhost} ${styles.stageBtn}`} onClick={onEdit}>
                {editLabel}
              </button>
            </div>
            {!sample && (
              <div className={styles.endOthers}>
                <p className={styles.endLabel}>ให้ครูถามเอง</p>
                <div className={styles.endOtherList}>
                  {TEACHER_GAMES.map((game) => (
                    <Link key={game.id} href={gameHref(game.id, set.id, inApp)} className={`${styles.btnGhost} ${styles.stageBtn}`}>
                      {game.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {others.length > 0 && (
              <div className={styles.endOthers}>
                <p className={styles.endLabel}>เปลี่ยนเป็นเกมอื่น</p>
                <div className={styles.endOtherList}>
                  {others.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`${styles.btnGhost} ${styles.stageBtn}`}
                      onClick={() => switchTo(t.id)}
                    >
                      <span aria-hidden="true">{t.icon}</span> {t.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <Game
            key={`${template}-${run}`}
            set={playSet}
            config={set.templateConfig[template] ?? {}}
            onConfigChange={handleConfigChange}
            onProgress={handleProgress}
            onFinish={handleFinish}
          />
        )}
        <div ref={endFxRef} className={styles.endFx} aria-hidden="true" />
      </GameShell>
    </div>
  );
}
