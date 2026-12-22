"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { KcSfx } from "@/lib/kcSfx";
import { useStage } from "@/app/media/_stage/useStage";
import styles from "./GameMaker.module.css";

/** 20px line icons for the stage chrome, drawn in currentColor. */
function Icon({ name }: { name: "restart" | "sound" | "muted" | "expand" | "collapse" }) {
  const paths = {
    restart: "M4 10a6 6 0 1 0 1.8-4.3M4 3.5V6h2.5",
    sound: "M4 8v4h3l4 3V5L7 8H4zm10-1a4 4 0 0 1 0 6",
    muted: "M4 8v4h3l4 3V5L7 8H4zm9.5 0 4 4m0-4-4 4",
    expand: "M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4",
    collapse: "M8 4v4H4M12 4v4h4M8 16v-4H4M12 16v-4h4",
  };
  return (
    <svg
      className={styles.chromeIcon}
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** Soft shapes floating behind the game: position, size, drift delay. */
const DECOR: Array<CSSProperties & { glyph: string }> = [
  { glyph: "★", left: "4%", top: "14%", fontSize: "7cqmin", animationDelay: "0s" },
  { glyph: "●", left: "88%", top: "10%", fontSize: "9cqmin", animationDelay: "-2s" },
  { glyph: "✦", left: "92%", top: "62%", fontSize: "6cqmin", animationDelay: "-4s" },
  { glyph: "●", left: "6%", top: "78%", fontSize: "11cqmin", animationDelay: "-1s" },
  { glyph: "★", left: "48%", top: "88%", fontSize: "5cqmin", animationDelay: "-3s" },
  { glyph: "✦", left: "30%", top: "6%", fontSize: "4.5cqmin", animationDelay: "-5s" },
  { glyph: "●", left: "70%", top: "84%", fontSize: "6cqmin", animationDelay: "-2.5s" },
];

type Props = {
  title: string;
  /** Picks the colour theme of the stage (one per template). */
  theme?: string;
  /** Emoji shown before the title. */
  icon?: string;
  progress?: { done: number; total: number };
  /** Omit it where starting over is not this bar's job (live rooms). */
  onRestart?(): void;
  children: ReactNode;
};

/** The projected stage every template plays in: title, progress, restart,
 *  sound and fullscreen in one bar; the game fills the rest. */
export default function GameShell({ title, theme, icon, progress, onRestart, children }: Props) {
  const { stageProps, isFull, toggle } = useStage<HTMLDivElement>();
  const [muted, setMuted] = useState(() => KcSfx.isMuted());

  return (
    <div {...stageProps} className={`kc-stage ${styles.stage}`} data-theme={theme}>
      <div className={`kc-stage-body ${styles.shell}`}>
        <div className={styles.decor} aria-hidden="true">
          {DECOR.map((d, i) => (
            <span key={i} className={styles.decorBit} style={d}>
              {d.glyph}
            </span>
          ))}
        </div>
        <div className={styles.shellBar}>
          <h2 className={styles.shellTitle}>
            {icon && (
              <span className={styles.shellIcon} aria-hidden="true">
                {icon}
              </span>
            )}
            {title}
          </h2>
          {progress && (
            <p className={styles.shellProgress} aria-label={`ข้อที่ ${progress.done} จาก ${progress.total}`}>
              {progress.done}/{progress.total}
            </p>
          )}
          <div className={styles.shellActions}>
            {onRestart && (
              <button
                type="button"
                className={`kc-tap-chrome ${styles.chromeBtn}`}
                onClick={() => {
                  KcSfx.play("click");
                  onRestart();
                }}
              >
                <Icon name="restart" />
                <span className={styles.chromeLabel}>เริ่มใหม่</span>
              </button>
            )}
            <button
              type="button"
              className={`kc-tap-chrome ${styles.chromeBtn}`}
              aria-pressed={muted}
              aria-label="ปิดเสียง"
              onClick={() => {
                setMuted(KcSfx.toggleMuted());
                KcSfx.play("click");
              }}
            >
              <Icon name={muted ? "muted" : "sound"} />
            </button>
            <button
              type="button"
              className={`kc-tap-chrome ${styles.chromeBtn}`}
              aria-label={isFull ? "ออกจากเต็มจอ" : "เต็มจอ"}
              onClick={() => void toggle()}
            >
              <Icon name={isFull ? "collapse" : "expand"} />
            </button>
          </div>
        </div>
        <div className={styles.shellPlay}>{children}</div>
      </div>
    </div>
  );
}
