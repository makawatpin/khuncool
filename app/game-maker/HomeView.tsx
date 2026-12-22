"use client";

import Link from "@/components/SiteLink";
import { readiness } from "@/lib/library/games";
import { answeredOf } from "@/lib/library/storage";
import type { LibrarySet } from "@/lib/library/types";
import { TEMPLATE_META, missingItems } from "./templates/meta";
import { viewToSearch, type View } from "./view";
import styles from "./GameMaker.module.css";

type Props = {
  sets: LibrarySet[];
  hydrated: boolean;
  /** Path of the game maker page (public or inside /app). */
  basePath: string;
  /** Where a set is written: the question-set page. */
  editHref(setId: string): string;
  onNavigate(view: View): void;
};

/** Where "เล่นต่อ" goes: the last game played if the set still fits it,
 *  else the first game it fits. Null when every game here still needs more. */
export function resumeView(set: LibrarySet): View | null {
  const order = set.lastTemplate
    ? [set.lastTemplate, ...TEMPLATE_META.map((t) => t.id).filter((id) => id !== set.lastTemplate)]
    : TEMPLATE_META.map((t) => t.id);
  const playable = order.find((id) => missingItems(id, set) === 0);
  return playable ? { kind: "play", setId: set.id, template: playable } : null;
}

export default function HomeView({ sets, hydrated, basePath, editHref, onNavigate }: Props) {
  return (
    <div className={styles.home}>
      {hydrated && sets.length > 0 && (
        <section aria-labelledby="gm-my-sets">
          <h2 id="gm-my-sets" className={styles.sectionTitle}>
            ชุดคำถามของฉัน
          </h2>
          <ul className={styles.setList}>
            {sets.map((set) => {
              const resume = resumeView(set);
              const answers = answeredOf(set).length;
              return (
              <li key={set.id} className={styles.setRow}>
                <div className={styles.setInfo}>
                  <span className={styles.setName}>{set.name}</span>
                  <span className={styles.setCount}>
                    {set.items.length} ข้อ{answers < set.items.length && ` · มีคำตอบ ${answers}`}
                  </span>
                </div>
                <div className={styles.setActions}>
                  {resume && (
                    <button type="button" className={styles.btnPrimarySm} onClick={() => onNavigate(resume)}>
                      เล่นต่อ
                    </button>
                  )}
                  {readiness("live", set).ready && (
                    <button
                      type="button"
                      className={styles.btnGhost}
                      aria-label={`เล่นสดชุด ${set.name} ให้นักเรียนเข้าเล่นด้วยมือถือ`}
                      onClick={() => onNavigate({ kind: "live", setId: set.id })}
                    >
                      <span aria-hidden="true">📱</span> เล่นสด
                    </button>
                  )}
                  <Link href={editHref(set.id)} className={styles.btnGhost} aria-label={`แก้ชุด ${set.name}`}>
                    แก้
                  </Link>
                </div>
              </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="gm-pick">
        <h2 id="gm-pick" className={styles.sectionTitle}>
          เลือกเกม
        </h2>
        <ul className={styles.cards}>
          {TEMPLATE_META.map((t) => (
            <li key={t.id}>
              <Link
                href={`${basePath}${viewToSearch({ kind: "pick", template: t.id })}`}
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
