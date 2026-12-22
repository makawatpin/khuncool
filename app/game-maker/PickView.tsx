"use client";

import Link from "@/components/SiteLink";
import type { TemplateId } from "@/lib/activitySets/types";
import { gameHref, readiness } from "@/lib/library/games";
import type { LibrarySet } from "@/lib/library/types";
import { SAMPLE_ID } from "./sampleSet";
import { templateMeta } from "./templates/meta";
import styles from "./GameMaker.module.css";

type Props = {
  sets: LibrarySet[];
  template: TemplateId;
  inApp: boolean;
  homeHref: string;
  newHref: string;
  editHref(setId: string): string;
};

/** Which question set to play this game with. Sets it can play come first. */
export default function PickView({ sets, template, inApp, homeHref, newHref, editHref }: Props) {
  const game = templateMeta(template);
  const rows = sets.map((set) => ({ set, fit: readiness(template, set) }));
  const ordered = [...rows.filter((row) => row.fit.ready), ...rows.filter((row) => !row.fit.ready)];

  return (
    <section className={styles.pick} aria-labelledby="gm-pick-set">
      <Link href={homeHref} className={styles.btnBack}>
        <span aria-hidden="true">‹</span> เลือกเกมอื่น
      </Link>
      <h2 id="gm-pick-set" className={styles.pickTitle}>
        <span aria-hidden="true">{game.icon}</span> เล่น{game.name}ด้วยชุดไหน
      </h2>
      <div className={styles.pickTools}>
        <Link href={newHref} className={styles.btnSecondary}>
          + สร้างชุดใหม่
        </Link>
        <Link href={gameHref(template, SAMPLE_ID, inApp)} className={styles.btnGhost}>
          ลองเล่นด้วยชุดตัวอย่าง
        </Link>
      </div>
      <ul className={styles.setList}>
        {ordered.map(({ set, fit }) => (
          <li key={set.id} className={styles.setRow}>
            <div className={styles.setInfo}>
              <span className={styles.setName}>{set.name}</span>
              <span className={styles.setCount}>{fit.note || `${set.items.length} ข้อ`}</span>
            </div>
            <div className={styles.setActions}>
              {fit.ready ? (
                <Link href={gameHref(template, set.id, inApp)} className={styles.btnPrimarySm} aria-label={`เล่น${game.name}ด้วยชุด ${set.name}`}>
                  เล่น <span aria-hidden="true">▸</span>
                </Link>
              ) : (
                <Link href={editHref(set.id)} className={styles.btnGhost} aria-label={`เพิ่มข้อในชุด ${set.name}`}>
                  เพิ่มข้อ
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
