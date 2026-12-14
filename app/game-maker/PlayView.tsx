"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";
import { KcSfx } from "@/lib/kcSfx";
import GameShell from "./GameShell";
import { TEMPLATES, missingItems, templateDef } from "./templates/registry";
import type { View } from "./view";
import styles from "./GameMaker.module.css";

type Props = {
  set: ActivitySet;
  template: TemplateId;
  onStart(setId: string, template: TemplateId): void;
  /** Must be stable (it feeds the game's stable onConfigChange). */
  onConfigChange(setId: string, template: TemplateId, config: Record<string, unknown>): void;
  onNavigate(view: View): void;
};

export default function PlayView({ set, template, onStart, onConfigChange, onNavigate }: Props) {
  const def = templateDef(template);
  const need = missingItems(template, set);
  const [run, setRun] = useState(0);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | undefined>();
  const [shownTemplate, setShownTemplate] = useState(template);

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
  const edit = () => onNavigate({ kind: "edit", setId: set.id });
  const others = TEMPLATES.filter((t) => t.id !== template && missingItems(t.id, set) === 0);
  const Game = def.Component;

  return (
    <div className={styles.play}>
      <nav className={styles.playBar} aria-label="เปลี่ยนเกม">
        <button type="button" className={styles.btnBack} onClick={edit}>
          <span aria-hidden="true">‹</span> แก้ชุดนี้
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
      </nav>

      <GameShell title={def.name} progress={progress} onRestart={restart}>
        {need > 0 ? (
          <div className={styles.endScreen}>
            <p className={styles.endTitle}>
              ชุดนี้ต้องมีอีก {need} ข้อ ถึงจะเล่น{def.name}ได้
            </p>
            <button type="button" className={`${styles.btnPlay} ${styles.stageBtn}`} onClick={edit}>
              แก้ชุดนี้
            </button>
          </div>
        ) : finished ? (
          <div className={styles.endScreen} role="status">
            <p className={styles.endTitle}>จบเกมแล้ว เก่งมาก!</p>
            <div className={styles.endActions}>
              <button type="button" className={`${styles.btnPlay} ${styles.stageBtn}`} onClick={restart}>
                เล่นอีกครั้ง
              </button>
              <button type="button" className={`${styles.btnGhost} ${styles.stageBtn}`} onClick={edit}>
                แก้ชุดนี้
              </button>
            </div>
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
            set={set}
            config={set.templateConfig[template] ?? {}}
            onConfigChange={handleConfigChange}
            onProgress={handleProgress}
            onFinish={handleFinish}
          />
        )}
      </GameShell>
    </div>
  );
}
