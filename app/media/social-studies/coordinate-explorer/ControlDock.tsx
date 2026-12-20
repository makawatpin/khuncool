"use client";

/*
 * The bottom bar. Secondary tools on the left, one primary action on the
 * right whose label follows the round (spec §7.1), in reach of a right thumb
 * holding an iPad. Secondary buttons collapse to icons on narrow stages.
 */

import styles from "./CoordinateExplorer.module.css";

type Props = {
  primary: { label: string; onClick(): void; disabled?: boolean; hint?: string } | null;
  canUndo: boolean;
  onUndo(): void;
  relief: boolean;
  onRelief(): void;
  view: "asean" | "thailand";
  onView(): void;
};

export default function ControlDock({ primary, canUndo, onUndo, relief, onRelief, view, onView }: Props) {
  return (
    <div className={styles.dock}>
      <div className={styles.dockTools}>
        <button type="button" className={`${styles.toolBtn} kc-tap`} onClick={onUndo} disabled={!canUndo} aria-label="ย้อนหมุดล่าสุด">
          <span aria-hidden="true">↶</span>
          <span className={styles.toolLabel}>ย้อน</span>
        </button>
        <button type="button" className={`${styles.toolBtn} kc-tap`} onClick={onRelief} aria-pressed={relief} aria-label="ภูมิประเทศ">
          <span aria-hidden="true">⛰</span>
          <span className={styles.toolLabel}>ภูมิประเทศ</span>
        </button>
        <button type="button" className={`${styles.toolBtn} kc-tap`} onClick={onView} aria-label={view === "asean" ? "ซูมไปประเทศไทย" : "ดูทั้งอาเซียน"}>
          <span aria-hidden="true">{view === "asean" ? "🔍" : "🌏"}</span>
          <span className={styles.toolLabel}>{view === "asean" ? "ไทย" : "อาเซียน"}</span>
        </button>
      </div>
      {primary && (
        <div className={styles.primaryWrap}>
          {primary.hint && <span className={styles.primaryHint}>{primary.hint}</span>}
          <button type="button" className={`${styles.primary} kc-tap`} onClick={primary.onClick} disabled={primary.disabled}>
            {primary.label}
          </button>
        </div>
      )}
    </div>
  );
}
