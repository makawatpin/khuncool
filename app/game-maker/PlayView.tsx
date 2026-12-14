"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuestionSets } from "@/lib/questionSets/useQuestionSets";
import type { ActivitySet, TemplateId } from "@/lib/activitySets/types";
import { KcSfx } from "@/lib/kcSfx";
import { clearFx, fireworks } from "@/app/gift-exchange/fx";
import GameShell from "./GameShell";
import { HANDOFF_FULL_MESSAGE, planHandoff } from "./handoff";
import { TEMPLATES, missingItems, templateDef } from "./templates/registry";
import type { View } from "./view";
import type { GameMakerRoutes } from "./routes";
import styles from "./GameMaker.module.css";

type Props = {
  /** Where the hand-off buttons go (public tools or their /app pages). */
  routes: GameMakerRoutes;
  set: ActivitySet;
  template: TemplateId;
  onStart(setId: string, template: TemplateId): void;
  /** Must be stable (it feeds the game's stable onConfigChange). */
  onConfigChange(setId: string, template: TemplateId, config: Record<string, unknown>): void;
  onNavigate(view: View): void;
  /** Remembers which question set this activity set was sent to. */
  onLinkQuestionSet(setId: string, questionSetId: string): void;
};

type Tool = { path: string; label: string };
const handoffTools = (routes: GameMakerRoutes): Tool[] => [
  { path: routes.randomQuestion, label: "สุ่มคำถาม" },
  { path: routes.mysteryBoard, label: "Mystery Board" },
];

export default function PlayView({ routes, set, template, onStart, onConfigChange, onNavigate, onLinkQuestionSet }: Props) {
  const def = templateDef(template);
  const TOOLS = handoffTools(routes);
  const need = missingItems(template, set);
  const [run, setRun] = useState(0);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | undefined>();
  const [shownTemplate, setShownTemplate] = useState(template);
  const router = useRouter();
  const questionSets = useQuestionSets();
  const [sending, setSending] = useState(false);
  const [handoffFull, setHandoffFull] = useState(false);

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
  // Click-only: writes the a-values to the question library, then opens the tool.
  const sendTo = (tool: Tool) => {
    if (sending || !questionSets.hydrated) return;
    const { store } = questionSets;
    const plan = planHandoff(
      set,
      store.sets.map((q) => q.id),
      store.sets.length,
    );
    if (plan.action === "full") {
      setHandoffFull(true);
      return;
    }
    setHandoffFull(false);
    setSending(true);
    const questions = set.items.map((item) => item.a);
    let questionSetId: string;
    if (plan.action === "update") {
      questionSetId = plan.id;
      questionSets.updateSet(questionSetId, { name: set.name, questions });
    } else {
      questionSetId = questionSets.createSet(set.name, questions);
      onLinkQuestionSet(set.id, questionSetId);
    }
    router.push(`${tool.path}?fromSet=${encodeURIComponent(questionSetId)}`);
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
        <div className={styles.switcher}>
          <span className={styles.switcherLabel}>ส่งไปเครื่องมือ</span>
          {TOOLS.map((tool) => (
            <button
              key={tool.path}
              type="button"
              className={styles.chip}
              disabled={sending || !questionSets.hydrated}
              onClick={() => sendTo(tool)}
            >
              {tool.label}
            </button>
          ))}
        </div>
      </nav>
      <p className={styles.handoffMsg} role="status">
        {handoffFull ? HANDOFF_FULL_MESSAGE : ""}
      </p>

      <GameShell title={def.name} theme={template} icon={def.icon} progress={progress} onRestart={restart}>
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
            <p className={styles.endTrophy} aria-hidden="true">
              🏆
            </p>
            <p className={styles.endTitle}>จบเกมแล้ว เก่งมาก!</p>
            <div className={styles.endActions}>
              <button type="button" className={`${styles.btnPlay} ${styles.stageBtn}`} onClick={restart}>
                เล่นอีกครั้ง
              </button>
              <button type="button" className={`${styles.btnGhost} ${styles.stageBtn}`} onClick={edit}>
                แก้ชุดนี้
              </button>
            </div>
            <div className={styles.endOthers}>
              <p className={styles.endLabel}>ส่งไปเครื่องมืออื่น</p>
              <div className={styles.endOtherList}>
                {TOOLS.map((tool) => (
                  <button
                    key={tool.path}
                    type="button"
                    className={`${styles.btnGhost} ${styles.stageBtn}`}
                    disabled={sending || !questionSets.hydrated}
                    onClick={() => sendTo(tool)}
                  >
                    {tool.label}
                  </button>
                ))}
              </div>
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
        <div ref={endFxRef} className={styles.endFx} aria-hidden="true" />
      </GameShell>
    </div>
  );
}
