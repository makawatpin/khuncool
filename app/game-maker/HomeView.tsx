"use client";

import Link from "next/link";
import type { ActivitySet } from "@/lib/activitySets/types";
import { liveMissing } from "@/lib/live/content";
import { TEMPLATE_META, missingItems } from "./templates/meta";
import { viewToSearch, type View } from "./view";
import styles from "./GameMaker.module.css";

type Props = {
  sets: ActivitySet[];
  hydrated: boolean;
  /** Path of the game maker page (public or inside /app). */
  basePath: string;
  onNavigate(view: View): void;
  onDelete(set: ActivitySet): void;
};

/** Where "เล่นต่อ" goes: the last game played if the set still fits it,
 *  else the first game it fits, else the editor to add more items. */
export function resumeView(set: ActivitySet): View {
  const order = set.lastTemplate
    ? [set.lastTemplate, ...TEMPLATE_META.map((t) => t.id).filter((id) => id !== set.lastTemplate)]
    : TEMPLATE_META.map((t) => t.id);
  const playable = order.find((id) => missingItems(id, set) === 0);
  return playable
    ? { kind: "play", setId: set.id, template: playable }
    : { kind: "edit", setId: set.id };
}

export default function HomeView({ sets, hydrated, basePath, onNavigate, onDelete }: Props) {
  return (
    <div className={styles.home}>
      {hydrated && sets.length > 0 && (
        <section aria-labelledby="gm-my-sets">
          <h2 id="gm-my-sets" className={styles.sectionTitle}>
            เกมของฉัน
          </h2>
          <ul className={styles.setList}>
            {sets.map((set) => (
              <li key={set.id} className={styles.setRow}>
                <div className={styles.setInfo}>
                  <span className={styles.setName}>{set.name}</span>
                  <span className={styles.setCount}>{set.items.length} ข้อ</span>
                </div>
                <div className={styles.setActions}>
                  <button
                    type="button"
                    className={styles.btnPrimarySm}
                    onClick={() => onNavigate(resumeView(set))}
                  >
                    เล่นต่อ
                  </button>
                  {liveMissing("quiz", set.items) === 0 && (
                    <button
                      type="button"
                      className={styles.btnGhost}
                      aria-label={`เล่นสดชุด ${set.name} ให้นักเรียนเข้าเล่นด้วยมือถือ`}
                      onClick={() => onNavigate({ kind: "live", setId: set.id })}
                    >
                      <span aria-hidden="true">📱</span> เล่นสด
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => onNavigate({ kind: "edit", setId: set.id })}
                  >
                    แก้
                  </button>
                  <button
                    type="button"
                    className={styles.btnIcon}
                    aria-label={`ลบชุด ${set.name}`}
                    onClick={() => onDelete(set)}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="gm-pick">
        <h2 id="gm-pick" className={styles.sectionTitle}>
          {sets.length > 0 ? "สร้างชุดใหม่ เลือกเกม" : "เลือกเกม แล้วกรอกคำของครู"}
        </h2>
        <ul className={styles.cards}>
          {TEMPLATE_META.map((t) => (
            <li key={t.id}>
              <Link
                href={`${basePath}${viewToSearch({ kind: "new", template: t.id })}`}
                prefetch={false}
                className={styles.card}
                data-template={t.id}
              >
                <span className={styles.cardIcon} aria-hidden="true">
                  {t.icon}
                </span>
                <span className={styles.cardName}>{t.name}</span>
                <span className={styles.cardBlurb}>{t.blurb}</span>
                <span className={styles.cardMin}>
                  {t.minItems === 1 ? "เริ่มได้ตั้งแต่ 1 ข้อ" : `ใช้อย่างน้อย ${t.minItems} ข้อ`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
